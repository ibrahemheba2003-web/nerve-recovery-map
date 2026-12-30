import { cap, esc, today } from '../ui.js';
import { matchingPatients } from '../records.js';
export const listView = (patients, query) =>
  '<div class="wrap">' +
  '<div class="row" style="margin:22px 0 6px">' +
  '<h2 style="margin:0;flex:1">Patient files</h2>' +
  '<button class="p" data-go="new">New patient</button></div>' +
  '<div class="card">' +
  '<input id="q" type="search" placeholder="Search by patient name or ID" value="' +
  esc(query || '') +
  '" style="margin-bottom:12px"><div id="rows">' +
  rowsHTML(patients, query) +
  '</div></div>' +
  '<div class="card noprint">' +
  '<h3>Backup</h3>' +
  '<p class="muted">Export saves all files to this device. Import merges a backup file.</p>' +
  '<div class="row">' +
  '<button id="exp">Export backup</button>' +
  '<label class="chip">Import backup' +
  '<input id="imp" type="file" accept=".json" style="display:none"></label></div></div></div>';
export function rowsHTML(patients, query) {
  const L = matchingPatients(patients, query);
  if (!L.length)
    return '<p>' + (patients.length ? 'No match.' : 'No patients yet. Create one,.') + '</p>';
  return (
    '<table><tr><th>Patient</th><th>ID</th><th>Hospital</th><th>Injury</th><th>Reviews</th><th>Next review</th><th></th></tr>' +
    L.map((p) => {
      const n = p.next,
        b =
          n && n < today()
            ? '<span class="pill late">overdue</span>'
            : n == today()
              ? '<span class="pill now">today</span>'
              : '';
      return (
        '<tr><td><b>' +
        esc(p.name || p.code) +
        '</b></td><td>' +
        esc(p.code) +
        '</td><td>' +
        esc(p.hosp || '-') +
        '</td><td>' +
        esc(cap(p.nerve)) +
        ' nerve, ' +
        esc(p.level) +
        '</td><td>' +
        p.reviews.length +
        '</td><td>' +
        esc(p.next || '-') +
        ' ' +
        b +
        '</td><td><button data-open="' +
        p.id +
        '">Open</button></td></tr>'
      );
    }).join('') +
    '</table>'
  );
}
export const newView = () => {
  const f = (i, l, t, v) =>
    '<div><label for="' +
    i +
    '">' +
    l +
    '</label><input id="' +
    i +
    '" type="' +
    (t || 'text') +
    '" value="' +
    (v || '') +
    '"></div>';
  return (
    '<div class="wrap">' +
    '<h2 style="margin:22px 0 10px">New patient file</h2>' +
    '<div class="card">' +
    '<h3>Patient and hospital</h3>' +
    '<div class="f">' +
    f('hosp', 'Hospital') +
    f('doc', 'Reviewing doctor') +
    f('fn', 'Patient name, first') +
    f('mn', 'Patient name, middle') +
    f('ln', 'Patient name, family') +
    f('c', 'Patient ID (medical record number)') +
    f('by', 'Birth year', 'number') +
    '</div>' +
    '<h3 style="margin-top:14px">Injury and dates</h3>' +
    '<div class="f"><div>' +
    '<label for="n">Injured nerve</label>' +
    '<select id="n">' +
    '<option value="median">Median</option>' +
    '<option value="ulnar">Ulnar</option></select></div><div>' +
    '<label for="lv">Level of injury</label>' +
    '<select id="lv">' +
    '<option>Wrist</option>' +
    '<option>Forearm</option>' +
    '<option>Distal forearm</option>' +
    '<option>Palm</option></select></div><div>' +
    '<label for="in">Injury type</label>' +
    '<select id="in">' +
    '<option>Transection</option>' +
    '<option>Crush or avulsion</option>' +
    '<option>Other</option></select></div><div>' +
    '<label for="rp">Repair</label>' +
    '<select id="rp">' +
    '<option>Primary suture</option>' +
    '<option>Nerve graft</option>' +
    '<option>Nerve transfer</option>' +
    '<option>Other</option></select></div>' +
    f('cd', 'Complaint or injury date', 'date') +
    f('sd', 'Surgery date', 'date') +
    f('nx', 'Next review', 'date') +
    '</div>' +
    '<div class="row" style="margin-top:14px">' +
    '<button class="p" id="savep">Save file</button>' +
    '<button data-go="list">Cancel</button></div></div></div>'
  );
};
