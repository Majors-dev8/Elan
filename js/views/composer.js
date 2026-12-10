// Composer une séance : durée, format, niveau, matériel, option sans saut.
import { h, svgIcon } from '../ui/dom.js';
import * as store from '../state/store.js';
import { current } from '../state/current.js';
import { generate, FOCUS, FOCUS_ORDER, intervalParams, levelLabel, LEVEL_MIN, LEVEL_MAX } from '../engine/generator.js';
import { EQUIPMENT } from '../data/exercises.js';
import { navigate } from '../main.js';

export function render(root) {
  const p = store.profile();
  const draft = current.draft || {};
  const d = {
    minutes: draft.minutes ?? p.preferredMinutes ?? 25,
    freeMinutes: draft.freeMinutes ?? 40,
    focus: draft.focus ?? 'complet',
    level: p.level,
    equipment: [...p.equipment],
    lowImpact: p.lowImpact,
  };
  const save = () => { current.draft = { minutes: d.minutes, freeMinutes: d.freeMinutes, focus: d.focus }; };

  const screen = h('div', { class: 'screen' });
  root.append(screen);
  screen.append(h('div', { class: 'topbar' }, h('h1', {}, 'Composer ta séance')));

  // --- Durée ---
  const freeOut = h('span', { class: 'num', style: { fontSize: '34px' } });
  const freeRange = h('input', { type: 'range', min: 10, max: 60, step: 5, value: d.freeMinutes, 'aria-label': 'Durée libre en minutes', oninput: (e) => { d.freeMinutes = +e.target.value; freeOut.textContent = `${d.freeMinutes} min`; save(); } });
  freeOut.textContent = `${d.freeMinutes} min`;
  const free = h('div', { class: 'card stack' }, h('div', { class: 'spread' }, h('span', { class: 'label' }, 'Durée libre'), freeOut), freeRange);
  const seg = h('div', { class: 'segmented', role: 'group', 'aria-label': 'Durée' },
    [20, 25, 30, 'libre'].map((m) => h('button', {
      'aria-pressed': String(d.minutes === m),
      onclick: (e) => {
        d.minutes = m; save();
        seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
        free.hidden = m !== 'libre';
      },
    }, m === 'libre' ? 'Libre' : m, h('small', {}, m === 'libre' ? 'au choix' : 'min'))));
  free.hidden = d.minutes !== 'libre';
  screen.append(h('section', { class: 'section' }, h('h2', {}, 'Durée'), seg, free));

  // --- Format ---
  const list = h('div', { class: 'option-list', role: 'radiogroup', 'aria-label': 'Format' });
  const paintFocus = () => list.querySelectorAll('.option').forEach((o) => o.setAttribute('aria-checked', String(o.dataset.f === d.focus)));
  for (const k of FOCUS_ORDER) {
    const f = FOCUS[k];
    list.append(h('button', { class: 'option', role: 'radio', 'data-f': k, onclick: () => { d.focus = k; save(); paintFocus(); descr.textContent = FOCUS[k].desc; } },
      h('b', {}, f.name + (k === 'complet' ? ' (recommandé)' : '')), h('span', {}, f.short), h('i', { class: 'tick' })));
  }
  const descr = h('p', { class: 'muted small' }, FOCUS[d.focus].desc);
  paintFocus();
  screen.append(h('section', { class: 'section' }, h('h2', {}, 'Format'), list, descr));

  // --- Niveau ---
  const lvlName = h('b', {});
  const lvlInfo = h('span', { class: 'muted small' });
  const paintLvl = () => {
    const ip = intervalParams(d.level);
    lvlName.textContent = `${levelLabel(d.level)} · ${String(d.level).replace('.', ',')}`;
    lvlInfo.textContent = `${ip.work} s d'effort, ${ip.rest} s de récupération, ${ip.roundRest} s entre les tours`;
  };
  paintLvl();
  screen.append(h('section', { class: 'section' },
    h('h2', {}, 'Intensité'),
    h('div', { class: 'card spread' },
      h('div', { class: 'stack', style: { gap: '2px' } }, lvlName, lvlInfo),
      h('div', { class: 'stepper' },
        h('button', { 'aria-label': 'Plus facile', onclick: () => { d.level = Math.max(LEVEL_MIN, d.level - 0.25); paintLvl(); } }, '−'),
        h('button', { 'aria-label': 'Plus difficile', onclick: () => { d.level = Math.min(LEVEL_MAX, d.level + 0.25); paintLvl(); } }, '+'))),
    h('p', { class: 'muted small' }, 'Réglé automatiquement d\'après ton ressenti. Tu peux l\'ajuster pour cette séance.')));

  // --- Matériel ---
  const chips = h('div', { class: 'chips' }, EQUIPMENT.map((e) => h('button', {
    class: 'chip', 'aria-pressed': String(d.equipment.includes(e.id)),
    onclick: (ev) => {
      d.equipment = d.equipment.includes(e.id) ? d.equipment.filter((x) => x !== e.id) : [...d.equipment, e.id];
      ev.currentTarget.setAttribute('aria-pressed', String(d.equipment.includes(e.id)));
    },
  }, e.name)));
  const sw = h('input', { type: 'checkbox', class: 'switch', checked: d.lowImpact, onchange: (e) => { d.lowImpact = e.target.checked; }, 'aria-label': 'Sans saut' });
  screen.append(h('section', { class: 'section' },
    h('h2', {}, 'Matériel'),
    chips,
    h('div', { class: 'option-list' }, h('label', { class: 'switch-row' }, h('span', {}, h('b', {}, 'Sans saut'), h('small', {}, 'Remplace tous les exercices sautés.')), sw))));

  screen.append(h('div', { class: 'sticky-cta', style: { bottom: 'calc(var(--tabbar) + var(--safe-b))', paddingBottom: '12px' } },
    h('button', { class: 'btn pulse block', onclick: create }, svgIcon('bolt'), 'Créer la séance')));
  screen.style.paddingBottom = 'calc(var(--tabbar) + var(--safe-b) + 100px)';

  function create() {
    // le matériel et l'option sans saut sont mémorisés pour la prochaine fois
    store.updateProfile({ equipment: d.equipment, lowImpact: d.lowImpact });
    const minutes = d.minutes === 'libre' ? d.freeMinutes : d.minutes;
    current.plan = generate({ minutes, focus: d.focus, level: d.level, equipment: d.equipment, lowImpact: d.lowImpact, recent: store.recentExerciseIds() });
    navigate('apercu');
  }
}
