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
  air: 0, dx: 0, dy: 0, dz: 0,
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
  const arm = (sh, a, e, A, E, s) => {
    const el = add(sh, mul(limbDir(a, A, s), SEG.upper));
    const ha = add(el, mul(limbDir(e, E, s), SEG.fore));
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
export function solve(pose, opts = {}) {
  const p = { ...DEFAULT_POSE, ...pose };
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
