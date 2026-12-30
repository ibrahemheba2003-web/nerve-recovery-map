import { distance, frame, localMap, region } from './registration.js';

export const DWELL_MS = 2000;
export const MAX_GAP = 350;
const palm = [0, 5, 9, 13, 17];
export function describe(points, category) {
  if (points?.length !== 21 || !points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)))
    return null;
  const axes = frame(points);
  if (!axes || axes.width < 40 || !Number.isFinite(category?.score) || category.score < 0.8)
    return null;
  const shape = points.map(axes.project);
  if (![8, 12, 16, 20].every((i) => shape[i].y > shape[i - 2].y + 0.16)) return null;
  const map = localMap(points);
  if (!map) return null;
  return { points, shape, axes, map, label: category.categoryName, score: category.score };
}

// This transient signature only follows one presentation. Never reacquire after loss.
function cost(anchor, hand) {
  if (!hand || anchor.label !== hand.label || anchor.axes.side !== hand.axes.side) return Infinity;
  const scale = Math.abs(hand.axes.width / anchor.axes.width - 1);
  const shift =
    Math.max(...palm.map((i) => distance(anchor.points[i], hand.points[i]))) / anchor.axes.width;
  const pose = anchor.shape.reduce((s, p, i) => s + distance(p, hand.shape[i]), 0) / 21;
  return scale > 0.2 || shift > 0.36 || pose > 0.18 ? Infinity : scale + shift + pose;
}
export function match(lock, candidates) {
  const eligible = candidates.filter(
    (h) => cost(lock.origin, h) < 0.64 && cost(lock.previous, h) < 0.36,
  );
  if (eligible.length !== 1) return null;
  const hand = eligible[0];
  if (candidates.some((h) => h && h !== hand && cost(lock.origin, h) < 0.75)) return null;
  lock.previous = hand;
  return hand;
}

export function dwell(state, candidate, now) {
  if (!candidate) {
    state.anchor = null;
    state.fired = false;
    return 0;
  }
  if (
    !state.anchor ||
    candidate.id !== state.anchor.id ||
    now - state.last > MAX_GAP ||
    distance(candidate.position, state.anchor.position) > 0.045
  ) {
    state.anchor = candidate;
    state.start = now;
    state.fired = false;
  }
  state.last = now;
  return Math.min(1, (now - state.start) / DWELL_MS);
}

export function track(lock, hands, now, blocked) {
  const patient = match(
    lock,
    hands.map((h) => h.description),
  );
  if (!patient) return null;
  const other = hands.find((h) => h.description !== patient);
  const tip = other?.points?.[8];
  // An overlapping palm is ambiguous even if its classification was rejected.
  if (
    other &&
    palm.every(
      (i) =>
        other.points?.[i] &&
        distance(patient.points[i], other.points[i]) < patient.axes.width * 0.38,
    )
  )
    return null;
  const hit = tip && other.score >= 0.8 && region(patient.map, tip);
  if (!hit || hit.id !== lock.proposedSite) lock.proposedSite = null;
  const candidate = hit
    ? {
        ...hit,
        method: 'finger',
        position: patient.axes.project(tip),
        score: Math.min(patient.score, other.score),
      }
    : null;
  const progress = dwell(lock, blocked || lock.proposedSite ? null : candidate, now);
  let proposal = null;
  if (progress === 1 && !lock.fired) {
    proposal = candidate;
    lock.proposedSite = candidate.id;
    lock.fired = true;
  }
  return { patient, tip, progress, proposal, candidate };
}
