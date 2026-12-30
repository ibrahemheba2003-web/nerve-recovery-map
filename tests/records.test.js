import test from 'node:test';
import assert from 'node:assert/strict';
import { matchingPatients, mergeBackup, reviewHistory } from '../src/records.js';
import { createExam, manual, confirmSite, recordResponse, finishReview } from '../src/exam.js';
import { demo, quick } from '../src/demo.js';
import { documentFor, parseBackup } from '../src/schema.js';
const encode = (p) => JSON.stringify(documentFor(p));
test('search orders upcoming reviews without mutating storage', () => {
  const p = demo();
  p[1].next = '2026-11-16';
  assert.deepEqual(
    matchingPatients(p, ' demo-').map((x) => x.code),
    ['DEMO-002', 'DEMO-001'],
  );
  assert.equal(p[0].code, 'DEMO-001');
});
test('stable duplicate import is idempotent and conflicts are atomic', () => {
  const [a, b] = demo(),
    rows = [a];
  assert.deepEqual(mergeBackup(rows, encode([a, b])), [a, b]);
  for (const incoming of [
    { ...b, code: a.code },
    { ...b, id: a.id },
    { ...a, reviews: [] },
  ])
    assert.throws(() => mergeBackup(rows, encode([incoming])), /collision/);
  assert.deepEqual(rows, [a]);
});
test('same-day ordering and previous selection stay on the same hand', () => {
  const a = { hand: 'R', date: '2026-01-01' },
    b = { ...a, hand: 'L' },
    c = { ...a };
  const history = reviewHistory([a, b, c]);
  assert.equal(history.last, c);
  assert.equal(history.previous, a);
  assert.equal(history.baseline, a);
  assert.equal(reviewHistory([]).last, undefined);
});
test('backdated exams cannot use future visits as prompts', () => {
  const [p] = demo();
  const e = createExam(p, { hand: 'R', date: '2026-01-01', protocol: quick });
  assert.equal(e.prev, undefined);
  assert.equal(finishReview(p, e), false);
  e.proposal = manual('thenar');
  confirmSite(e, 'thenar');
  recordResponse(e, 'reduced', ['pain', 'allodynia']);
  const v = finishReview(p, e);
  assert.equal(p.reviews[0], v);
  assert.deepEqual(v.cells.thenar.flags, ['pain', 'allodynia']);
});
test('empty plan, manual confirmation, duplicate prevention and revision', () => {
  const p = demo()[0],
    e = createExam(p, { hand: 'R', date: '2026-12-01', protocol: quick });
  assert.deepEqual(e.cells, {});
  assert.equal(e.active, null);
  e.proposal = manual('hypo');
  assert.equal(recordResponse(e, 'similar', []), false);
  assert.ok(confirmSite(e, 'hypo'));
  assert.equal(finishReview(p, e), false);
  assert.equal(recordResponse(e, 'detected', []), false);
  recordResponse(e, 'absent', []);
  e.proposal = manual('hypo');
  assert.equal(confirmSite(e, 'hypo'), false);
  e.active = { id: 'hypo', ...e.cells.hypo };
  recordResponse(e, 'similar', []);
  assert.deepEqual(Object.keys(e.cells), ['hypo']);
});
test('old formats, extra identifying fields and malformed nested backups fail closed', () => {
  for (const text of ['null', '[{}]', '{', '{}', '{"schema":2}'])
    assert.throws(() => parseBackup(text));
  for (const change of [
    (p) => (p.code = '<img>'),
    (p) => (p.name = 'fixture'),
    (p) => (p.id = '"><svg>'),
    (p) => (p.reviews[0].hand = '<i>'),
    (p) => (p.reviews[0].date = '2026-02-31'),
    (p) => (p.reviews[0].protocol.mode = 'toString'),
    (p) => (p.reviews[0].cells.constructor = {}),
    (p) => (p.reviews[0].cells.thenar.response = 'x'),
    (p) => (p.reviews[0].cells.thenar.flags = ['wrong']),
    (p) => (p.reviews[0].cells.thenar.position.x = null),
  ]) {
    const patients = demo();
    change(patients[0]);
    assert.throws(() => parseBackup(encode(patients)));
  }
});
