import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createExam,
  nextOpen,
  selectSite,
  respond,
  confirmSite,
  manual,
  finishReview,
} from '../src/exam.js';
import { quick, demo } from '../src/demo.js';
import { center } from '../src/registration.js';
import { parseBackup, documentFor } from '../src/schema.js';

const start = (p) => createExam(p, { date: '2026-12-20', hand: 'L', protocol: quick });
test('suggestions, navigation and rotation are never observations or backup fields', () => {
  for (const patient of demo()) {
    const exam = start(patient);
    assert.equal(exam.plan.length, patient.nerve === 'median' ? 11 : 7);
    exam.rotation = 270;
    exam.focusId = nextOpen(exam, exam.focusId);
    assert.equal(selectSite(exam, '__proto__'), false);
    assert.equal(finishReview(patient, exam), false);
    assert.equal(respond(exam, 'detected', []), false);
    assert.deepEqual(exam.cells, {});
    assert.ok(selectSite(exam, 'ring_mid'));
    assert.ok(respond(exam, 'reduced', ['pain']));
    assert.equal(exam.focusId, exam.plan[0]);
    const v = finishReview(patient, exam);
    assert.deepEqual(Object.keys(v.cells), ['ring_mid']);
    assert.deepEqual(v.cells.ring_mid.position, center('ring_mid'));
    assert.equal(v.plan, undefined);
    assert.deepEqual(parseBackup(JSON.stringify(documentFor([patient]))), [patient]);
  }
});
test('jumping wraps to missed sites, explicit untested is preserved and revision does not duplicate', () => {
  const e = start(demo()[0]);
  assert.ok(selectSite(e, e.plan[1]));
  for (const id of e.plan.slice(1)) {
    assert.equal(e.focusId, id);
    assert.ok(respond(e, 'absent', []));
  }
  assert.equal(e.focusId, e.plan[0]);
  assert.ok(respond(e, 'untested', []));
  assert.equal(e.focusId, null);
  assert.equal(respond(e, 'similar', []), false);
  assert.ok(selectSite(e, e.plan[1]));
  assert.ok(respond(e, 'similar', []));
  assert.equal(e.cells[e.plan[0]].response, 'untested');
  assert.equal(e.cells[e.plan[1]].response, 'similar');
  assert.equal(Object.keys(e.cells).length, 11);
});
test('a pending camera suggestion interrupts the guide without creating a site or bypassing confirmation', () => {
  const p = demo()[0],
    e = start(p);
  e.proposal = { ...manual('index_mid'), method: 'finger', score: 0.95 };
  assert.equal(selectSite(e, 'index_pad_u'), false);
  assert.equal(respond(e, 'absent', []), false);
  assert.ok(confirmSite(e, 'index_prox'));
  assert.deepEqual(e.cells, {});
  assert.equal(finishReview(p, e), false);
  assert.ok(respond(e, 'similar', []));
  assert.equal(e.cells.index_prox.corrected, true);
  assert.deepEqual(e.cells.index_prox.position, center('index_prox'));
  assert.deepEqual(Object.keys(e.cells), ['index_prox']);
});
