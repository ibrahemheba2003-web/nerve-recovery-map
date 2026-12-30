import test from 'node:test';
import assert from 'node:assert/strict';
import { atlas, SCHEMATIC, CELLS, CELL_BY_ID, CORE, EXTRA } from '../src/atlas.js';
import { locateHand, nearestCell, updateHold } from '../src/tracking.js';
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
    assert.equal(nearestCell(original, original[id]), id);
    assert.ok(svg.includes('data-cell="' + id + '"'));
  }
});

test('tracking uses the widest hand and that same hand’s index tip', () => {
  const hand = SCHEMATIC.map(({ x, y }) => ({ x: x / 300, y: y / 350 }));
  const smaller = hand.map(({ x, y }) => ({ x: x / 2, y: y / 2 }));
  for (const pair of [
    [smaller, hand],
    [hand, smaller],
  ]) {
    const { map, tip } = locateHand(pair, 300, 350);
    assert.ok(Math.abs(tip.x - SCHEMATIC[8].x) < 1e-9);
    assert.ok(Math.abs(tip.y - SCHEMATIC[8].y) < 1e-9);
    assert.deepEqual(map.index_mid, atlas(SCHEMATIC).index_mid);
    assert.equal(nearestCell(map, { x: -100, y: -100 }), null);
  }
});

test('dwell fires once at two seconds, and changing cells restarts the timer', () => {
  const hold = {};
  assert.equal(updateHold(hold, 'hypo', 100), false);
  assert.equal(updateHold(hold, 'hypo', 2099), false);
  assert.equal(updateHold(hold, 'hypo', 2100), true);
  assert.equal(updateHold(hold, 'hypo', 5000), false);
  assert.equal(updateHold(hold, 'thenar', 5001), false);
  assert.equal(updateHold(hold, 'thenar', 7001), true);
});

test('existing limitation: an off-map gap does not clear the current dwell', () => {
  const hold = {};
  updateHold(hold, 'thenar', 0);
  assert.equal(updateHold(hold, null, 1500), false);
  assert.equal(updateHold(hold, 'thenar', 2001), true);
});
