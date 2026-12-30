import { CELLS } from './atlas.js';
import { distance } from './registration.js';

export function compatible(a, b) {
  return (
    !!a &&
    !!b &&
    a.hand === b.hand &&
    ['version', 'mode', 'stimulus', 'ref', 'mark', 'grams'].every(
      (k) => a.protocol[k] === b.protocol[k],
    )
  );
}
export function compareCell(now, then) {
  if (!now || !then) return 'missing';
  if ([now, then].some((r) => r.response === 'untested')) return 'untested';
  if (
    [now, then].some((r) =>
      r.flags.some((f) => ['discordant', 'uncertain', 'misreferral', 'location'].includes(f)),
    )
  )
    return 'uncertain';
  // Conservative engineering tolerance in palm widths, not a clinical cutoff.
  if (distance(now.position, then.position) > 0.09) return 'location';
  return now.response === then.response ? 'same' : 'different';
}
export function compareVisits(current, previous) {
  const ok = compatible(current, previous);
  const rows = CELLS.filter((c) => current.cells[c.id] || previous?.cells[c.id]).map((cell) => {
    const now = current.cells[cell.id],
      then = previous?.cells[cell.id];
    const status = !previous ? 'single' : !ok ? 'protocol' : compareCell(now, then);
    return { cell, now, then, status, matched: ['same', 'different'].includes(status) };
  });
  const matched = rows.filter((row) => row.matched);
  const stats = {};
  for (const territory of ['median', 'ulnar', 'mixed']) {
    const sites = matched.filter((r) => r.cell.t === territory);
    const count = (key) => sites.filter((r) => r[key].response === 'absent').length;
    stats[territory] = {
      n: sites.length,
      previous: sites.length ? count('then') : null,
      current: sites.length ? count('now') : null,
    };
  }
  return { rows, matched: matched.length, stats, compatible: ok };
}
