// Vignettes du coach : rendues une par une en tâche de fond pour ne pas bloquer l'écran.
import { BY_ID } from '../data/exercises.js';
import { thumbnail, webglAvailable } from '../coach/coach3d.js';
import { h } from './dom.js';

const queue = [];
let running = false;
const hasGL = typeof document !== 'undefined' && webglAvailable();

function pump() {
  if (!queue.length) { running = false; return; }
  running = true;
  const t0 = performance.now();
  while (queue.length && performance.now() - t0 < 12) {
    const { img, id } = queue.shift();
    if (!img.isConnected && !img.dataset.keep) continue;
    try { img.src = thumbnail(id, BY_ID[id].anim); } catch (e) { console.warn(e); }
  }
  requestAnimationFrame(pump);
}

export function thumbImg(id, cls = 'thumb') {
  const ex = BY_ID[id];
  const img = h('img', { class: cls, alt: '', width: 64, height: 64, decoding: 'async' });
  if (!hasGL || !ex) return img;
  queue.push({ img, id });
  if (!running) requestAnimationFrame(pump);
  return img;
}
