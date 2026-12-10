// Rendu 3D du coach avec three.js : athlète en volumes galbés (bassin et buste articulés).
import * as THREE from 'three';
import { solve, poseAt, animBounds, frameTime, SEG, vec } from './pose.js';

const COLORS = {
  skin: 0xc98f6e,
  top: 0xf3f4f8,
  stripe: 0xe8335f,
  legs: 0x1b1e33,
  shoe: 0xffffff,
  sole: 0xe8335f,
  hair: 0x2b2231,
  metal: 0x2a2e45,
  chair: 0x3c4262,
  band: 0x2faf83,
  mat: 0x1b1e33,
};

const Y = new THREE.Vector3(0, 1, 0);
const tmpV = new THREE.Vector3();
const tmpM = new THREE.Matrix4();
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02, ...extra });
}

// Segment cylindrique arrondi d'une longueur fixe
function capsule(radius, length, material) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, 14), material);
  m.castShadow = true;
  m.userData.len = length;
  return m;
}
function placeSeg(mesh, a, b) {
  const pa = V(a), pb = V(b);
  mesh.position.copy(pa).add(pb).multiplyScalar(0.5);
  tmpV.copy(pb).sub(pa);
  const len = tmpV.length();
  if (len > 1e-6) mesh.quaternion.setFromUnitVectors(Y, tmpV.normalize());
  // segments de longueur variable (élastiques, corde)
  if (mesh.userData.stretch) mesh.scale.set(1, len, 1);
}
function sphere(r, material, ws = 18, hs = 14) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), material);
  m.castShadow = true;
  return m;
}
function basis(mesh, x, y, z) {
  tmpM.makeBasis(V(x), V(y), V(z));
  mesh.quaternion.setFromRotationMatrix(tmpM);
}

// Volume de révolution galbé : profil [rayon, t] avec t de 0 (début) à 1 (fin du segment).
// La longueur réelle est appliquée par l'échelle Y ; les rayons restent absolus.
function lathe(profile, material, segs = 22) {
  const pts = profile.map(([r, t]) => new THREE.Vector2(r, t));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, segs), material);
  m.castShadow = true;
  return m;
}
// Oriente un volume de a vers b, la section elliptique alignée sur `side` (latéral)
function placeShape(mesh, a, b, side, depth = 1) {
  const pa = V(a);
  mesh.position.copy(pa);
  const y = vec.sub(b, a);
  const L = Math.hypot(...y) || 1e-6;
  const yn = vec.mul(y, 1 / L);
  let x = vec.sub(side, vec.mul(yn, vec.dot(side, yn)));
  if (Math.hypot(...x) < 1e-4) x = Math.abs(yn[1]) < 0.9 ? vec.norm(vec.cross(yn, [0, 1, 0])) : [1, 0, 0];
  x = vec.norm(x);
  const z = vec.cross(x, yn);
  basis(mesh, x, yn, z);
  mesh.scale.set(1, L, depth);
}
// Ellipsoïde orienté (mains, chaussures)
function placeEllipsoid(mesh, center, ax, ay, sx, sy, sz) {
  mesh.position.copy(V(center));
  const y = vec.norm(ay);
  let x = vec.sub(ax, vec.mul(y, vec.dot(ax, y)));
  if (Math.hypot(...x) < 1e-4) x = Math.abs(y[1]) < 0.9 ? vec.cross(y, [0, 1, 0]) : [1, 0, 0];
  x = vec.norm(x);
  basis(mesh, x, y, vec.cross(x, y));
  mesh.scale.set(sx, sy, sz);
}

// Profils anatomiques (rayon en m, position relative le long du segment)
const PROFILE = {
  // bassin (le long du bas du dos, depuis l'articulation des hanches)
  pelvis: [[0.001, -0.5], [0.085, -0.46], [0.13, -0.3], [0.148, -0.05], [0.146, 0.2], [0.132, 0.5], [0.12, 0.8], [0.117, 1], [0.001, 1.02]],
  // buste (depuis la taille jusqu'au cou)
  chest: [[0.001, -0.25], [0.117, -0.22], [0.115, 0], [0.122, 0.2], [0.14, 0.42], [0.154, 0.64], [0.158, 0.8], [0.142, 0.92], [0.095, 1.02], [0.001, 1.06]],
  upper: [[0.001, -0.08], [0.05, -0.04], [0.054, 0.12], [0.052, 0.4], [0.046, 0.72], [0.04, 0.95], [0.001, 1.05]],
  fore: [[0.001, -0.06], [0.04, -0.02], [0.043, 0.22], [0.04, 0.45], [0.032, 0.78], [0.026, 0.98], [0.001, 1.04]],
  thigh: [[0.001, -0.12], [0.075, -0.08], [0.09, 0.08], [0.087, 0.3], [0.078, 0.6], [0.064, 0.86], [0.056, 0.98], [0.001, 1.06]],
  shin: [[0.001, -0.06], [0.054, -0.02], [0.058, 0.12], [0.061, 0.28], [0.052, 0.55], [0.04, 0.85], [0.036, 0.98], [0.001, 1.04]],
  neck: [[0.001, -0.1], [0.05, -0.05], [0.046, 0.3], [0.044, 0.8], [0.001, 1.05]],
};

function buildBody() {
  const g = new THREE.Group();
  const skin = mat(COLORS.skin, { roughness: 0.5 });
  const top = mat(COLORS.top, { roughness: 0.82 });
  const legs = mat(COLORS.legs, { roughness: 0.7 });
  const shoe = mat(COLORS.shoe, { roughness: 0.5 });
  const sole = mat(COLORS.sole, { roughness: 0.5 });
  const hair = mat(COLORS.hair, { roughness: 0.9 });
  const stripe = mat(COLORS.stripe, { roughness: 0.6 });

  const b = {};
  b.pelvis = lathe(PROFILE.pelvis, legs, 28);
  b.chest = lathe(PROFILE.chest, top, 30);
  b.band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 30, 1, true), stripe);
  b.neck = lathe(PROFILE.neck, skin, 16);
  b.head = sphere(SEG.head, skin, 28, 22);
  b.hair = new THREE.Mesh(new THREE.SphereGeometry(SEG.head * 1.06, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), hair);
  b.hair.castShadow = true;
  b.bun = sphere(0.045, hair);
  b.nose = sphere(0.02, skin, 10, 8);
  const side = () => ({
    shoulder: sphere(0.066, skin, 20, 16),
    upper: lathe(PROFILE.upper, skin),
    elbow: sphere(0.041, skin, 16, 12),
    fore: lathe(PROFILE.fore, skin),
    hand: sphere(1, skin, 16, 12),
    thumb: capsule(0.014, 0.035, skin),
    thigh: lathe(PROFILE.thigh, legs),
    knee: sphere(0.057, legs, 18, 14),
    shin: lathe(PROFILE.shin, legs),
    ankle: sphere(0.036, legs, 12, 10),
    foot: sphere(1, shoe, 20, 14),
    sole: sphere(1, sole, 20, 10),
  });
  b.s1 = side();
  b.s2 = side();
  for (const k of ['pelvis', 'chest', 'band', 'neck', 'head', 'hair', 'bun', 'nose']) g.add(b[k]);
  for (const s of [b.s1, b.s2]) for (const k in s) g.add(s[k]);
  g.userData.parts = b;
  return g;
}

function updateBody(g, s) {
  const b = g.userData.parts;
  const { hip, waist, neck } = s;
  // bassin (suit le bas du dos) et buste (suit le haut du dos) : la colonne peut se courber
  placeShape(b.pelvis, hip, waist, s.lat0, 0.72);
  b.pelvis.scale.y = SEG.lumbar;
  placeShape(b.chest, waist, neck, s.lat, 0.66);
  // ceinture du legging, au-dessus du bassin
  const fwd0 = vec.norm(vec.cross(s.pup, s.lat0));
  b.band.position.copy(V(vec.add(hip, vec.mul(s.pup, SEG.lumbar * 0.86))));
  basis(b.band, fwd0, s.pup, s.lat0);
  b.band.scale.set(0.118 * 0.73, 0.03, 0.121);
  // cou et tête
  placeShape(b.neck, vec.add(neck, vec.mul(s.headUp, -0.03)), vec.add(neck, vec.mul(s.headUp, 0.11)), s.lat, 0.95);
  b.head.position.copy(V(s.head));
  const hf = vec.norm(vec.cross(s.headUp, s.lat));
  basis(b.head, hf, s.headUp, s.lat);
  b.head.scale.set(1, 1.1, 0.9);
  b.hair.position.copy(V(vec.add(s.head, vec.add(vec.mul(hf, -0.012), vec.mul(s.headUp, 0.012)))));
  // la calotte couvre le dessus et l'arrière du crâne
  const hairUp = vec.norm(vec.add(s.headUp, vec.mul(hf, -0.55)));
  basis(b.hair, vec.norm(vec.cross(hairUp, s.lat)), hairUp, s.lat);
  b.hair.scale.set(1.02, 1.05, 0.93);
  b.bun.position.copy(V(vec.add(s.head, vec.add(vec.mul(hf, -0.11), vec.mul(s.headUp, 0.05)))));
  b.nose.position.copy(V(vec.add(s.head, vec.add(vec.mul(hf, 0.1), vec.mul(s.headUp, -0.01)))));
  // membres
  const limbs = (parts, arm, leg, sgn) => {
    const lat = vec.mul(s.lat, sgn), lat0 = vec.mul(s.lat0, sgn);
    parts.shoulder.position.copy(V(vec.add(arm[0], vec.mul(s.up, -0.005))));
    parts.shoulder.scale.set(1, 1, 1);
    placeShape(parts.upper, arm[0], arm[1], lat, 0.92);
    parts.elbow.position.copy(V(arm[1]));
    placeShape(parts.fore, arm[1], arm[2], lat, 0.85);
    // main : paume tournée vers le corps, pouce vers l'avant
    const fd = vec.norm(vec.sub(arm[2], arm[1]));
    const palm = vec.norm(vec.sub(lat, vec.mul(fd, vec.dot(lat, fd))));
    placeEllipsoid(parts.hand, vec.add(arm[2], vec.mul(fd, 0.055)), vec.cross(fd, palm), fd, 0.04, 0.068, 0.022);
    const th = vec.norm(vec.cross(palm, fd));
    const tb = vec.add(arm[2], vec.add(vec.mul(fd, 0.02), vec.mul(th, 0.03)));
    placeSeg(parts.thumb, tb, vec.add(tb, vec.mul(vec.norm(vec.add(fd, th)), 0.045)));
    placeShape(parts.thigh, leg[0], leg[1], lat0, 1);
    parts.knee.position.copy(V(leg[1]));
    placeShape(parts.shin, leg[1], leg[2], lat0, 1);
    parts.ankle.position.copy(V(leg[2]));
    // chaussure : du talon à la pointe, semelle dessous
    const fdir = vec.norm(vec.sub(leg[3], leg[2]));
    const shinUp = vec.norm(vec.sub(leg[1], leg[2]));
    let footUp = vec.sub(shinUp, vec.mul(fdir, vec.dot(shinUp, fdir)));
    footUp = Math.hypot(...footUp) < 1e-3 ? [0, 1, 0] : vec.norm(footUp);
    const heel = vec.sub(leg[2], vec.mul(fdir, 0.045));
    const toe = vec.add(leg[3], vec.mul(fdir, 0.015));
    const c = vec.mul(vec.add(heel, toe), 0.5);
    const half = Math.hypot(...vec.sub(toe, heel)) / 2;
    const fside = vec.cross(fdir, footUp);
    placeEllipsoid(parts.foot, vec.add(c, vec.mul(footUp, -0.004)), fside, fdir, 0.046, half, 0.04);
    placeEllipsoid(parts.sole, vec.add(c, vec.mul(footUp, -0.03)), fside, fdir, 0.048, half * 1.02, 0.014);
  };
  limbs(b.s1, s.arm1, s.leg1, 1);
  limbs(b.s2, s.arm2, s.leg2, -1);
}

// ---------- Accessoires ----------
function buildProps(spec) {
  const g = new THREE.Group();
  const metal = mat(COLORS.metal, { roughness: 0.4, metalness: 0.3 });
  const items = {};
  const props = spec.props || [];
  const dumb = () => {
    const d = new THREE.Group();
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 10), metal);
    const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.06, 16), metal);
    const w2 = w1.clone();
    w1.position.y = 0.075; w2.position.y = -0.075;
    [h, w1, w2].forEach((m) => { m.castShadow = true; d.add(m); });
    return d;
  };
  if (props.includes('db')) { items.db1 = dumb(); items.db2 = dumb(); g.add(items.db1, items.db2); }
  if (props.includes('kb')) {
    const k = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 16), metal);
    ball.position.y = -0.1; ball.scale.y = 0.92;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.013, 8, 20, Math.PI), metal);
    handle.position.y = -0.045; handle.rotation.y = Math.PI / 2;
    [ball, handle].forEach((m) => { m.castShadow = true; k.add(m); });
    items.kb = k; g.add(k);
  }
  if (spec.chair) {
    const c = new THREE.Group();
    const cm = mat(COLORS.chair, { roughness: 0.7 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), cm);
    seat.position.y = 0.45;
    c.add(seat);
    for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.45, 0.03), cm);
      l.position.set(x, 0.225, z); c.add(l);
    }
    if (!spec.chair.noBack) {
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.42), cm);
      back.position.set(spec.chair.flip ? -0.2 : 0.2, 0.68, 0);
      c.add(back);
    }
    c.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    c.position.set(spec.chair.x, 0, spec.chair.z || 0);
    g.add(c);
  }
  if (spec.hang != null) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.3, 12), metal);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(spec.barX || 0, spec.hang, 0);
    bar.castShadow = true;
    g.add(bar);
  }
  if (spec.wall != null) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 1.4), mat(0xffffff, { transparent: true, opacity: 0.35 }));
    w.position.set(spec.wall, 0.95, 0);
    w.receiveShadow = true;
    g.add(w);
  }
  const bandMat = mat(COLORS.band, { roughness: 0.6 });
  const strand = (r = 0.009) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), bandMat);
    m.userData.stretch = true; m.castShadow = true;
    g.add(m);
    return m;
  };
  if (spec.band || props.includes('bandfeet')) { items.b1 = strand(); items.b2 = strand(); }
  if (props.includes('bandknees')) items.bk = strand(0.014);
  if (props.includes('bandhands')) items.bh = strand();
  if (spec.band?.to) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, spec.band.to[1], 10), metal);
    post.position.set(spec.band.to[0], spec.band.to[1] / 2, spec.band.to[2] || 0);
    g.add(post);
  }
  if (props.includes('rope')) {
    items.rope = [];
    const rm = mat(COLORS.stripe);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 6), rm);
      m.userData.stretch = true; g.add(m); items.rope.push(m);
    }
  }
  g.userData.items = items;
  return g;
}

function updateProps(g, spec, s, time) {
  const it = g.userData.items;
  if (it.db1) {
    for (const [d, arm] of [[it.db1, s.arm1], [it.db2, s.arm2]]) {
      const fd = vec.norm(vec.sub(arm[2], arm[1]));
      d.position.copy(V(vec.add(arm[2], vec.mul(fd, 0.04))));
      // axe de l'haltère : perpendiculaire à l'avant-bras, dans l'axe des épaules
      let ax = vec.sub(s.lat, vec.mul(fd, vec.dot(s.lat, fd)));
      ax = vec.norm(ax);
      d.quaternion.setFromUnitVectors(Y, V(ax));
    }
  }
  if (it.kb) {
    const h = vec.mul(vec.add(s.arm1[2], s.arm2[2]), 0.5);
    it.kb.position.copy(V(h));
  }
  if (it.b1) {
    if (spec.band?.to) {
      placeSeg(it.b1, spec.band.to, s.arm1[2]);
      placeSeg(it.b2, spec.band.to, s.arm2[2]);
    } else {
      placeSeg(it.b1, vec.add(s.leg1[2], [0.03, -0.03, 0]), s.arm1[2]);
      placeSeg(it.b2, vec.add(s.leg2[2], [0.03, -0.03, 0]), s.arm2[2]);
    }
  }
  if (it.bk) placeSeg(it.bk, vec.add(s.leg1[1], [0, -0.07, 0]), vec.add(s.leg2[1], [0, -0.07, 0]));
  if (it.bh) placeSeg(it.bh, s.arm1[2], s.arm2[2]);
  if (it.rope) {
    const h1 = s.arm1[2], h2 = s.arm2[2];
    const c = vec.mul(vec.add(h1, h2), 0.5);
    const radius = c[1] + 0.03;
    const ang = time * Math.PI * 2 * 2.2;
    const bulge = [Math.sin(ang) * radius, -Math.cos(ang) * radius, 0];
    let prev = null;
    const n = it.rope.length;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const base = vec.add(vec.mul(h1, 1 - u), vec.mul(h2, u));
      const p = vec.add(base, vec.mul(bulge, Math.sin(Math.PI * u)));
      if (prev) placeSeg(it.rope[i - 1], prev, p);
      prev = p;
    }
  }
}

// ---------- Scène ----------
const VIEWS = { side: 4, three: 32, front: 78, back: -150, left: -176 };

function makeScene() {
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8fa8, 1.9);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(1.6, 3.4, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 8 });
  key.shadow.radius = 4;
  key.shadow.bias = -0.0015;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.7);
  rim.position.set(-2, 2, -2);
  scene.add(rim);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.2 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const matMesh = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.006, 0.62), mat(COLORS.mat, { transparent: true, opacity: 0.1 }));
  matMesh.position.y = 0.003;
  matMesh.receiveShadow = true;
  scene.add(matMesh);
  scene.userData.mat = matMesh;
  return scene;
}

export class Coach {
  constructor(container, opts = {}) {
    this.container = container;
    this.opts = opts;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!opts.capture });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.canvas = this.renderer.domElement;
    this.canvas.className = 'coach-canvas';
    container.appendChild(this.canvas);
    this.scene = makeScene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 30);
    this.body = buildBody();
    this.scene.add(this.body);
    this.props = null;
    this.yawOffset = 0;
    this.pitchOffset = 0;
    this.time = 0;
    this.paused = false;
    this.speed = 1;
    this._last = performance.now();
    this._loop = this._loop.bind(this);
    this._resize = this._resize.bind(this);
    this.ro = new ResizeObserver(this._resize);
    this.ro.observe(container);
    if (opts.interactive !== false) this._bindDrag();
    this._resize();
  }

  setExercise(spec) {
    this.spec = spec;
    if (this.props) { this.scene.remove(this.props); this.props.traverse((m) => m.geometry?.dispose()); }
    this.props = buildProps(spec);
    this.props.scale.z = this.mirror ? -1 : 1;
    this.scene.add(this.props);
    this.bounds = animBounds(spec);
    // inclure les accessoires dans le cadrage
    if (spec.chair) { this.bounds.min[0] = Math.min(this.bounds.min[0], spec.chair.x - 0.25); this.bounds.max[0] = Math.max(this.bounds.max[0], spec.chair.x + 0.25); }
    if (spec.hang != null) this.bounds.max[1] = Math.max(this.bounds.max[1], spec.hang + 0.05);
    this.scene.userData.mat.position.x = (this.bounds.min[0] + this.bounds.max[0]) / 2;
    this.yawOffset = 0;
    this.pitchOffset = 0;
    this.time = 0;
    this._frame();
    this._render();
  }

  // miroir gauche/droite (exercices unilatéraux : deuxième côté)
  setMirror(m) {
    this.mirror = !!m;
    this.body.scale.z = m ? -1 : 1;
    if (this.props) this.props.scale.z = m ? -1 : 1;
  }

  // vue absolue : 'three' (3/4), 'side' (profil), 'front' (face)
  setView(v) {
    this.yawOffset = (VIEWS[v] ?? VIEWS.three) - (VIEWS[this.spec?.view] ?? VIEWS.three);
    if (!this.running) { this._frame(); this._render(); }
  }

  _frameCamera() {
    const sp = this.spec;
    const { min, max } = this.bounds;
    const c = new THREE.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    const sizeX = max[0] - min[0], sizeY = max[1] - min[1], sizeZ = max[2] - min[2];
    const lying = sizeY < 0.9;
    const yaw = ((VIEWS[sp.view] ?? VIEWS.three) + this.yawOffset) * Math.PI / 180;
    const pitch = Math.max(-5, Math.min(70, (lying ? 20 : 9) + (sp.pitch || 0) + this.pitchOffset)) * Math.PI / 180;
    const aspect = this.camera.aspect;
    const fov = this.camera.fov * Math.PI / 180;
    // largeur apparente selon l'angle de vue
    const w = Math.abs(Math.sin(yaw)) * Math.max(sizeZ, 0.45) + Math.abs(Math.cos(yaw)) * sizeX + 0.25;
    const h = sizeY * Math.cos(pitch) + 0.25 + (lying ? Math.sin(pitch) * 0.5 : 0);
    const distH = (h / 2) / Math.tan(fov / 2);
    const distW = (w / 2) / (Math.tan(fov / 2) * aspect);
    const dist = Math.max(distH, distW) * (this.opts.zoom || 1.12) + 0.3;
    this.camera.position.set(
      c.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      c.y + Math.sin(pitch) * dist,
      c.z + Math.cos(yaw) * Math.cos(pitch) * dist,
    );
    this.camera.lookAt(c);
  }

  _frame() {
    if (!this.spec) return;
    const pose = poseAt(this.spec, this.time);
    const s = solve(pose, this.spec);
    updateBody(this.body, s);
    if (this.props) updateProps(this.props, this.spec, s, this.time);
    this._frameCamera();
  }

  _render() { this.renderer.render(this.scene, this.camera); }

  _resize() {
    const r = this.container.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.spec) { this._frame(); this._render(); }
  }

  _loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.1, (now - this._last) / 1000);
    this._last = now;
    if (!this.paused) this.time += dt * this.speed;
    this._frame();
    this._render();
    this.raf = requestAnimationFrame(this._loop);
  }

  start() {
    if (this.running) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { this.time = 0.4; this._frame(); this._render(); return; }
    this.running = true;
    this._last = performance.now();
    this.raf = requestAnimationFrame(this._loop);
  }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  setPaused(p) { this.paused = p; }

  _bindDrag() {
    let sx = 0, sy = 0, y0 = 0, p0 = 0, down = false;
    const c = this.canvas;
    c.style.touchAction = 'pan-y';
    c.addEventListener('pointerdown', (e) => { down = true; sx = e.clientX; sy = e.clientY; y0 = this.yawOffset; p0 = this.pitchOffset; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => {
      if (!down) return;
      this.yawOffset = y0 - (e.clientX - sx) * 0.6;
      this.pitchOffset = Math.max(-15, Math.min(50, p0 + (e.clientY - sy) * 0.25));
      if (!this.running) { this._frame(); this._render(); }
    });
    const up = () => { down = false; };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('dblclick', () => { this.yawOffset = 0; this.pitchOffset = 0; });
  }

  dispose() {
    this.stop();
    this.ro.disconnect();
    this.scene.traverse((m) => { m.geometry?.dispose(); if (m.material) [].concat(m.material).forEach((x) => x.dispose()); });
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.canvas.remove();
  }
}

// ---------- Vignettes (rendu unique, mises en cache) ----------
let thumbCoach = null;
const thumbCache = new Map();

export function thumbnail(id, spec) {
  if (thumbCache.has(id)) return thumbCache.get(id);
  if (!thumbCoach) {
    const holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:220px;height:220px;';
    document.body.appendChild(holder);
    thumbCoach = new Coach(holder, { interactive: false, capture: true, zoom: 1.02 });
    thumbCoach.renderer.setPixelRatio(1.5);
  }
  thumbCoach.setExercise(spec);
  // pose clé : on se place sur l'image la plus parlante
  const key = spec.key ?? (spec.frames.length > 1 ? 1 : 0);
  thumbCoach.time = frameTime(spec, key);
  thumbCoach._frame();
  thumbCoach._render();
  const url = thumbCoach.canvas.toDataURL('image/png');
  thumbCache.set(id, url);
  return url;
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}
