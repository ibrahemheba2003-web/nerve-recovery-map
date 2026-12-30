import { matchingPatients } from '../records.js';
import { esc, options, levels, repair, nerve, today, refs } from '../ui.js';
export function rowsHTML(patients, q) {
  return (
    matchingPatients(patients, q)
      .map(
        (p) => `<div class="file">
 <div><b dir="ltr">${p.code}</b><small>${nerve[p.nerve]} · ${levels[p.level]} · ${repair[p.repair]}</small></div>
 <span>${p.reviews.length} زيارات</span><span>الموعد القادم <bdi>${p.next || '—'}</bdi> ${p.next && p.next < today() ? '· فات الموعد' : ''}</span>
 <button data-open="${p.id}">فتح الملف</button><button class="danger" data-delete="${p.id}">حذف</button></div>`,
      )
      .join('') || '<p>لا توجد ملفات مطابقة.</p>'
  );
}
export function listView(patients, q) {
  return `<div class="heading"><h1>الملفات التجريبية</h1><button class="primary" data-go="new">＋ ملف جديد</button></div>
 <section class="card"><label>البحث بالرمز<input id="q" type="search" autocomplete="off" placeholder="DEMO-001" value="${esc(q)}"></label><div id="rows">${rowsHTML(patients, q)}</div></section>
 <section class="card"><h2>النسخ الاحتياطي</h2><p>بيانات مصطنعة فقط، دون تشفير. لا تُرسل الملفات إلى خادم. يُقبل إصدار العرض الثالث فقط، وتُرفض التعارضات دون استبدال أي ملف.</p>
 <div class="actions"><button id="exp">تصدير JSON</button><button id="import">استيراد JSON</button><input type="file" id="imp" accept=".json" hidden><button id="seed">إضافة أمثلة العرض</button></div></section>`;
}
export function newView(patients) {
  let number = 1;
  while (patients.some((p) => p.code === 'DEMO-' + String(number).padStart(3, '0'))) number++;
  return `<form id="newFile" class="card prose"><h1>ملف تجريبي جديد</h1>
 <p>استخدم رمز العرض فقط. لا تدخل رقم ملف طبي أو أي بيانات حقيقية.</p>
 <div class="fields">
 <label>رمز تجريبي<input required dir="ltr" id="code" pattern="DEMO-[0-9]{3,5}" maxlength="10" value="DEMO-${String(number).padStart(3, '0')}"></label>
 <label>العصب<select id="nerve">${options({ median: nerve.median, ulnar: nerve.ulnar })}</select></label>
 <label>المستوى<select id="level">${options(levels)}</select></label>
 <label>السياق<select id="repair">${options(repair)}</select></label>
 <label>الموعد القادم · اختياري<input id="next" type="date" min="2000-01-01" max="2099-12-31"></label></div>
 <button class="primary">حفظ الملف</button> <button type="button" data-go="list">إلغاء</button></form>`;
}

export function setupView(p) {
  return `<form id="setup" class="card prose">
 <div class="eyebrow">${p.code} · NEW VISIT</div><h1>زيارة جديدة</h1>
 <div class="fields">
 <label>تاريخ الزيارة<input id="date" type="date" required min="2000-01-01" max="2099-12-31" value="${today()}"></label>
 <label>راحة اليد<select id="hand">${options({ R: 'اليمنى · Right', L: 'اليسرى · Left' }, p.reviews.at(-1)?.hand)}</select></label>
 <label>طريقة التوثيق<select id="mode"><option value="quick">وصف ذاتي · Quick</option><option value="swm">خيط معاير · SWM</option></select></label>
 <label>المرجع<select id="ref">${options(refs)}</select></label>
 <label id="quick">المحفّز<select id="stimulus"><option value="cotton">قطن · Cotton</option><option value="touch">لمس خفيف · Light touch</option></select></label>
 </div>
 <fieldset id="swm" disabled hidden><legend>Semmes-Weinstein</legend>
 <p>انسخ القيم الاسمية للخيط المعاير في السيناريو التجريبي. لا تقيس الكاميرا القوة، ولا نحسب عتبة الإحساس.</p>
 <div class="fields"><label>رمز الخيط<input required id="mark" dir="ltr" pattern="[0-9][.][0-9]{2}" placeholder="0.00"></label>
 <label>القوة الاسمية (g)<input required id="grams" type="number" min="0.0001" max="1000" step="any" dir="ltr"></label></div></fieldset>
 <p class="note">يُطبّق البروتوكول على جميع مواضع الزيارة. لتغيير الخيط أو المحفّز، ابدأ زيارة منفصلة. اختر التاريخ واليد بدقة.</p>
 <button class="primary">بدء الفحص التجريبي</button> <button type="button" data-go="report">إلغاء</button>
 </form>`;
}
