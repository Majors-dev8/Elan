// Bilan de forme : pompes en 1 min, squats en 1 min, gainage maximal.
import { h, svgIcon, toast } from '../ui/dom.js';
import * as store from '../state/store.js';
import { coachStage } from './parts.js';
import { sfx, coachVoice, unlock } from '../player/audio.js';
import { navigate } from '../main.js';

const TESTS = [
  { key: 'pushups', name: 'Pompes', ex: 'push-up', dur: 60, kind: 'count', text: 'Le plus de pompes possible en 1 minute, avec une bonne technique. Sur les genoux si besoin : garde la même version à chaque bilan.' },
  { key: 'squats', name: 'Squats', ex: 'squat', dur: 60, kind: 'count', text: 'Le plus de squats complets possible en 1 minute, cuisses au moins parallèles au sol.' },
  { key: 'plankSec', name: 'Gainage', ex: 'plank', kind: 'hold', text: 'Tiens la planche sur les avant-bras le plus longtemps possible, corps bien aligné. Arrête dès que les hanches tombent.' },
];

export function render(root) {
  const result = {};
  let i = 0;
  let stage = null;
  let timer = null;
  const screen = h('div', { class: 'screen no-tabs' });
  root.append(screen);

  function draw() {
    stage?.dispose();
    clearInterval(timer);
    const t = TESTS[i];
    stage = coachStage(t.ex, { views: false, hint: false });
    const big = h('div', { class: 'num', style: { fontSize: '96px', lineHeight: 0.9, textAlign: 'center' } }, t.kind === 'count' ? t.dur : '0');
    const action = h('div', { class: 'stack' });
    screen.replaceChildren(
      h('div', { class: 'topbar' },
        h('button', { class: 'icon-btn', 'aria-label': 'Quitter le bilan', onclick: () => navigate('progres', { replace: true }) }, svgIcon('close')),
        h('span', { class: 'muted', style: { fontWeight: 700 } }, `Test ${i + 1} sur ${TESTS.length}`)),
      h('h1', {}, t.name),
      stage.el,
      h('p', {}, t.text),
      big,
      action);

    const startBtn = h('button', { class: 'btn pulse block', onclick: async () => {
      await unlock();
      startBtn.disabled = true;
      // décompte de 3 secondes
      let c = 3;
      big.textContent = c; sfx.tick();
      coachVoice.say('Prêt ? 3, 2, 1.', { interrupt: true });
      const cd = setInterval(() => {
        c--;
        if (c > 0) { big.textContent = c; sfx.tick(); return; }
        clearInterval(cd);
        sfx.go();
        run();
      }, 1000);
    } }, 'Commencer');
    action.append(startBtn);

    function run() {
      const t0 = performance.now();
      if (t.kind === 'count') {
        coachVoice.say('C\'est parti !');
        timer = setInterval(() => {
          const rem = Math.max(0, t.dur - (performance.now() - t0) / 1000);
          big.textContent = Math.ceil(rem);
          if (rem <= 3.05 && rem > 0 && Math.abs(rem - Math.round(rem)) < 0.06) sfx.tick();
          if (Math.round(rem) === 30 && Math.abs(rem - 30) < 0.06) coachVoice.say('Trente secondes.');
          if (rem <= 0) { clearInterval(timer); sfx.finish(); coachVoice.say('Stop !'); askCount(); }
        }, 50);
      } else {
        coachVoice.say('Tiens la position.');
        const stop = h('button', { class: 'btn block', onclick: () => { clearInterval(timer); sfx.finish(); save(Math.round((performance.now() - t0) / 1000)); } }, 'Stop');
        action.replaceChildren(stop);
        timer = setInterval(() => { big.textContent = Math.floor((performance.now() - t0) / 1000); }, 200);
      }
    }

    function askCount() {
      let n = 20;
      const out = h('output', { class: 'num', style: { fontSize: '44px', minWidth: '90px', textAlign: 'center' } }, n);
      const set = (v) => { n = Math.max(0, Math.min(200, v)); out.textContent = n; };
      big.textContent = '';
      action.replaceChildren(
        h('span', { class: 'label', style: { textAlign: 'center' } }, `Combien de ${t.name.toLowerCase()} ?`),
        h('div', { class: 'stepper', style: { justifyContent: 'center' } },
          h('button', { 'aria-label': 'Moins 5', onclick: () => set(n - 5) }, '−5'),
          h('button', { 'aria-label': 'Moins 1', onclick: () => set(n - 1) }, '−'),
          out,
          h('button', { 'aria-label': 'Plus 1', onclick: () => set(n + 1) }, '+'),
          h('button', { 'aria-label': 'Plus 5', onclick: () => set(n + 5) }, '+5')),
        h('button', { class: 'btn pulse block', onclick: () => save(n) }, 'Valider'));
    }

    function save(v) {
      result[t.key] = v;
      i++;
      if (i < TESTS.length) { draw(); return; }
      stage?.dispose();
      store.addTest(result);
      navigate('progres', { replace: true });
      setTimeout(() => toast('Bilan enregistré. Refais-le dans 4 à 6 semaines.'), 250);
    }
  }

  draw();
  return () => { stage?.dispose(); clearInterval(timer); };
}
