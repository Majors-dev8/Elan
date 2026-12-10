// Petits utilitaires d'interface : création d'éléments, feuilles, messages, formats.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') {
      // setProperty gère aussi les variables CSS (--c), qu'Object.assign ignore
      for (const [sk, sv] of Object.entries(v)) {
        if (sk.startsWith('--')) el.style.setProperty(sk, sv);
        else el.style[sk] = sv;
      }
    }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v; // uniquement pour nos icônes SVG (contenu interne, jamais saisi)
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export const svgIcon = (name, cls = '') => {
  const s = h('span', { class: 'ico ' + cls, 'aria-hidden': 'true', html: ICONS[name] || '' });
  const svg = s.firstElementChild;
  if (!svg) return s;
  // taille par défaut : une icône sans règle CSS dédiée reste à 24 px
  svg.setAttribute('width', '24'); svg.setAttribute('height', '24');
  svg.setAttribute('aria-hidden', 'true');
  if (cls) svg.classList.add(...cls.split(' ').filter(Boolean));
  return svg;
};

const st = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
export const ICONS = {
  home: `<svg viewBox="0 0 24 24" ${st}><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" ${st}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>`,
  list: `<svg viewBox="0 0 24 24" ${st}><circle cx="5" cy="6" r="1.3"/><circle cx="5" cy="12" r="1.3"/><circle cx="5" cy="18" r="1.3"/><path d="M10 6h10M10 12h10M10 18h10"/></svg>`,
  user: `<svg viewBox="0 0 24 24" ${st}><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5.5" y="4" width="4.5" height="16" rx="1.5"/><rect x="14" y="4" width="4.5" height="16" rx="1.5"/></svg>`,
  next: `<svg viewBox="0 0 24 24" ${st}><path d="M6 5l9 7-9 7z" fill="currentColor"/><path d="M18 5v14"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" ${st}><path d="M18 5l-9 7 9 7z" fill="currentColor"/><path d="M6 5v14"/></svg>`,
  close: `<svg viewBox="0 0 24 24" ${st}><path d="M6 6l12 12M18 6 6 18"/></svg>`,
  back: `<svg viewBox="0 0 24 24" ${st}><path d="M15 5l-7 7 7 7"/></svg>`,
  swap: `<svg viewBox="0 0 24 24" ${st}><path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/></svg>`,
  shuffle: `<svg viewBox="0 0 24 24" ${st}><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>`,
  sound: `<svg viewBox="0 0 24 24" ${st}><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>`,
  mute: `<svg viewBox="0 0 24 24" ${st}><path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>`,
  info: `<svg viewBox="0 0 24 24" ${st}><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" ${st}><path d="M12 5v14M5 12h14"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" ${st}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>`,
  chevron: `<svg viewBox="0 0 24 24" ${st}><path d="m9 5 7 7-7 7"/></svg>`,
  search: `<svg viewBox="0 0 24 24" ${st}><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>`,
  rotate: `<svg viewBox="0 0 24 24" ${st}><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/></svg>`,
};

export function clear(el) { while (el.firstChild) el.firstChild.remove(); }

// ---- Feuille modale en bas d'écran ----
export function sheet(title, content, { onClose } = {}) {
  const close = () => { back.remove(); document.removeEventListener('keydown', onKey); onClose?.(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const body = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'grab' }), title ? h('h2', {}, title) : null, content);
  const back = h('div', { class: 'sheet-backdrop', onclick: (e) => { if (e.target === back) close(); } }, body);
  document.body.append(back);
  document.addEventListener('keydown', onKey);
  setTimeout(() => body.querySelector('button, input, [tabindex]')?.focus(), 50);
  return { close, body };
}

export function confirmSheet(title, text, okLabel, onOk, { danger = false } = {}) {
  const s = sheet(title, h('div', { class: 'stack' },
    h('p', { class: 'muted' }, text),
    h('div', { class: 'grid-2', style: { marginTop: '12px' } },
      h('button', { class: 'btn ghost', onclick: () => s.close() }, 'Annuler'),
      h('button', { class: 'btn ' + (danger ? 'pulse' : ''), onclick: () => { s.close(); onOk(); } }, okLabel))));
  return s;
}

let toastTimer;
export function toast(text) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, text);
  document.body.append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 2600);
}

// ---- Formats ----
export const fmtClock = (sec) => {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};
export const fmtMin = (sec) => `${Math.round(sec / 60)} min`;
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const fmtDateLong = (d) => { d = new Date(d); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const fmtDateShort = (d) => { d = new Date(d); return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`; };
export const fmtRelDay = (d) => {
  const day = 86400000;
  const a = new Date(d); a.setHours(0, 0, 0, 0);
  const b = new Date(); b.setHours(0, 0, 0, 0);
  const n = Math.round((b - a) / day);
  if (n === 0) return 'Aujourd\'hui';
  if (n === 1) return 'Hier';
  if (n < 7) return DAYS[new Date(d).getDay()].replace(/^./, (c) => c.toUpperCase());
  return fmtDateShort(d);
};
export const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
export const fmtKg = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');
