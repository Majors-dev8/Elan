import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, timeline } from '../js/engine/generator.js';
import { Runner } from '../js/player/runner.js';

function setup(opts = {}) {
  const plan = generate({ minutes: 20, focus: 'complet', level: 2, seed: 5 });
  const steps = timeline(plan);
  let t = 0;
  const events = [];
  const r = new Runner(steps, { now: () => t, onEvent: (e) => events.push(e), ...opts });
  const advance = (sec, dt = 0.1) => { for (let x = 0; x < sec; x += dt) { t += dt * 1000; r.tick(); } };
  return { r, steps, events, advance, setT: (v) => { t = v; }, getT: () => t };
}

test('déroule toute la séance et se termine', () => {
  const { r, steps, events, advance } = setup();
  r.start();
  advance(r.total + 2, 0.25);
  assert.ok(r.done);
  const end = events.find((e) => e.type === 'end');
  assert.equal(end.completed, true);
  const stepEvents = events.filter((e) => e.type === 'step');
  assert.equal(stepEvents.length, steps.length, 'chaque étape est annoncée une fois');
});

test('la pause arrête le temps', () => {
  const { r, advance, setT, getT } = setup();
  r.start();
  advance(4);
  r.pause();
  const before = r.elapsedTotal();
  setT(getT() + 60000);
  r.tick();
  assert.equal(r.elapsedTotal(), before);
  r.start();
  advance(1);
  assert.ok(Math.abs(r.elapsedTotal() - before - 1) < 0.2);
});

test('rattrape le temps après une mise en veille (pas de dérive)', () => {
  const { r, setT } = setup();
  r.start();
  setT(95 * 1000); // 95 s d'un coup
  r.tick();
  assert.ok(Math.abs(r.elapsedTotal() - 95) < 0.01, `écoulé ${r.elapsedTotal()}`);
});

test('bips 3-2-1 et annonces', () => {
  const { r, events, advance } = setup();
  r.start();
  advance(12);
  const beeps = events.filter((e) => e.type === 'beep').map((e) => e.n);
  assert.deepEqual(beeps.slice(0, 3), [3, 2, 1]);
  assert.ok(events.some((e) => e.type === 'say' && /Prépare-toi/.test(e.text)));
});

test('passer à l\'exercice suivant saute la récupération', () => {
  const { r, steps, advance } = setup();
  r.start();
  const firstMain = steps.findIndex((s) => s.phase === 'main' && s.kind === 'work');
  r.goTo(firstMain);
  r.next();
  assert.equal(r.step.kind, 'work');
  assert.equal(r.index, firstMain + 2);
  advance(1);
});
