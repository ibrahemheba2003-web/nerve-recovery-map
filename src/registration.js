import { atlas, SCHEMATIC, CELLS } from './atlas.js';

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Coordinates in palm widths. Positive u runs toward the little finger.
// The two axes are orthogonal even if the knuckle line is oblique.
export function frame(points) {
  const wrist = points[0],
    middle = points[9],
    width = distance(points[5], points[17]);
  const length = distance(wrist, middle);
  if (!width || !length) return null;
  const x = (middle.x - wrist.x) / length,
    y = (middle.y - wrist.y) / length;
  const cross = x * (points[17].y - points[5].y) - y * (points[17].x - points[5].x);
  if (Math.abs(cross) < width * 0.6) return null;
  const sign = Math.sign(cross);
  const project = (p) => {
    const dx = (p.x - wrist.x) / width,
      dy = (p.y - wrist.y) / width;
    return { x: sign * (x * dy - y * dx), y: x * dx + y * dy };
  };
  return { width, project, side: sign === 1 ? 'L' : 'R' };
}

const reference = localMap(SCHEMATIC);
export const center = (id) => frame(SCHEMATIC).project(reference[id]);

// Split each pad along the local distal segment, not the image x axis.
export function localMap(points) {
  const map = atlas(points);
  for (const [name, end] of Object.entries({
    thumb: 4,
    index: 8,
    middle: 12,
    ring: 16,
    little: 20,
  })) {
    const a = points[end - 1],
      b = points[end],
      len = distance(a, b);
    if (!len) return null;
    const nx = -(b.y - a.y) / len,
      ny = (b.x - a.x) / len;
    const towardIndex = (points[5].x - points[17].x) * nx + (points[5].y - points[17].y) * ny;
    for (const side of ['r', 'u']) {
      const shift = Math.sign(towardIndex) * map.fw * 0.3 * (side === 'r' ? 1 : -1);
      map[name + '_pad_' + side] = {
        x: a.x + 0.6 * (b.x - a.x) + nx * shift,
        y: a.y + 0.6 * (b.y - a.y) + ny * shift,
      };
    }
  }
  return map;
}

export function region(map, point) {
  if (!map) return null;
  const [best, next] = CELLS.map(({ id }) => ({ id, d: distance(map[id], point) / map.fw })).sort(
    (a, b) => a.d - b.d,
  );
  if (best.d > 0.68 || next.d - best.d < 0.12) return null;
  return { id: best.id, edge: best.d > 0.45 || next.d - best.d < 0.24 };
}
