import { CELLS } from './atlas.js';

// The table distinguishes discordance from missing observations. Both have
// the same outline on the diagram, but separate counts in territory totals.
export function compareCell(current, previous) {
  if (!current || !previous) return 'nc';
  if (current.f?.d || previous.f?.d) return 'flag';
  if (current.l > previous.l) return 'imp';
  if (current.l < previous.l) return 'wor';
  return 'same';
}

export function changeMap(current, previous) {
  const changes = {};
  if (!previous) return changes;
  for (const { id } of CELLS) {
    const now = current.cells[id],
      then = previous.cells[id];
    if (!now && !then) continue;
    const result = compareCell(now, then);
    changes[id] = result === 'flag' ? 'nc' : result;
  }
  return changes;
}

export function territoryStats(current, previous) {
  const result = {};
  for (const territory of ['median', 'ulnar']) {
    const totals = {
      ex: 0,
      n: [0, 0, 0],
      nf: null,
      imp: 0,
      wor: 0,
      same: 0,
      flag: 0,
      nc: 0,
      auto: 0,
      autoNF: 0,
      pnf: null,
    };
    let previousCount = 0,
      previousNotFelt = 0;
    for (const cell of CELLS) {
      if (cell.t !== territory) continue;
      const now = current.cells[cell.id];
      const then = previous && previous.cells[cell.id];
      if (now) {
        totals.ex++;
        totals.n[now.l]++;
        if (cell.z === 'autonomous') {
          totals.auto++;
          if (now.l == 0) totals.autoNF++;
        }
      }
      if (then) {
        previousCount++;
        if (then.l == 0) previousNotFelt++;
      }
      if (previous && (now || then)) totals[compareCell(now, then)]++;
    }
    // Each share uses all examined cells in that visit, including discordant ones.
    if (totals.ex) totals.nf = totals.n[0] / totals.ex;
    if (previousCount) totals.pnf = previousNotFelt / previousCount;
    result[territory] = totals;
  }
  return result;
}
