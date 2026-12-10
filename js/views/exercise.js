// Fiche d'un exercice : coach 3D en grand, consignes, variantes.
import { h, svgIcon } from '../ui/dom.js';
import { BY_ID } from '../data/exercises.js';
import { coachStage, exerciseBody } from './parts.js';
import { navigate } from '../main.js';

export function render(root, [id]) {
  const ex = BY_ID[id];
  if (!ex) { navigate('exercices', { replace: true }); return; }
  const stage = coachStage(id);
  const screen = h('div', { class: 'screen' },
    h('div', { class: 'topbar' },
      h('button', { class: 'icon-btn', 'aria-label': 'Retour', onclick: () => (history.length > 1 ? history.back() : navigate('exercices')) }, svgIcon('back'))),
    h('h1', {}, ex.name),
    stage.el,
    exerciseBody(ex, { onPick: (x) => navigate('exercice/' + x) }));
  root.append(screen);
  return () => stage.dispose();
}
