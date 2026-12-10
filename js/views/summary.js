// Bilan de fin de séance : chiffres, effort perçu (CR10), ressenti, enregistrement.
import { h, fmtClock, toast } from '../ui/dom.js';
import * as store from '../state/store.js';
import { current } from '../state/current.js';
import { FOCUS, levelLabel } from '../engine/generator.js';
import { RPE_LABELS, progress } from '../engine/metrics.js';
import { navigate } from '../main.js';

// couleur de l'échelle : du vert (facile) au rouge (maximal), en passant par l'ambre
const rpeColor = (n) => (n <= 3 ? 'var(--calm)' : n <= 5 ? 'var(--oxygen)' : n <= 8 ? 'var(--amber)' : 'var(--pulse)');
const FEELINGS = [
  { id: 'great', label: 'En forme' },
  { id: 'ok', label: 'Correct' },
  { id: 'tired', label: 'Fatigué' },
  { id: 'pain', label: 'Une douleur' },
];

export function render(root) {
  const r = current.result;
  if (!r) { navigate('', { replace: true }); return; }
  const p = store.profile();
  const f = FOCUS[r.planSummary.focus];
  let rpe = null;
  let feeling = null;

  const screen = h('div', { class: 'screen no-tabs tall-cta' });
  root.append(screen);

  screen.append(h('div', { class: 'done-hero' },
    h('h1', {}, r.completed ? 'Bravo !' : 'Bien joué'),
    h('p', { class: 'muted', style: { fontSize: '18px' } }, r.completed ? `${f.name}, ${r.planSummary.minutes} min : séance terminée en entier.` : 'Chaque minute compte. Séance partielle enregistrée si tu le souhaites.')));

  screen.append(h('div', { class: 'card stats' },
    stat(fmtClock(r.actualSec), 'durée'),
    stat(`≈${r.kcal}`, 'kcal'),
    stat(r.exercises.length, 'exercices')));

  // --- Effort perçu ---
  const label = h('p', { style: { fontWeight: 700, minHeight: '1.45em' } }, 'Touche une note de 1 à 10');
  const scale = h('div', { class: 'rpe', role: 'radiogroup', 'aria-label': 'Effort perçu de 1 à 10' },
    Array.from({ length: 10 }, (_, i) => i + 1).map((n) => h('button', {
      role: 'radio', 'aria-pressed': 'false', 'aria-label': `${n} : ${RPE_LABELS[n]}`, style: { '--c': rpeColor(n) },
      onclick: (e) => {
        rpe = n;
        scale.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
        label.textContent = `${n} : ${RPE_LABELS[n]}`;
        saveBtn.disabled = false;
      },
    }, n)));
  screen.append(h('section', { class: 'section' },
    h('h2', {}, 'Ton effort'),
    h('p', { class: 'muted small' }, 'Sur l\'ensemble de la séance. Cette note règle la difficulté de la prochaine.'),
    scale,
    h('div', { class: 'rpe-label' }, h('span', {}, 'Très facile'), h('span', {}, 'Maximal')),
    label));

  // --- Ressenti ---
  const feel = h('div', { class: 'chips' }, FEELINGS.map((x) => h('button', {
    class: 'chip', 'aria-pressed': 'false',
    onclick: (e) => { feeling = feeling === x.id ? null : x.id; feel.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget && feeling === x.id))); painNote.hidden = feeling !== 'pain'; },
  }, x.label)));
  const painNote = h('p', { class: 'banner small', hidden: true }, 'Une douleur articulaire ou vive n\'est pas normale : repose-toi, choisis des variantes plus douces, et consulte si elle persiste.');
  const notes = h('textarea', { class: 'input', placeholder: 'Une note pour toi (facultatif)', 'aria-label': 'Note' });
  screen.append(h('section', { class: 'section' }, h('h2', {}, 'Ton ressenti'), feel, painNote, notes));

  const saveBtn = h('button', { class: 'btn pulse block', disabled: true, onclick: save }, 'Enregistrer la séance');
  screen.append(h('div', { class: 'sticky-cta' }, h('div', { class: 'stack' }, saveBtn,
    h('button', { class: 'link-btn', onclick: () => { current.result = null; navigate('', { replace: true }); } }, 'Ne pas enregistrer'))));

  function save() {
    const minutes = r.actualSec / 60;
    store.addSession({
      focus: r.planSummary.focus,
      plannedSec: r.plannedSec,
      actualSec: r.actualSec,
      kcal: r.kcal,
      level: r.planSummary.level,
      exercises: r.exercises,
      completed: r.completed,
      rpe,
      feeling,
      notes: notes.value.trim() || null,
      load: Math.round(rpe * minutes), // charge de séance (Foster) = effort × minutes
    });
    // la mobilité ne sert pas à régler l'intensité des circuits
    let msg = 'Séance enregistrée.';
    if (r.planSummary.focus !== 'mobilite') {
      const prog = progress(p.level, rpe, r.completed);
      if (prog.delta !== 0) store.updateProfile({ level: prog.level });
      msg = prog.message + (prog.delta ? ` Niveau : ${levelLabel(prog.level).toLowerCase()} (${String(prog.level).replace('.', ',')}).` : '');
    }
    current.result = null;
    navigate('', { replace: true });
    setTimeout(() => toast(msg), 250);
  }
}

const stat = (v, l) => h('div', { class: 'stat' }, h('span', { class: 'num' }, v), h('small', {}, l));
