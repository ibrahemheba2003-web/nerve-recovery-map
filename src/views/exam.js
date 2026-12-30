import { cap, esc, $ } from '../ui.js';
import { CELL_BY_ID } from '../atlas.js';
import { handSVG, LEVEL_NAMES, LEVEL_COLORS } from './hand.js';
export function examView(e, p) {
  return (
    '<div class="wrap"><div class="row" style="margin:18px 0 8px"><h2 style="margin:0;flex:1">Guided exam: ' +
    esc(p.code) +
    ', ' +
    (e.hand == 'R' ? 'right' : 'left') +
    ' hand</h2>' +
    '<button id="xcancel">Cancel</button>' +
    '<button class="p" id="xfin">Finish review</button></div>' +
    '<div class="exam">' +
    '<div class="card">' +
    '<div class="row" style="margin-bottom:8px">' +
    '<button class="p" id="cam">Start camera</button>' +
    '<span class="muted" id="cst">Diagram mode. Start the camera to locate points on the live hand.</span></div>' +
    '<div class="prog">' +
    '<span id="pg"></span></div>' +
    '<div class="stage" id="stage">' +
    '<video id="vid" playsinline muted></video>' +
    '<canvas id="cv" style="display:none"></canvas>' +
    '<div id="dg">' +
    handSVG(e.prev ? e.prev.cells : null, null, e.cur) +
    '</div></div>' +
    '<div class="muted" style="margin-top:6px">Hold the instrument with the index fingertip on a point for two seconds. The point and its area name appear; then choose the review colour. Tap any cell to select it. You always confirm.</div></div>' +
    '<div class="card" id="side"></div></div></div>'
  );
}
export function renderSide(e) {
  if (!e) return;
  const all = e.order.concat(e.extra),
    done = all.filter((i) => e.cells[i]).length,
    c = e.cur ? CELL_BY_ID[e.cur] : null;
  $('#side').innerHTML =
    (c
      ? '<h3>' +
        esc(c.label) +
        '</h3><div class="muted">' +
        cap(c.t) +
        ' territory &middot; ' +
        c.z +
        ' zone' +
        (e.prev && e.prev.cells[c.id]
          ? ' &middot; last time: ' + LEVEL_NAMES[e.prev.cells[c.id].l]
          : '') +
        '</div>'
      : '<h3>All planned cells recorded</h3><div class="muted">Finish the review, or select any cell to revise it.</div>') +
    '<div class="lv">' +
    '<button class="l0" data-lv="0">Not felt</button>' +
    '<button class="l1" data-lv="1">Felt, reduced vs reference</button>' +
    '<button class="l2" data-lv="2">Felt normal</button></div>' +
    '<div class="row">' +
    [
      ['u', 'Uncertain'],
      ['d', 'Discordant'],
      ['m', 'Misreferral'],
      ['p', 'Pain or hypersensitivity'],
    ]
      .map(
        ([k, l]) =>
          '<span class="chip' +
          (e.fl[k] ? ' on' : '') +
          '" data-fl="' +
          k +
          '" role="button" tabindex="0">' +
          l +
          '</span>',
      )
      .join('') +
    '</div>' +
    '<p class="muted">Repeat the stimulus once when unsure. If answers differ, record the lower level and flag it discordant.</p>' +
    '<div class="muted" style="margin:8px 0 4px">Progress: ' +
    done +
    ' of ' +
    all.length +
    ' cells</div><div class="cl">' +
    all
      .map(
        (i) =>
          '<div data-sel="' +
          i +
          '" class="' +
          (i == e.cur ? 'cur' : '') +
          '"><span class="dot" style="background:' +
          (e.cells[i] ? LEVEL_COLORS[e.cells[i].l] : '#2b4159') +
          '"></span>' +
          esc(CELL_BY_ID[i].label) +
          '</div>',
      )
      .join('') +
    '</div>';
  const pg = $('#pg');
  if (pg) pg.style.width = (all.length ? (done / all.length) * 100 : 0) + '%';
  if ($('#dg')) $('#dg').innerHTML = handSVG(e.cells, null, e.cur);
}
