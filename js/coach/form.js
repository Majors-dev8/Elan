// Règles de technique : on mesure les animations du coach comme le ferait un
// entraîneur (angles des genoux, alignement du dos, position des coudes…).
// Utilisé par les tests (tests/form.test.js) et par tools/check-poses.js.
//
// Repère : le coach regarde +X, Y vers le haut (voir pose.js).

import { solve, poseAt, vec } from './pose.js';

const { sub, dot, norm, add, mul } = vec;
const DEG = 180 / Math.PI;
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const mid = (a, b) => mul(add(a, b), 0.5);
const angleAt = (a, b, c) => {
  const u = norm(sub(a, b)), v = norm(sub(c, b));
  return Math.acos(Math.max(-1, Math.min(1, dot(u, v)))) * DEG;
};

// ---- Mesures ----
export const M = {
  kneeFlex: (leg) => 180 - angleAt(leg[0], leg[1], leg[2]),
  elbowFlex: (arm) => 180 - angleAt(arm[0], arm[1], arm[2]),
  // inclinaison du tibia vers l'avant (0 = vertical), dans le plan sagittal
  shinFwd: (leg) => Math.atan2(leg[1][0] - leg[2][0], leg[1][1] - leg[2][1]) * DEG,
  // inclinaison du buste vers l'avant (0 = debout)
  torsoLean: (s) => Math.atan2(s.neck[0] - s.hip[0], s.neck[1] - s.hip[1]) * DEG,
  // pied à plat : angle du pied avec l'horizontale
  footPitch: (leg) => { const d = sub(leg[3], leg[2]); return Math.atan2(-d[1], Math.hypot(d[0], d[2])) * DEG; },
  // écart (m) du bassin à la droite épaules → chevilles ; > 0 : bassin trop bas (dos creux / affaissé)
  sag: (s) => lineDev(mid(s.arm1[0], s.arm2[0]), mid(s.leg1[2], s.leg2[2]), s.hip, [0, 1, 0]),
  // genou qui rentre vers l'intérieur (m, > 0 = valgus) par rapport à la droite hanche → cheville
  valgus: (leg, side) => {
    const [h, k, a] = leg;
    const u = (k[1] - h[1]) / ((a[1] - h[1]) || 1e-6);
    const zLine = h[2] + (a[2] - h[2]) * Math.max(0, Math.min(1, u));
    return (zLine - k[2]) * side;
  },
  // ouverture des coudes : angle bras / buste dans le plan frontal du buste
  flare: (s, arm) => {
    const u = norm(sub(arm[1], arm[0]));
    return Math.atan2(Math.abs(dot(u, s.lat)), dot(u, mul(s.up, -1))) * DEG;
  },
  // bras par rapport à la verticale (0 = bras tendus au-dessus de la tête)
  armFromVertical: (arm) => { const d = norm(sub(arm[2], arm[0])); return Math.acos(Math.max(-1, Math.min(1, d[1]))) * DEG; },
};

function lineDev(a, b, p, upHint) {
  const d = norm(sub(b, a));
  const ap = sub(p, a);
  const perp = sub(ap, mul(d, dot(ap, d)));
  // signe : bassin du côté opposé à upHint (vers le sol) → positif
  const n = norm(sub(upHint, mul(d, dot(upHint, d))));
  return -dot(perp, n);
}

// ---- Échantillonnage d'une animation ----
export function samples(anim, n = 48) {
  const dur = anim.dur || 1.6;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = poseAt(anim, (i / n) * dur * (anim.frames.length > 1 ? 1 : 0.5));
    out.push(solve(p, anim));
  }
  return out;
}
const lowest = (ss, f) => ss.reduce((b, s) => (f(s) < f(b) ? s : b));
const highest = (ss, f) => ss.reduce((b, s) => (f(s) > f(b) ? s : b));
const legsOf = (s, which) => (which === 1 ? [[s.leg1, 1]] : which === 2 ? [[s.leg2, -1]] : [[s.leg1, 1], [s.leg2, -1]]);

// ---- Règles ----
// Chaque règle reçoit les poses échantillonnées et renvoie une liste de problèmes (texte).
const R = {
  // squat : profondeur, dos parallèle aux tibias, talons au sol, genoux dans l'axe
  squat({ depth = 0.14, heels = true, lean = 25 } = {}) {
    return (ss) => {
      const out = [];
      const b = lowest(ss, (s) => s.hip[1]);
      const knees = (b.leg1[1][1] + b.leg2[1][1]) / 2;
      if (depth != null && b.hip[1] - knees > depth) out.push(`pas assez profond (bassin ${(b.hip[1] - knees).toFixed(2)} m au-dessus des genoux)`);
      const shin = (M.shinFwd(b.leg1) + M.shinFwd(b.leg2)) / 2, t = M.torsoLean(b);
      if (lean != null && Math.abs(t - shin) > lean) out.push(`buste (${t.toFixed(0)}°) pas parallèle aux tibias (${shin.toFixed(0)}°)`);
      for (const s of ss) {
        for (const [leg, side] of legsOf(s)) {
          if (M.valgus(leg, side) > 0.03) { out.push('genou qui rentre vers l\'intérieur'); break; }
          if (heels && M.footPitch(leg) > 18) { out.push(`talon décollé (${M.footPitch(leg).toFixed(0)}°)`); break; }
        }
        if (out.length > 2) break;
      }
      return out;
    };
  },
  // fente : genou avant ~90°, tibia avant pas trop incliné, buste droit, genou arrière proche du sol
  lunge({ front = 1, lean = 22, backKnee = 0.22 } = {}) {
    return (ss) => {
      const out = [];
      const b = lowest(ss, (s) => s.hip[1]);
      const F = front === 1 ? b.leg1 : b.leg2, B = front === 1 ? b.leg2 : b.leg1;
      const kf = M.kneeFlex(F);
      if (kf < 70 || kf > 115) out.push(`genou avant à ${kf.toFixed(0)}° (attendu 70 à 115)`);
      const sh = M.shinFwd(F);
      if (sh > 28) out.push(`genou avant trop en avant (tibia ${sh.toFixed(0)}°)`);
      if (Math.abs(M.torsoLean(b)) > lean) out.push(`buste penché (${M.torsoLean(b).toFixed(0)}°)`);
      if (backKnee != null && B[1][1] > backKnee) out.push(`genou arrière loin du sol (${B[1][1].toFixed(2)} m)`);
      if (M.footPitch(F) > 18) out.push('talon avant décollé');
      for (const s of ss) for (const [leg, side] of legsOf(s)) if (M.valgus(leg, side) > 0.04) return [...out, 'genou qui rentre vers l\'intérieur'];
      return out;
    };
  },
  // charnière de hanche : genoux souples, bassin en arrière, buste incliné, tibias verticaux
  hinge({ maxKnee = 40, minLean = 40, leg = 0 } = {}) {
    return (ss) => {
      const out = [];
      const b = highest(ss, (s) => M.torsoLean(s));
      const t = M.torsoLean(b);
      if (t < minLean) out.push(`pas assez penché (${t.toFixed(0)}°)`);
      for (const [l] of legsOf(b, leg)) {
        const k = M.kneeFlex(l);
        if (k > maxKnee) out.push(`genou trop plié pour une charnière (${k.toFixed(0)}°)`);
        if (M.shinFwd(l) > 22) out.push(`tibia trop incliné (${M.shinFwd(l).toFixed(0)}°)`);
        if (b.hip[0] > l[2][0] + 0.02) out.push('bassin pas en arrière des pieds');
      }
      return out;
    };
  },
  // corps gainé : épaules, bassin et chevilles alignés pendant tout le mouvement
  line({ tol = 0.06 } = {}) {
    return (ss) => {
      let worst = 0;
      for (const s of ss) { const d = M.sag(s); if (Math.abs(d) > Math.abs(worst)) worst = d; }
      if (Math.abs(worst) > tol) return [worst > 0 ? `bassin affaissé (${worst.toFixed(2)} m)` : `fesses trop hautes (${(-worst).toFixed(2)} m)`];
      return [];
    };
  },
  // pompes : coudes à 30–60° du buste en bas, mains sous les épaules en haut, poitrine qui descend
  push({ depth = 60 } = {}) {
    return (ss) => {
      const out = [];
      const b = lowest(ss, (s) => s.neck[1]), top = highest(ss, (s) => s.neck[1]);
      for (const arm of [b.arm1, b.arm2]) {
        const f = M.flare(b, arm);
        if (f < 20 || f > 65) { out.push(`coudes ouverts à ${f.toFixed(0)}° (attendu 20 à 65)`); break; }
      }
      const e = M.elbowFlex(b.arm1);
      if (depth != null && e < depth) out.push(`amplitude trop faible (coudes ${e.toFixed(0)}°)`);
      for (const arm of [top.arm1, top.arm2]) if (M.elbowFlex(arm) > 25) { out.push('bras pas tendus en haut'); break; }
      return out;
    };
  },
  // pont fessier / hip thrust : en haut, épaules–bassin–genoux alignés, sans cambrer
  bridge({ tol = 0.07 } = {}) {
    return (ss) => {
      const top = highest(ss, (s) => s.hip[1]);
      const sh = mid(top.arm1[0], top.arm2[0]);
      const kn = mid(top.leg1[1], top.leg2[1]);
      const d = lineDev(sh, kn, top.hip, [0, 1, 0]);
      if (d > tol) return [`bassin pas assez haut (${d.toFixed(2)} m)`];
      if (d < -0.04) return [`dos cambré, bassin trop haut (${(-d).toFixed(2)} m)`];
      return [];
    };
  },
  // développé au-dessus de la tête : bras verticaux en haut, pas en arrière de la tête
  overhead({ tol = 22 } = {}) {
    return (ss) => {
      const top = highest(ss, (s) => (s.arm1[2][1] + s.arm2[2][1]) / 2);
      const out = [];
      for (const arm of [top.arm1, top.arm2]) {
        const v = M.armFromVertical(arm);
        if (v > tol) { out.push(`bras à ${v.toFixed(0)}° de la verticale en haut`); break; }
        if (M.elbowFlex(arm) > 25) { out.push('bras pas tendus en haut'); break; }
      }
      return out;
    };
  },
  // tirages : coude près du corps, dos plat (buste penché stable)
  row({ maxFlare = 50 } = {}) {
    return (ss) => {
      const top = highest(ss, (s) => Math.max(s.arm1[2][1], s.arm2[2][1]) - s.hip[1]);
      const out = [];
      for (const arm of [top.arm1, top.arm2]) {
        if (M.elbowFlex(arm) > 40 && M.flare(top, arm) > maxFlare) { out.push(`coude écarté du corps (${M.flare(top, arm).toFixed(0)}°)`); break; }
      }
      const leans = ss.map((s) => M.torsoLean(s));
      if (Math.max(...leans) - Math.min(...leans) > 12) out.push('le buste bouge pendant le tirage');
      return out;
    };
  },
  // jambes : aucun genou en hyperextension, pas de genou qui rentre en réception
  knees() {
    return (ss) => {
      for (const s of ss) {
        for (const [leg, side] of legsOf(s)) {
          if (leg[0][1] - leg[2][1] < 0.4) continue; // jambe pas en appui debout
          if (M.valgus(leg, side) > 0.04) return ['genou qui rentre vers l\'intérieur'];
        }
      }
      return [];
    };
  },
};

// Exercice → règles. Les exercices absents n'ont pas de critère mesurable fiable
// (étirements, mobilité, cardio libre) : ils sont seulement soumis à `knees`.
export const FORM = {
  squat: [R.squat()],
  'chair-squat': [R.squat({ depth: 0.2 })],
  'sumo-squat': [R.squat({ lean: 30 })],
  'squat-pulse': [R.squat({ depth: 0.2 })],
  'kb-goblet-squat': [R.squat()],
  'db-squat': [R.squat()],
  'band-squat': [R.squat()],
  'db-thruster': [R.squat(), R.overhead()],
  'squat-jumps': [R.squat({ depth: 0.25, heels: false })],
  'wall-sit': [R.squat({ depth: 0.06, lean: null })],
  'reverse-lunge': [R.lunge()],
  'forward-lunge': [R.lunge()],
  'split-squat': [R.lunge()],
  'db-lunge': [R.lunge()],
  'jump-lunges': [R.lunge({ backKnee: 0.3 })],
  'lunge-knee-drive': [R.lunge()],
  'bulgarian-split-squat': [R.lunge({ lean: 30, backKnee: null })],
  'good-morning': [R.hinge({ maxKnee: 30 })],
  'db-rdl': [R.hinge()],
  'kb-deadlift': [R.hinge({ maxKnee: 50 })],
  'single-leg-rdl': [R.hinge({ leg: 1, minLean: 55 })],
  'kb-swing': [R.hinge({ maxKnee: 45 })],
  'push-up': [R.line(), R.push()],
  'knee-push-up': [R.push()],
  'incline-push-up': [R.line(), R.push()],
  'wall-push-up': [R.line(), R.push({ depth: 50 })],
  'plank': [R.line()],
  'shoulder-taps': [R.line({ tol: 0.07 })],
  'plank-jacks': [R.line({ tol: 0.07 })],
  'mountain-climbers': [],
  'glute-bridge': [R.bridge()],
  'single-leg-bridge': [R.bridge()],
  'hip-thrust': [R.bridge()],
  'bridge-march': [R.bridge()],
  'db-press': [R.overhead()],
  'db-triceps': [R.overhead({ tol: 25 })],
  'db-row': [R.row()],
  'band-row': [R.row()],
};

export function checkForm(ex) {
  const ss = samples(ex.anim);
  const rules = [...(FORM[ex.id] || []), R.knees()];
  const out = [];
  for (const r of rules) for (const m of r(ss)) if (!out.includes(m)) out.push(m);
  return out;
}
