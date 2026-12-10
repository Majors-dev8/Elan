import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, timeline, timelineDuration, intervalParams, FOCUS_ORDER, alternatives, swap, PREP_SEC } from '../js/engine/generator.js';
import { estimateKcal, progress, weekSummary, weekStreak, suggestion } from '../js/engine/metrics.js';
import { EXERCISES, BY_ID } from '../js/data/exercises.js';
import { solve, poseAt, animBounds } from '../js/coach/pose.js';

const ids = (plan) => plan.blocks.flatMap((b) => b.items.map((i) => i.id));

test('chaque séance dure exactement la durée demandée', () => {
  for (const focus of FOCUS_ORDER) {
    for (const minutes of [10, 15, 20, 25, 30, 40, 45, 60]) {
      for (const level of [1, 1.5, 2, 2.5, 3, 3.5, 3.75]) {
        const plan = generate({ minutes, focus, level, seed: 42 });
        const steps = timeline(plan);
        const dur = timelineDuration(steps) - PREP_SEC;
        assert.equal(dur, minutes * 60, `${focus} ${minutes} min niveau ${level} : ${dur}s`);
        assert.ok(steps.every((s) => s.dur > 0), 'pas d\'étape vide');
      }
    }
  }
});

test('respecte le matériel disponible', () => {
  for (let seed = 0; seed < 200; seed++) {
    const plan = generate({ minutes: 30, focus: FOCUS_ORDER[seed % 6], level: 3, equipment: [], seed });
    for (const s of timeline(plan)) assert.equal(BY_ID[s.id].eq, 'none', `${s.id} demande du matériel`);
  }
});

test('utilise le matériel coché', () => {
  let withEq = 0;
  for (let seed = 0; seed < 50; seed++) {
    const plan = generate({ minutes: 30, focus: 'renfo', level: 2, equipment: ['db', 'band'], seed });
    if (ids(plan).some((id) => ['db', 'band'].includes(BY_ID[id].eq))) withEq++;
  }
  assert.ok(withEq >= 45, `matériel utilisé dans ${withEq}/50 séances`);
});

test('option sans saut : aucun exercice à impact', () => {
  for (let seed = 0; seed < 200; seed++) {
    const plan = generate({ minutes: 25, focus: 'bruleur', level: 3, lowImpact: true, seed });
    for (const s of timeline(plan)) assert.equal(BY_ID[s.id].impact, 'low', `${s.id} saute`);
  }
});

test('pas de doublon dans un circuit, niveau respecté', () => {
  for (let seed = 0; seed < 200; seed++) {
    const plan = generate({ minutes: 30, focus: FOCUS_ORDER[seed % 6], level: 1, seed });
    for (const b of plan.blocks) {
      const list = b.items.map((i) => i.id);
      assert.equal(new Set(list).size, list.length, 'doublon : ' + list.join(','));
    }
    for (const id of ids(plan)) assert.ok(BY_ID[id].lvl <= 2, `${id} trop difficile pour un débutant`);
  }
});

test('alternance : jamais deux exercices du même groupe à la suite en Complet', () => {
  const zone = (id) => {
    const t = BY_ID[id].tags;
    if (t.includes('cardio') || t.includes('plyo')) return 'cardio';
    return 'force';
  };
  for (let seed = 0; seed < 100; seed++) {
    const plan = generate({ minutes: 25, focus: 'complet', level: 2, seed });
    for (const b of plan.blocks) {
      for (let i = 1; i < b.items.length - 1; i++) {
        if (i % 2 === 1) assert.equal(zone(b.items[i].id), 'cardio', b.items.map((x) => x.id).join(','));
      }
    }
  }
});

test('les paramètres d\'intervalle suivent le niveau', () => {
  assert.deepEqual(intervalParams(1), { work: 30, rest: 30, roundRest: 75 });
  assert.deepEqual(intervalParams(2), { work: 40, rest: 20, roundRest: 60 });
  assert.equal(intervalParams(3.75).work, 50);
});

test('remplacement d\'un exercice', () => {
  const plan = generate({ minutes: 20, focus: 'complet', level: 2, seed: 7 });
  const { same } = alternatives(plan, 0, 0);
  assert.ok(same.length > 0);
  const p2 = swap(plan, 0, 0, same[0].id);
  assert.equal(p2.blocks[0].items[0].id, same[0].id);
  assert.notEqual(plan.blocks[0].items[0].id, same[0].id, 'le plan d\'origine est intact');
});

test('calories : ordre de grandeur réaliste', () => {
  const plan = generate({ minutes: 30, focus: 'bruleur', level: 2.5, seed: 3 });
  const k = estimateKcal(timeline(plan), 75);
  assert.ok(k > 180 && k < 450, `30 min intenses à 75 kg : ${k} kcal`);
});

test('autorégulation par l\'effort perçu', () => {
  assert.equal(progress(2, 4, true).level, 2.25);
  assert.equal(progress(2, 7, true).level, 2);
  assert.equal(progress(2, 9, true).level, 1.75);
  assert.equal(progress(2, 7, false).level, 1.75); // écourtée et difficile
  assert.equal(progress(2, 4, false).level, 2); // écourtée mais facile : pas de hausse non plus
  assert.equal(progress(1, 10, true).level, 1);
  assert.equal(progress(3.75, 2, true).level, 3.75);
});

test('résumé de la semaine et série', () => {
  const now = new Date('2026-12-10T12:00:00'); // jeudi
  const s = (d, min) => ({ date: new Date(d).toISOString(), actualSec: min * 60, kcal: 100 });
  const sessions = [s('2026-12-08T08:00', 25), s('2026-12-09T08:00', 30), s('2026-12-01T08:00', 20), s('2026-12-02T08:00', 20), s('2026-12-04T08:00', 20)];
  const w = weekSummary(sessions, now);
  assert.equal(w.minutes, 55);
  assert.equal(w.sessions, 2);
  assert.equal(w.days[1].minutes, 25); // mardi
  assert.equal(weekStreak(sessions, 3, now), 1); // semaine passée OK, semaine en cours pas encore
});

test('suggestion : récupération après une séance très dure', () => {
  const now = new Date('2026-12-10T18:00:00');
  const last = { date: new Date('2026-12-09T19:00:00').toISOString(), actualSec: 1500, rpe: 9, focus: 'bruleur' };
  assert.equal(suggestion([last], { preferredMinutes: 25 }, now).focus, 'mobilite');
  const easy = { ...last, rpe: 6 };
  assert.equal(suggestion([easy], { preferredMinutes: 25 }, now).focus, 'renfo');
});

test('toutes les animations se calculent sans erreur', () => {
  for (const ex of EXERCISES) {
    const b = animBounds(ex.anim);
    for (const v of [...b.min, ...b.max]) assert.ok(Number.isFinite(v), ex.id);
    const s = solve(poseAt(ex.anim, 0.37), ex.anim);
    assert.ok(Number.isFinite(s.head[1]), ex.id);
    assert.ok(ex.steps.length >= 2 && ex.cues.length >= 1, `${ex.id} : consignes manquantes`);
    if (ex.easier) assert.ok(BY_ID[ex.easier], `${ex.id} : variante facile inconnue ${ex.easier}`);
    if (ex.harder) assert.ok(BY_ID[ex.harder], `${ex.id} : variante difficile inconnue ${ex.harder}`);
  }
});
