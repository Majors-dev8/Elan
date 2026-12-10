// Contrôle automatique des animations du coach : genoux pliés à l'envers,
// membres qui traversent le buste, la tête, un autre membre ou le sol.
// Usage : node tools/check-poses.js [id…]
import { EXERCISES } from '../js/data/exercises.js';
import { solve, poseAt, vec, SEG } from '../js/coach/pose.js';

const { sub, dot, add, mul, norm, cross } = vec;
const R = { upper: 0.054, fore: 0.044, hand: 0.045, thigh: 0.086, shin: 0.06, foot: 0.045 };
const only = process.argv.slice(2);

function segDist(p1, q1, p2, q2) {
  // distance minimale entre deux segments (échantillonnage suffisant ici)
  let best = Infinity, bi = 0, bj = 0;
  const N = 10;
  for (let i = 0; i <= N; i++) {
    const a = add(p1, mul(sub(q1, p1), i / N));
    for (let j = 0; j <= N; j++) {
      const b = add(p2, mul(sub(q2, p2), j / N));
      const d = Math.hypot(...sub(a, b));
      if (d < best) { best = d; bi = i / N; bj = j / N; }
    }
  }
  return [best, bi, bj];
}

// pénétration d'un point (rayon r) dans le buste elliptique (deux tronçons : bassin → taille → cou)
function torsoDepth(s, pt, r) {
  const part = (p0, p1, first, last) => {
    const axis = sub(p1, p0);
    const L = Math.hypot(...axis);
    const u = mul(axis, 1 / L);
    const v = sub(pt, p0);
    const t = dot(v, u);
    if ((first && t < 0.02) || (!first && t < 0) || (last && t > L + 0.02) || (!last && t > L)) return 0;
    const lat = norm(s.lat);
    const fwd = norm(cross(u, lat));
    const rl = 0.135 + r, rf = 0.135 * 0.7 + r;
    const x = dot(v, lat) / rl, y = dot(v, fwd) / rf;
    const q = x * x + y * y;
    return q < 1 ? 1 - Math.sqrt(q) : 0;
  };
  return Math.max(part(s.hip, s.waist, true, false), part(s.waist, s.neck, false, true));
}

function issues(ex, pose, s) {
  const out = [];
  const limbs = {
    bras_d: { pts: s.arm1, r: [R.upper, R.fore] }, bras_g: { pts: s.arm2, r: [R.upper, R.fore] },
    jambe_d: { pts: s.leg1, r: [R.thigh, R.shin, R.foot] }, jambe_g: { pts: s.leg2, r: [R.thigh, R.shin, R.foot] },
  };
  // genoux à l'envers
  for (const [k, leg] of [['genou_d', s.leg1], ['genou_g', s.leg2]]) {
    const th = norm(sub(leg[1], leg[0])), sh = norm(sub(leg[2], leg[1]));
    const c = dot(cross(th, sh), norm(s.lat0));
    if (c > 0.17) out.push(`${k} en hyperextension (${(Math.asin(Math.min(1, c)) * 57.3).toFixed(0)}°)`);
  }
  // sol
  for (const [name, l] of Object.entries(limbs)) {
    for (let i = 1; i < l.pts.length; i++) {
      for (const pt of [l.pts[i]]) if (pt[1] - l.r[i - 1] < -0.035) out.push(`${name}#${i} sous le sol (${pt[1].toFixed(2)})`);
    }
  }
  if (s.head[1] - SEG.head < -0.03) out.push('tête sous le sol');
  // buste et tête
  for (const [name, l] of Object.entries(limbs)) {
    const isArm = name.startsWith('bras');
    for (let i = 0; i < l.pts.length - 1; i++) {
      const a = l.pts[i], b = l.pts[i + 1];
      for (let k = 0; k <= 8; k++) {
        const p = add(a, mul(sub(b, a), k / 8));
        // la racine du membre est dans le buste par construction
        if (i === 0 && Math.hypot(...sub(p, a)) < (isArm ? 0.1 : 0.2)) continue;
        const d = torsoDepth(s, p, l.r[i]);
        if (d > 0.3) { out.push(`${name} seg${i} dans le buste (${d.toFixed(2)})`); break; }
      }
      const [dh] = segDist(a, b, s.head, s.head);
      if (dh < SEG.head + l.r[i] - 0.04 && !(isArm && i === 1)) out.push(`${name} seg${i} dans la tête`);
    }
  }
  // membres entre eux
  const names = Object.keys(limbs);
  for (let x = 0; x < names.length; x++) for (let y = x + 1; y < names.length; y++) {
    const A = limbs[names[x]], B = limbs[names[y]];
    for (let i = 0; i < A.pts.length - 1; i++) for (let j = 0; j < B.pts.length - 1; j++) {
      // cuisses entre elles au niveau du bassin : normal
      if (i === 0 && j === 0 && !names[x].startsWith('bras') && !names[y].startsWith('bras')) continue;
      const [d, bi, bj] = segDist(A.pts[i], A.pts[i + 1], B.pts[j], B.pts[j + 1]);
      const pen = A.r[i] + B.r[j] - d;
      if (pen > 0.045) out.push(`${names[x]} seg${i} × ${names[y]} seg${j} (${pen.toFixed(2)})`);
    }
  }
  return out;
}

let total = 0;
for (const ex of EXERCISES) {
  if (only.length && !only.includes(ex.id)) continue;
  const an = ex.anim;
  const found = new Map();
  const frames = an.frames.length;
  const n = Math.max(1, frames * 6);
  const dur = an.dur || 1.6;
  for (let i = 0; i < n; i++) {
    const t = frames === 1 ? 0 : (i / n) * dur;
    const pose = poseAt(an, t);
    const s = solve(pose, an);
    for (const msg of issues(ex, pose, s)) {
      const key = msg.replace(/\(.*\)/, '').trim();
      if (!found.has(key)) found.set(key, `${msg} @${(t / dur).toFixed(2)}`);
    }
  }
  if (found.size) {
    total += found.size;
    console.log(`\n${ex.id} (${ex.name})`);
    for (const v of found.values()) console.log('  - ' + v);
  }
}
console.log(`\n${total} problèmes`);
