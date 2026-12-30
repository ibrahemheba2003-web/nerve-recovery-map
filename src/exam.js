import { CORE, EXTRA } from './atlas.js';
import { byDate, uid } from './records.js';

export function createExam(patient, { date, hand, stim, ref }) {
  const previous = patient.reviews
    .filter((review) => review.hand == hand)
    .sort(byDate)
    .at(-1);
  const order = CORE[patient.nerve].slice();
  return {
    pid: patient.id,
    date,
    hand,
    stim,
    ref,
    cells: {},
    order,
    extra: EXTRA[patient.nerve].slice(),
    cur: order[0],
    fl: {},
    prev: previous || null,
  };
}

export function recordLevel(exam, level) {
  if (!exam?.cur) return;
  exam.cells[exam.cur] = { l: level, f: { ...exam.fl } };
  exam.fl = {};
  const plan = exam.order.concat(exam.extra);
  const index = plan.indexOf(exam.cur);
  // From an off-plan cell (index -1), resume at the first unrecorded planned cell.
  exam.cur =
    plan
      .slice(index + 1)
      .concat(plan.slice(0, index))
      .find((id) => !exam.cells[id]) || null;
}

export function finishReview(patient, exam) {
  if (!Object.keys(exam.cells).length) return false;
  const { date, hand, stim, ref, cells } = exam;
  patient.reviews.push({ id: uid(), date, hand, stim, ref, cells });
  patient.reviews.sort(byDate);
  return true;
}
