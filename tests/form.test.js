// Technique du coach 3D : chaque animation respecte les règles d'un entraîneur
// (voir js/coach/form.js), et l'interpolation ne fige pas les mouvements.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, BY_ID } from '../js/data/exercises.js';
import { checkForm } from '../js/coach/form.js';
import { lerpPose, poseAt, DEFAULT_POSE } from '../js/coach/pose.js';

test('technique : toutes les animations respectent les règles', () => {
  const bad = [];
  for (const ex of EXERCISES) {
    const r = checkForm(ex);
    if (r.length) bad.push(`${ex.id} : ${r.join(' ; ')}`);
  }
  assert.deepEqual(bad, []);
});

test('une valeur absente d\'une image vaut la valeur neutre, pas celle de l\'autre image', () => {
  const p = lerpPose({ L1: 3 }, { L1: 17, K1: 17 }, 0);
  assert.equal(p.K1, DEFAULT_POSE.K1);
  // le pied absent reste perpendiculaire au tibia de son image
  assert.equal(lerpPose({ k1: -20 }, { k1: 0, f1: 120 }, 0).f1, 70);
});

test('les fentes bougent vraiment (debout → fente)', () => {
  const a = BY_ID['reverse-lunge'].anim;
  assert.ok(Math.abs(poseAt(a, 0).l1 - poseAt(a, a.dur / 2).l1) > 60);
});

test('vignette d\'une posture tenue : instant valide', async () => {
  const { frameTime } = await import('../js/coach/pose.js');
  assert.equal(frameTime({ frames: [{}] }, 0), 0);
  assert.ok(Number.isFinite(frameTime(BY_ID.burpees.anim, BY_ID.burpees.anim.key)));
});
