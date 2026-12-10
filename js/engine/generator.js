// Générateur de séances : structure scientifique (échauffement RAMP, circuits par
// intervalles, retour au calme), choix des exercices selon le matériel, le niveau,
// l'impact, la variété et l'alternance des zones musculaires.
import { EXERCISES, BY_ID } from '../data/exercises.js';

export const FOCUS = {
  complet: {
    name: 'Complet', short: 'Renfo + cardio en alternance',
    desc: 'Le meilleur format pour perdre du poids en gardant du muscle : un exercice de force, un exercice cardio, et ainsi de suite.',
    blocks: [
      ['squat|lunge', 'cardio', 'push', 'cardio', 'hinge|glute', 'core'],
      ['lunge|squat', 'cardio', 'pull', 'plyo|cardio', 'glute|hinge', 'core'],
      ['squat|hinge', 'cardio', 'push|pull', 'cardio', 'core', 'lunge'],
    ],
  },
  bruleur: {
    name: 'Brûle-graisses', short: 'Intervalles cardio intenses',
    desc: 'Dépense maximale en peu de temps : intervalles cardio et mouvements explosifs.',
    blocks: [
      ['cardio', 'plyo|squat', 'cardio', 'core', 'cardio', 'plyo|lunge'],
      ['cardio', 'squat|plyo', 'cardio', 'cardio', 'core', 'lunge|plyo'],
      ['plyo|cardio', 'cardio', 'core', 'cardio', 'squat', 'cardio'],
    ],
  },
  renfo: {
    name: 'Renfo', short: 'Mouvements fondamentaux',
    desc: 'Squat, charnière de hanche, poussée, tirage, fente, gainage : tout le corps travaille.',
    blocks: [
      ['squat', 'push', 'hinge', 'pull', 'lunge', 'core'],
      ['lunge', 'pull', 'glute', 'push', 'squat', 'core'],
      ['hinge', 'push|shoulder', 'squat', 'pull', 'glute', 'core'],
    ],
  },
  bas: {
    name: 'Bas du corps', short: 'Cuisses, fessiers, mollets',
    desc: 'Les plus gros muscles du corps : c\'est là que l\'on dépense le plus.',
    blocks: [
      ['squat', 'lunge', 'glute', 'cardio', 'hinge', 'calf|squat'],
      ['lunge', 'hinge', 'squat', 'cardio', 'glute', 'lunge|squat'],
      ['glute', 'squat', 'lunge', 'cardio', 'hinge', 'squat'],
    ],
  },
  haut: {
    name: 'Haut du corps', short: 'Pectoraux, dos, épaules, bras',
    desc: 'Poussées et tirages en alternance, avec du gainage et du cardio pour garder le rythme.',
    blocks: [
      ['push', 'pull', 'core', 'push|shoulder', 'pull', 'cardio'],
      ['pull', 'push', 'cardio', 'shoulder|push', 'arms|pull', 'core'],
      ['push', 'pull', 'core', 'push', 'pull', 'cardio'],
    ],
  },
  abdos: {
    name: 'Abdos & gainage', short: 'Sangle abdominale',
    desc: 'Gainage et abdos variés, entrecoupés de cardio.',
    blocks: [
      ['core', 'core', 'cardio', 'core', 'core', 'cardio'],
      ['core', 'cardio', 'core', 'core', 'cardio', 'core'],
      ['core', 'core', 'cardio', 'core', 'core', 'core'],
    ],
  },
  mobilite: {
    name: 'Mobilité', short: 'Récupération active',
    desc: 'Mouvements doux et étirements, idéal le lendemain d\'une séance intense.',
    blocks: [],
  },
};

export const FOCUS_ORDER = ['complet', 'bruleur', 'renfo', 'bas', 'haut', 'abdos', 'mobilite'];

// Paramètres d'intervalle selon l'indice de progression (1 à 3,75)
const LEVELS = [
  [1.0, 30, 30, 75],
  [1.5, 35, 25, 70],
  [2.0, 40, 20, 60],
  [2.5, 45, 20, 60],
  [3.0, 45, 15, 50],
  [3.5, 50, 15, 45],
];
export const LEVEL_MIN = 1;
export const LEVEL_MAX = 3.75;

export function intervalParams(level) {
  let row = LEVELS[0];
  for (const r of LEVELS) if (level + 1e-9 >= r[0]) row = r;
  return { work: row[1], rest: row[2], roundRest: row[3] };
}

export function levelLabel(level) {
  if (level < 1.75) return 'Débutant';
  if (level < 2.75) return 'Intermédiaire';
  return 'Avancé';
}

// ---- Hasard reproductible ----
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted(list, weights, rand) {
  const tot = weights.reduce((a, b) => a + b, 0);
  if (!tot) return null;
  let x = rand() * tot;
  for (let i = 0; i < list.length; i++) { x -= weights[i]; if (x <= 0) return list[i]; }
  return list[list.length - 1];
}

export function available(ex, opts) {
  if (ex.eq !== 'none' && !(opts.equipment || []).includes(ex.eq)) return false;
  if (opts.lowImpact && ex.impact === 'high') return false;
  return true;
}

const MAIN_CATS = new Set(['cardio', 'strength', 'core']);

function candidatesFor(slot, opts, { strictLevel = true } = {}) {
  const tags = slot.split('|');
  const maxLvl = Math.ceil(opts.level - 1e-9);
  return EXERCISES.filter((ex) =>
    (MAIN_CATS.has(ex.cat) || ex.tags.includes('cardio')) &&
    ex.tags.some((t) => tags.includes(t)) &&
    available(ex, opts) &&
    (!strictLevel || ex.lvl <= maxLvl));
}

function weightFor(ex, opts, focus) {
  let w = 1;
  if (ex.eq !== 'none') w *= 2.5; // le matériel coché est utilisé en priorité
  if (ex.lvl === Math.round(opts.level)) w *= 1.5;
  if (opts.recent?.includes(ex.id)) w *= 0.35;
  if (ex.hold && (focus === 'bruleur' || focus === 'complet')) w *= 0.5;
  if (focus === 'bruleur' && ex.tags.includes('cardio')) w *= 1.0 + ex.met / 10;
  return w;
}

// used : exercices déjà dans la séance ; inBlock : déjà dans ce circuit (jamais de doublon dans un circuit)
function pickForSlot(slot, opts, used, rand, focus, inBlock) {
  const tries = [
    () => candidatesFor(slot, opts).filter((e) => !used.has(e.id)),
    () => candidatesFor(slot, opts, { strictLevel: false }).filter((e) => !used.has(e.id) && e.lvl <= Math.ceil(opts.level) + 1),
    () => candidatesFor(slot, opts).filter((e) => !inBlock.has(e.id)),
    () => candidatesFor('cardio|core|squat|lunge', opts).filter((e) => !inBlock.has(e.id)),
    () => candidatesFor('cardio|core|squat|lunge', opts, { strictLevel: false }).filter((e) => !inBlock.has(e.id)),
  ];
  for (const t of tries) {
    const list = t();
    if (list.length) return pickWeighted(list, list.map((e) => weightFor(e, opts, focus)), rand);
  }
  return BY_ID.squat;
}

// ---- Échauffement (RAMP) et retour au calme ----
function warmupSeconds(total) {
  if (total < 20 * 60) return Math.max(120, Math.round(total * 0.15 / 30) * 30);
  if (total <= 20 * 60) return 180;
  if (total <= 25 * 60) return 210;
  if (total <= 30 * 60) return 240;
  return Math.min(300, Math.round(total * 0.12 / 30) * 30);
}
function cooldownSeconds(total) {
  if (total < 20 * 60) return 90;
  if (total <= 20 * 60) return 120;
  if (total <= 25 * 60) return 150;
  if (total <= 30 * 60) return 180;
  return Math.min(300, Math.round(total * 0.1 / 30) * 30);
}

const RAISE = ['march', 'step-jacks', 'jumping-jacks', 'shadow-boxing', 'butt-kicks', 'high-knees'];
const MOBILIZE = ['arm-circles', 'hip-circles', 'leg-swings', 'torso-twists', 'worlds-greatest', 'inchworm', 'cat-cow'];
const ACTIVATE = ['squat-reach', 'glute-bridge', 'good-morning', 'bird-dog', 'dead-bug', 'band-walk', 'donkey-kick', 'bridge-march'];

function pickFrom(ids, opts, used, rand, n) {
  const out = [];
  const pool = ids.map((id) => BY_ID[id]).filter((e) => e && available(e, opts) && e.lvl <= Math.ceil(opts.level) && !used.has(e.id));
  while (out.length < n && pool.length) {
    const i = Math.floor(rand() * pool.length);
    const [e] = pool.splice(i, 1);
    used.add(e.id);
    out.push(e.id);
  }
  return out;
}

function buildWarmup(sec, opts, rand, focus) {
  const n = Math.max(5, Math.round(sec / 30));
  const used = new Set();
  // R : élever le cardio, M : mobiliser, A : activer, P : potentialiser (cardio plus vif)
  const raise = pickFrom(['march', 'step-jacks'], opts, used, rand, 1);
  const mob = pickFrom(MOBILIZE, opts, used, rand, Math.max(2, n - 4));
  const act = pickFrom(focus === 'haut' ? ['bird-dog', 'squat-reach', 'dead-bug'] : ACTIVATE, opts, used, rand, 2);
  const pot = pickFrom(RAISE.filter((id) => id !== 'march' && id !== 'step-jacks'), opts, used, rand, 1);
  const ids = [...raise, ...mob, ...act, ...pot].slice(0, n);
  const dur = Math.floor(sec / ids.length);
  return ids.map((id, i) => ({ id, dur: i === ids.length - 1 ? sec - dur * (ids.length - 1) : dur }));
}

const STRETCH_BY_FOCUS = {
  haut: ['chest-opener', 'shoulder-stretch', 'childs-pose', 'side-stretch', 'cobra', 'downward-dog'],
  bas: ['quad-stretch', 'hamstring-stretch', 'hip-flexor-stretch', 'figure-four', 'calf-stretch', 'downward-dog'],
  abdos: ['cobra', 'childs-pose', 'side-stretch', 'hip-flexor-stretch', 'hamstring-stretch'],
  default: ['quad-stretch', 'hamstring-stretch', 'hip-flexor-stretch', 'chest-opener', 'childs-pose', 'figure-four', 'cobra', 'side-stretch', 'calf-stretch', 'shoulder-stretch'],
};

function buildCooldown(sec, opts, rand, focus) {
  const pool = [...(STRETCH_BY_FOCUS[focus] || STRETCH_BY_FOCUS.default)];
  const n = Math.max(3, Math.round(sec / 35));
  const ids = [];
  while (ids.length < n && pool.length) ids.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  // on finit toujours par la posture de l'enfant si elle est choisie : détente
  ids.sort((a, b) => (a === 'childs-pose') - (b === 'childs-pose'));
  const dur = Math.floor(sec / ids.length);
  return ids.map((id, i) => ({ id, dur: i === ids.length - 1 ? sec - dur * (ids.length - 1) : dur }));
}

// ---- Structure du bloc principal ----
export function chooseStructure(mainSec, p) {
  let best = null;
  for (let b = 1; b <= 3; b++) {
    for (let n = 3; n <= 6; n++) {
      for (let r = 1; r <= 4; r++) {
        const block = r * (n * p.work + (n - 1) * p.rest) + (r - 1) * p.roundRest;
        const total = b * block + (b - 1) * (p.roundRest + 15);
        if (total > mainSec + 15) continue;
        let score = (mainSec - total);
        score += Math.abs(r - 3) * 20 + Math.abs(n - 5) * 25 + (r === 1 ? 60 : 0) + (n === 3 ? 150 : 0);
        if (mainSec > 900 && b === 1) score += 40;
        if (b === 3 && mainSec < 1500) score += 60;
        if (!best || score < best.score) best = { b, n, r, total, score };
      }
    }
  }
  return best || { b: 1, n: 4, r: 2, total: 0 };
}

function mobilityPlan(totalSec, opts, rand) {
  // séance douce : enchaînement mobilité puis étirements, 45 s par position
  const used = new Set();
  const mob = pickFrom([...MOBILIZE, 'march', 'squat-reach', 'glute-bridge', 'bird-dog', 'dead-bug'], opts, used, rand, 99);
  const str = pickFrom(STRETCH_BY_FOCUS.default.concat(['downward-dog']), opts, used, rand, 99);
  const per = 45;
  const n = Math.max(6, Math.floor(totalSec / per));
  const nm = Math.ceil(n * 0.55);
  const ids = [...mob.slice(0, nm), ...str.slice(0, n - nm)];
  const dur = Math.floor(totalSec / ids.length);
  return ids.map((id, i) => ({ id, dur: i === ids.length - 1 ? totalSec - dur * (ids.length - 1) : dur }));
}

// opts : { minutes, focus, level, equipment, lowImpact, recent, seed }
export function generate(opts) {
  const o = { focus: 'complet', level: 1.5, equipment: [], lowImpact: false, recent: [], ...opts };
  const seed = o.seed ?? Math.floor(Math.random() * 2 ** 31);
  const rand = rng(seed);
  const total = Math.round(o.minutes * 60);
  const params = intervalParams(o.level);
  const plan = {
    id: 'p' + seed.toString(36),
    seed, minutes: o.minutes, focus: o.focus, level: o.level,
    equipment: [...o.equipment], lowImpact: o.lowImpact,
    params, warmup: [], blocks: [], cooldown: [],
  };
  if (o.focus === 'mobilite') {
    plan.cooldown = mobilityPlan(total, o, rand);
    plan.totalSec = total;
    return plan;
  }
  let W = warmupSeconds(total), C = cooldownSeconds(total);
  const main = total - W - C;
  const st = chooseStructure(main, params);
  // on ajuste échauffement et retour au calme pour tomber pile sur la durée demandée
  let residual = main - st.total;
  const addW = Math.max(-60, Math.min(60, Math.round(residual / 2)));
  W += addW; residual -= addW;
  C += residual;
  C -= 2 * TRANSITION_SEC; // transitions vers le circuit et vers le retour au calme
  plan.warmup = buildWarmup(W, o, rand, o.focus);
  plan.cooldown = buildCooldown(C, o, rand, o.focus);
  const templates = FOCUS[o.focus]?.blocks || FOCUS.complet.blocks;
  const used = new Set();
  for (let bi = 0; bi < st.b; bi++) {
    const slots = templates[bi % templates.length].slice(0, st.n);
    const inBlock = new Set();
    const items = slots.map((slot) => {
      const ex = pickForSlot(slot, o, used, rand, o.focus, inBlock);
      used.add(ex.id); inBlock.add(ex.id);
      return { id: ex.id, slot };
    });
    plan.blocks.push({ name: st.b > 1 ? `Circuit ${String.fromCharCode(65 + bi)}` : 'Circuit', rounds: st.r, items });
  }
  plan.totalSec = total;
  return plan;
}

// Exercices de remplacement pour un exercice d'un circuit
export function alternatives(plan, bi, ii) {
  const item = plan.blocks[bi].items[ii];
  const usedIds = new Set(plan.blocks.flatMap((b) => b.items.map((i) => i.id)));
  const o = { equipment: plan.equipment, lowImpact: plan.lowImpact, level: plan.level };
  const same = candidatesFor(item.slot, o, { strictLevel: false }).filter((e) => !usedIds.has(e.id));
  const others = EXERCISES.filter((e) => MAIN_CATS.has(e.cat) && available(e, o) && !usedIds.has(e.id) && !same.includes(e));
  return { same, others };
}

export function swap(plan, bi, ii, newId) {
  const p = structuredClone(plan);
  p.blocks[bi].items[ii].id = newId;
  return p;
}

// ---- Déroulé seconde par seconde ----
export const PREP_SEC = 10;
export const TRANSITION_SEC = 10;

export function timeline(plan) {
  const steps = [];
  const push = (s) => steps.push(s);
  const all = [];
  plan.warmup.forEach((w) => all.push({ phase: 'warmup', ...w }));
  const firstId = plan.warmup[0]?.id || plan.blocks[0]?.items[0]?.id || plan.cooldown[0]?.id;
  push({ kind: 'prep', phase: 'prep', id: firstId, dur: PREP_SEC });
  plan.warmup.forEach((w, i) => push({ kind: 'work', phase: 'warmup', id: w.id, dur: w.dur, idx: i, count: plan.warmup.length }));
  const p = plan.params;
  plan.blocks.forEach((b, bi) => {
    if (bi === 0 && plan.warmup.length) push({ kind: 'rest', phase: 'main', id: b.items[0].id, dur: TRANSITION_SEC, label: 'C\'est parti pour le circuit', transition: true });
    for (let r = 0; r < b.rounds; r++) {
      b.items.forEach((it, ii) => {
        push({ kind: 'work', phase: 'main', id: it.id, dur: p.work, block: bi, blocks: plan.blocks.length, round: r, rounds: b.rounds, idx: ii, count: b.items.length });
        const lastItem = ii === b.items.length - 1;
        const lastRound = r === b.rounds - 1;
        const lastBlock = bi === plan.blocks.length - 1;
        if (!lastItem) push({ kind: 'rest', phase: 'main', id: b.items[ii + 1].id, dur: p.rest, block: bi, round: r });
        else if (!lastRound) push({ kind: 'rest', phase: 'main', id: b.items[0].id, dur: p.roundRest, block: bi, round: r, label: 'Fin du tour', long: true });
        else if (!lastBlock) push({ kind: 'rest', phase: 'main', id: plan.blocks[bi + 1].items[0].id, dur: p.roundRest + 15, block: bi, label: 'Circuit suivant', long: true });
        else if (plan.cooldown.length) push({ kind: 'rest', phase: 'cooldown', id: plan.cooldown[0].id, dur: TRANSITION_SEC, label: 'Retour au calme', transition: true });
      });
    }
  });
  plan.cooldown.forEach((c, i) => push({ kind: 'work', phase: plan.focus === 'mobilite' ? 'cooldown' : 'cooldown', id: c.id, dur: c.dur, idx: i, count: plan.cooldown.length }));
  let t = 0;
  for (const s of steps) { s.start = t; t += s.dur; }
  return steps;
}

export function timelineDuration(steps) {
  return steps.reduce((a, s) => a + s.dur, 0);
}
