import { atlas, SCHEMATIC, CELLS } from '../atlas.js';
import { esc } from '../ui.js';
export const LEVEL_COLORS = ['#ff6b6b', '#ffb347', '#3ddc97'],
  LEVEL_NAMES = ['Not felt', 'Felt, reduced', 'Felt normal'];
export const CHANGE_COLORS = { imp: '#3ddc97', wor: '#ff6b6b', same: '#8ea6bf', nc: '#4a5d73' };
export function handSVG(levels, changes, selected) {
  const map = atlas(SCHEMATIC),
    fw = map.fw,
    L = SCHEMATIC,
    fingers = [
      [5, 6, 7, 8],
      [9, 10, 11, 12],
      [13, 14, 15, 16],
      [17, 18, 19, 20],
      [1, 2, 3, 4],
    ];
  const line = (ids, w, c) =>
      '<polyline points="' +
      ids.map((i) => L[i].x + ',' + L[i].y).join(' ') +
      '" fill="none" stroke="' +
      c +
      '" stroke-width="' +
      w +
      '" stroke-linecap="round" stroke-linejoin="round"/>',
    palm = [0, 1, 5, 9, 13, 17].map((i) => L[i].x + ',' + L[i].y).join(' ');
  let s =
    '<svg class="hand" viewBox="0 0 300 350" role="img" aria-label="Schematic palmar hand with atlas cells">';
  [1, 0].forEach((k) => {
    const w = k ? 32 : 28,
      c = k ? '#2a4766' : '#1d3350';
    fingers.forEach((f) => (s += line(f, w, c)));
    s +=
      '<polygon points="' +
      palm +
      '" fill="' +
      c +
      '" stroke="' +
      c +
      '" stroke-width="' +
      (k ? 46 : 42) +
      '" stroke-linejoin="round"/>';
  });
  CELLS.forEach((c) => {
    const p = map[c.id],
      l = levels && levels[c.id] ? levels[c.id].l : -1,
      change = changes && changes[c.id],
      isSelected = selected == c.id;
    s +=
      '<circle data-cell="' +
      c.id +
      '" cx="' +
      p.x.toFixed(1) +
      '" cy="' +
      p.y.toFixed(1) +
      '" r="' +
      (fw * 0.3).toFixed(1) +
      '" fill="' +
      (l < 0 ? '#2b4159' : LEVEL_COLORS[l]) +
      '" stroke="' +
      (isSelected ? '#e6f0fa' : change ? CHANGE_COLORS[change] : '#0c1a2e') +
      '" stroke-width="' +
      (isSelected ? 3 : change && change != 'same' ? 3 : 1.2) +
      '" style="cursor:pointer"><title>' +
      esc(c.label) +
      (l >= 0 ? ': ' + LEVEL_NAMES[l] : '') +
      '</title></circle>';
  });
  return s + '</svg>';
}
