import { CELLS, atlas } from './atlas.js';

// Preserve the prototype's heuristic: map the largest hand and use landmark
// 8 of that same hand as the pointer. This does not establish tool contact.
export function locateHand(hands, width, height) {
  let largest = hands[0],
    span = -1;
  for (const hand of hands) {
    const size = Math.hypot(hand[5].x - hand[17].x, hand[5].y - hand[17].y);
    if (size > span) {
      span = size;
      largest = hand;
    }
  }
  const points = largest.map((p) => ({ x: p.x * width, y: p.y * height }));
  return { map: atlas(points), tip: points[8] };
}

export function nearestCell(map, tip) {
  let nearest = null,
    distance = 1e9;
  for (const { id } of CELLS) {
    const point = map[id];
    const d = Math.hypot(point.x - tip.x, point.y - tip.y);
    if (d < distance) {
      distance = d;
      nearest = id;
    }
  }
  return distance < map.fw * 0.8 ? nearest : null;
}

export const DWELL_MS = 2000;

export function updateHold(state, cell, now) {
  if (cell && cell !== state.hold) {
    state.hold = cell;
    state.t0 = now;
    state.fired = null;
  } else if (cell && state.fired !== cell && now - state.t0 >= DWELL_MS) {
    state.fired = cell;
    return true;
  }
  return false;
}
