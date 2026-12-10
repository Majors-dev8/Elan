// Squelette paramétrique 3D du coach. Calcul pur (aucune dépendance), testable sous Node.
//
// Repère (mètres) : X = vers l'avant (le coach regarde +X), Y = vers le haut,
// Z = côté droit du coach. Le côté « 1 » = droite (+Z), « 2 » = gauche (−Z).
//
// Angles en degrés, absolus (dans le repère du monde) :
// - tangage θ (a, e, l, k) : 0 = vers le bas, 90 = vers l'avant, 180 = vers le haut,
//   −90 = vers l'arrière ;
// - abduction φ (A, E, L, K) : écart latéral, positif = vers l'extérieur du côté concerné.
// Direction d'un segment = (sin θ·cos φ, −cos θ·cos φ, s·sin φ), s = +1 à droite, −1 à gauche.
//
// Tronc : t (tangage : 0 debout, 90 penché à l'horizontale, −90 allongé sur le dos),
// r (inclinaison latérale, positive vers la droite), w (rotation du buste), h (tête).
// Racine : air (saut, m), dx, dz (décalage), dy.
//
// Bras relatifs au buste : avec `ar: 1` dans une pose (ou `armsRel: true` sur
// l'animation), les angles des bras sont lus dans le repère du buste au lieu
// du monde : 0 = le long du corps, 90 = devant la poitrine, 180 = dans l'axe du
// buste au-dessus de la tête. Les bras suivent alors les rotations (w), les
// inclinaisons (r) et les flexions (t) du tronc. Debout et de face, les deux
// modes donnent exactement la même pose. Valeurs intermédiaires : mélange.
//
// Clés : a1 e1 A1 E1 (bras droit), a2 e2 A2 E2 (bras gauche),
//        l1 k1 L1 K1 f1 (jambe droite), l2 k2 L2 K2 f2 (jambe gauche).

export const SEG = {
  torso: 0.52, neck: 0.1, head: 0.105,
  upper: 0.29, fore: 0.27, hand: 0.045,
  thigh: 0.43, shin: 0.42, foot: 0.15,
  shoulder: 0.18, hip: 0.095,
};

export const DEFAULT_POSE = {
  t: 0, r: 0, w: 0, h: 0,
  a1: 4, e1: 10, A1: 8, E1: 6,
  a2: 4, e2: 10, A2: 8, E2: 6,
  l1: 0, k1: 0, L1: 3, K1: 2,
  l2: 0, k2: 0, L2: 3, K2: 2,
  air: 0, dx: 0, dy: 0, dz: 0, ar: 0,
};

const R = Math.PI / 180;
const v3 = (x, y, z) => [x, y, z];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export const vec = { add, sub, mul, dot, cross, norm };

export function limbDir(theta, phi, s) {
  const t = theta * R, p = (phi || 0) * R;
  return [Math.sin(t) * Math.cos(p), -Math.cos(t) * Math.cos(p), s * Math.sin(p)];
}

// Rotation de v autour de l'axe unitaire k (Rodrigues)
function rotAxis(v, k, ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
}

// Direction d'un segment de bras dans le repère du buste
function relDir(theta, phi, s, fwd, up, lat) {
  const t = theta * R, q = (phi || 0) * R;
  return add(add(mul(fwd, Math.sin(t) * Math.cos(q)), mul(up, -Math.cos(t) * Math.cos(q))), mul(lat, s * Math.sin(q)));
}

// Calcule les positions des articulations (avant ancrage au sol)
function rawSolve(p) {
  const t = p.t * R, r = p.r * R;
  const up = norm([Math.sin(t) * Math.cos(r), Math.cos(t) * Math.cos(r), Math.sin(r)]);
  let lat0 = [0, -Math.sin(r), Math.cos(r)];
  lat0 = norm(sub(lat0, mul(up, dot(up, lat0))));
  const lat = rotAxis(lat0, up, -p.w * R); // w > 0 : épaules tournées vers la gauche
  const fwd = norm(cross(up, lat));         // direction de la poitrine
  const hip = [0, 0, 0];
  const neck = add(hip, mul(up, SEG.torso));
  const headUp = rotAxis(up, lat, -p.h * R);
  const head = add(neck, mul(headUp, SEG.neck + SEG.head * 0.85));
  const sh1 = add(add(neck, mul(lat, SEG.shoulder)), mul(up, -0.045));
  const sh2 = add(add(neck, mul(lat, -SEG.shoulder)), mul(up, -0.045));
  const hp1 = add(hip, mul(lat0, SEG.hip));
  const hp2 = add(hip, mul(lat0, -SEG.hip));
  // poids du repère du buste, bras par bras (ar1 / ar2 l'emportent sur ar)
  const clamp01 = (x) => Math.max(0, Math.min(1, x || 0));
  const armDir = (th, ph, s, ar) => {
    const w = limbDir(th, ph, s);
    if (!ar) return w;
    const r = relDir(th, ph, s, fwd, up, lat);
    return ar === 1 ? r : norm(add(mul(w, 1 - ar), mul(r, ar)));
  };
  const arm = (sh, a, e, A, E, s) => {
    const ar = clamp01(s > 0 ? (p.ar1 ?? p.ar) : (p.ar2 ?? p.ar));
    const el = add(sh, mul(armDir(a, A, s, ar), SEG.upper));
    const ha = add(el, mul(armDir(e, E, s, ar), SEG.fore));
    return [sh, el, ha];
  };
  const leg = (hp, l, k, L, K, f, s) => {
    const kn = add(hp, mul(limbDir(l, L, s), SEG.thigh));
    const an = add(kn, mul(limbDir(k, K, s), SEG.shin));
    const toe = add(an, mul(limbDir(f ?? k + 90, (K || 0) * 0.5 + 6, s), SEG.foot));
    return [hp, kn, an, toe];
  };
  return {
    hip, neck, head, up, lat, lat0, fwd, headUp,
    arm1: arm(sh1, p.a1, p.e1, p.A1, p.E1, 1),
    arm2: arm(sh2, p.a2, p.e2, p.A2, p.E2, -1),
    leg1: leg(hp1, p.l1, p.k1, p.L1, p.K1, p.f1, 1),
    leg2: leg(hp2, p.l2, p.k2, p.L2, p.K2, p.f2, -1),
  };
}

// Rayon approximatif de chaque point (pour l'appui au sol)
const RAD = { head: SEG.head, hand: 0.045, foot: 0.04, knee: 0.06, elbow: 0.05, hip: 0.12, neck: 0.12 };

function contactPoints(s) {
  return [
    [s.head, RAD.head], [s.hip, RAD.hip], [s.neck, RAD.neck],
    [s.arm1[1], RAD.elbow], [s.arm2[1], RAD.elbow], [s.arm1[2], RAD.hand], [s.arm2[2], RAD.hand],
    [s.leg1[1], RAD.knee], [s.leg2[1], RAD.knee], [s.leg1[2], RAD.foot], [s.leg2[2], RAD.foot],
    [s.leg1[3], 0.03], [s.leg2[3], 0.03],
  ];
}

function mapAll(s, fn) {
  const o = { ...s };
  for (const k of ['hip', 'neck', 'head']) o[k] = fn(s[k]);
  for (const k of ['arm1', 'arm2', 'leg1', 'leg2']) o[k] = s[k].map(fn);
  return o;
}

// opts : { anchor: 'hip'|'feet'|'foot1'|'hands'|'center', hang: hauteur de barre, floor: hauteur }
// opts.plant : { pole } → les mains restent où elles sont dans la première image
// (pompes, dips…) : les bras sont recalculés à chaque instant de l'animation.
export function solve(pose, opts = {}) {
  if (opts.plant && opts.frames) pose = keepHands(opts.frames[0], pose, opts.plant.pole);
  const p = { ...DEFAULT_POSE, ...(opts.armsRel ? { ar: 1 } : {}), ...pose };
  const s = rawSolve(p);
  let oy;
  if (opts.hang != null) {
    const hy = Math.max(s.arm1[2][1], s.arm2[2][1]);
    oy = opts.hang - hy - 0.02;
  } else if (opts.handsAt != null) {
    // mains posées sur un support (chaise) à une hauteur donnée
    oy = opts.handsAt - (s.arm1[2][1] + s.arm2[2][1]) / 2;
  } else {
    let minY = Infinity;
    for (const [pt, rad] of contactPoints(s)) minY = Math.min(minY, pt[1] - rad);
    oy = -minY + (p.air || 0);
  }
  let ox = 0;
  const a = opts.anchor || 'hip';
  if (a === 'feet') ox = -(s.leg1[2][0] + s.leg2[2][0]) / 2;
  else if (a === 'foot1') ox = -s.leg1[2][0];
  else if (a === 'foot2') ox = -s.leg2[2][0];
  else if (a === 'hands') ox = -(s.arm1[2][0] + s.arm2[2][0]) / 2;
  else if (a === 'center') {
    let mn = Infinity, mx = -Infinity;
    for (const [pt] of contactPoints(s)) { mn = Math.min(mn, pt[0]); mx = Math.max(mx, pt[0]); }
    ox = -(mn + mx) / 2;
  }
  ox += (opts.dx || 0) + (p.dx || 0);
  oy += p.dy || 0;
  const oz = p.dz || 0;
  const out = mapAll(s, (q) => [q[0] + ox, q[1] + oy, q[2] + oz]);
  return out;
}

export function lerpPose(a, b, u) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    // le mode « bras relatifs » absent d'une image vaut 0 (bras dans le repère du monde)
    if (k === 'ar' || k === 'ar1' || k === 'ar2') {
      const ga = (x) => x[k] ?? (k === 'ar' ? 0 : x.ar ?? 0);
      o[k] = ga(a) + (ga(b) - ga(a)) * u;
      continue;
    }
    const va = a[k] ?? b[k] ?? DEFAULT_POSE[k];
    const vb = b[k] ?? a[k] ?? DEFAULT_POSE[k];
    o[k] = typeof va === 'number' && typeof vb === 'number' ? va + (vb - va) * u : va;
  }
  return o;
}

const ease = (u) => 0.5 - 0.5 * Math.cos(Math.PI * u);

// Pose à l'instant `time` (s) d'une animation { frames, dur, loop, hold }
export function poseAt(anim, time) {
  const frames = anim.frames;
  if (frames.length === 1) {
    // respiration légère sur les postures tenues
    const b = Math.sin(time * 2.2) * 0.6;
    return { ...frames[0], h: (frames[0].h || 0) + b, t: (frames[0].t || 0) + b * 0.4 };
  }
  const dur = anim.dur || 1.6;
  // cycle : la dernière image équivaut à la première (ex. 0° → 360°)
  const seq = anim.cycle ? frames : anim.loop ? [...frames, frames[0]] : [...frames, ...frames.slice(0, -1).reverse()];
  const segs = seq.length - 1;
  const ph = (((time % dur) + dur) % dur) / dur * segs;
  const i = Math.min(segs - 1, Math.floor(ph));
  const hold = anim.hold ?? 0.15;
  let u = ph - i;
  u = Math.min(1, Math.max(0, (u - hold / 2) / (1 - hold)));
  return lerpPose(seq[i], seq[i + 1], ease(u));
}

// Boîte englobante d'une animation (pour cadrer la caméra)
export function animBounds(anim) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  const n = Math.max(8, anim.frames.length * 6);
  for (let i = 0; i < n; i++) {
    const s = solve(poseAt(anim, (i / n) * (anim.dur || 1.6)), anim);
    const pts = [s.hip, s.neck, s.head, ...s.arm1, ...s.arm2, ...s.leg1, ...s.leg2];
    for (const q of pts) for (let j = 0; j < 3; j++) { mn[j] = Math.min(mn[j], q[j]); mx[j] = Math.max(mx[j], q[j]); }
  }
  mx[1] += SEG.head; mn[1] = Math.min(mn[1], 0);
  return { min: mn, max: mx };
}

// ---------------------------------------------------------------------------
// Placement des mains par cinématique inverse (calculé une fois, au chargement
// des exercices). On donne la position voulue de la main, l'épaule et le coude
// s'en déduisent. Coordonnées relatives au bassin, avant la mise au sol.

const DEG = 180 / Math.PI;

// Pose brute (sans ancrage) : utile pour connaître épaules, pieds, genoux
export function rawPose(pose) {
  return rawSolve({ ...DEFAULT_POSE, ...pose });
}

// Hauteur du sol sous une pose dont les jambes portent le poids
// (tout le corps sauf les bras, qui restent à placer)
export function floorOf(pose) {
  const s = rawPose(pose);
  let y = Math.min(s.hip[1] - RAD.hip, s.neck[1] - RAD.neck, s.head[1] - RAD.head);
  for (const leg of [s.leg1, s.leg2]) {
    y = Math.min(y, leg[1][1] - RAD.knee, leg[2][1] - RAD.foot, leg[3][1] - 0.03);
  }
  return y;
}

// direction → angles (tangage θ, abduction φ) pour le côté s (+1 droite, −1 gauche)
function toAngles(d, s) {
  const phi = Math.asin(Math.max(-1, Math.min(1, s * d[2])));
  const theta = Math.atan2(d[0], -d[1]);
  return [Math.round(theta * DEG * 10) / 10, Math.round(phi * DEG * 10) / 10];
}

// Angles d'un bras pour amener la main en `target`, le coude orienté vers `pole`
export function reach(pose, side, target, pole = [-1, 0, 0]) {
  const s = rawPose(pose);
  const sign = side === 1 ? 1 : -1;
  const S = (side === 1 ? s.arm1 : s.arm2)[0];
  const u = SEG.upper, f = SEG.fore;
  let v = sub(target, S);
  let d = Math.hypot(...v);
  const n = mul(v, 1 / (d || 1));
  d = Math.max(Math.abs(u - f) + 0.01, Math.min(u + f - 0.002, d));
  const cosA = (u * u + d * d - f * f) / (2 * u * d);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  let m = sub(pole, mul(n, dot(pole, n)));
  if (Math.hypot(...m) < 1e-6) m = [0, 1, 0];
  m = norm(m);
  const elbow = add(S, mul(add(mul(n, cosA), mul(m, sinA)), u));
  const hand = add(S, mul(n, d));
  const [a, A] = toAngles(norm(sub(elbow, S)), sign);
  const [e, E] = toAngles(norm(sub(hand, elbow)), sign);
  return side === 1 ? { a1: a, e1: e, A1: A, E1: E } : { a2: a, e2: e, A2: A, E2: E };
}

// Angles d'une jambe pour amener la cheville en `target`, le genou orienté vers `pole`
export function reachLeg(pose, side, target, pole = [1, 0, 0]) {
  const s = rawPose(pose);
  const sign = side === 1 ? 1 : -1;
  const H = (side === 1 ? s.leg1 : s.leg2)[0];
  const u = SEG.thigh, f = SEG.shin;
  const v = sub(target, H);
  let d = Math.hypot(...v);
  const n = mul(v, 1 / (d || 1));
  d = Math.max(Math.abs(u - f) + 0.01, Math.min(u + f - 0.002, d));
  const cosA = (u * u + d * d - f * f) / (2 * u * d);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  let m = sub(pole, mul(n, dot(pole, n)));
  if (Math.hypot(...m) < 1e-6) m = [1, 0, 0];
  m = norm(m);
  const knee = add(H, mul(add(mul(n, cosA), mul(m, sinA)), u));
  const ankle = add(H, mul(n, d));
  const [l, L] = toAngles(norm(sub(knee, H)), sign);
  const [k, K] = toAngles(norm(sub(ankle, knee)), sign);
  return side === 1 ? { l1: l, k1: k, L1: L, K1: K } : { l2: l, k2: k, L2: L, K2: K };
}

// Garde les chevilles au même endroit (par rapport au cou) que dans `ref` :
// pour les mouvements où les épaules et les pieds restent en appui (hip thrust…)
export function keepFeet(ref, pose, pole = [1, 0, 0]) {
  const a = rawPose(ref), b = rawPose(pose);
  const t1 = add(b.neck, sub(a.leg1[2], a.neck)), t2 = add(b.neck, sub(a.leg2[2], a.neck));
  const o = { ...pose, ...reachLeg(pose, 1, t1, pole) };
  return { ...o, ...reachLeg(pose, 2, t2, [pole[0], pole[1], -pole[2]]) };
}

// Pose complétée avec les deux mains placées (h1 = main droite, h2 = main gauche)
export function withHands(pose, { h1, h2, pole, pole1, pole2 }) {
  const o = { ...pose };
  if (h1) Object.assign(o, reach(pose, 1, h1, pole1 || pole));
  if (h2) Object.assign(o, reach(pose, 2, h2, (pole2 || pole) && mirrorZ(pole2 || pole, !pole2)));
  return o;
}
const mirrorZ = (p, doIt) => (doIt ? [p[0], p[1], -p[2]] : p);

// Mains posées au sol à `x` devant le bassin, écartées de ±z
export function handsOnFloor(pose, { x, z = 0.2, pole = [-1, 0, 0.4], y = 0 }) {
  const fy = floorOf(pose) + RAD.hand + y;
  return withHands(pose, { h1: [x, fy, z], h2: [x, fy, -z], pole });
}

// Garde les mains au même endroit (par rapport aux pieds) que dans `ref` :
// pour les mouvements où les mains restent posées (pompes, pompes piquées…)
export function keepHands(ref, pose, pole = [-1, 0, 0.4]) {
  const a = rawPose(ref), b = rawPose(pose);
  const fa = mul(add(a.leg1[2], a.leg2[2]), 0.5), fb = mul(add(b.leg1[2], b.leg2[2]), 0.5);
  const h1 = add(fb, sub(a.arm1[2], fa)), h2 = add(fb, sub(a.arm2[2], fa));
  return withHands(pose, { h1, h2, pole });
}
