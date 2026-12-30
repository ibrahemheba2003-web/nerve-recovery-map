import test from 'node:test';
import assert from 'node:assert/strict';
import { compareCell, compareVisits } from '../src/comparison.js';
import { demo, quick } from '../src/demo.js';
const reading = (response, flags = []) => ({ response, flags, position: { x: 0, y: 1 } });
test('all subjective pairs show only literal agreement or difference', () => {
  const levels = ['absent', 'reduced', 'similar'];
  for (const a of levels)
    for (const b of levels)
      assert.equal(compareCell(reading(a), reading(b)), a === b ? 'same' : 'different');
});
test('identical denominators exclude missing, uncertain and discordant readings on either visit', () => {
  const [a, b] = demo()[0].reviews;
  const comparison = compareVisits(b, a);
  assert.equal(comparison.matched, 6);
  assert.deepEqual(comparison.stats.median, { n: 6, previous: 2, current: 1 });
  assert.equal(comparison.stats.ulnar.current, null);
  for (const flag of ['uncertain', 'location', 'discordant', 'misreferral']) {
    const r = reading('similar', [flag]),
      other = reading('absent');
    assert.equal(compareCell(other, r), 'uncertain');
    assert.equal(compareCell(r, other), 'uncertain');
  }
});
test('first visit has no denominator, measured zero stays zero', () => {
  const a = demo()[1].reviews[0];
  assert.equal(compareVisits(a).matched, 0);
  assert.equal(compareVisits(a, a).stats.ulnar.current, 1);
  delete a.cells.little_pad_r;
  assert.equal(compareVisits(a, a).stats.ulnar.current, 0);
});
test('incompatible hand, protocol, reference or filament parameters prevent matching', () => {
  const [a, b] = demo()[0].reviews;
  for (const field of ['mode', 'stimulus', 'mark', 'grams', 'ref', 'version']) {
    assert.equal(
      compareVisits(a, { ...b, protocol: { ...quick, [field]: 'different' } }).matched,
      0,
    );
  }
  assert.equal(compareVisits(a, { ...b, hand: 'L' }).matched, 0);
});
test('unexamined, missing and displaced sites are excluded even within one cell', () => {
  const r = reading('absent');
  assert.equal(compareCell(r, reading('untested')), 'untested');
  assert.equal(compareCell(r, null), 'missing');
  assert.equal(compareCell(r, { ...r, position: { x: 0.1, y: 1 } }), 'location');
});
