import { CELLS, SCHEMATIC } from '../atlas.js';
import { localMap } from '../registration.js';
import { color, symbols, responses, label } from '../ui.js';
import { RESPONSES } from '../schema.js';

// Reference palmar silhouette in the 300-unit landmark coordinate system.
const outline =
  'M114 340 Q116 309 100 291 Q76 272 63 246 L28 196 C20 176 44 162 59 181 L84 213 Q94 227 95 209 L85 103 C81 78 114 73 119 99 L129 171 Q131 181 134 169 L137 74 C138 45 172 46 171 74 L169 167 Q170 180 174 168 L183 89 C186 65 219 67 217 94 L207 186 Q207 201 214 189 L234 127 C242 106 272 113 264 140 L240 221 Q235 274 200 309 L197 340';
const creases =
  'M91 130l23 -3M96 160l23 -3M141 104h24M141 138h23M185 114l24 3M180 147l23 3M235 151l19 7M227 176l16 6M45 222l23 -14M92 230Q153 246 137 301M117 215Q175 202 220 233M136 231Q192 223 206 252M119 319Q154 311 192 320';
export function handSVG(cells = {}, changes, selected, side = 'L', interactive = false) {
  const map = localMap(SCHEMATIC);
  const flip = side === 'R';
  const dots = CELLS.map(({ id, label: en }) => {
    const p = map[id],
      value = cells[id]?.response;
    const text = label(id) + ' · ' + en + (value ? ' · ' + responses[value] : '');
    const role = interactive ? 'role="button" tabindex="0"' : 'role="img"';
    return `<g data-cell="${id}" ${role} aria-label="${text}" transform="translate(${flip ? 300 - p.x : p.x} ${p.y})">
 <title>${text}</title>
 ${selected === id ? '<circle r="11" fill="none" stroke="#11529d" stroke-width="2"/>' : ''}
 <circle r="7" fill="${color[value] || '#fff'}" stroke="${value ? '#fff' : '#789ba6'}" stroke-width="1.3"/>
 <text y="3.6" text-anchor="middle" fill="${value ? '#fff' : '#567987'}" font-size="11" font-family="Arial" font-weight="bold">${symbols[value] || '·'}</text></g>`;
  }).join('');
  return `<svg class="hand" viewBox="8 37 284 315" aria-label="أطلس راحة اليد" dir="ltr">
 <g transform="${flip ? 'translate(300 0) scale(-1 1)' : ''}">
 <path d="${outline}" fill="#def0ef" stroke="#6c99a0" stroke-width="1.6" stroke-linejoin="round"/>
 <path d="M114 337Q129 300 106 275L48 201M195 338Q193 301 211 272L231 214" fill="none" stroke="#c8e6e4" stroke-width="9"/>
 <path d="${creases}" stroke="#9bbfc1" fill="none" stroke-linecap="round" stroke-width="1.3"/>
 </g>${dots}</svg>`;
}
export function legend(mode) {
  return (
    '<div class="legend">' +
    RESPONSES[mode]
      .map(
        (r) =>
          `<span class="value"><i style="background:${color[r]}">${symbols[r]}</i>${responses[r]}</span>`,
      )
      .join('') +
    '</div>'
  );
}
