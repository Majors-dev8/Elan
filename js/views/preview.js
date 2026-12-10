// Aperçu d'une séance : ruban, blocs, remplacement d'exercices, démarrage.
import { h, svgIcon, sheet, fmtClock, plural } from '../ui/dom.js';
import * as store from '../state/store.js';
import { current } from '../state/current.js';
import { generate, timeline, alternatives, swap, FOCUS } from '../engine/generator.js';
import { estimateKcal } from '../engine/metrics.js';
import { BY_ID } from '../data/exercises.js';
import { thumbImg } from '../ui/thumbs.js';
import { ribbon, exerciseSheet } from './parts.js';
import { navigate } from '../main.js';
import { unlock } from '../player/audio.js';

export function render(root) {
  const p = store.profile();
  let plan = current.plan;
  if (!plan) { navigate('composer', { replace: true }); return; }

  const screen = h('div', { class: 'screen no-tabs' });
  root.append(screen);

  function draw() {
    screen.replaceChildren();
    const steps = timeline(plan);
    const kcal = estimateKcal(steps, p.weightKg || 70);
    const nEx = plan.blocks.reduce((a, b) => a + b.items.length, 0);
    const f = FOCUS[plan.focus];

    screen.append(
      h('div', { class: 'topbar' },
        h('button', { class: 'icon-btn', 'aria-label': 'Retour', onclick: () => history.back() }, svgIcon('back')),
        h('span', { class: 'muted', style: { fontWeight: 700 } }, 'Aperçu')),
      h('div', { class: 'stack', style: { gap: '14px' } },
        h('h1', {}, `${f.name} · ${plan.minutes} min`),
        h('div', { class: 'stats' },
          stat(plan.focus === 'mobilite' ? plan.cooldown.length : nEx, plan.focus === 'mobilite' ? 'positions' : 'exercices'),
          stat(`≈${kcal}`, 'kcal estimées'),
          plan.focus === 'mobilite' ? stat('Doux', 'intensité') : stat(`${plan.params.work}/${plan.params.rest}`, 's effort / récup')),
        ribbon(steps, { legend: true })));

    if (plan.warmup.length) screen.append(phaseSection('Échauffement', fmtClock(sum(plan.warmup)), 'amber', plan.warmup.map((w) => row(w.id, fmtClock(w.dur)))));
    plan.blocks.forEach((b, bi) => {
      screen.append(phaseSection(`${b.name} · ${plural(b.rounds, 'tour', 'tours')}`, null, 'pulse',
        b.items.map((it, ii) => row(it.id, `${plan.params.work}s`, () => openSwap(bi, ii)))));
    });
    if (plan.cooldown.length) screen.append(phaseSection(plan.focus === 'mobilite' ? 'Enchaînement' : 'Retour au calme', fmtClock(sum(plan.cooldown)), 'calm', plan.cooldown.map((w) => row(w.id, fmtClock(w.dur)))));

    screen.append(h('div', { class: 'stack' },
      h('button', { class: 'btn ghost block', onclick: reroll }, svgIcon('shuffle'), 'Changer tous les exercices'),
      h('p', { class: 'faint small' }, 'Touche un exercice pour voir le coach le faire. Le bouton à droite le remplace.')));

    screen.append(h('div', { class: 'sticky-cta' }, h('button', { class: 'btn pulse block', onclick: start }, svgIcon('play'), 'Démarrer')));
  }

  const sum = (arr) => arr.reduce((a, x) => a + x.dur, 0);
  const stat = (v, l) => h('div', { class: 'stat' }, h('span', { class: 'num' }, v), h('small', {}, l));

  function phaseSection(title, dur, tone, rows) {
    return h('section', { class: 'section' },
      h('div', { class: 'block-head' }, h('h3', {}, title), dur ? h('span', { class: 'tag ' + tone }, dur) : null),
      h('div', { class: 'list' }, rows));
  }

  function row(id, right, onSwap) {
    const ex = BY_ID[id];
    return h('div', { class: 'list-item' },
      h('button', { style: { all: 'unset', display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: 0, cursor: 'pointer' }, onclick: () => exerciseSheet(id), 'aria-label': `${ex.name} : voir la démonstration` },
        thumbImg(id),
        h('span', { class: 'main' }, h('b', {}, ex.name + (ex.side ? ' (2 côtés)' : '')), h('span', {}, ex.muscles.slice(0, 3).join(', ')))),
      onSwap ? h('button', { class: 'icon-btn', style: { background: 'var(--surface-2)' }, 'aria-label': `Remplacer ${ex.name}`, onclick: onSwap }, svgIcon('swap')) : h('span', { class: 'dur', style: { fontSize: '18px' } }, right));
  }

  function openSwap(bi, ii) {
    const { same, others } = alternatives(plan, bi, ii);
    const pick = (id) => { plan = swap(plan, bi, ii, id); current.plan = plan; s.close(); draw(); };
    const item = (ex) => h('button', { class: 'list-item', onclick: () => pick(ex.id) }, thumbImg(ex.id), h('span', { class: 'main' }, h('b', {}, ex.name), h('span', {}, ex.muscles.slice(0, 3).join(', '))));
    const s = sheet(`Remplacer ${BY_ID[plan.blocks[bi].items[ii].id].name}`, h('div', { class: 'stack', style: { gap: '18px' } },
      same.length ? h('div', { class: 'stack' }, h('span', { class: 'label' }, 'Même rôle dans le circuit'), h('div', { class: 'list' }, same.map(item))) : null,
      h('div', { class: 'stack' }, h('span', { class: 'label' }, 'Autres exercices'), h('div', { class: 'list' }, others.map(item)))));
  }

  function reroll() {
    plan = generate({ minutes: plan.minutes, focus: plan.focus, level: plan.level, equipment: plan.equipment, lowImpact: plan.lowImpact, recent: [...store.recentExerciseIds(), ...plan.blocks.flatMap((b) => b.items.map((i) => i.id))] });
    current.plan = plan;
    draw();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function start() {
    await unlock(); // le son doit être activé par un toucher (iOS)
    current.plan = plan;
    navigate('seance');
  }

  draw();
}
