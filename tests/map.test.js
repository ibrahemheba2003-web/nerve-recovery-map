import test from 'node:test';
import assert from 'node:assert/strict';
import { atlas, SCHEMATIC, CELLS, CELL_BY_ID, CORE, EXTRA } from '../src/atlas.js';
import { cameraPoints, describe, match, track, dwell } from '../src/tracking.js';
import { frame, region, localMap, distance } from '../src/registration.js';
import { handSVG } from '../src/views/hand.js';

test('the 23 palmar IDs are unique, with split ring pads and four autonomous cells', () => {
  assert.equal(CELLS.length, 23);
  assert.equal(Object.keys(CELL_BY_ID).length, 23);
  assert.equal(CELL_BY_ID.ring_pad_u.t, 'ulnar');
  assert.equal(CELL_BY_ID.ring_pad_r.t, 'median');
  assert.deepEqual(
    CELLS.filter((c) => c.t === 'mixed').map((c) => c.id),
    ['ring_mid', 'ring_prox'],
  );
  assert.deepEqual(
    CELLS.filter((c) => c.z === 'autonomous').map((c) => c.id),
    ['index_pad_r', 'index_pad_u', 'little_pad_r', 'little_pad_u'],
  );
  for (const nerve of ['median', 'ulnar']) {
    const ids = [...CORE[nerve], ...EXTRA[nerve]];
    assert.equal(new Set(ids).size, nerve === 'median' ? 11 : 7);
    for (const id of ids) assert.equal(CELL_BY_ID[id].t, nerve);
  }
});

test('schematic geometry produces one selectable SVG circle per cell and scales with landmarks', () => {
  const original = atlas(SCHEMATIC);
  const scaled = atlas(SCHEMATIC.map(({ x, y }) => ({ x: 2 * x + 10, y: 2 * y - 30 })));
  assert.deepEqual(original.index_mid, { x: 105.5, y: 142 });
  assert.deepEqual(original.thumb_mid, { x: 68, y: 235 });
  assert.equal(scaled.fw, original.fw * 2);
  const svg = handSVG({}, null, 'thenar');
  assert.equal(svg.match(/data-cell=/g).length, 23);
  for (const { id } of CELLS) {
    assert.ok(Math.abs(scaled[id].x - (2 * original[id].x + 10)) < 1e-9);
    assert.ok(Math.abs(scaled[id].y - (2 * original[id].y - 30)) < 1e-9);
    assert.equal(region(original, original[id]).id, id);
    assert.ok(svg.includes('data-cell="' + id + '"'));
  }
});

const hand = (points = SCHEMATIC, score = 0.97) =>
  describe(points, { categoryName: 'Right', score });
const locked = () => ({ origin: hand(), previous: hand() });
test('lock follows the original even if a larger examiner appears first, and rejects ambiguity', () => {
  const patient = hand(),
    other = hand(SCHEMATIC.map(({ x, y }) => ({ x: x * 1.5, y: y * 1.5 })));
  assert.equal(match(locked(), [other, patient]), patient);
  assert.equal(match(locked(), [patient, other]), patient);
  assert.equal(match(locked(), [patient, hand()]), null);
  assert.equal(match(locked(), [other]), null);
  assert.equal(match(locked(), [hand(SCHEMATIC, 0.5)]), null);
  assert.equal(match(locked(), []), null);
});
test('two seconds of continuous examiner-tip stability propose just once', () => {
  const state = locked(),
    patient = hand();
  const points = SCHEMATIC.map(({ x, y }) => ({ x: x + 150, y }));
  points[8] = patient.map.thenar;
  const hands = [{ description: null, points, score: 0.93 }, { description: patient }];
  for (let t = 0; t < 2000; t += 200) assert.equal(track(state, hands, t).proposal, null);
  assert.equal(track(state, hands, 2000).proposal.id, 'thenar');
  assert.equal(track(state, hands, 2200).proposal, null);
  assert.equal(track(state, [{ description: patient }], 2400).progress, 0);
});
test('off-map, time gaps, movement and changed sites restart dwell', () => {
  const state = {},
    a = { id: 'index_mid', position: { x: 0, y: 1 } };
  dwell(state, a, 0);
  assert.equal(dwell(state, null, 150), 0);
  assert.equal(dwell(state, a, 200), 0);
  assert.equal(dwell(state, a, 2000), 0);
  assert.equal(dwell(state, { ...a, position: { x: 0.2, y: 1 } }, 2200), 0);
  assert.equal(dwell(state, { ...a, id: 'index_prox' }, 2300), 0);
});
test('anatomical frame handles scale, translation, rotation, mirroring and rejects boundary points', () => {
  const p = SCHEMATIC;
  for (const reflect of [1, -1]) {
    const transform = ({ x, y }) => ({ x: 900 - y * 2, y: 50 + reflect * x * 2 });
    const target = p.map(transform);
    const axes = frame(target);
    assert.equal(axes.side, reflect === 1 ? 'L' : 'R');
    const map = localMap(target);
    for (const { id } of CELLS) {
      const a = localMap(p)[id],
        b = transform(a);
      assert.ok(distance(axes.project(b), frame(p).project(a)) < 1e-9);
      assert.equal(region(map, b)?.id, id);
    }
  }
  const map = localMap(p);
  const a = map.index_pad_r,
    b = map.index_pad_u;
  assert.equal(region(map, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), null);
  assert.equal(region(map, { x: 0, y: 0 }), null);
  assert.equal(frame(Array(21).fill({ x: 0, y: 0 })), null);
});

test('a rejected suggestion needs a new approach and uncertain overlapping palms pause tracking', () => {
  const state = locked(),
    patient = hand(),
    points = SCHEMATIC.map((p) => ({ x: p.x + 250, y: p.y }));
  points[8] = patient.map.thenar;
  const hands = [{ description: patient }, { points, score: 0.99, description: null }];
  let proposals = 0;
  for (let t = 0; t <= 6000; t += 200) {
    const r = track(state, hands, t, t === 2200);
    if (r.proposal) proposals++;
  }
  assert.equal(proposals, 1);
  assert.equal(
    track(state, [hands[0], { description: null, points: SCHEMATIC, score: 0.3 }], 6200),
    null,
  );
});

test('slow rotation in either direction preserves the lock and normalized site coordinates for both hands', () => {
  for (const side of ['L', 'R']) {
    const turn = (degrees) => {
      const a = (degrees * Math.PI) / 180,
        cos = Math.cos(a),
        sin = Math.sin(a);
      return hand(
        SCHEMATIC.map(({ x, y }) => {
          const dx = (x - 165) * (side === 'R' ? -1 : 1),
            dy = y - 229;
          return { x: 400 + cos * dx - sin * dy, y: 400 + sin * dx + cos * dy };
        }),
      );
    };
    const origin = turn(0),
      state = { origin, previous: origin };
    assert.equal(origin.axes.side, side);
    assert.equal(match(state, [turn(90)]), null);
    for (let d = 5; d <= 360; d += 5) {
      const h = turn(side === 'R' ? d : -d);
      assert.equal(match(state, [h]), h);
      for (const { id } of CELLS) {
        assert.ok(distance(h.axes.project(h.map[id]), origin.axes.project(origin.map[id])) < 1e-8);
      }
    }
  }
});
test('sensor mirroring is corrected before anatomical mapping, distorted views fail closed', () => {
  const mirrored = SCHEMATIC.map(({ x, y }) => ({ x: 1 - x / 640, y: y / 480 }));
  assert.equal(hand(cameraPoints(mirrored, 640, 480, false)).axes.side, 'R');
  const h = hand(cameraPoints(mirrored, 640, 480, true));
  assert.equal(h.axes.side, 'L');
  for (const { id } of CELLS) assert.equal(region(h.map, hand().map[id]).id, id);
  assert.equal(hand(SCHEMATIC.map(({ x, y }) => ({ x: x * 0.5, y }))), null);
  assert.equal(hand(SCHEMATIC.map(({ x, y }) => ({ x, y: y * 0.5 }))), null);
  const crossed = structuredClone(SCHEMATIC);
  [crossed[9], crossed[13]] = [crossed[13], crossed[9]];
  assert.equal(hand(crossed), null);
  assert.equal(hand(SCHEMATIC, 1.2), null);
});
test('uncertain submitted pointer cannot start a dwell or produce a suggestion', () => {
  const state = locked(),
    patient = hand();
  const points = SCHEMATIC.map((p) => ({ x: p.x + 150, y: p.y }));
  points[8] = patient.map.hypo;
  for (let t = 0; t <= 2600; t += 200) {
    const r = track(
      state,
      [{ description: patient }, { points, score: 0.35, description: null }],
      t,
    );
    assert.equal(r.candidate, null);
    assert.equal(r.progress, 0);
    assert.equal(r.proposal, null);
  }
});
