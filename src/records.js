import { KEY, documentFor, parseBackup } from './schema.js';

export const uid = () => 'p' + crypto.randomUUID().replaceAll('-', '');
let lastSaved;
export function loadPatients(seed) {
  const text = localStorage.getItem(KEY);
  lastSaved = text;
  return text === null ? seed() : parseBackup(text);
}
export function savePatients(patients) {
  const text = JSON.stringify(documentFor(patients));
  parseBackup(text);
  if (localStorage.getItem(KEY) !== lastSaved) throw Error('stale');
  localStorage.setItem(KEY, text);
  lastSaved = text;
}
export function mergeBackup(patients, text) {
  const additions = [];
  for (const p of parseBackup(text)) {
    const existing = patients.find((item) => item.id === p.id || item.code === p.code);
    if (!existing) additions.push(p);
    else if (JSON.stringify(existing) !== JSON.stringify(p)) throw Error('collision');
  }
  return parseBackup(JSON.stringify(documentFor([...patients, ...additions])));
}
export function matchingPatients(patients, query = '') {
  return patients
    .filter((p) => p.code.includes(query.trim().toUpperCase()))
    .sort((a, b) => (a.next || '9').localeCompare(b.next || '9'));
}
export const byDate = (a, b) =>
  a.date.localeCompare(b.date) || (a.createdAt || '').localeCompare(b.createdAt || '');
export function reviewHistory(reviews, id) {
  const sorted = reviews.slice().sort(byDate);
  const last = sorted.find((v) => v.id === id && id) || sorted.at(-1);
  const same = sorted.slice(0, sorted.indexOf(last) + 1).filter((v) => v.hand === last.hand);
  return {
    sorted,
    last,
    same,
    previous: same.at(-2),
    baseline: same.length > 1 ? same[0] : undefined,
  };
}
