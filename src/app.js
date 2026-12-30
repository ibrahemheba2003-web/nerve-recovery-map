import { $, toast, today } from './ui.js';
import { loadPatients, savePatients, mergeBackup, uid } from './records.js';
import { createExam, recordLevel, finishReview } from './exam.js';
import { createCamera } from './camera.js';
import { homeView } from './views/home.js';
import { listView, newView, rowsHTML } from './views/clinic.js';
import { patientView } from './views/report.js';
import { examView, renderSide } from './views/exam.js';

let patients = loadPatients();
let view = 'home',
  patientId = null,
  exam = null,
  query = '';
const selectedPatient = () => patients.find((p) => p.id == patientId);
const save = () => savePatients(patients, toast);
const camera = createCamera(
  () => exam,
  () => renderSide(exam),
);

const views = {
  home: homeView,
  list: () => listView(patients, query),
  new: newView,
  pat: () => (selectedPatient() ? patientView(selectedPatient()) : views.list()),
  exam: () => examView(exam, selectedPatient()),
};

function navigate(destination, id = patientId) {
  camera.stop();
  view = destination;
  patientId = id;
  render();
  scrollTo(0, 0);
}

function render() {
  document.querySelectorAll('nav [data-go]').forEach((button) => {
    const active = view === 'home' ? 'home' : 'list';
    button.classList.toggle('on', button.dataset.go === active);
  });
  $('#app').innerHTML = views[view]();
  if (view === 'exam') renderSide(exam);
}

function savePatient() {
  const code = $('#c').value.trim(),
    family = $('#ln').value.trim();
  if (!code || !family) {
    toast('Enter the patient ID and family name.');
    return;
  }
  const name = [$('#fn').value, $('#mn').value, family]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ');
  patients.push({
    id: uid(),
    code,
    name,
    hosp: $('#hosp').value.trim(),
    doc: $('#doc').value.trim(),
    by: $('#by').value,
    nerve: $('#n').value,
    level: $('#lv').value,
    injury: $('#in').value,
    repair: $('#rp').value,
    complaint: $('#cd').value,
    surgery: $('#sd').value,
    next: $('#nx').value,
    reviews: [],
  });
  save();
  navigate('list');
}

function deletePatient(button) {
  if (!button.dataset.c) {
    button.dataset.c = 1;
    button.textContent = 'Press again to delete';
    return;
  }
  patients = patients.filter((patient) => patient.id != patientId);
  save();
  navigate('list');
}

function startExam() {
  exam = createExam(selectedPatient(), {
    date: $('#rd').value || today(),
    hand: $('#rh').value,
    stim: $('#rs').value,
    ref: $('#rf').value,
  });
  view = 'exam';
  render();
}

function finish() {
  camera.stop();
  if (!finishReview(selectedPatient(), exam)) {
    toast('Record at least one cell first.');
    return;
  }
  save();
  exam = null;
  navigate('pat');
}

function exportBackup() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(patients)], { type: 'application/json' }),
  );
  link.download = 'nerve-recovery-map-backup.json';
  link.click();
}

function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      mergeBackup(patients, reader.result);
      save();
      render();
      toast('Backup imported.');
    } catch {
      toast('That file is not a valid backup.');
    }
  };
  reader.readAsText(file);
}

document.addEventListener('click', (event) => {
  const target = event.target;
  const go = target.closest('[data-go]');
  if (go) {
    if (go.dataset.go !== 'safety') return navigate(go.dataset.go);
    if (view !== 'home') {
      view = 'home';
      render();
    }
    $('#safety').scrollIntoView();
    return;
  }
  const open = target.closest('[data-open]');
  if (open) return navigate('pat', open.dataset.open);

  switch (target.id) {
    case 'savep':
      return savePatient();
    case 'startx':
      return startExam();
    case 'delp':
      return deletePatient(target);
    case 'prt':
      return print();
    case 'exp':
      return exportBackup();
    case 'cam':
      return camera.start();
    case 'xcancel':
      camera.stop();
      exam = null;
      return navigate('pat');
    case 'xfin':
      return finish();
  }

  const level = target.closest('[data-lv]');
  const flag = target.closest('[data-fl]');
  const planned = target.closest('[data-sel]');
  const cell = target.closest('[data-cell]');
  if (level) {
    if (!exam?.cur) return;
    recordLevel(exam, +level.dataset.lv);
  } else if (flag) {
    const key = flag.dataset.fl;
    exam.fl[key] = !exam.fl[key];
  } else if (planned) {
    exam.cur = planned.dataset.sel;
  } else if (cell && view === 'exam') {
    exam.cur = cell.dataset.cell;
  } else return;
  renderSide(exam);
});

document.addEventListener('input', (event) => {
  if (event.target.id !== 'q') return;
  query = event.target.value;
  const rows = $('#rows');
  if (rows) rows.innerHTML = rowsHTML(patients, query);
});

document.addEventListener('change', (event) => {
  if (event.target.id === 'imp' && event.target.files[0]) importBackup(event.target.files[0]);
});

document.addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.dataset?.fl) {
    event.preventDefault();
    event.target.click();
  }
});

render();
