import { cap, esc, today } from '../ui.js';
import { CELLS } from '../atlas.js';
import { reviewHistory } from '../records.js';
import { compareCell, changeMap, territoryStats } from '../comparison.js';
import { handSVG, LEVEL_NAMES, LEVEL_COLORS, CHANGE_COLORS } from './hand.js';

const percentage = (v) => (v == null ? 'n/a' : Math.round(v * 100) + '%'),
  pointDifference = (a, b) =>
    a == null || b == null
      ? 'n/a'
      : ((a - b) * 100 > 0 ? '+' : '') + Math.round((a - b) * 100) + ' pts';
/* Per-cell comparison table */
const labels = {
  nc: 'Not comparable',
  flag: 'Discordant, check',
  imp: 'Improved',
  wor: 'Worse',
  same: 'No change',
};
function cellTable(last, prev) {
  const rows = CELLS.filter((c) => last.cells[c.id] || prev.cells[c.id])
    .map((c) => {
      const x = last.cells[c.id],
        y = prev.cells[c.id];
      const result = compareCell(x, y);
      const res = labels[result],
        cls = result === 'flag' ? 'nc' : result;
      return (
        '<tr><td>' +
        esc(c.label) +
        '</td><td>' +
        (y ? LEVEL_NAMES[y.l] : '-') +
        '</td><td>' +
        (x ? LEVEL_NAMES[x.l] : '-') +
        '</td><td><span class="pill" style="color:' +
        CHANGE_COLORS[cls] +
        ';border-color:' +
        CHANGE_COLORS[cls] +
        '">' +
        res +
        '</span></td></tr>'
      );
    })
    .join('');
  return (
    '<div class="card"><h3>Cell by cell: ' +
    esc(prev.date) +
    ' to ' +
    esc(last.date) +
    '</h3><table><tr><th>Cell</th><th>Previous</th><th>Now</th><th>Change</th></tr>' +
    rows +
    '</table></div>'
  );
}
export function patientView(p) {
  const { sorted: reviews, last, previous: prev, baseline: base, same } = reviewHistory(p.reviews);
  let h =
    '<div class="wrap">' +
    '<div class="row noprint" style="margin:20px 0 4px">' +
    '<button data-go="list">Back</button>' +
    '<span style="flex:1"></span>' +
    '<button id="prt">Print report</button>' +
    '<button class="d" id="delp">Delete file</button></div>' +
    '<div class="card">' +
    '<h2 style="margin:0">' +
    esc(p.name || p.code) +
    '</h2><div class="muted">ID ' +
    esc(p.code) +
    ' &middot; ' +
    esc(p.hosp || '-') +
    ' &middot; reviewing doctor: ' +
    esc(p.doc || '-') +
    (p.complaint ? ' &middot; complaint date ' + esc(p.complaint) : '') +
    '</div><div class="muted">' +
    esc(cap(p.nerve)) +
    ' nerve, ' +
    esc(p.level) +
    ' &middot; ' +
    esc(p.injury) +
    ' &middot; ' +
    esc(p.repair) +
    ' &middot; surgery ' +
    esc(p.surgery || '-') +
    (p.by ? ' &middot; born ' + esc(p.by) : '') +
    ' &middot; next review ' +
    esc(p.next || '-') +
    '</div></div>';
  h +=
    '<div class="card noprint"><h3>New review</h3><div class="f"><div><label for="rd">Date</label><input id="rd" type="date" value="' +
    today() +
    '"></div><div>' +
    '<label for="rh">Hand</label>' +
    '<select id="rh">' +
    '<option value="R">Right</option>' +
    '<option value="L">Left</option></select></div><div>' +
    '<label for="rs">Instrument</label>' +
    '<select id="rs">' +
    '<option>Monofilament set (calibrated)</option>' +
    '<option>Single monofilament</option>' +
    '<option>Cotton wisp</option>' +
    '<option>Other</option></select></div><div>' +
    '<label for="rf">Reference site</label>' +
    '<select id="rf">' +
    '<option>Unaffected hand</option>' +
    '<option>Unaffected area (forearm)</option></select></div></div>' +
    '<div class="row" style="margin-top:12px">' +
    '<button class="p" id="startx">Start guided exam</button></div></div>';
  if (!last)
    return (
      h +
      '<div class="card"><p>No reviews yet. Start the first exam to create the baseline.</p></div></div>'
    );
  const stats = territoryStats(last, prev),
    baselineStats = base && base !== prev ? territoryStats(last, base) : null,
    changes = changeMap(last, prev);
  h +=
    '<div class="card"><h3>Review of ' +
    esc(last.date) +
    ', ' +
    (last.hand == 'R' ? 'right' : 'left') +
    ' hand</h3><div class="exam"><div>' +
    handSVG(last.cells, changes, null) +
    '<div class="leg" style="justify-content:center"><span><i style="background:#ff6b6b"></i>Not felt</span><span><i style="background:#ffb347"></i>Reduced</span><span><i style="background:#3ddc97"></i>Normal</span></div>' +
    (prev
      ? '<div class="leg" style="justify-content:center;margin-top:6px">' +
        '<span style="color:#3ddc97">green outline: improved</span>' +
        '<span style="color:#ff6b6b">red outline: worse</span><span>grey: same or not comparable</span></div>'
      : '') +
    '</div><div>';
  ['median', 'ulnar'].forEach((t) => {
    const totals = stats[t];
    if (!totals.ex) return;
    h +=
      '<h3>' +
      cap(t) +
      ' territory</h3><div class="bar">' +
      totals.n
        .map(
          (v, i) =>
            '<span style="width:' +
            (v / totals.ex) * 100 +
            '%;background:' +
            LEVEL_COLORS[i] +
            '"></span>',
        )
        .join('') +
      '</div><p class="muted">' +
      totals.ex +
      ' cells examined: ' +
      totals.n[0] +
      ' not felt, ' +
      totals.n[1] +
      ' reduced, ' +
      totals.n[2] +
      ' normal. Not-felt share ' +
      percentage(totals.nf) +
      '.' +
      (totals.auto
        ? ' Autonomous cells not felt: ' + totals.autoNF + ' of ' + totals.auto + '.'
        : '') +
      '</p>';
    if (prev)
      h +=
        '<p class="muted">Since ' +
        esc(prev.date) +
        ': <b>' +
        totals.imp +
        ' improved</b>, ' +
        totals.wor +
        ' worse, ' +
        totals.same +
        ' same; ' +
        totals.nc +
        ' not comparable' +
        (totals.flag ? ', ' + totals.flag + ' discordant' : '') +
        '. Not-felt share ' +
        pointDifference(totals.nf, totals.pnf) +
        '.</p>';
    if (baselineStats)
      h +=
        '<p class="muted">Since baseline (' +
        esc(base.date) +
        '): not-felt share ' +
        pointDifference(totals.nf, baselineStats[t].pnf) +
        '.</p>';
  });
  const w = [];
  if (prev && prev.stim != last.stim) w.push('different instrument');
  if (prev && prev.ref != last.ref) w.push('different reference site');
  h +=
    (w.length ? '<p style="color:#ffb347">Comparison warning: ' + w.join(', ') + '.</p>' : '') +
    '<p class="muted">Showing change, not a grade. Interpretation and decisions stay with the clinician.</p></div></div></div>';
  if (prev) h += cellTable(last, prev);
  if (same.length > 1) h += trendChart(same);
  h +=
    '<div class="card">' +
    '<h3>All reviews</h3><table><tr><th>Date</th><th>Hand</th><th>Instrument</th><th>Reference</th><th>Cells</th></tr>' +
    reviews
      .map(
        (r) =>
          '<tr><td>' +
          esc(r.date) +
          '</td><td>' +
          r.hand +
          '</td><td>' +
          esc(r.stim) +
          '</td><td>' +
          esc(r.ref) +
          '</td><td>' +
          Object.keys(r.cells).length +
          '</td></tr>',
      )
      .join('') +
    '</table></div></div>';
  return h;
}
function trendChart(same) {
  const X = (i) => 30 + i * (280 / (same.length - 1)),
    Y = (v) => 110 - (v || 0) * 90,
    series = ['median', 'ulnar'].map((t) => same.map((r) => territoryStats(r, null)[t].nf));
  return (
    '<div class="card">' +
    '<h3>Not-felt share over time</h3>' +
    '<svg viewBox="0 0 340 140" style="width:100%;max-width:520px"><line x1="30" y1="110" x2="320" y2="110" stroke="#1d3350"/><line x1="30" y1="20" x2="30" y2="110" stroke="#1d3350"/><text x="4" y="24" font-size="10" fill="#8ea6bf">100%</text><text x="10" y="112" font-size="10" fill="#8ea6bf">0%</text>' +
    ['#4fe3f0', '#ffb347']
      .map(
        (c, k) =>
          '<polyline fill="none" stroke="' +
          c +
          '" stroke-width="2" points="' +
          series[k].map((v, i) => X(i) + ',' + Y(v)).join(' ') +
          '"/>' +
          series[k]
            .map((v, i) => '<circle cx="' + X(i) + '" cy="' + Y(v) + '" r="3" fill="' + c + '"/>')
            .join(''),
      )
      .join('') +
    '</svg>' +
    '<div class="leg"><span><i style="background:#4fe3f0"></i>Median</span><span><i style="background:#ffb347"></i>Ulnar</span><span>' +
    same.map((r) => esc(r.date)).join(' / ') +
    '</span></div></div>'
  );
}
