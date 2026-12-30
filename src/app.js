import { $, toast, today, fileWarning } from './ui.js';
import { loadPatients, savePatients, mergeBackup, uid } from './records.js';
import { documentFor, validCode, MAX_BYTES } from './schema.js';
import { demo } from './demo.js';
import { createExam, selectSite, respond, nextOpen, confirmSite, finishReview } from './exam.js';
import { createCamera } from './camera.js';
import { listView, newView, setupView, rowsHTML } from './views/clinic.js';
import { patientView } from './views/report.js';
import { examView, renderSide, renderDiagram, renderCorrection } from './views/exam.js';
import { safetyView } from './views/home.js';

let patients,
  lockedStorage = false;
try {
  patients = loadPatients(demo);
} catch {
  patients = demo();
  lockedStorage = true;
}
let current = patients[0],
  view = current ? 'report' : 'list',
  visitId,
  compareId,
  exam,
  query = '';
const refresh = () => {
  if (exam) renderSide(exam);
};
const camera = createCamera(() => exam, refresh);
function persist() {
  try {
    if (lockedStorage) throw Error();
    savePatients(patients);
  } catch {
    lockedStorage = true;
    toast('تعذّر الحفظ المحلي. التغييرات في الذاكرة فقط. صدّر نسخة تجريبية.');
  }
}
function render() {
  const pages = {
    report: () => patientView(current, visitId, compareId),
    list: () => listView(patients, query),
    new: () => newView(patients),
    setup: () => setupView(current),
    exam: () => examView(exam, current),
    safety: safetyView,
  };
  $('#app').innerHTML =
    (lockedStorage
      ? '<p class="warning">التخزين غير متاح أو تغيّر في نافذة أخرى. جلسة مؤقتة دون الكتابة فوق البيانات.</p>'
      : '') + pages[view]();
  document
    .querySelectorAll('nav button')
    .forEach((b) => b.classList.toggle('selected', b.dataset.go === view));
  if (view === 'exam') refresh();
}
function go(name) {
  camera.stop();
  if (
    exam &&
    name !== 'exam' &&
    (exam.active || Object.keys(exam.cells).length) &&
    !confirm('ترك الزيارة دون حفظ؟')
  )
    return;
  if (name !== 'exam') exam = null;
  view = name === 'report' && !current ? 'list' : name;
  render();
  $('#app').focus();
  scrollTo(0, 0);
}
function openPatient(p, id) {
  current = p;
  visitId = id;
  compareId = null;
  go('report');
}
function merge(text) {
  try {
    const next = mergeBackup(patients, text);
    if (next.length === patients.length) return toast('هذه الملفات موجودة بالفعل.');
    patients = next;
    current = patients.find((p) => p.id === current?.id) || patients[0];
    query = '';
    persist();
    render();
    if (!lockedStorage) toast('أضيفت الملفات التجريبية.');
  } catch (e) {
    toast(
      e.message === 'version'
        ? 'إصدار غير مدعوم. لم تتغير الملفات.'
        : e.message === 'collision'
          ? 'تعارض في الرمز أو الملف. لم يتم الاستيراد.'
          : 'نسخة غير صالحة. لم يتم الاستيراد.',
    );
  }
}
function backup() {
  if (!confirm(fileWarning)) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(documentFor(patients))], { type: 'application/json' }),
  );
  a.download = 'nerve-map-demo-v3.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function focusEntry() {
  const entry = $('#entry');
  entry.focus({ preventScroll: true });
  if (matchMedia('(max-width: 950px)').matches || entry.getBoundingClientRect().top < 0)
    entry.scrollIntoView({ block: 'start' });
}
function choose(id) {
  if (!id) return;
  if (!selectSite(exam, id)) return toast('أكمل الموضع الحالي أو ألغِه أولًا.');
  refresh();
  focusEntry();
}
function finish() {
  const visit = finishReview(current, exam);
  if (!visit) return toast('أكمل الاستجابة أو ألغِ الاقتراح، وسجّل موضعًا واحدًا على الأقل.');
  camera.stop();
  exam = null;
  persist();
  openPatient(current, visit.id);
}

document.addEventListener('submit', (event) => {
  event.preventDefault();
  const val = (id) => document.getElementById(id).value;
  if (event.target.id === 'newFile') {
    const code = val('code');
    if (!validCode(code) || patients.some((p) => p.code === code))
      return toast('رمز غير صالح أو مستخدم.');
    if (patients.length >= 150) return toast('بلغت حد ملفات العرض.');
    const patient = {
      id: uid(),
      code,
      nerve: val('nerve'),
      level: val('level'),
      repair: val('repair'),
      next: val('next'),
      reviews: [],
    };
    patients.push(patient);
    query = '';
    persist();
    openPatient(patient);
  }
  if (event.target.id === 'setup') {
    if (current.reviews.length >= 150) return toast('بلغت حد زيارات العرض.');
    const mode = val('mode'),
      swm = mode === 'swm';
    exam = createExam(current, {
      date: val('date') || today(),
      hand: val('hand'),
      protocol: {
        mode,
        stimulus: swm ? 'monofilament' : val('stimulus'),
        mark: swm ? val('mark') : null,
        grams: swm ? Number(val('grams')) : null,
        version: 'palmar-1',
        ref: val('ref'),
      },
    });
    go('exam');
  }
});
document.addEventListener('click', (event) => {
  const t = event.target.closest('button,[data-cell]');
  if (!t) return;
  const d = t.dataset;
  if (d.go) return go(d.go);
  if (d.open) return openPatient(patients.find((p) => p.id === d.open));
  if (d.delete && confirm('حذف الملف وجميع زياراته من هذا المتصفح؟')) {
    patients = patients.filter((p) => p.id !== d.delete);
    if (current?.id === d.delete) current = patients[0];
    persist();
    render();
    return;
  }
  switch (t.id) {
    case 'print':
      if (confirm(fileWarning)) window.print();
      return;
    case 'seed':
      return merge(JSON.stringify(documentFor(demo())));
    case 'exp':
      return backup();
    case 'import':
      if (confirm(fileWarning)) $('#imp').click();
      return;
    case 'cancel':
      return go('report');
    case 'backMap':
      $('#atlas').scrollIntoView();
      return ($('#diagram').hidden ? $('#stop') : $('#rotate')).focus({ preventScroll: true });
    case 'saveDone':
    case 'finish':
      return finish();
    case 'cam':
      if (exam.proposal || exam.active) return toast('أكمل الموضع الحالي أولاً.');
      if (
        confirm(
          'للمحاكاة فقط. يُحمّل النموذج من jsDelivr وGoogle. يعمل الفيديو محليًا دون حفظ. لا تستخدم يد مريض حقيقي. متابعة؟',
        )
      )
        camera.start();
      return;
    case 'lock':
      return camera.lock();
    case 'stop':
      return camera.stop();
  }
  if (!exam) return;
  if (d.cell || d.site || d.edit) return choose(d.cell || d.site || d.edit);
  if (t.id === 'rotate') {
    exam.rotation = (exam.rotation + 90) % 360;
    return renderDiagram(exam);
  }
  if (t.id === 'skip') {
    const next = nextOpen(exam, exam.focusId);
    if (next === exam.focusId) return toast('هذا آخر موضع متبقٍ. يمكنك حفظ الزيارة دونه.');
    exam.focusId = next;
    refresh();
    return focusEntry();
  }
  if (t.id === 'dismiss') {
    exam.active = null;
    exam.proposal = null;
  } else if (t.id === 'confirm') {
    if (!confirmSite(exam, $('#correct').value)) return;
  } else if (d.response) {
    const flags = Array.from(document.querySelectorAll('#entry input:checked'), (el) => el.value);
    if (!respond(exam, d.response, flags)) return;
  } else if (d.remove) {
    if (exam.active || exam.proposal) return toast('أكمل الموضع الحالي أولاً.');
    delete exam.cells[d.remove];
    exam.focusId = d.remove;
  } else return;
  refresh();
  if (t.id === 'confirm') $('#entry input')?.focus();
  else focusEntry();
});
document.addEventListener('input', (event) => {
  if (event.target.id === 'q') {
    query = event.target.value;
    $('#rows').innerHTML = rowsHTML(patients, query);
  }
});
document.addEventListener('change', async (event) => {
  const t = event.target;
  if (t.id === 'mode') {
    $('#swm').hidden = $('#swm').disabled = t.value !== 'swm';
    $('#quick').hidden = t.value === 'swm';
  }
  if (t.id === 'mirror') camera.mirror();
  if (t.id === 'correct') renderCorrection(exam, t.value);
  if (t.id === 'manual') choose(t.value);
  if (t.id === 'current') {
    visitId = t.value;
    compareId = null;
    render();
  }
  if (t.id === 'prior') {
    compareId = t.value;
    render();
  }
  if (t.id === 'imp' && t.files[0]) {
    const file = t.files[0];
    t.value = '';
    if (file.size > MAX_BYTES) return toast('الملف كبير جدًا.');
    try {
      const text = await file.text();
      if (t.isConnected) merge(text);
    } catch {
      toast('تعذّرت قراءة النسخة.');
    }
  }
});
document.addEventListener('keydown', (event) => {
  if (exam && event.target.dataset?.cell && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    choose(event.target.dataset.cell);
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) camera.stop();
});
window.addEventListener('pagehide', () => camera.stop());
render();
