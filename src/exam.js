import { uid, byDate } from './records.js';
import { center } from './registration.js';
import { CORE, EXTRA, CELL_BY_ID } from './atlas.js';
import { RESPONSES } from './schema.js';
export function createExam(patient, { date, hand, protocol }) {
  const prev = patient.reviews
    .filter((v) => v.hand === hand && v.date <= date)
    .sort(byDate)
    .at(-1);
  const plan = [...CORE[patient.nerve], ...EXTRA[patient.nerve]];
  return {
    pid: patient.id,
    date,
    hand,
    protocol,
    cells: {},
    proposal: null,
    active: null,
    prev,
    plan,
    focusId: plan[0],
    rotation: 0,
  };
}
// Navigation is ephemeral. A skipped suggestion has no clinical meaning.
export function nextOpen(exam, after) {
  const start = exam.plan.indexOf(after) + 1;
  return (
    [...exam.plan.slice(start), ...exam.plan.slice(0, start)].find((id) => !exam.cells[id]) ?? null
  );
}
export function selectSite(exam, id) {
  if (!Object.hasOwn(CELL_BY_ID, id) || exam.proposal || exam.active) return false;
  if (exam.cells[id]) exam.active = { id, ...exam.cells[id] };
  else exam.focusId = id;
  return true;
}
// A guided response confirms the displayed site. A camera proposal always
// requires separate confirmation of location and contact before this step.
export function respond(exam, response, flags, now = new Date().toISOString()) {
  if (exam.proposal || !RESPONSES[exam.protocol.mode].includes(response)) return false;
  if (!exam.active) {
    const id = exam.focusId;
    if (!id || exam.cells[id]) return false;
    exam.proposal = manual(id);
    confirmSite(exam, id, now);
  }
  const id = exam.active.id;
  if (!recordResponse(exam, response, flags, now)) return false;
  exam.focusId = nextOpen(exam, id);
  return true;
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
