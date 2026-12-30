// Keep the persisted key and record shapes compatible with existing files.
export const STORAGE_KEY = 'nrm_site_v2';

export function loadPatients() {
  try {
    const patients = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return patients.filter((patient) => !String(patient.code || '').startsWith('DEMO'));
  } catch {
    return [];
  }
}

export function savePatients(patients, notify) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
  } catch {
    notify('Browser storage unavailable. Export a backup.');
  }
}

export function mergeBackup(patients, text) {
  // Existing behavior is insert-only by internal ID, even for newer visits.
  JSON.parse(text).forEach((record) => {
    if (record && record.id && record.code && !patients.some((p) => p.id == record.id)) {
      patients.push(record);
    }
  });
}

export function matchingPatients(patients, query) {
  const q = (query || '').trim().toLowerCase();
  return patients
    .filter(
      (p) =>
        !q || (p.name || '').toLowerCase().includes(q) || (p.code || '').toLowerCase().includes(q),
    )
    .sort((a, b) => (a.next || '9').localeCompare(b.next || '9'));
}

export const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
export const byDate = (a, b) => a.date.localeCompare(b.date);

export function reviewHistory(reviews) {
  const sorted = reviews.slice().sort(byDate);
  const last = sorted.at(-1);
  const same = sorted.filter((review) => review.hand == last.hand);
  return {
    sorted,
    last,
    same,
    previous: same.at(-2),
    baseline: same.find((review) => review !== last),
  };
}
