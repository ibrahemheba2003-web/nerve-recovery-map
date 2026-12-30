import { uid, byDate } from './records.js';
import { center } from './registration.js';
import { RESPONSES } from './schema.js';
export function createExam(patient, { date, hand, protocol }) {
  const prev = patient.reviews
    .filter((v) => v.hand === hand && v.date <= date)
    .sort(byDate)
    .at(-1);
  return { pid: patient.id, date, hand, protocol, cells: {}, proposal: null, active: null, prev };
}
export function manual(id) {
  return { id, position: center(id), method: 'manual', score: null, edge: false };
}
// The only route from a proposal to an observation is explicit confirmation.
export function confirmSite(exam, id, now = new Date().toISOString()) {
  const proposal = exam.proposal;
  if (!proposal || exam.cells[id] || exam.active) return false;
  const corrected = proposal.id !== id;
  exam.active = {
    id,
    method: proposal.method,
    position: corrected ? center(id) : proposal.position,
    score: proposal.score,
    confirmedAt: now,
    corrected,
    flags: proposal.edge && !corrected ? ['location'] : [],
  };
  exam.proposal = null;
  return true;
}
export function recordResponse(exam, response, flags, now = new Date().toISOString()) {
  if (!exam.active || !RESPONSES[exam.protocol.mode].includes(response)) return false;
  const { id, ...point } = exam.active;
  exam.cells[id] = { ...point, response, flags, recordedAt: now };
  exam.active = null;
  return true;
}
export function finishReview(
  patient,
  exam,
  source = 'session',
  createdAt = new Date().toISOString(),
) {
  if (patient.id !== exam.pid || exam.active || exam.proposal || !Object.keys(exam.cells).length)
    return false;
  const { date, hand, protocol, cells } = exam;
  const visit = { id: uid(), date, hand, protocol, cells, createdAt, source };
  patient.reviews.push(visit);
  patient.reviews.sort(byDate);
  return visit;
}
