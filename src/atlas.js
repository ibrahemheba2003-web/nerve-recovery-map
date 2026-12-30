import { cap } from './ui.js';
/* Atlas: 23 palmar cells, placed from the 21 hand landmarks */
const segments = {
  pad_r: 'pad, radial half',
  pad_u: 'pad, ulnar half',
  mid: 'middle phalanx',
  prox: 'proximal phalanx',
};
const fingerBases = { index: 5, middle: 9, ring: 13, little: 17 };

function territory(finger, segment) {
  if (finger === 'little') return 'ulnar';
  if (finger !== 'ring') return 'median';
  if (segment === 'pad_u') return 'ulnar';
  if (segment === 'pad_r') return 'median';
  return 'mixed';
}

// Cell IDs are part of the backup format. t = territory, z = zone.
const CELLS = [];
for (const finger of Object.keys(fingerBases)) {
  for (const [segment, label] of Object.entries(segments)) {
    const autonomous = segment.startsWith('pad') && ['index', 'little'].includes(finger);
    CELLS.push({
      id: finger + '_' + segment,
      label: cap(finger) + ' ' + label,
      t: territory(finger, segment),
      z: autonomous ? 'autonomous' : 'overlap',
    });
  }
}
CELLS.push(
  { id: 'thumb_pad_r', label: 'Thumb pad, radial half', t: 'median', z: 'overlap' },
  { id: 'thumb_pad_u', label: 'Thumb pad, ulnar half', t: 'median', z: 'overlap' },
  { id: 'thumb_mid', label: 'Thumb proximal phalanx', t: 'median', z: 'overlap' },
  { id: 'thenar', label: 'Thenar eminence (level-dependent)', t: 'median', z: 'overlap' },
  { id: 'hypo', label: 'Hypothenar eminence (level-dependent)', t: 'ulnar', z: 'overlap' },
  { id: 'palm_r', label: 'Palm, radial part', t: 'median', z: 'overlap' },
  { id: 'palm_u', label: 'Palm, ulnar part', t: 'ulnar', z: 'overlap' },
);
const CELL_BY_ID = Object.fromEntries(CELLS.map((c) => [c.id, c]));
const CORE = {
    median: [
      'thumb_pad_r',
      'thumb_pad_u',
      'index_pad_r',
      'index_pad_u',
      'middle_pad_r',
      'middle_pad_u',
      'ring_pad_r',
      'index_mid',
      'middle_mid',
      'palm_r',
    ],
    ulnar: ['little_pad_r', 'little_pad_u', 'ring_pad_u', 'little_mid', 'little_prox', 'palm_u'],
  },
  EXTRA = { median: ['thenar'], ulnar: ['hypo'] };
const SCHEMATIC = [
  [150, 325],
  [105, 288],
  [78, 252],
  [58, 218],
  [44, 190],
  [112, 205],
  [107, 158],
  [104, 126],
  [102, 100],
  [150, 195],
  [152, 138],
  [153, 104],
  [154, 74],
  [188, 200],
  [195, 148],
  [198, 116],
  [200, 90],
  [222, 220],
  [236, 180],
  [243, 155],
  [249, 132],
].map((p) => ({ x: p[0], y: p[1] }));
export function atlas(landmarks) {
  const point = (i) => landmarks[i],
    interpolate = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }),
    average = (...a) => ({
      x: a.reduce((s, p) => s + p.x, 0) / a.length,
      y: a.reduce((s, p) => s + p.y, 0) / a.length,
    });
  const palmWidth = Math.hypot(point(5).x - point(17).x, point(5).y - point(17).y) || 1,
    fw = palmWidth / 4.3,
    dx = (point(5).x - point(17).x) / palmWidth,
    dy = (point(5).y - point(17).y) / palmWidth,
    offset = (p, k) => ({ x: p.x + dx * fw * k, y: p.y + dy * fw * k }),
    map = {};
  for (const [finger, base] of Object.entries(fingerBases)) {
    const pad = interpolate(point(base + 2), point(base + 3), 0.6);
    map[finger + '_pad_r'] = offset(pad, 0.3);
    map[finger + '_pad_u'] = offset(pad, -0.3);
    map[finger + '_mid'] = interpolate(point(base + 1), point(base + 2), 0.5);
    map[finger + '_prox'] = interpolate(point(base), point(base + 1), 0.5);
  }
  const thumbPad = interpolate(point(3), point(4), 0.6);
  map.thumb_pad_r = offset(thumbPad, 0.3);
  map.thumb_pad_u = offset(thumbPad, -0.3);
  map.thumb_mid = interpolate(point(2), point(3), 0.5);
  map.thenar = average(point(1), point(2), point(5), point(0));
  map.hypo = interpolate(point(0), point(17), 0.5);
  map.palm_r = average(point(5), point(9), point(0));
  map.palm_u = average(point(13), point(17), point(0));
  map.fw = fw;
  return map;
}
export { CELLS, CELL_BY_ID, CORE, EXTRA, SCHEMATIC };
