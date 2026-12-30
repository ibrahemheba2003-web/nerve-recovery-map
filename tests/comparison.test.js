import test from 'node:test';
import assert from 'node:assert/strict';
import { changeMap, compareCell, territoryStats } from '../src/comparison.js';

const reading = (l, f = {}) => ({ l, f });

test('all level pairs compare in the direction of the latest visit', () => {
  const expected = [
    ['same', 'wor', 'wor'],
    ['imp', 'same', 'wor'],
    ['imp', 'imp', 'same'],
  ];
  for (let now = 0; now < 3; now++) {
    for (let then = 0; then < 3; then++) {
      assert.equal(
        compareCell(reading(now, { u: true, p: true, m: true }), reading(then)),
        expected[now][then],
      );
    }
  }
});

test('discordance on either visit is distinct from missing data in totals, but not outlines', () => {
  const now = {
    cells: {
      index_pad_r: reading(0),
      index_pad_u: reading(2, { d: true }),
      thumb_mid: reading(2),
      palm_r: reading(1),
      thenar: reading(0),
      middle_mid: reading(1),
      ring_mid: reading(2),
    },
  };
  const then = {
    cells: {
      index_pad_r: reading(2),
      index_pad_u: reading(0),
      thumb_mid: reading(0, { d: true }),
      palm_r: reading(0),
      middle_mid: reading(1),
      middle_pad_u: reading(1),
      ring_mid: reading(1),
    },
  };
  assert.deepEqual(changeMap(now, then), {
    index_pad_r: 'wor',
    index_pad_u: 'nc',
    thumb_mid: 'nc',
    palm_r: 'imp',
    thenar: 'nc',
    middle_mid: 'same',
    middle_pad_u: 'nc',
    ring_mid: 'imp',
  });
  // Mixed ring cells appear in the table/map but do not count in either territory.
  const stats = territoryStats(now, then);
  assert.deepEqual(stats.median, {
    ex: 6,
    n: [2, 2, 2],
    nf: 2 / 6,
    imp: 1,
    wor: 1,
    same: 1,
    flag: 2,
    nc: 2,
    auto: 2,
    autoNF: 1,
    pnf: 3 / 6,
  });
  assert.equal(stats.ulnar.ex, 0);
  assert.equal(stats.ulnar.nf, null);
  assert.equal(stats.ulnar.pnf, null);
});

test('first visit has no change outlines or comparison counts; zero is a measured share', () => {
  const now = { cells: { little_pad_u: { l: 2 } } };
  assert.deepEqual(changeMap(now, null), {});
  const { ulnar } = territoryStats(now, null);
  assert.equal(ulnar.nf, 0);
  assert.equal(ulnar.pnf, null);
  assert.equal(ulnar.nc, 0);
  assert.equal(ulnar.auto, 1);
  assert.equal(territoryStats({ cells: {} }, now).ulnar.nc, 1);
});
