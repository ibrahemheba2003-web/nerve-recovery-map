import { CELLS, CELL_BY_ID } from '../atlas.js';
import { RESPONSES } from '../schema.js';
import { label, nerve, flags, responses, handName, protocolName, options, reading } from '../ui.js';
import { handSVG } from './hand.js';
export function examView(e, patient) {
  return `<div class="heading"><div><div class="eyebrow">${patient.code} · ${e.date}</div><h1>فحص اليد ${handName(e.hand)}</h1>${protocolName(e.protocol)}</div>
 <div class="actions"><button id="cancel">إلغاء</button><button class="primary" id="finish">حفظ الزيارة</button></div></div>
 <div class="workspace"><section class="card">
 <div class="bar"><h2>تحديد الموضع</h2><button id="cam">تشغيل الكاميرا</button><button hidden id="stop">إيقاف الكاميرا</button></div>
 <p id="cst" role="status">اختر موضعًا يدويًا أو شغّل الكاميرا.</p>
 <div id="live" hidden><div class="feed"><video id="vid" muted playsinline></video><canvas id="cv"></canvas></div>
 <progress max="1" value="0" id="meter"></progress><button id="lock" disabled>تثبيت اليد / إعادة التثبيت</button>
 <p>ثبّت الكف المختارة وحدها أولًا. قرّب سبابة الفاحص وثبّتها ثانيتين. أوقف الكاميرا للعودة إلى الخريطة.</p></div>
 <div id="diagram"></div>
 <p class="muted">السبابة مؤشر تقريبي، لا تُتبع الأداة. لا يمكن إثبات التلامس أو الضغط أو هوية اليد. لا تُحفظ الصور.</p>
 </section>
 <div><section class="card" id="entry" aria-live="polite"></section><section class="card" id="points"></section></div>
 </div>`;
}
function describeSite(id) {
  const cell = CELL_BY_ID[id];
  return `<h2>${label(id)}</h2><small dir="ltr">${cell.label}</small><p>${nerve[cell.t]} · ${cell.z === 'autonomous' ? 'منطقة مرجعية مميزة' : 'تداخل محتمل'} · حدود تقديرية</p>`;
}
export function renderSide(e) {
  const el = (id) => document.getElementById(id);
  if (!el('entry')) return;
  const a = e.active,
    q = e.proposal;
  const regions = Object.fromEntries(
    CELLS.filter((c) => !e.cells[c.id]).map((c) => [c.id, label(c.id)]),
  );
  el('diagram').innerHTML =
    `<div class="gridmap">${handSVG(e.cells, null, a?.id || q?.id, e.hand, true)}</div>`;
  el('entry').innerHTML = a
    ? `<div class="eyebrow">RESPONSE</div>${describeSite(a.id)}
 <fieldset><legend>ملاحظات مستقلة · اختياري</legend><div class="checks">${Object.entries(flags)
   .map(
     ([key, text]) =>
       `<label><input type="checkbox" value="${key}" ${a.flags.includes(key) ? 'checked' : ''}>${text}</label>`,
   )
   .join('')}</div></fieldset>
 <h3>${e.protocol.mode === 'swm' ? 'هل شُعر بالخيط المحدد؟' : 'الوصف الذاتي مقارنة بالمرجع'}</h3>
 <div class="choices">${RESPONSES[e.protocol.mode].map((r) => `<button data-response="${r}">${responses[r]}</button>`).join('')}</div>
 <button class="link" id="dismiss">إلغاء التعديل</button>`
    : q
      ? `<div class="eyebrow">PROPOSAL</div>${describeSite(q.id)}
 <p>${q.method === 'finger' ? 'اقتراح بعد ثانيتين من الثبات' : 'اختيار من الأطلس'}. ${q.edge ? 'قرب حدود المنطقة؛ راجع الموضع.' : ''}</p>
 <label>راجع المنطقة أو صحّحها<select id="correct">${options(regions, q.id)}</select></label>
 <div class="actions"><button class="primary" id="confirm">${q.method === 'finger' ? 'أؤكد التلامس والموضع' : 'تأكيد الموضع اليدوي'}</button><button id="dismiss">رفض</button></div>`
      : `<h2>إضافة موضع</h2><p>اختر من الخريطة أو القائمة. لا يُضاف أي موضع قبل تأكيده.</p>
 <label>تحديد يدوي<select id="manual"><option value="">اختر المنطقة…</option>${options(regions)}</select></label>`;
  const entries = Object.entries(e.cells);
  el('points').innerHTML =
    `<div class="bar"><h2>مواضع الفحص</h2><span class="tag">${entries.length + (a && !e.cells[a.id] ? 1 : 0)}</span></div>
 ${a && !e.cells[a.id] ? `<p>${label(a.id)} · بانتظار الاستجابة</p>` : ''}
 ${entries.map(([id, r]) => `<div class="point"><strong>${label(id)}</strong><div>${reading(r)}</div><button data-edit="${id}">تعديل</button><button class="danger" data-remove="${id}">حذف</button></div>`).join('') || (!a ? '<p class="muted">لم تُسجّل مواضع بعد.</p>' : '')}`;
}
