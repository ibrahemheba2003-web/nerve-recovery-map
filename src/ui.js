export const $ = (selector) => document.querySelector(selector);
export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export function today() {
  const date = new Date();
  return new Date(date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export function toast(text) {
  const element = document.createElement('div');
  element.className = 'toast';
  element.textContent = text;
  $('#notices').replaceChildren(element);
  setTimeout(() => element.remove(), 4600);
}
export const handName = (h) => (h === 'R' ? 'اليمنى' : 'اليسرى');
export const nerve = {
  median: 'المتوسط · Median',
  ulnar: 'الزندي · Ulnar',
  mixed: 'متداخل · Mixed',
};
export const levels = { wrist: 'الرسغ', forearm: 'الساعد', palm: 'الكف' };
export const repair = { repair: 'إصلاح', injury: 'إصابة', graft: 'طُعم عصبي', transfer: 'نقل عصبي' };
export const flags = {
  uncertain: 'استجابة غير مؤكدة',
  discordant: 'إجابات متعارضة',
  misreferral: 'إحساس في موضع آخر',
  pain: 'ألم',
  allodynia: 'ألم عند لمس خفيف',
  location: 'موضع غير مؤكد',
};
export const responses = {
  absent: 'لم يشعر',
  reduced: 'أقل من المرجع',
  similar: 'مماثل للمرجع',
  detected: 'شعر بالخيط',
  untested: 'لم يُفحص',
};
export const color = {
  absent: '#c65336',
  reduced: '#b67a12',
  similar: '#087c70',
  detected: '#166fad',
  untested: '#758397',
};
export const symbols = { absent: '×', reduced: '−', similar: '=', detected: '✓', untested: '·' };
export const refs = { opposite: 'اليد المقابلة', forearm: 'الساعد' };
export function protocolName(p) {
  const stimulus =
    p.mode === 'swm'
      ? `SWM · ${p.mark} / ${p.grams} g`
      : p.stimulus === 'touch'
        ? 'لمس خفيف · Light touch'
        : 'قطن · Cotton';
  return `<bdi>${esc(stimulus)}</bdi> · المرجع ${refs[p.ref]}`;
}
export function label(id) {
  const [f, s, d] = id.split('_');
  const names = {
    index: 'السبابة',
    middle: 'الوسطى',
    ring: 'البنصر',
    little: 'الخنصر',
    thumb: 'الإبهام',
  };
  if (names[f]) {
    const segment =
      s === 'pad'
        ? 'لبّ ' + (d === 'r' ? 'كعبري' : 'زندي')
        : s === 'prox' || f === 'thumb'
          ? 'سلامية قريبة'
          : 'سلامية وسطى';
    return names[f] + ' · ' + segment;
  }
  return {
    thenar: 'بارزة الإبهام',
    hypo: 'بارزة الخنصر',
    palm_r: 'راحة اليد · الجهة الكعبرية',
    palm_u: 'راحة اليد · الجهة الزندية',
  }[id];
}
export const options = (map, selected) =>
  Object.entries(map)
    .map(
      ([key, name]) =>
        `<option value="${esc(key)}" ${key === selected ? 'selected' : ''}>${esc(name)}</option>`,
    )
    .join('');
export function reading(r) {
  if (!r) return '—';
  return `<span class="value"><i style="background:${color[r.response]}">${symbols[r.response]}</i>${responses[r.response]}</span>${r.flags.length ? '<small class="alert">' + r.flags.map((f) => flags[f]).join('، ') + '</small>' : ''}`;
}
export const fileWarning =
  'للعرض فقط. البيانات محلية وغير مشفّرة. لا تستخدم أي معلومات أو صور حقيقية. هل تريد المتابعة ببيانات افتراضية فقط؟';
