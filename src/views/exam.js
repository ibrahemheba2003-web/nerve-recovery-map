import { CELLS, CELL_BY_ID } from '../atlas.js';
import { RESPONSES } from '../schema.js';
import {
  label,
  nerve,
  flags,
  responses,
  esc,
  handName,
  protocolName,
  options,
  reading,
  refs,
  symbols,
} from '../ui.js';
import { handSVG } from './hand.js';

export function examView(e, patient) {
  return `<div class="heading examhead"><div><div class="eyebrow">${patient.code} · ${e.date} · GUIDED EXAM</div><h1>فحص اليد ${handName(e.hand)}</h1>${protocolName(e.protocol)}</div>
 <div class="actions"><button id="cancel">إلغاء</button><button class="primary" id="finish">حفظ الزيارة</button></div></div>
 <div class="workspace guided"><section class="card" id="atlas">
 <div class="bar"><div><div class="eyebrow">${e.hand} · PALMAR</div><h2>خريطة الكف</h2></div>
 <button id="rotate" aria-label="تدوير الخريطة 90 درجة مع عقارب الساعة">↻ تدوير الخريطة</button></div>
 <div id="diagram"></div>
 <div class="bar"><button id="cam">تشغيل الكاميرا</button><button hidden id="stop">إيقاف الكاميرا</button>
 <span class="muted" id="cst" role="status">اختيار يدوي · الكاميرا اختيارية</span></div>
 <div id="live" hidden><div class="feed"><video id="vid" muted playsinline></video><canvas id="cv"></canvas></div>
 <progress max="1" value="0" id="meter"></progress>
 <div class="bar"><button id="lock" disabled>تثبيت اليد / إعادة التثبيت</button>
 <label class="mirror"><input type="checkbox" id="mirror">البث معكوس كمرآة</label></div>
 <p>أظهر باطن اليد المختارة وحده مع مدّ الأصابع. يمكنك تدوير الكف في مستوى الصورة. فعّل خيار المرآة فقط إذا كان البث نفسه معكوسًا.</p>
 <p>للاقتراح الآلي ثبّت سبابة الفاحص ثانيتين. المؤشر تقريبي، ولا يثبت التلامس أو الضغط أو هوية اليد. لا تُحفظ الصور. أوقف الكاميرا لإظهار الخريطة.</p></div>
 </section>
 <div><section class="card" id="entry" tabindex="-1" aria-live="polite"></section>
 <section class="card" id="points"></section></div>
 </div>`;
}

function instruction(id, p) {
  const location = id.includes('_pad_')
    ? 'حدّد نصف اللبّ ' + (id.endsWith('_r') ? 'الكعبري' : 'الزندي') + ' الموضّح على الخريطة.'
    : id === 'thenar' || id === 'hypo'
      ? 'حدّد البارزة عند قاعدة ' + (id === 'thenar' ? 'الإبهام' : 'الخنصر') + '.'
      : id.startsWith('palm')
        ? 'حدّد الجزء المبيّن من الراحة باتجاه ' + (id === 'palm_r' ? 'الإبهام' : 'الخنصر') + '.'
        : 'حدّد سطح السلامية المبيّنة من جهة راحة اليد.';
  const prompt =
    p.mode === 'swm'
      ? `سجّل هل شُعر بالخيط <bdi>${esc(p.mark)} · ${esc(p.grams)} g</bdi> في المحاكاة.`
      : `سجّل وصف الإحساس مع ${p.stimulus === 'cotton' ? 'القطن' : 'اللمس الخفيف'} مقارنةً بمرجع ${refs[p.ref]}.`;
  return `<p class="instruction">${location} ${prompt}</p>`;
}
function describeSite(id, e) {
  const cell = CELL_BY_ID[id];
  return `<div class="site-title" data-focus="${id}"><div><h2>${label(id)}</h2><small dir="ltr">${cell.label}</small></div>
  <div class="territory"><strong>${nerve[cell.t]}</strong><small>نطاق تقريبي · قد يتداخل</small></div></div>
  ${instruction(id, e.protocol)}`;
}
function sequence(e, selected) {
  const done = e.plan.filter((id) => e.cells[id]).length;
  return `<div class="bar"><strong>المواضع المقترحة</strong><button id="backMap" class="link">↑ الخريطة</button><span class="muted" id="progress">وُثّق ${done} من ${e.plan.length}</span></div>
  <div class="steps" aria-label="مسار الفحص الموجّه">${e.plan
    .map((id, i) => {
      const title = `${i + 1} · ${label(id)} · ${CELL_BY_ID[id].label}${e.cells[id] ? ' · ' + responses[e.cells[id].response] : ''}`;
      return `<button data-site="${id}" title="${title}" aria-label="${title}" ${selected === id ? 'aria-current="step"' : ''} class="${e.cells[id] ? 'done' : ''}" ${e.active || e.proposal ? 'disabled' : ''}>${i + 1}</button>`;
    })
    .join('')}</div>`;
}
function choices(e, id) {
  const en = {
    absent: 'Not felt',
    reduced: 'Reduced',
    similar: 'Similar',
    detected: 'Detected',
    untested: 'Not tested',
  };
  const modifying = !!e.cells[id];
  return `${describeSite(id, e)}
  <fieldset><legend>ملاحظات قبل التسجيل · اختياري</legend><div class="checks">${Object.entries(
    flags,
  )
    .map(
      ([key, text]) =>
        `<label><input type="checkbox" value="${key}" ${e.active?.flags.includes(key) ? 'checked' : ''}>${text}</label>`,
    )
    .join('')}</div></fieldset>
  <strong>${modifying ? 'تعديل الاستجابة' : e.active ? 'سجّل الاستجابة' : 'أكّد الموضع باختيار الاستجابة'}</strong>
  <div class="choices">${RESPONSES[e.protocol.mode].map((r) => `<button data-response="${r}" ${e.cells[id]?.response === r ? 'aria-pressed="true"' : ''}><b aria-hidden="true">${symbols[r]}</b><span>${responses[r]}<small dir="ltr">${en[r]}</small></span></button>`).join('')}</div>
  ${e.active ? '<button class="link" id="dismiss">إلغاء</button>' : `<div class="bar"><small>ينتقل تلقائيًا بعد التسجيل</small><button id="skip" class="link">تخطَّ دون تسجيل ←</button></div>`}`;
}

function editor(e) {
  const q = e.proposal,
    id = e.active?.id || q?.id || e.focusId;
  const regions = Object.fromEntries(
    CELLS.filter((c) => !e.cells[c.id]).map((c) => [c.id, label(c.id)]),
  );
  const top = sequence(e, id);
  if (q)
    return `${top}<div class="eyebrow">CAMERA · 2 s</div><div id="proposed">${describeSite(q.id, e)}</div>
  <p>اقتراح بعد ثانيتين من الثبات. ${q.edge ? 'قرب حدود المنطقة، راجع الموضع.' : ''}</p>
  <label>راجع المنطقة أو صحّحها<select id="correct">${options(regions, q.id)}</select></label>
  <div class="actions"><button class="primary" id="confirm">أؤكد التلامس والموضع</button><button id="dismiss">رفض</button></div>`;
  return (
    top +
    (id
      ? choices(e, id)
      : `<h2>اكتمل توثيق المسار</h2><p>احفظ الزيارة أو اختر موضعًا للمراجعة أو الإضافة.</p><button id="saveDone" class="primary">حفظ الزيارة</button>`)
  );
}

export function renderDiagram(e) {
  const selected = e.active?.id || e.proposal?.id || e.focusId;
  document.getElementById('diagram').innerHTML =
    `<div class="gridmap">${handSVG(e.cells, e.plan, selected, e.hand, true, e.rotation)}
  <span class="orientation">${e.rotation}°</span></div>
  <div class="map-key"><span><i>1</i>مقترح</span><span><i>●</i>الموضع الحالي</span><span><i>·</i>إضافي</span></div>
  <label class="all-sites">اختيار مباشر من الأطلس<select id="manual" ${e.active || e.proposal ? 'disabled' : ''}>
  <option value="">اختر من 23 موضعًا…</option>${options(Object.fromEntries(CELLS.map((c) => [c.id, label(c.id) + (e.cells[c.id] ? ' · موثّق' : '')])))}</select></label>`;
}
export function renderCorrection(e, id) {
  document.getElementById('proposed').innerHTML = describeSite(id, e);
}
export function renderSide(e) {
  const el = (id) => document.getElementById(id);
  if (!el('entry')) return;
  renderDiagram(e);
  el('entry').innerHTML = editor(e);
  const entries = Object.entries(e.cells);
  el('points').innerHTML =
    `<div class="bar"><h2>السجل الفعلي</h2><span class="tag">${entries.length}</span></div>
 ${entries.map(([id, r]) => `<div class="point"><strong>${label(id)}</strong><div>${reading(r)}</div><button data-edit="${id}">تعديل</button><button class="danger" data-remove="${id}">حذف</button></div>`).join('') || '<p class="muted">السجل فارغ حتى تختار استجابة أو توثّق «لم يُفحص».</p>'}`;
}
