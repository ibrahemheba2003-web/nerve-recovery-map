import test from 'node:test';
import assert from 'node:assert/strict';
import { matchingPatients, mergeBackup, reviewHistory } from '../src/records.js';
import { createExam, recordLevel, finishReview } from '../src/exam.js';

test('search orders upcoming visits first without reordering stored patients', () => {
  const patients = [
    { code: 'CASE-A' },
    { code: 'CASE-B', next: '2025-02-01' },
    { code: 'CASE-C', next: '2025-01-10' },
  ];
  assert.deepEqual(
    matchingPatients(patients, '  case-').map((p) => p.code),
    ['CASE-C', 'CASE-B', 'CASE-A'],
  );
  assert.equal(patients[0].code, 'CASE-A');
});

test('backup ignores repeated internal IDs but permits repeated patient codes', () => {
  const first = { id: 'a', code: 'TEST', reviews: [] };
  const patients = [first];
  const second = { ...first, id: 'b' };
  mergeBackup(patients, JSON.stringify([{ ...first, name: 'Newer' }, second, second, null, {}]));
  assert.deepEqual(patients, [first, second]);
  assert.throws(() => mergeBackup(patients, '{'), SyntaxError);
  assert.throws(() => mergeBackup(patients, '{}'), TypeError);
  assert.equal(patients.length, 2);
});

test('same-day order is stable and the opposite hand never supplies a baseline', () => {
  const visit = (date, hand) => ({ date, hand, cells: {} });
  const oldest = visit('2025-01-01', 'L'),
    first = visit('2025-01-02', 'R');
  const next = visit('2025-01-03', 'R'),
    last = visit('2025-01-03', 'R');
  const source = [next, oldest, first, last];
  const history = reviewHistory(source);
  assert.deepEqual(history.sorted, [oldest, first, next, last]);
  assert.equal(history.previous, next);
  assert.equal(history.last, last);
  assert.equal(history.baseline, first);
  assert.equal(source[0], next);
  assert.equal(reviewHistory([]).last, undefined);
});

test('backdated exam uses latest same-hand visit for prompts and saves in date order', () => {
  const later = { hand: 'R', date: '2025-02-01', cells: {} };
  const patient = {
    id: 'fixture',
    nerve: 'median',
    reviews: [later, { hand: 'L', date: '2025-04-01' }],
  };
  const options = { hand: 'R', date: '2025-01-01', stim: 'Other', ref: 'Unaffected hand' };
  const exam = createExam(patient, options);
  assert.equal(exam.prev, later);
  assert.equal(finishReview(patient, exam), false);
  exam.fl = { p: true, m: true };
  recordLevel(exam, 0);
  assert.deepEqual(exam.fl, {});
  assert.equal(finishReview(patient, exam), true);
  const { id, ...saved } = patient.reviews[0];
  assert.match(id, /^p/);
  assert.deepEqual(saved, {
    ...options,
    cells: { thumb_pad_r: { l: 0, f: { p: true, m: true } } },
  });
});

test('guided plan wraps, includes the extra cell and allows revisions after completion', () => {
  const exam = createExam({ id: 'fixture', nerve: 'ulnar', reviews: [] }, { hand: 'R' });
  exam.cur = 'hypo';
  recordLevel(exam, 0);
  for (const id of [
    'little_pad_r',
    'little_pad_u',
    'ring_pad_u',
    'little_mid',
    'little_prox',
    'palm_u',
  ]) {
    assert.equal(exam.cur, id);
    recordLevel(exam, 1);
  }
  assert.equal(exam.cur, null);
  recordLevel(exam, 2);
  assert.equal(Object.keys(exam.cells).length, 7);
  exam.cur = 'hypo';
  recordLevel(exam, 2);
  assert.deepEqual(exam.cells.hypo, { l: 2, f: {} });
  assert.equal(exam.cur, null);
});
