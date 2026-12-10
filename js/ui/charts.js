// Graphiques SVG légers : barres (minutes par semaine) et courbe (poids, tour de taille).
// Une seule série par graphique, grille discrète, valeur affichée au toucher.
import { h } from './dom.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  return e;
};

function niceMax(v) {
  if (v <= 0) return 10;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function tooltipLayer(wrap) {
  const tip = h('div', { class: 'chart-tip', hidden: true });
  Object.assign(tip.style, {
    position: 'absolute', pointerEvents: 'none', background: 'var(--ink)', color: 'var(--chalk)',
    padding: '6px 10px', borderRadius: '10px', fontWeight: '700', fontSize: '13px', whiteSpace: 'nowrap',
    transform: 'translate(-50%, -110%)',
  });
  wrap.style.position = 'relative';
  wrap.append(tip);
  return (text, xPct, yPct) => {
    if (text == null) { tip.hidden = true; return; }
    tip.hidden = false;
    tip.textContent = text;
    tip.style.left = Math.min(88, Math.max(12, xPct)) + '%';
    tip.style.top = yPct + '%';
  };
}

// data : [{ label, value, tip, highlight }], goal : nombre optionnel
export function barChart(data, { goal, height = 170, unit = '' } = {}) {
  const W = 340, H = height, padL = 30, padB = 22, padT = 10;
  const max = niceMax(Math.max(goal || 0, ...data.map((d) => d.value)) * 1.05);
  const cw = (W - padL) / data.length;
  const bw = Math.min(26, cw * 0.56);
  const y = (v) => padT + (H - padT - padB) * (1 - v / max);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img' });
  for (const t of [0, max / 2, max]) {
    svg.append(s('line', { class: 'grid', x1: padL, x2: W, y1: y(t), y2: y(t) }));
    svg.append(s('text', { x: padL - 6, y: y(t) + 4, 'text-anchor': 'end' }, Math.round(t)));
  }
  const wrap = h('div', { class: 'chart-wrap' }, svg);
  const show = tooltipLayer(wrap);
  data.forEach((d, i) => {
    const x = padL + cw * i + (cw - bw) / 2;
    const top = y(d.value);
    const base = H - padB;
    const r = Math.min(4, (base - top) / 2);
    if (d.value > 0) {
      // extrémité arrondie côté valeur, base droite
      const path = `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${base} Z`;
      svg.append(s('path', { d: path, class: 'bar' + (d.highlight === false ? ' dim' : '') }));
    }
    svg.append(s('text', { x: x + bw / 2, y: H - 6, 'text-anchor': 'middle', class: d.highlight ? 'cur' : null }, d.label));
    // zone de toucher plus large que la barre
    const hit = s('rect', { x: padL + cw * i, y: padT, width: cw, height: H - padT - padB, fill: 'transparent' });
    const label = d.tip || `${d.value} ${unit}`;
    hit.append(s('title', {}, label));
    const on = () => show(label, ((x + bw / 2) / W) * 100, (top / H) * 100);
    hit.addEventListener('pointerenter', on);
    hit.addEventListener('pointerdown', on);
    hit.addEventListener('pointerleave', () => show(null));
    svg.append(hit);
  });
  if (goal) {
    svg.append(s('line', { class: 'goal', x1: padL, x2: W, y1: y(goal), y2: y(goal) }));
    svg.append(s('text', { x: W, y: y(goal) - 5, 'text-anchor': 'end' }, `objectif ${goal}`));
  }
  svg.setAttribute('aria-label', data.map((d) => `${d.label} : ${d.value} ${unit}`).join(', '));
  return wrap;
}

// points : [{ date, value }] triés par date
export function lineChart(points, { height = 170, unit = '', decimals = 1 } = {}) {
  const W = 340, H = height, padL = 34, padB = 22, padT = 12, padR = 8;
  const vals = points.map((p) => p.value);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 2) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.15; lo -= pad; hi += pad;
  const t0 = new Date(points[0].date).getTime();
  const t1 = Math.max(t0 + 86400000, new Date(points[points.length - 1].date).getTime());
  const x = (d) => padL + (W - padL - padR) * ((new Date(d).getTime() - t0) / (t1 - t0));
  const y = (v) => padT + (H - padT - padB) * (1 - (v - lo) / (hi - lo));
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img' });
  for (const t of [lo + (hi - lo) * 0.15, (lo + hi) / 2, hi - (hi - lo) * 0.15]) {
    svg.append(s('line', { class: 'grid', x1: padL, x2: W - padR, y1: y(t), y2: y(t) }));
    svg.append(s('text', { x: padL - 6, y: y(t) + 4, 'text-anchor': 'end' }, t.toFixed(decimals === 0 ? 0 : 1).replace('.', ',')));
  }
  const fmt = (d) => { d = new Date(d); return `${d.getDate()}/${d.getMonth() + 1}`; };
  svg.append(s('text', { x: padL, y: H - 6 }, fmt(points[0].date)));
  svg.append(s('text', { x: W - padR, y: H - 6, 'text-anchor': 'end' }, fmt(points[points.length - 1].date)));
  if (points.length > 1) svg.append(s('path', { class: 'line', d: points.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ') }));
  const wrap = h('div', { class: 'chart-wrap' }, svg);
  const show = tooltipLayer(wrap);
  points.forEach((p, i) => {
    const big = i === points.length - 1;
    svg.append(s('circle', { class: 'dot', cx: x(p.date), cy: y(p.value), r: big ? 5 : 3.5, stroke: 'var(--surface)', 'stroke-width': 2 }));
    const hit = s('circle', { cx: x(p.date), cy: y(p.value), r: 14, fill: 'transparent' });
    const label = `${fmt(p.date)} : ${String(p.value).replace('.', ',')} ${unit}`;
    hit.append(s('title', {}, label));
    const on = () => show(label, (x(p.date) / W) * 100, (y(p.value) / H) * 100);
    hit.addEventListener('pointerenter', on);
    hit.addEventListener('pointerdown', on);
    hit.addEventListener('pointerleave', () => show(null));
    svg.append(hit);
  });
  svg.setAttribute('aria-label', points.map((p) => `${fmt(p.date)} ${p.value} ${unit}`).join(', '));
  return wrap;
}
