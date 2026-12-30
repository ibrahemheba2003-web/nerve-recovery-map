export const $ = (selector) => document.querySelector(selector);
export const today = () => new Date().toLocaleDateString('en-CA');
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export function toast(m) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = m;
  document.body.append(t);
  setTimeout(() => t.remove(), 3200);
}
