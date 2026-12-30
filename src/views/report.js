import { reviewHistory } from '../records.js';
import { compareVisits } from '../comparison.js';
import { label, nerve, repair, levels, handName, protocolName, reading, options } from '../ui.js';
import { handSVG, legend } from './hand.js';

const statusText = {
  missing: 'غير مشترك',
  uncertain: 'غير مؤكد',
  location: 'تباعد الموضع',
  untested: 'غير مفحوص',
  protocol: 'غير متوافق',
  same: 'متطابق',
  different: 'مختلف',
  single: '—',
};
function visitName(v, p) {
  return `${v.date} · ${handName(v.hand)} · #${p.reviews.indexOf(v) + 1}`;
}
function mapCard(v, title) {
  return `<section class="card mapcard">
 <div class="bar"><div><h2>${title}</h2><small>راحة اليد ${handName(v.hand)} · Palmar</small></div><bdi class="tag">${v.date}</bdi></div>
 <div class="gridmap">${handSVG(v.cells, null, null, v.hand)}<span class="orientation">${v.hand} · PALMAR</span></div>
 ${legend(v.protocol.mode)}
 <p class="muted">أطلس مرجعي تقريبي · الألوان رموز عرض وليست مقياسًا معتمدًا</p>
 </section>`;
}
function siteTable(comparison, previous) {
  const { rows, matched, stats } = comparison;
  return `<section class="card results"><div class="bar"><h2>${previous ? 'مقارنة المواضع' : 'المواضع المسجّلة'}</h2>
 <span class="tag">${previous ? matched + ' من ' + rows.length + ' قابلة للمقارنة' : rows.length + ' مواضع'}</span></div>
 ${previous && !comparison.compatible ? '<p class="warning">البروتوكول أو المحفّز أو المرجع مختلف. لا توجد مقارنة متوافقة.</p>' : ''}
 <div class="scroll"><table><thead><tr><th>المنطقة</th>${previous ? '<th>السابقة</th>' : ''}<th>الحالية</th>${previous ? '<th>المطابقة</th>' : ''}</tr></thead>
 <tbody>${rows
   .map(
     ({
       cell,
       now,
       then,
       status,
     }) => `<tr><td><strong>${label(cell.id)}</strong><small dir="ltr">${cell.label}</small></td>
 ${previous ? '<td>' + reading(then) + '</td>' : ''}<td>${reading(now)}</td>
 ${previous ? `<td><span class="badge ${status}">${statusText[status]}</span></td>` : ''}</tr>`,
   )
   .join('')}</tbody></table></div>
 ${
   previous && matched
     ? `<details><summary>عدم الإحساس في المواضع المتطابقة فقط</summary>${Object.entries(stats)
         .filter(([, s]) => s.n)
         .map(
           ([t, s]) =>
             `<p>${nerve[t]} · السابقة ${s.previous} من ${s.n}، الحالية ${s.current} من ${s.n}</p>`,
         )
         .join('')}</details>`
     : ''
 }
 <p class="muted">تُستبعد المواضع الناقصة وغير المؤكدة والمتباعدة والبروتوكولات المختلفة. الاختلاف وصف للإجابات فقط، ولا يثبت تحسنًا أو تراجعًا سريريًا.</p></section>`;
}
export function patientView(p, visitId, compareId) {
  const { sorted, last, same, previous } = reviewHistory(p.reviews, visitId);
  const earlier = same.slice(0, -1);
  const prior = earlier.find((v) => v.id === compareId) || previous;
  const selectVisits = (items) =>
    Object.fromEntries(
      items
        .slice()
        .reverse()
        .map((v) => [v.id, visitName(v, p)]),
    );
  return `<div class="heading"><div><div class="eyebrow">SENSORY MAP</div><h1>خريطة الإحساس</h1></div>
 <div class="actions noprint"><button data-go="list">تغيير الملف</button>${last ? '<button id="print">تصدير تقرير PDF</button>' : ''}<button class="primary" data-go="setup">＋ زيارة جديدة</button></div></div>
 <section class="card patient">
 <div class="person"><span class="avatar">${p.code.slice(-2)}</span><div><b dir="ltr">${p.code}</b><small>${repair[p.repair]} · ${levels[p.level]} · ${nerve[p.nerve]}</small></div></div>
 ${
   last
     ? `<label class="noprint">الزيارة الحالية<select id="current">${options(selectVisits(sorted), last.id)}</select></label>
 ${prior ? `<label class="noprint">المقارنة مع<select id="prior">${options(selectVisits(earlier), prior.id)}</select></label>` : ''}
 <div class="context"><small>المحفّز والمرجع</small>${protocolName(last.protocol)}</div>`
     : ''
 }</section>
 ${
   !last
     ? '<section class="card empty"><h2>لم تُسجّل زيارة بعد</h2><p>ابدأ زيارة جديدة لإنشاء أول خريطة لهذا الملف.</p></section>'
     : `
 <div class="workspace"><div>${mapCard(last, 'خريطة الزيارة')}
 ${prior ? `<details class="card"><summary>عرض الخريطة السابقة · <bdi>${prior.date}</bdi></summary><p>${protocolName(prior.protocol)}</p>${mapCard(prior, 'الزيارة السابقة')}</details>` : ''}</div>
 <div>${siteTable(compareVisits(last, prior), prior)}</div></div>
 <section class="card metadata"><h2>سجلّ الزيارة</h2>
 <p>الحالية · ${visitName(last, p)} · ${protocolName(last.protocol)} · ${last.source === 'fixture' ? 'مثال مدمج' : 'جلسة تجريبية'} · <bdi>${last.createdAt}</bdi></p>
 ${prior ? `<p>السابقة · ${visitName(prior, p)} · ${protocolName(prior.protocol)}</p>` : ''}
 <details><summary>المصدر والإحداثيات النسبية</summary>
 ${Object.entries(last.cells)
   .map(
     ([id, r]) =>
       `<p>${label(id)} · ${r.method === 'finger' ? 'سبابة الفاحص' : 'يدوي'} ${r.corrected ? '· صُحّح يدويًا' : ''} · <bdi>u ${r.position.x.toFixed(2)}, v ${r.position.y.toFixed(2)}</bdi> · <bdi>${r.recordedAt}</bdi></p>`,
   )
   .join('')}</details></section>`
 }`;
}
