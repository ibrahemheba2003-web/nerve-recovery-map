import { createExam, manual, confirmSite, recordResponse, finishReview } from './exam.js';

export const quick = {
  mode: 'quick',
  stimulus: 'cotton',
  ref: 'opposite',
  mark: null,
  grams: null,
  version: 'palmar-1',
};
function fixture(patient, date, hand, entries) {
  const exam = createExam(patient, { date, hand, protocol: { ...quick } });
  const time = date + 'T09:00:00.000Z';
  for (const [id, response, flags = []] of entries) {
    exam.proposal = manual(id);
    confirmSite(exam, id, time);
    recordResponse(exam, response, flags, time);
  }
  const v = finishReview(patient, exam, 'fixture', time);
  v.id = patient.id + date.replaceAll('-', '');
}
export function demo() {
  const p = {
    id: 'pseed01',
    code: 'DEMO-001',
    nerve: 'median',
    level: 'wrist',
    repair: 'repair',
    next: '',
    reviews: [],
  };
  const q = {
    ...p,
    id: 'pseed02',
    code: 'DEMO-002',
    nerve: 'ulnar',
    repair: 'injury',
    reviews: [],
  };
  fixture(p, '2026-10-12', 'R', [
    ['index_pad_r', 'absent'],
    ['index_pad_u', 'reduced'],
    ['middle_pad_r', 'reduced'],
    ['thumb_pad_r', 'similar'],
    ['ring_pad_r', 'similar'],
    ['palm_r', 'absent'],
    ['thenar', 'similar'],
  ]);
  fixture(p, '2026-11-16', 'R', [
    ['index_pad_r', 'reduced'],
    ['index_pad_u', 'reduced'],
    ['middle_pad_r', 'similar'],
    ['thumb_pad_r', 'similar'],
    ['ring_pad_r', 'reduced', ['uncertain']],
    ['palm_r', 'absent'],
    ['index_mid', 'absent'],
    ['thenar', 'similar'],
  ]);
  fixture(q, '2026-11-02', 'L', [
    ['little_pad_r', 'absent'],
    ['little_pad_u', 'reduced'],
    ['ring_pad_u', 'similar'],
    ['hypo', 'reduced', ['pain']],
  ]);
  return [p, q];
}
