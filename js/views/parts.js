// Éléments partagés entre écrans : ruban de séance, scène du coach, fiche d'exercice.
import { h, svgIcon, sheet } from '../ui/dom.js';
import { BY_ID, EQUIPMENT, CATEGORIES } from '../data/exercises.js';
import { Coach, webglAvailable } from '../coach/coach3d.js';
import { thumbImg } from '../ui/thumbs.js';

export function phaseOf(step) {
  if (step.kind === 'prep') return 'prep';
  if (step.kind === 'rest') return 'rest';
  if (step.phase === 'warmup') return 'warmup';
  if (step.phase === 'cooldown') return 'cooldown';
  return 'work';
}

export const PHASE_NAMES = { prep: 'Prépare-toi', warmup: 'Échauffement', work: 'Effort', rest: 'Récupération', cooldown: 'Retour au calme', done: 'Terminé' };

// Ruban : chaque segment proportionnel à sa durée, couleur de la phase
export function ribbon(steps, { legend = false } = {}) {
  const total = steps.reduce((a, s) => a + s.dur, 0);
  const r = h('div', { class: 'ribbon', role: 'img', 'aria-label': 'Déroulé de la séance' },
    steps.filter((s) => s.kind !== 'prep').map((s) => h('i', { class: 'ph-' + phaseOf(s), style: { flex: String(s.dur / total) } })));
  if (!legend) return r;
  return h('div', { class: 'stack' }, r, h('div', { class: 'legend' },
    h('span', { style: { '--c': 'var(--amber)' } }, 'Échauffement'),
    h('span', { style: { '--c': 'var(--pulse)' } }, 'Effort'),
    h('span', { style: { '--c': 'var(--oxygen)' } }, 'Récupération'),
    h('span', { style: { '--c': 'var(--calm)' } }, 'Retour au calme')));
}

// Scène 3D interactive ; renvoie { el, coach, dispose }
export function coachStage(exId, { views = true, hint = true } = {}) {
  const ex = BY_ID[exId];
  const el = h('div', { class: 'coach-stage' });
  if (!webglAvailable()) {
    el.append(thumbImg(exId, 'coach-canvas'));
    return { el, coach: null, dispose() {} };
  }
  const coach = new Coach(el);
  coach.setExercise(ex.anim);
  coach.start();
  if (hint) el.append(h('span', { class: 'coach-hint' }, 'Fais glisser pour tourner autour'));
  if (views) {
    el.append(h('div', { class: 'coach-views' },
      h('button', { onclick: () => coach.setView('three') }, '3/4'),
      h('button', { onclick: () => coach.setView('side') }, 'Profil'),
      h('button', { onclick: () => coach.setView('front') }, 'Face')));
  }
  return { el, coach, dispose: () => coach.dispose() };
}

const EQ_NAME = Object.fromEntries(EQUIPMENT.map((e) => [e.id, e.name]));
const LVL = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };

export function exerciseMeta(ex) {
  return h('div', { class: 'chips' },
    h('span', { class: 'tag pulse' }, CATEGORIES[ex.cat]),
    h('span', { class: 'tag' }, LVL[ex.lvl]),
    h('span', { class: 'tag' }, ex.eq === 'none' ? 'Sans matériel' : EQ_NAME[ex.eq]),
    ex.impact === 'high' ? h('span', { class: 'tag amber' }, 'Avec sauts') : h('span', { class: 'tag calm' }, 'Sans saut'),
    ex.side ? h('span', { class: 'tag oxygen' }, 'Un côté puis l\'autre') : null);
}

export function exerciseBody(ex, { onPick } = {}) {
  const variant = (id, label) => {
    if (!id || !BY_ID[id]) return null;
    return h('button', { class: 'list-item', onclick: () => onPick?.(id) },
      thumbImg(id), h('span', { class: 'main' }, h('span', {}, label), h('b', {}, BY_ID[id].name)), svgIcon('chevron'));
  };
  return h('div', { class: 'stack', style: { gap: '22px' } },
    exerciseMeta(ex),
    h('p', { class: 'muted' }, ex.muscles.join(', ')),
    h('section', { class: 'section' }, h('h3', {}, 'Comment faire'), h('ol', { class: 'steps-list' }, ex.steps.map((s) => h('li', {}, s)))),
    h('section', { class: 'section' }, h('h3', {}, 'Les points clés'), h('ul', { class: 'bullets' }, ex.cues.map((c) => h('li', {}, c)))),
    ex.mistakes.length ? h('section', { class: 'section' }, h('h3', {}, 'À éviter'), h('ul', { class: 'bullets' }, ex.mistakes.map((c) => h('li', {}, c)))) : null,
    (ex.easier || ex.harder) && onPick ? h('section', { class: 'section' }, h('h3', {}, 'Variantes'), h('div', { class: 'list' }, variant(ex.easier, 'Plus facile'), variant(ex.harder, 'Plus difficile'))) : null,
    h('p', { class: 'faint small' }, `Intensité : ${String(ex.met).replace('.', ',')} MET (Compendium des activités physiques).`));
}

// Fiche d'exercice en feuille modale (depuis l'aperçu ou le lecteur)
export function exerciseSheet(id, { onClose } = {}) {
  let stage;
  const content = h('div', { class: 'stack', style: { gap: '18px' } });
  const fill = (exId) => {
    stage?.dispose();
    content.replaceChildren();
    const ex = BY_ID[exId];
    stage = coachStage(exId);
    content.append(h('h2', {}, ex.name), stage.el, exerciseBody(ex, { onPick: fill }));
    s.body.scrollTop = 0;
  };
  const s = sheet(null, content, { onClose: () => { stage?.dispose(); onClose?.(); } });
  fill(id);
  return s;
}
