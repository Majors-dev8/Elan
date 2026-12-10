// Bibliothèque d'exercices : recherche et filtres.
import { h, svgIcon } from '../ui/dom.js';
import * as store from '../state/store.js';
import { EXERCISES, CATEGORIES, EQUIPMENT } from '../data/exercises.js';
import { thumbImg } from '../ui/thumbs.js';

const LVL = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };
let memo = { q: '', cat: 'all', mine: false };

export function render(root) {
  const p = store.profile();
  const screen = h('div', { class: 'screen' });
  root.append(screen);

  const search = h('input', { class: 'input', type: 'search', placeholder: 'Squat, abdos, fessiers…', value: memo.q, 'aria-label': 'Rechercher un exercice', oninput: (e) => { memo.q = e.target.value; paint(); } });
  const cats = h('div', { class: 'chips' },
    [['all', 'Tous'], ...Object.entries(CATEGORIES)].map(([k, v]) => h('button', {
      class: 'chip', 'aria-pressed': String(memo.cat === k), 'data-k': k,
      onclick: () => { memo.cat = k; cats.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.k === k))); paint(); },
    }, v)),
    h('button', { class: 'chip', 'aria-pressed': String(memo.mine), onclick: (e) => { memo.mine = !memo.mine; e.currentTarget.setAttribute('aria-pressed', String(memo.mine)); paint(); } }, 'Avec mon matériel'));
  const count = h('p', { class: 'muted small' });
  const list = h('div', { class: 'list' });

  screen.append(
    h('div', { class: 'topbar' }, h('h1', {}, 'Exercices')),
    h('div', { class: 'stack', style: { gap: '12px' } }, h('div', { style: { position: 'relative' } }, search), cats, count),
    list);

  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const eqName = Object.fromEntries(EQUIPMENT.map((e) => [e.id, e.name]));

  function paint() {
    const q = norm(memo.q.trim());
    const items = EXERCISES.filter((e) =>
      (memo.cat === 'all' || e.cat === memo.cat) &&
      (!memo.mine || e.eq === 'none' || p.equipment.includes(e.eq)) &&
      (!q || norm(e.name + ' ' + e.muscles.join(' ')).includes(q)));
    count.textContent = `${items.length} exercice${items.length > 1 ? 's' : ''}`;
    list.replaceChildren(...items.map((e) => h('a', { class: 'list-item', href: `#/exercice/${e.id}` },
      thumbImg(e.id),
      h('span', { class: 'main' }, h('b', {}, e.name), h('span', {}, [e.muscles.slice(0, 2).join(', '), LVL[e.lvl], e.eq !== 'none' ? eqName[e.eq] : null].filter(Boolean).join(' · '))),
      svgIcon('chevron'))));
    if (!items.length) list.append(h('p', { class: 'muted', style: { padding: '18px' } }, 'Aucun exercice ne correspond. Essaie un autre mot ou retire un filtre.'));
  }
  paint();
}
