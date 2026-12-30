import { CELL_BY_ID } from './atlas.js';
export const SCHEMA = 3;
export const KEY = 'nrm_synthetic_v3';
export const MAX_BYTES = 1500000;
export const FLAGS = ['uncertain', 'discordant', 'misreferral', 'pain', 'allodynia', 'location'];
export const RESPONSES = {
  quick: ['absent', 'reduced', 'similar', 'untested'],
  swm: ['absent', 'detected', 'untested'],
};
export const documentFor = (patients) => ({ schema: SCHEMA, synthetic: true, patients });

function check(ok) {
  if (!ok) throw new Error('invalid backup');
}
function exact(object, fields) {
  check(
    object &&
      Object.getPrototypeOf(object) === Object.prototype &&
      Object.keys(object).length === fields.length &&
      fields.every((k) => Object.hasOwn(object, k)),
  );
}
const validId = (id) => typeof id === 'string' && /^p[a-z0-9]{4,40}$/.test(id);
export function validDate(d) {
  if (typeof d !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(d)) return false;
  const date = new Date(d);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === d;
}
const instant = (t) =>
  typeof t === 'string' && Number.isFinite(Date.parse(t)) && new Date(t).toISOString() === t;
export const validCode = (code) => typeof code === 'string' && /^DEMO-[0-9]{3,5}$/.test(code);
function protocol(p) {
  exact(p, ['mode', 'stimulus', 'ref', 'mark', 'grams', 'version']);
  check(p.version === 'palmar-1' && ['opposite', 'forearm'].includes(p.ref));
  if (p.mode === 'quick')
    check(['cotton', 'touch'].includes(p.stimulus) && p.mark === null && p.grams === null);
  else
    check(
      p.mode === 'swm' &&
        p.stimulus === 'monofilament' &&
        typeof p.mark === 'string' &&
        /^\d\.\d{2}$/.test(p.mark) &&
        Number.isFinite(p.grams) &&
        p.grams > 0 &&
        p.grams <= 1000,
    );
}
function reading(r, mode) {
  exact(r, [
    'response',
    'flags',
    'position',
    'method',
    'confirmedAt',
    'recordedAt',
    'score',
    'corrected',
  ]);
  check(
    RESPONSES[mode].includes(r.response) &&
      Array.isArray(r.flags) &&
      r.flags.every((f) => FLAGS.includes(f)) &&
      new Set(r.flags).size === r.flags.length,
  );
  exact(r.position, ['x', 'y']);
  check(Object.values(r.position).every((n) => Number.isFinite(n) && Math.abs(n) < 5));
  check(instant(r.confirmedAt) && instant(r.recordedAt) && typeof r.corrected === 'boolean');
  check(
    (r.method === 'manual' && r.score === null) ||
      (r.method === 'finger' && Number.isFinite(r.score) && r.score >= 0.8 && r.score <= 1),
  );
}

export function parseBackup(text) {
  check(typeof text === 'string' && new TextEncoder().encode(text).length <= MAX_BYTES);
  const root = JSON.parse(text);
  if (Array.isArray(root) || root?.schema !== SCHEMA) throw Error('version');
  exact(root, ['schema', 'synthetic', 'patients']);
  check(root.synthetic === true && Array.isArray(root.patients) && root.patients.length <= 150);
  const codes = new Set(),
    ids = new Set();
  for (const p of root.patients) {
    exact(p, ['id', 'code', 'nerve', 'level', 'repair', 'next', 'reviews']);
    check(validCode(p.code) && !codes.has(p.code) && validId(p.id) && !ids.has(p.id));
    codes.add(p.code);
    ids.add(p.id);
    check(
      ['median', 'ulnar'].includes(p.nerve) &&
        ['wrist', 'palm', 'forearm'].includes(p.level) &&
        ['repair', 'injury', 'graft', 'transfer'].includes(p.repair),
    );
    check(p.next === '' || validDate(p.next));
    check(Array.isArray(p.reviews) && p.reviews.length <= 150);
    for (const v of p.reviews) {
      exact(v, ['id', 'date', 'hand', 'protocol', 'createdAt', 'source', 'cells']);
      check(validId(v.id) && !ids.has(v.id) && validDate(v.date) && ['R', 'L'].includes(v.hand));
      ids.add(v.id);
      check(instant(v.createdAt) && ['fixture', 'session'].includes(v.source));
      protocol(v.protocol);
      check(
        v.cells &&
          Object.getPrototypeOf(v.cells) === Object.prototype &&
          Object.keys(v.cells).length > 0,
      );
      for (const [key, r] of Object.entries(v.cells)) {
        check(Object.hasOwn(CELL_BY_ID, key));
        reading(r, v.protocol.mode);
      }
    }
  }
  return root.patients;
}
