// Base d'exercices d'Élan.
//
// cat    : cardio | strength | core | mobility | stretch
// tags   : rôles utilisés par le générateur (squat, lunge, hinge, glute, calf, push, pull,
//          shoulder, arms, core, cardio, plyo, raise, mobilize, activate)
// eq     : none | db (haltères) | kb (kettlebell) | band (élastique) | chair | rope | bar
// impact : low | high (sauts)
// lvl    : 1 débutant, 2 intermédiaire, 3 avancé
// met    : équivalent métabolique (Compendium des activités physiques, Ainsworth 2011 / Herrmann 2024)
// side   : exercice unilatéral → on change de côté à mi-temps
// anim   : animation du coach 3D (voir js/coach/pose.js)

import { handsOnFloor, withHands, keepHands, keepFeet, reachLeg, rawPose, floorOf, autoTempo } from '../coach/pose.js';

// ---- Poses de base réutilisées ----
// Les poses de bras « attachées au corps » (hanches, poitrine, épaules, tête) sont
// relatives au buste (ar: 1) : elles restent justes quand le buste se penche ou tourne.
const HIPS = { ar: 1, a1: -22, e1: 25, A1: 40, E1: -33, a2: -22, e2: 25, A2: 40, E2: -33 }; // mains sur les hanches
const CHEST = { ar: 1, a1: 25, e1: 160, A1: 12, E1: -55, a2: 25, e2: 160, A2: 12, E2: -55 }; // mains jointes à la poitrine
const SHOULDERS = { ar: 1, a1: 35, e1: 172, A1: 22, E1: 8, a2: 35, e2: 172, A2: 22, E2: 8 }; // mains aux épaules
const HEAD = { ar: 1, a1: 120, e1: 205, A1: 70, E1: -70, a2: 120, e2: 205, A2: 70, E2: -70 }; // mains derrière la tête
const FWD = { a1: 88, e1: 90, A1: 6, E1: 2, a2: 88, e2: 90, A2: 6, E2: 2 };
const UP = { a1: 176, e1: 178, A1: 12, E1: 8, a2: 176, e2: 178, A2: 12, E2: 8 };
const RUN1 = { a1: -40, e1: 45, a2: 45, e2: 125 };
const RUN2 = { a1: 45, e1: 125, a2: -40, e2: 45 };
const legs = (l, k, extra = {}) => ({ l1: l, k1: k, l2: l, k2: k, ...extra });
const arms = (a, e, extra = {}) => ({ a1: a, e1: e, a2: a, e2: e, ...extra });

const PLANK = { t: 73, ...arms(0, 0), A1: 5, A2: 5, E1: 2, E2: 2, ...legs(-73, -73) };
const FPLANK = { t: 80, ...arms(0, 90), A1: 6, A2: 6, E1: -6, E2: -6, ...legs(-80, -80) };
const QUAD = { t: 76, ...arms(0, 0), A1: 4, A2: 4, ...legs(0, -90), f1: -92, f2: -92 };
const SUPINE = { t: -90, ...arms(90, 90), A1: 10, A2: 10, ...legs(90, 90) };
const SUPINE_KNEES = { t: -90, ...arms(90, 90), A1: 12, A2: 12, ...legs(140, -15), L1: 6, L2: 6 };
const PRONE = { t: 90, ...arms(-88, -88), A1: 8, A2: 8, ...legs(-90, -90), f1: -150, f2: -150 };
const SQUAT = { t: 42, ...legs(88, -28), L1: 13, L2: 13, K1: 4, K2: 4, f1: 90, f2: 90 }; // talons au sol
const HALF_SQUAT = { t: 22, ...legs(48, -26), L1: 10, L2: 10, f1: 90, f2: 90 };
const LUNGE = { t: 2, l1: 84, k1: -2, l2: -26, k2: -96, f2: -8 };
const HINGE = { t: 72, ...legs(14, -10) };
const STAND_TALL = { ...legs(0, 0) };
// accroupi, mains au sol devant les pieds, entre les genoux (burpees, chenille…)
// pompes : en bas, les mains ne bougent pas, coudes vers l'arrière à ~45°
const PUSH_TOP = { ...PLANK, A1: 9, A2: 9 };
const PUSH_LOW = keepHands(PUSH_TOP, { t: 86, ...legs(-86, -86) }, [-0.75, 0.75, 0.4]);
const KNEE_TOP = { t: 62, ...arms(0, 0), A1: 9, A2: 9, ...legs(-58, -112), f1: -170, f2: -170 };
const KNEE_LOW = keepHands(KNEE_TOP, { t: 80, ...legs(-74, -128), f1: -170, f2: -170 }, [-0.75, 0.75, 0.4]);
const PIKE_TOP = { t: 126, ...arms(40, 40), A1: 8, A2: 8, ...legs(-20, -20) };
const PIKE_LOW = keepHands(PIKE_TOP, { t: 142, h: -20, ...legs(-32, -32) }, [-0.8, 0.4, 0.45]);
const DIP_TOP = { t: 2, ...arms(-32, -28), A1: 8, A2: 8, E1: 4, E2: 4, ...legs(82, 24) };
const DIP_LOW = keepHands(DIP_TOP, { t: 12, ...legs(84, 50) }, [-1, 0.2, 0.25]);
// fente avec rotation : les deux mains à l'intérieur du pied avant, puis le bras droit s'ouvre vers le ciel
const WGS_LEGS = { t: 64, l1: 100, k1: -8, L1: 22, l2: -44, k2: -52, f2: -10 };
const WGS_LOW = handsOnFloor(WGS_LEGS, { x: 0.62, z: -0.02, pole: [-0.3, 0, 1] });
const WGS_MID = { ...keepHands(WGS_LOW, { ...WGS_LEGS, w: 28 }, [-0.3, 0, 1]), a1: 30, e1: 40, A1: 78, E1: 82, ar1: 0 };
const WGS_OPEN = { ...keepHands(WGS_LOW, { ...WGS_LEGS, w: 55 }, [-0.3, 0, 1]), ar1: 1, a1: 90, e1: 90, A1: 88, E1: 88, ar2: 0 };
// bras tendus qui pendent des épaules, mains rapprochées (soulevés de terre)
const hangHands = (pose, z = 0.08, dx = 0.02) => {
  const s = rawPose(pose);
  const t1 = [s.arm1[0][0] + dx, s.arm1[0][1] - 0.54, z], t2 = [s.arm2[0][0] + dx, s.arm2[0][1] - 0.54, -z];
  return withHands(pose, { h1: t1, h2: t2, pole: [0, 0, 1] });
};
// posture de l'enfant, genoux écartés : le buste descend entre les cuisses, bras allongés devant
const CHILD = handsOnFloor({ t: 93, ...legs(78, -90), L1: 30, L2: 30, K1: -26, K2: -26, f1: -95, f2: -95 }, { x: 1.0, z: 0.15, pole: [0.2, 1, 0] });
// cobra : bassin au sol, poitrine relevée, mains sous les épaules
const COBRA = handsOnFloor({ lt: 86, t: 34, h: -14, ...legs(-91, -91), f1: -95, f2: -95, L1: 5, L2: 5 }, { x: 0.37, z: 0.22, pole: [-1, 0.3, 0.5] });
// étirement des fessiers : cheville droite sur le genou gauche, mains derrière la cuisse gauche
const FIG4_LEGS = { t: -90, l2: 198, k2: 100, l1: 213, k1: 135, L1: 25, K1: -60 };
const FIG4 = withHands(FIG4_LEGS, { h1: [-0.01, 0.25, -0.04], h2: [-0.01, 0.25, -0.18], pole: [0, -0.3, 1] });
// main droite qui tient le pied droit (étirement des quadriceps)
const QUAD_LEGS = { l1: -4, k1: -160, f1: -70, L1: 2, a2: 30, e2: 40, A2: 35 };
const QUAD_STRETCH = withHands(QUAD_LEGS, { h1: (() => { const s = rawPose(QUAD_LEGS); const a = s.leg1[2]; return [a[0] - 0.02, a[1] + 0.03, a[2] + 0.04]; })(), pole: [-0.2, -0.6, 1] });
// étirement des ischios assis : les mains vont vers les pieds
const HAM_LEGS = { t: 48, h: 10, ...legs(90, 90), f1: 175, f2: 175, L1: 4, L2: 4 };
const HAM_STRETCH = (() => { const s = rawPose(HAM_LEGS); const a = s.leg1[2], b = s.leg2[2]; return withHands(HAM_LEGS, { h1: [a[0] + 0.02, a[1] + 0.06, a[2]], h2: [b[0] + 0.02, b[1] + 0.06, b[2]], pole: [0, 1, 0.3] }); })();
// pompes inclinées, mains sur la chaise
const INCL_TOP = { t: 46, ...arms(4, 4), A1: 9, A2: 9, ...legs(-46, -46) };
const INCL_LOW = keepHands(INCL_TOP, { t: 58, ...legs(-58, -58) }, [-0.75, 0.75, 0.4]);
// descente du burpee : les mains partent vers l'avant avant de se poser (elles ne traversent pas les cuisses)
const BURPEE_REACH = { t: 38, ...legs(56, -24), L1: 16, L2: 16, f1: 90, f2: 90, ...arms(62, 70), A1: 6, A2: 6 };
const SQUAT_HANDS = handsOnFloor({ t: 66, ...legs(105, -32), L1: 24, L2: 24, K1: 6, K2: 6, h: 10 }, { x: 0.6, z: 0.13, pole: [-0.3, 0, 1] });

// pont fessier : en haut, omoplates au sol et épaules–bassin–genoux alignés (résolu, voir tools/)
const BRIDGE_TOP = { ...SUPINE_KNEES, t: -112, l1: 110, k1: 3, L1: 6, K1: 1.5, l2: 110, k2: 3, L2: 6, K2: 1.5, f1: 90, f2: 90, ...arms(80, 80) };
const BRIDGE_LOW = keepFeet(BRIDGE_TOP, { ...SUPINE_KNEES, t: -90, f1: 90, f2: 90, ...arms(80, 80) }, [1, 1, 0.1]);
const SL_BRIDGE_TOP = { ...BRIDGE_TOP, l2: 110, k2: 110, f2: 150 };
const SL_BRIDGE_LOW = { ...BRIDGE_LOW, l2: BRIDGE_LOW.l1 + 4, k2: BRIDGE_LOW.l1 + 4, f2: BRIDGE_LOW.l1 + 44 };
// ---- Poses des exercices ajoutés (contacts calculés, pas réglés à l'œil) ----
// mains posées sur un mur devant les épaules, à distance d ; position du mur (anchor 'feet')
const wallHands = (pose, d, dz = 0.06, dy = -0.03) => {
  const s = rawPose(pose); const [x, y, z] = s.arm1[0];
  return withHands(pose, { h1: [x + d, y + dy, z + dz], h2: [x + d, y + dy, -z - dz], pole: [-0.5, -1, 0.45] });
};
const wallX = (pose) => { const s = rawPose(pose); return s.arm1[2][0] - (s.leg1[2][0] + s.leg2[2][0]) / 2 + 0.07; };
const WALL_TOP = wallHands({ t: 20, ...legs(-20, -20), f1: 84, f2: 84 }, 0.52, 0.06, -0.16);
const WALL_LOW = keepHands(WALL_TOP, { t: 33, h: -6, ...legs(-33, -33), f1: 72, f2: 72 }, [-0.5, -1, 0.45]);
const CALF_STRETCH = wallHands({ t: 16, l1: 38, k1: 10, l2: -26, k2: -26, f1: 90, f2: 90, L1: 4, L2: 4 }, 0.42, 0.04);
// hip thrust : haut du dos sur l'assise, pieds au sol ; en bas, épaules et pieds ne bougent pas
const THRUST_TOP = { ...CHEST, t: -76, ...legs(88, -2), L1: 8, L2: 8, K1: 6, K2: 6, f1: 90, f2: 90 };
const THRUST_LOW = keepFeet(THRUST_TOP, { ...CHEST, t: -38, L1: 8, L2: 8, f1: 90, f2: 90 }, [1, 0.2, 0.1]);
const thrustChair = (() => { const s = rawPose(THRUST_TOP); return s.neck[0] - (s.leg1[2][0] + s.leg2[2][0]) / 2 + 0.07 - 0.21; })();
// fente statique : en haut, les deux pieds restent exactement où ils sont en bas
const SPLIT_LOW = { ...LUNGE, ...HIPS, f1: 90 };
const SPLIT_TOP = (() => {
  const s = rawPose(SPLIT_LOW); const a1 = s.leg1[2], a2 = s.leg2[2];
  const cx = a1[0] * 0.42 + a2[0] * 0.58;
  const hy = Math.min(...[a1, a2].map((a) => Math.sqrt(0.83 ** 2 - (a[0] - cx) ** 2)));
  const H = [cx, Math.max(a1[1], a2[1]) + hy, 0];
  const base = { ...HIPS, t: 2, f1: 90, f2: 30 };
  const rel = (a) => [a[0] - H[0], a[1] - H[1], a[2]];
  return { ...base, ...reachLeg(base, 1, rel(a1), [1, 0, 0.05]), ...reachLeg(base, 2, rel(a2), [1, -0.6, 0.05]) };
})();

// gainage latéral sur les genoux : buste, bassin et genoux alignés, tibias vers l'arrière
const KNEE_SIDE = { r: 66, a1: 0, e1: 90, A1: 0, E1: 0, a2: 180, e2: 180, A2: 0, E2: 0, l1: 0, k1: -90, L1: -66, K1: 0, f1: -95, l2: 0, k2: -90, L2: 66, K2: 0, f2: -95 };
// touches de talons : épaules décollées, la main glisse jusqu'au talon du même côté
const HEEL_BASE = { ...SUPINE_KNEES, lt: -90, t: -60, h: 8, ...legs(140, -15), L1: 14, L2: 14 };
const heelTap = (side) => {
  const pose = { ...HEEL_BASE, r: side * 22 };
  const s = rawPose(pose); const a = side > 0 ? s.leg1[2] : s.leg2[2]; const o = side > 0 ? s.arm2[0] : s.arm1[0];
  const fy = floorOf(pose) + 0.05;
  const reachSide = [a[0] - 0.03, fy, a[2] + side * 0.08];
  const rest = [o[0] + 0.34, fy, o[2] - side * 0.18];
  return withHands(pose, side > 0 ? { h1: reachSide, h2: rest, pole: [0, 1, 0.6] } : { h1: rest, h2: reachSide, pole: [0, 1, 0.6] });
};
// étirement des épaules : bras tendu en travers de la poitrine, l'autre main le tient au-dessus du coude
const SHOULDER_STRETCH = (() => {
  const base = { a1: 92, e1: 92, A1: -46, E1: -50, h: -4 };
  const s = rawPose(base); const el = s.arm1[1], ha = s.arm1[2];
  return withHands(base, { h2: [el[0] * 0.7 + ha[0] * 0.3 + 0.04, el[1] - 0.02, el[2] * 0.7 + ha[2] * 0.3], pole2: [-0.4, -1, -0.3] });
})();

export const EXERCISES = [
  // =================== Cardio ===================
  {
    id: 'jumping-jacks', name: 'Jumping jacks', cat: 'cardio', tags: ['cardio', 'raise'], eq: 'none', impact: 'high', lvl: 1, met: 8.0,
    muscles: ['Cardio', 'Mollets', 'Épaules'],
    steps: ['Debout, pieds joints, bras le long du corps.', 'Saute en écartant les pieds et en montant les bras au-dessus de la tête.', 'Reviens en position de départ en sautant, et enchaîne.'],
    cues: ['Atterris sur l\'avant des pieds', 'Garde un rythme régulier'],
    mistakes: ['Atterrir talons en premier', 'Bras qui restent à mi-hauteur'],
    easier: 'step-jacks', harder: 'star-jumps',
    anim: { view: 'front', dur: 0.85, hold: 0.05, frames: [{ A1: 12, E1: 10, A2: 12, E2: 10, L1: 3, L2: 3 }, { A1: 168, E1: 174, A2: 168, E2: 174, L1: 17, K1: 17, L2: 17, K2: 17, air: 0.04 }] },
  },
  {
    id: 'high-knees', name: 'Montées de genoux', cat: 'cardio', tags: ['cardio', 'raise'], eq: 'none', impact: 'high', lvl: 1, met: 8.0,
    muscles: ['Cardio', 'Fléchisseurs de hanche', 'Abdos'],
    steps: ['Cours sur place en montant les genoux à hauteur de hanches.', 'Reste sur l\'avant des pieds.', 'Les bras accompagnent le mouvement comme en course.'],
    cues: ['Genoux à hauteur de hanches', 'Buste droit, gainé'],
    mistakes: ['Se pencher en arrière', 'Genoux trop bas'],
    easier: 'march', harder: 'fast-feet',
    anim: { view: 'three', dur: 0.6, hold: 0.05, frames: [{ l1: 95, k1: 4, l2: -4, k2: -14, ...RUN1, air: 0.03 }, { l2: 95, k2: 4, l1: -4, k1: -14, ...RUN2, air: 0.03 }] },
  },
  {
    id: 'butt-kicks', name: 'Talons-fesses', cat: 'cardio', tags: ['cardio', 'raise'], eq: 'none', impact: 'high', lvl: 1, met: 7.0,
    muscles: ['Cardio', 'Ischio-jambiers', 'Mollets'],
    steps: ['Cours sur place en ramenant les talons vers les fesses.', 'Les genoux restent orientés vers le sol.', 'Bras actifs, rythme rapide.'],
    cues: ['Talons vers les fesses', 'Reste léger sur les appuis'],
    mistakes: ['Genoux qui avancent', 'Buste penché'],
    easier: 'march', harder: 'high-knees',
    anim: { view: 'side', dur: 0.6, hold: 0.05, frames: [{ l1: -8, k1: -158, l2: 3, k2: 0, ...RUN1, air: 0.02 }, { l2: -8, k2: -158, l1: 3, k1: 0, ...RUN2, air: 0.02 }] },
  },
  {
    id: 'lunge-knee-drive', name: 'Fente arrière + genou', cat: 'cardio', tags: ['cardio', 'lunge'], eq: 'none', impact: 'low', lvl: 2, met: 6.0, side: true,
    muscles: ['Quadriceps', 'Fessiers', 'Cardio'],
    steps: ['Debout, recule une jambe en fente.', 'Remonte en poussant sur le pied avant et monte le genou arrière devant toi.', 'Enchaîne sans reposer le pied entre les deux, sur un rythme soutenu.'],
    cues: ['Le bras opposé accompagne le genou', 'Gainé en haut'],
    mistakes: ['Genou avant qui rentre vers l\'intérieur', 'Se pencher en avant en remontant'],
    easier: 'reverse-lunge', harder: 'jump-lunges',
    anim: { view: 'three', anchor: 'foot1', dur: 1.5, hold: 0.1, frames: [{ ...LUNGE, ...RUN1 }, { l1: 0, k1: 0, l2: 100, k2: 4, f2: 70, ...RUN2 }] },
  },
  {
    id: 'mountain-climbers', name: 'Mountain climbers', cat: 'cardio', tags: ['cardio', 'core'], eq: 'none', impact: 'low', lvl: 2, met: 8.0,
    muscles: ['Cardio', 'Abdos', 'Épaules', 'Fléchisseurs de hanche'],
    steps: ['En planche haute, mains sous les épaules.', 'Ramène un genou vers la poitrine, puis l\'autre, en alternance rapide.', 'Les hanches restent basses et stables.'],
    cues: ['Hanches basses', 'Épaules au-dessus des mains'],
    mistakes: ['Fesses trop hautes', 'Rebondir sur les pieds'],
    easier: 'march', harder: 'burpees',
    anim: { view: 'three', anchor: 'hands', dur: 0.7, hold: 0.05, frames: [{ ...PLANK, l1: 52, k1: -60, f1: 20 }, { ...PLANK, l2: 52, k2: -60, f2: 20 }] },
  },
  {
    id: 'plank-jacks', name: 'Planche jacks', cat: 'cardio', tags: ['cardio', 'core'], eq: 'none', impact: 'high', lvl: 2, met: 7.0,
    muscles: ['Gainage', 'Épaules', 'Cardio'],
    steps: ['En planche, mains sous les épaules, corps aligné.', 'Saute pour écarter les pieds, puis pour les ramener.', 'Le bassin reste à la même hauteur pendant tout l\'exercice.'],
    cues: ['Bassin immobile', 'Pousse le sol avec les mains'],
    mistakes: ['Fesses qui montent', 'Dos qui se creuse'],
    easier: 'mountain-climbers', harder: 'burpees',
    anim: { view: 'back', anchor: 'hands', dur: 0.75, hold: 0.08, frames: [{ ...PLANK, L1: 2, L2: 2 }, { ...PLANK, L1: 22, L2: 22, air: 0.03 }] },
  },
  {
    id: 'burpees', name: 'Burpees', cat: 'cardio', tags: ['cardio', 'plyo'], eq: 'none', impact: 'high', lvl: 3, met: 8.0,
    muscles: ['Corps entier', 'Cardio', 'Pectoraux', 'Cuisses'],
    steps: ['Accroupis-toi et pose les mains au sol.', 'Saute les pieds en arrière en planche, puis ramène-les.', 'Relève-toi en sautant, bras au-dessus de la tête.'],
    cues: ['Dos gainé en planche', 'Atterris en douceur'],
    mistakes: ['Dos creusé en planche', 'Réception jambes tendues'],
    easier: 'step-back-burpee', harder: null,
    anim: { view: 'three', anchor: 'hands', loop: true, dur: 3.0, hold: 0.1, key: 3, frames: [{ ...STAND_TALL }, BURPEE_REACH, { ...SQUAT_HANDS }, { ...PLANK }, { ...SQUAT_HANDS }, { ...UP, f1: 20, f2: 20, air: 0.16 }] },
  },
  {
    id: 'step-back-burpee', name: 'Burpee sans saut', cat: 'cardio', tags: ['cardio'], eq: 'none', impact: 'low', lvl: 1, met: 6.0,
    muscles: ['Corps entier', 'Cardio'],
    steps: ['Accroupis-toi et pose les mains au sol.', 'Recule un pied puis l\'autre pour arriver en planche.', 'Ramène les pieds un par un et relève-toi, bras en l\'air.'],
    cues: ['Planche bien alignée', 'Relève-toi complètement'],
    mistakes: ['Dos rond en descendant', 'Fesses en l\'air en planche'],
    easier: 'squat-reach', harder: 'burpees',
    anim: { view: 'three', anchor: 'hands', loop: true, dur: 4.2, hold: 0.15, key: 3, frames: [{ ...STAND_TALL }, BURPEE_REACH, { ...SQUAT_HANDS }, { ...PLANK, l1: -50, k1: -50 }, { ...PLANK }, { ...SQUAT_HANDS }, { ...UP }] },
  },
  {
    id: 'squat-jumps', name: 'Squats sautés', cat: 'cardio', tags: ['cardio', 'plyo', 'squat'], eq: 'none', impact: 'high', lvl: 2, met: 8.0,
    muscles: ['Cuisses', 'Fessiers', 'Mollets', 'Cardio'],
    steps: ['Descends en squat, bras en arrière.', 'Pousse fort dans le sol et saute, bras vers le haut.', 'Réception souple, genoux fléchis, et enchaîne.'],
    cues: ['Réception silencieuse', 'Genoux dans l\'axe des pieds'],
    mistakes: ['Genoux qui rentrent', 'Réception jambes tendues'],
    easier: 'squat', harder: 'tuck-jumps',
    anim: { view: 'three', anchor: 'feet', dur: 1.15, hold: 0.1, frames: [{ ...SQUAT, ar: 1, ...arms(-38, -22), A1: 10, A2: 10 }, { ar: 1, ...arms(170, 176), A1: 10, A2: 10, f1: 18, f2: 18, air: 0.2 }] },
  },
  {
    id: 'skaters', name: 'Patineur', cat: 'cardio', tags: ['cardio', 'plyo'], eq: 'none', impact: 'high', lvl: 2, met: 7.5,
    muscles: ['Fessiers', 'Cuisses', 'Cardio', 'Équilibre'],
    steps: ['Saute latéralement d\'une jambe sur l\'autre.', 'La jambe libre passe derrière, sans toucher ou à peine.', 'Les bras balancent comme un patineur.'],
    cues: ['Amortis sur la jambe d\'appui', 'Buste légèrement penché'],
    mistakes: ['Genou qui rentre à la réception', 'Sauts trop courts'],
    easier: 'skater-step', harder: null,
    anim: { view: 'three', armsRel: true, dur: 1.5, hold: 0.06, loop: true, key: 0, frames: [
      { t: 30, w: -14, l1: 38, k1: -22, L1: 6, l2: -18, k2: -72, L2: -16, K2: -16, a2: 72, e2: 96, A2: -18, E2: -32, a1: -42, e1: -24, A1: 14, E1: 10, dz: 0.28 },
      { t: 16, ...legs(22, -26), L1: 5, L2: 5, f1: 60, f2: 60, a1: 20, e1: 60, a2: 20, e2: 60, A1: 10, A2: 10, air: 0.12 },
      { t: 30, w: 14, l2: 38, k2: -22, L2: 6, l1: -18, k1: -72, L1: -16, K1: -16, a1: 72, e1: 96, A1: -18, E1: -32, a2: -42, e2: -24, A2: 14, E2: 10, dz: -0.28 },
      { t: 16, ...legs(22, -26), L1: 5, L2: 5, f1: 60, f2: 60, a1: 20, e1: 60, a2: 20, e2: 60, A1: 10, A2: 10, air: 0.12 },
    ] },
  },
  {
    id: 'skater-step', name: 'Patineur sans saut', cat: 'cardio', tags: ['cardio'], eq: 'none', impact: 'low', lvl: 1, met: 5.0,
    muscles: ['Fessiers', 'Cuisses', 'Cardio'],
    steps: ['Fais un grand pas sur le côté en fléchissant la jambe.', 'L\'autre jambe glisse derrière en diagonale.', 'Alterne d\'un côté à l\'autre, rythme soutenu.'],
    cues: ['Grand pas', 'Pousse avec la jambe d\'appui'],
    mistakes: ['Genou qui dépasse vers l\'intérieur'],
    easier: 'step-jacks', harder: 'skaters',
    anim: { view: 'three', armsRel: true, dur: 2.0, hold: 0.08, loop: true, key: 0, frames: [
      { t: 24, w: -10, l1: 32, k1: -18, L1: 8, l2: -16, k2: -34, L2: -14, K2: -14, a2: 62, e2: 90, A2: -16, E2: -30, a1: -36, e1: -20, A1: 12, E1: 8, dz: 0.18 },
      { t: 14, ...legs(20, -16), L1: 6, L2: 6, f1: 90, f2: 90, a1: 16, e1: 50, a2: 16, e2: 50, A1: 10, A2: 10 },
      { t: 24, w: 10, l2: 32, k2: -18, L2: 8, l1: -16, k1: -34, L1: -14, K1: -14, a1: 62, e1: 90, A1: -16, E1: -30, a2: -36, e2: -20, A2: 12, E2: 8, dz: -0.18 },
      { t: 14, ...legs(20, -16), L1: 6, L2: 6, f1: 90, f2: 90, a1: 16, e1: 50, a2: 16, e2: 50, A1: 10, A2: 10 },
    ] },
  },
  {
    id: 'jump-lunges', name: 'Fentes sautées', cat: 'cardio', tags: ['cardio', 'plyo', 'lunge'], eq: 'none', impact: 'high', lvl: 3, met: 8.5,
    muscles: ['Cuisses', 'Fessiers', 'Cardio'],
    steps: ['Pars en fente, genou arrière proche du sol.', 'Saute et inverse les jambes en l\'air.', 'Réception directe en fente de l\'autre côté.'],
    cues: ['Buste droit', 'Réception contrôlée'],
    mistakes: ['Genou avant qui dépasse beaucoup les orteils', 'Genou arrière qui tape le sol'],
    easier: 'reverse-lunge', harder: null,
    anim: { view: 'three', loop: true, dur: 1.7, hold: 0.12, frames: [{ ...LUNGE, ...RUN1 }, { ...legs(4, -10), air: 0.16, a1: 10, e1: 60, a2: 10, e2: 60 }, { l2: 84, k2: -2, l1: -26, k1: -96, f1: -8, ...RUN2 }, { ...legs(4, -10), air: 0.16, a1: 10, e1: 60, a2: 10, e2: 60 }] },
  },
  {
    id: 'star-jumps', name: 'Sauts en étoile', cat: 'cardio', tags: ['cardio', 'plyo'], eq: 'none', impact: 'high', lvl: 2, met: 8.5,
    muscles: ['Corps entier', 'Cardio'],
    steps: ['Fléchis les genoux, bras bas.', 'Explose vers le haut en ouvrant bras et jambes en étoile.', 'Réception pieds rapprochés, genoux fléchis.'],
    cues: ['Ouvre grand', 'Réception souple'],
    mistakes: ['Réception jambes tendues'],
    easier: 'jumping-jacks', harder: 'tuck-jumps',
    anim: { view: 'front', dur: 1.1, hold: 0.1, frames: [{ t: 14, ...legs(42, -40), ...arms(-12, -8), A1: 10, A2: 10 }, { A1: 135, E1: 138, A2: 135, E2: 138, L1: 32, K1: 32, L2: 32, K2: 32, air: 0.22 }] },
  },
  {
    id: 'tuck-jumps', name: 'Sauts genoux-poitrine', cat: 'cardio', tags: ['cardio', 'plyo'], eq: 'none', impact: 'high', lvl: 3, met: 8.5,
    muscles: ['Cuisses', 'Abdos', 'Cardio'],
    steps: ['Fléchis légèrement les genoux.', 'Saute en ramenant les genoux vers la poitrine.', 'Réception souple et enchaîne.'],
    cues: ['Genoux hauts', 'Gainage en l\'air'],
    mistakes: ['Réception lourde'],
    easier: 'squat-jumps', harder: null,
    anim: { view: 'three', dur: 1.1, hold: 0.1, frames: [{ t: 22, ...legs(45, -42), ...arms(-30, -18) }, { t: 12, ...legs(118, -8), ...arms(80, 80), air: 0.32 }] },
  },
  {
    id: 'fast-feet', name: 'Pas rapides', cat: 'cardio', tags: ['cardio'], eq: 'none', impact: 'high', lvl: 2, met: 8.0,
    muscles: ['Cardio', 'Mollets', 'Coordination'],
    steps: ['Position athlétique : genoux fléchis, buste penché.', 'Fais de tout petits pas le plus vite possible.', 'Reste sur l\'avant des pieds.'],
    cues: ['Le plus vite possible', 'Reste bas'],
    mistakes: ['Se redresser', 'Talons au sol'],
    easier: 'march', harder: 'high-knees',
    anim: { view: 'three', dur: 0.32, hold: 0.0, frames: [{ t: 30, l1: 52, k1: -28, l2: 32, k2: -38, ...arms(50, 115), A1: 14, A2: 14, air: 0.03 }, { t: 30, l2: 52, k2: -28, l1: 32, k1: -38, ...arms(50, 115), A1: 14, A2: 14 }] },
  },
  {
    id: 'jump-rope', name: 'Corde à sauter', cat: 'cardio', tags: ['cardio'], eq: 'rope', impact: 'high', lvl: 1, met: 10.0,
    muscles: ['Cardio', 'Mollets', 'Coordination'],
    steps: ['Coudes près du corps, la corde tourne grâce aux poignets.', 'Petits sauts sur l\'avant des pieds.', 'Garde un rythme régulier.'],
    cues: ['Petits sauts', 'Rotation par les poignets'],
    mistakes: ['Sauter trop haut', 'Grands mouvements de bras'],
    easier: 'jumping-jacks', harder: 'jump-rope-run',
    anim: { view: 'three', dur: 0.46, hold: 0.0, props: ['rope'], frames: [{ a1: 18, e1: 62, A1: 22, E1: 40, a2: 18, e2: 62, A2: 22, E2: 40, f1: 30, f2: 30 }, { a1: 18, e1: 62, A1: 22, E1: 40, a2: 18, e2: 62, A2: 22, E2: 40, f1: 30, f2: 30, air: 0.07 }] },
  },
  {
    id: 'jump-rope-run', name: 'Corde à sauter en courant', cat: 'cardio', tags: ['cardio'], eq: 'rope', impact: 'high', lvl: 2, met: 11.8,
    muscles: ['Cardio', 'Mollets', 'Coordination'],
    steps: ['Saute à la corde en alternant les pieds, comme en courant.', 'Monte légèrement les genoux.', 'Garde les coudes près du corps.'],
    cues: ['Alterne les pieds', 'Reste léger'],
    mistakes: ['Regarder ses pieds'],
    easier: 'jump-rope', harder: null,
    anim: { view: 'three', dur: 0.5, hold: 0.0, props: ['rope'], frames: [{ a1: 18, e1: 62, A1: 22, E1: 40, a2: 18, e2: 62, A2: 22, E2: 40, l1: 45, k1: -10, air: 0.05 }, { a1: 18, e1: 62, A1: 22, E1: 40, a2: 18, e2: 62, A2: 22, E2: 40, l2: 45, k2: -10, air: 0.05 }] },
  },
  {
    id: 'shadow-boxing', name: 'Boxe dans le vide', cat: 'cardio', tags: ['cardio', 'raise'], eq: 'none', impact: 'low', lvl: 1, met: 5.5,
    muscles: ['Cardio', 'Épaules', 'Abdos'],
    steps: ['Garde : un pied devant, poings devant le visage.', 'Enchaîne direct du bras avant, puis du bras arrière en pivotant.', 'Reviens toujours en garde, reste mobile sur tes appuis.'],
    cues: ['Pivote les hanches', 'Poings en garde'],
    mistakes: ['Bras tendus à fond (verrouillés)', 'Garde baissée'],
    easier: 'march', harder: 'fast-feet',
    anim: { view: 'three', loop: true, dur: 1.5, hold: 0.12, key: 1, frames: [
      { t: 8, w: -10, l1: -12, k1: -18, l2: 18, k2: 2, a1: 42, e1: 168, A1: 18, E1: -25, a2: 42, e2: 168, A2: 18, E2: -25 },
      { t: 8, w: -20, l1: -12, k1: -18, l2: 18, k2: 2, a1: 42, e1: 168, A1: 18, E1: -25, a2: 90, e2: 90, A2: 4, E2: -8 },
      { t: 8, w: -10, l1: -12, k1: -18, l2: 18, k2: 2, a1: 42, e1: 168, A1: 18, E1: -25, a2: 42, e2: 168, A2: 18, E2: -25 },
      { t: 10, w: 22, l1: -12, k1: -18, f1: 40, l2: 18, k2: 2, a1: 90, e1: 90, A1: -4, E1: -14, a2: 42, e2: 168, A2: 18, E2: -25 },
    ] },
  },
  {
    id: 'kb-swing', name: 'Swing kettlebell', cat: 'cardio', tags: ['cardio', 'hinge', 'glute'], eq: 'kb', impact: 'low', lvl: 2, met: 9.8,
    muscles: ['Fessiers', 'Ischio-jambiers', 'Dos', 'Cardio'],
    steps: ['Pieds largeur d\'épaules, kettlebell à deux mains.', 'Bascule les hanches en arrière, la kettlebell passe entre les jambes.', 'Pousse fort avec les hanches pour la projeter à hauteur de poitrine.'],
    cues: ['Ce sont les hanches qui lancent', 'Dos plat'],
    mistakes: ['Soulever avec les bras', 'Faire un squat au lieu d\'une charnière'],
    easier: 'kb-deadlift', harder: null,
    anim: { view: 'three', anchor: 'feet', dur: 1.35, hold: 0.06, props: ['kb'], frames: [{ t: 72, ...legs(16, -14), L1: 8, L2: 8, ...arms(-22, -28), A1: -8, A2: -8, E1: -14, E2: -14 }, { t: -4, L1: 8, L2: 8, ...arms(92, 94), A1: -8, A2: -8, E1: -20, E2: -20 }] },
  },

  // =================== Bas du corps ===================
  {
    id: 'squat', name: 'Squat', cat: 'strength', tags: ['squat'], eq: 'none', impact: 'low', lvl: 1, met: 5.0,
    muscles: ['Quadriceps', 'Fessiers', 'Ischio-jambiers'],
    steps: ['Pieds largeur d\'épaules, pointes légèrement ouvertes.', 'Descends en poussant les hanches en arrière, bras devant.', 'Remonte en poussant dans les talons.'],
    cues: ['Poitrine haute', 'Genoux vers l\'extérieur', 'Poids sur les talons'],
    mistakes: ['Talons qui décollent', 'Genoux qui rentrent', 'Dos rond'],
    easier: 'chair-squat', harder: 'squat-jumps',
    anim: { view: 'three', anchor: 'feet', dur: 2.4, hold: 0.15, frames: [{ ...STAND_TALL, L1: 6, L2: 6 }, { ...SQUAT, ...FWD }] },
  },
  {
    id: 'chair-squat', name: 'Squat sur chaise', cat: 'strength', tags: ['squat'], eq: 'chair', impact: 'low', lvl: 1, met: 4.0,
    muscles: ['Quadriceps', 'Fessiers'],
    steps: ['Debout devant une chaise, pieds largeur d\'épaules.', 'Descends jusqu\'à effleurer l\'assise avec les fesses.', 'Remonte sans t\'asseoir complètement.'],
    cues: ['Effleure la chaise', 'Poussée dans les talons'],
    mistakes: ['S\'affaler sur la chaise'],
    easier: null, harder: 'squat',
    anim: { view: 'three', anchor: 'feet', dur: 2.6, hold: 0.15, chair: { x: -0.42, flip: true }, frames: [{ ...STAND_TALL, L1: 6, L2: 6 }, { t: 38, ...legs(82, -18), L1: 12, L2: 12, ...FWD }] },
  },
  {
    id: 'sumo-squat', name: 'Squat sumo', cat: 'strength', tags: ['squat', 'glute'], eq: 'none', impact: 'low', lvl: 1, met: 5.0,
    muscles: ['Adducteurs', 'Fessiers', 'Quadriceps'],
    steps: ['Pieds très écartés, pointes vers l\'extérieur.', 'Descends en gardant le buste droit, genoux vers l\'extérieur.', 'Remonte en serrant les fessiers.'],
    cues: ['Genoux au-dessus des orteils', 'Buste droit'],
    mistakes: ['Genoux qui rentrent', 'Buste qui plonge'],
    easier: 'squat', harder: 'squat-pulse',
    anim: { view: 'front', dur: 2.4, hold: 0.15, frames: [{ ...CHEST, L1: 22, K1: 16, L2: 22, K2: 16 }, { ...CHEST, t: 10, l1: 60, L1: 52, k1: 0, K1: 6, l2: 60, L2: 52, k2: 0, K2: 6, f1: 90, f2: 90 }] },
  },
  {
    id: 'squat-pulse', name: 'Squat pulsé', cat: 'strength', tags: ['squat'], eq: 'none', impact: 'low', lvl: 2, met: 5.5,
    muscles: ['Quadriceps', 'Fessiers'],
    steps: ['Descends en squat.', 'Fais de petites remontées de quelques centimètres sans te relever.', 'Garde la tension tout le long.'],
    cues: ['Reste en bas', 'Petite amplitude'],
    mistakes: ['Se relever entre les pulsations'],
    easier: 'squat', harder: 'squat-jumps',
    anim: { view: 'three', anchor: 'feet', dur: 0.8, hold: 0.05, frames: [{ ...SQUAT, ...CHEST }, { ...SQUAT, ...CHEST, t: 34, ...legs(70, -24) }] },
  },
  {
    id: 'split-squat', name: 'Fente statique', cat: 'strength', tags: ['lunge'], eq: 'none', impact: 'low', lvl: 1, met: 4.0, side: true,
    muscles: ['Quadriceps', 'Fessiers'],
    steps: ['Fais un grand pas en avant et garde les pieds à cette place.', 'Descends à la verticale jusqu\'à ce que le genou arrière frôle le sol.', 'Remonte en poussant dans le talon avant. Change de jambe à mi-temps.'],
    cues: ['Descends tout droit, comme un ascenseur', 'Buste droit'],
    mistakes: ['Pieds sur une même ligne (perte d\'équilibre)', 'Genou avant qui part vers l\'intérieur'],
    easier: 'squat', harder: 'reverse-lunge',
    anim: { view: 'three', anchor: 'foot1', dur: 2.2, hold: 0.15, frames: [SPLIT_TOP, SPLIT_LOW] },
  },
  {
    id: 'reverse-lunge', name: 'Fente arrière', cat: 'strength', tags: ['lunge'], eq: 'none', impact: 'low', lvl: 1, met: 4.5,
    muscles: ['Quadriceps', 'Fessiers', 'Équilibre'],
    steps: ['Debout, mains sur les hanches.', 'Recule une jambe et descends jusqu\'à ce que les deux genoux soient à 90°.', 'Remonte en poussant sur le talon avant, et alterne.'],
    cues: ['Buste droit', 'Genou avant au-dessus de la cheville'],
    mistakes: ['Pas trop court', 'Genou avant qui rentre'],
    easier: 'split-squat', harder: 'jump-lunges',
    anim: { view: 'three', anchor: 'foot1', dur: 2.4, hold: 0.15, frames: [{ ...HIPS }, { ...LUNGE, ...HIPS }] },
  },
  {
    id: 'forward-lunge', name: 'Fente avant', cat: 'strength', tags: ['lunge'], eq: 'none', impact: 'low', lvl: 2, met: 4.8,
    muscles: ['Quadriceps', 'Fessiers', 'Équilibre'],
    steps: ['Debout, fais un grand pas en avant.', 'Descends jusqu\'à ce que le genou arrière frôle le sol.', 'Repousse sur la jambe avant pour revenir, et alterne.'],
    cues: ['Grand pas', 'Freine avec le talon avant'],
    mistakes: ['Buste qui tombe vers l\'avant'],
    easier: 'reverse-lunge', harder: 'jump-lunges',
    anim: { view: 'three', anchor: 'foot2', dur: 2.2, hold: 0.15, frames: [{ ...HIPS }, { ...LUNGE, ...HIPS }] },
  },
  {
    id: 'lateral-lunge', name: 'Fente latérale', cat: 'strength', tags: ['lunge', 'glute'], eq: 'none', impact: 'low', lvl: 2, met: 4.8,
    muscles: ['Adducteurs', 'Fessiers', 'Quadriceps'],
    steps: ['Pieds écartés deux fois la largeur des épaules.', 'Fléchis une jambe en poussant les fesses en arrière, l\'autre reste tendue.', 'Reviens au centre et change de côté.'],
    cues: ['Fesses en arrière', 'Pied à plat'],
    mistakes: ['Talon qui décolle', 'Dos rond'],
    easier: 'sumo-squat', harder: null,
    anim: { view: 'front', dur: 2.8, hold: 0.15, loop: true, frames: [{ ...CHEST, L1: 22, K1: 22, L2: 22, K2: 22 }, { ...CHEST, t: 30, l1: 70, L1: 38, k1: -14, K1: 4, L2: 36, K2: 36, dz: 0.18 }, { ...CHEST, L1: 22, K1: 22, L2: 22, K2: 22 }, { ...CHEST, t: 30, l2: 70, L2: 38, k2: -14, K2: 4, L1: 36, K1: 36, dz: -0.18 }] },
  },
  {
    id: 'glute-bridge', name: 'Pont fessier', cat: 'strength', tags: ['glute', 'hinge', 'activate'], eq: 'none', impact: 'low', lvl: 1, met: 3.5,
    muscles: ['Fessiers', 'Ischio-jambiers', 'Lombaires'],
    steps: ['Allongé sur le dos, genoux fléchis, pieds à plat.', 'Pousse dans les talons pour monter les hanches.', 'Serre les fessiers en haut, puis redescends lentement.'],
    cues: ['Serre les fessiers en haut', 'Côtes basses'],
    mistakes: ['Cambrer le bas du dos', 'Pousser avec les pointes'],
    easier: null, harder: 'hip-thrust',
    anim: { view: 'side', anchor: 'feet', dur: 2.2, hold: 0.2, frames: [BRIDGE_LOW, BRIDGE_TOP] },
  },
  {
    id: 'single-leg-bridge', name: 'Pont fessier une jambe', cat: 'strength', tags: ['glute', 'hinge'], eq: 'none', impact: 'low', lvl: 2, met: 3.8, side: true,
    muscles: ['Fessiers', 'Ischio-jambiers'],
    steps: ['Allongé, un pied au sol, l\'autre jambe tendue vers le plafond.', 'Monte les hanches en poussant sur le talon au sol.', 'Bassin bien horizontal, redescends lentement.'],
    cues: ['Bassin à niveau', 'Talon au sol'],
    mistakes: ['Bassin qui bascule'],
    easier: 'glute-bridge', harder: null,
    anim: { view: 'side', anchor: 'foot1', dur: 2.2, hold: 0.2, frames: [SL_BRIDGE_LOW, SL_BRIDGE_TOP] },
  },
  {
    id: 'hip-thrust', name: 'Hip thrust sur chaise', cat: 'strength', tags: ['glute', 'hinge'], eq: 'chair', impact: 'low', lvl: 2, met: 4.0,
    muscles: ['Fessiers', 'Ischio-jambiers'],
    steps: ['Assis au sol, le haut du dos contre le bord de l\'assise (chaise calée contre un mur), pieds à plat.', 'Pousse dans les talons pour monter les hanches jusqu\'à l\'horizontale.', 'Serre les fessiers une seconde en haut, puis redescends contrôlé.'],
    cues: ['Menton rentré, regard vers les genoux', 'Tibias verticaux en haut'],
    mistakes: ['Cambrer le bas du dos en haut', 'Pieds trop loin : ce sont les ischios qui travaillent'],
    easier: 'glute-bridge', harder: 'single-leg-bridge',
    anim: { view: 'side', anchor: 'feet', dur: 2.2, hold: 0.2, chair: { x: thrustChair, noBack: true }, frames: [THRUST_LOW, THRUST_TOP] },
  },
  {
    id: 'bridge-march', name: 'Pont fessier en marche', cat: 'strength', tags: ['glute', 'core', 'activate'], eq: 'none', impact: 'low', lvl: 2, met: 3.8,
    muscles: ['Fessiers', 'Gainage', 'Ischio-jambiers'],
    steps: ['Monte en pont fessier, hanches alignées avec les épaules et les genoux.', 'Lève un genou au-dessus de la hanche sans laisser tomber le bassin.', 'Repose et alterne, lentement.'],
    cues: ['Bassin bien horizontal', 'Pousse fort dans le pied au sol'],
    mistakes: ['Hanches qui descendent quand le pied se lève', 'Aller trop vite'],
    easier: 'glute-bridge', harder: 'single-leg-bridge',
    anim: { view: 'three', dur: 3.2, hold: 0.15, loop: true, frames: [BRIDGE_TOP, { ...BRIDGE_TOP, l2: 172, k2: 88, f2: 120 }, BRIDGE_TOP, { ...BRIDGE_TOP, l1: 172, k1: 88, f1: 120 }] },
  },
  {
    id: 'wall-sit', name: 'Chaise contre le mur', cat: 'strength', tags: ['squat'], eq: 'none', impact: 'low', lvl: 1, met: 3.5, hold: true,
    muscles: ['Quadriceps', 'Fessiers'],
    steps: ['Dos contre un mur, descends jusqu\'à avoir les cuisses parallèles au sol.', 'Genoux au-dessus des chevilles.', 'Tiens la position en respirant.'],
    cues: ['Cuisses parallèles au sol', 'Respire'],
    mistakes: ['Mains appuyées sur les cuisses', 'Retenir sa respiration'],
    easier: 'squat', harder: null,
    anim: { view: 'three', wall: -0.18, frames: [{ t: 0, ...legs(90, 0), L1: 6, L2: 6, ...arms(10, 80), A1: 18, A2: 18, E1: -30, E2: -30 }] },
  },
  {
    id: 'calf-raises', name: 'Mollets debout', cat: 'strength', tags: ['calf'], eq: 'none', impact: 'low', lvl: 1, met: 3.5,
    muscles: ['Mollets'],
    steps: ['Debout, pieds largeur de hanches.', 'Monte sur la pointe des pieds le plus haut possible.', 'Redescends lentement.'],
    cues: ['Monte haut', 'Redescends en 2 secondes'],
    mistakes: ['Rebondir'],
    easier: null, harder: null,
    anim: { view: 'side', anchor: 'feet', dur: 1.4, hold: 0.2, frames: [{ ...HIPS }, { ...HIPS, f1: 28, f2: 28 }] },
  },
  {
    id: 'good-morning', name: 'Good morning', cat: 'strength', tags: ['hinge', 'activate'], eq: 'none', impact: 'low', lvl: 1, met: 3.5,
    muscles: ['Ischio-jambiers', 'Fessiers', 'Lombaires'],
    steps: ['Debout, mains derrière la tête, genoux légèrement fléchis.', 'Penche le buste en avant en poussant les hanches en arrière, dos plat.', 'Remonte en contractant les fessiers.'],
    cues: ['Dos plat', 'Hanches en arrière'],
    mistakes: ['Arrondir le dos'],
    easier: null, harder: 'single-leg-rdl',
    anim: { view: 'side', anchor: 'feet', dur: 2.4, hold: 0.15, frames: [{ ...HEAD, ...legs(0, 0) }, { ...HEAD, ...HINGE }] },
  },
  {
    id: 'single-leg-rdl', name: 'Soulevé de terre une jambe', cat: 'strength', tags: ['hinge', 'glute'], eq: 'none', impact: 'low', lvl: 2, met: 4.0, side: true,
    muscles: ['Ischio-jambiers', 'Fessiers', 'Équilibre'],
    steps: ['En équilibre sur une jambe, genou légèrement fléchi.', 'Penche le buste en avant, l\'autre jambe part en arrière, tout le corps aligné.', 'Remonte en serrant le fessier de la jambe d\'appui.'],
    cues: ['Bassin face au sol', 'Corps en ligne'],
    mistakes: ['Ouvrir la hanche', 'Dos rond'],
    easier: 'good-morning', harder: null,
    anim: { view: 'side', anchor: 'foot1', dur: 2.6, hold: 0.15, frames: [{ l1: 2, k1: -4, l2: -8, k2: -20 }, { t: 86, l1: 10, k1: -8, l2: -92, k2: -92, ...arms(0, 0) }] },
  },
  {
    id: 'bulgarian-split-squat', name: 'Squat bulgare', cat: 'strength', tags: ['lunge', 'squat'], eq: 'chair', impact: 'low', lvl: 3, met: 5.0, side: true,
    muscles: ['Quadriceps', 'Fessiers', 'Équilibre'],
    steps: ['Dos à une chaise, pose le dessus du pied arrière sur l\'assise.', 'Descends à la verticale jusqu\'à ce que la cuisse avant soit parallèle au sol.', 'Remonte en poussant dans le talon avant.'],
    cues: ['Descends à la verticale', 'Buste légèrement penché'],
    mistakes: ['Pied avant trop proche de la chaise'],
    easier: 'reverse-lunge', harder: null,
    anim: { view: 'three', anchor: 'foot1', dur: 2.6, hold: 0.15, chair: { x: -0.82, flip: true }, frames: [{ t: 8, l1: 22, k1: -6, l2: -18, k2: -100, f2: -100, ...HIPS }, { t: 14, l1: 84, k1: -14, l2: -24, k2: -157, f2: -110, ...HIPS }] },
  },
  {
    id: 'step-up', name: 'Montée sur chaise', cat: 'strength', tags: ['lunge', 'squat', 'cardio'], eq: 'chair', impact: 'low', lvl: 2, met: 6.0, side: true,
    muscles: ['Quadriceps', 'Fessiers', 'Cardio'],
    steps: ['Face à une chaise stable, pose un pied sur l\'assise.', 'Monte en poussant sur ce pied jusqu\'à être debout.', 'Redescends en contrôlant.'],
    cues: ['Pousse avec la jambe du haut', 'Chaise bien calée contre un mur'],
    mistakes: ['S\'aider de la jambe du bas'],
    easier: 'reverse-lunge', harder: 'bulgarian-split-squat',
    anim: { view: 'three', anchor: 'foot1', dur: 2.2, hold: 0.15, chair: { x: 0.06, noBack: true }, frames: [{ t: 10, l1: 96, k1: -6, l2: 0, k2: 0, ...RUN2 }, { l1: 0, k1: 0, l2: -6, k2: -40, f2: 30, dy: 0.42, ...RUN1 }] },
  },
  {
    id: 'donkey-kick', name: 'Ruade', cat: 'strength', tags: ['glute', 'activate'], eq: 'none', impact: 'low', lvl: 1, met: 3.5, side: true,
    muscles: ['Fessiers', 'Lombaires'],
    steps: ['À quatre pattes, mains sous les épaules, genoux sous les hanches.', 'Pousse un pied vers le plafond, genou fléchi à 90°.', 'Redescends sans poser le genou.'],
    cues: ['Pied vers le plafond', 'Dos immobile'],
    mistakes: ['Cambrer le dos'],
    easier: null, harder: 'single-leg-bridge',
    anim: { view: 'side', anchor: 'hands', dur: 1.8, hold: 0.15, frames: [{ ...QUAD }, { ...QUAD, l1: -112, k1: -192, f1: -100 }] },
  },
  {
    id: 'db-squat', name: 'Squat avec haltères', cat: 'strength', tags: ['squat'], eq: 'db', impact: 'low', lvl: 1, met: 6.0,
    muscles: ['Quadriceps', 'Fessiers', 'Abdos'],
    steps: ['Haltères tenus à hauteur d\'épaules, coudes vers l\'avant.', 'Descends en squat, poitrine haute.', 'Remonte en poussant dans les talons.'],
    cues: ['Coudes hauts', 'Poitrine fière'],
    mistakes: ['Dos rond', 'Talons qui décollent'],
    easier: 'squat', harder: 'db-thruster',
    anim: { view: 'three', anchor: 'feet', dur: 2.4, hold: 0.15, props: ['db'], frames: [{ ...SHOULDERS, L1: 6, L2: 6 }, { ...SQUAT, ...SHOULDERS }] },
  },
  {
    id: 'db-rdl', name: 'Soulevé de terre haltères', cat: 'strength', tags: ['hinge', 'glute'], eq: 'db', impact: 'low', lvl: 1, met: 6.0,
    muscles: ['Ischio-jambiers', 'Fessiers', 'Dos'],
    steps: ['Debout, haltères devant les cuisses.', 'Pousse les hanches en arrière, les haltères glissent le long des jambes.', 'Remonte en serrant les fessiers, dos plat tout le long.'],
    cues: ['Haltères près des jambes', 'Dos plat'],
    mistakes: ['Dos rond', 'Plier trop les genoux'],
    easier: 'good-morning', harder: null,
    anim: { view: 'side', anchor: 'feet', dur: 2.6, hold: 0.15, props: ['db'], frames: [{ ...arms(4, 4), A1: 4, A2: 4 }, { ...HINGE, ...arms(2, 2), A1: 4, A2: 4 }] },
  },
  {
    id: 'db-lunge', name: 'Fente arrière haltères', cat: 'strength', tags: ['lunge'], eq: 'db', impact: 'low', lvl: 2, met: 6.0,
    muscles: ['Quadriceps', 'Fessiers'],
    steps: ['Haltères le long du corps.', 'Recule une jambe et descends, genoux à 90°.', 'Remonte et alterne.'],
    cues: ['Buste droit', 'Contrôle la descente'],
    mistakes: ['Pas trop court'],
    easier: 'reverse-lunge', harder: null,
    anim: { view: 'three', anchor: 'foot1', dur: 2.4, hold: 0.15, props: ['db'], frames: [{ ...arms(0, 0), A1: 10, A2: 10 }, { ...LUNGE, ...arms(0, 0), A1: 10, A2: 10 }] },
  },
  {
    id: 'kb-goblet-squat', name: 'Squat gobelet kettlebell', cat: 'strength', tags: ['squat'], eq: 'kb', impact: 'low', lvl: 1, met: 6.0,
    muscles: ['Quadriceps', 'Fessiers', 'Abdos'],
    steps: ['Tiens la kettlebell contre la poitrine, coudes vers le bas.', 'Descends en squat, coudes entre les genoux.', 'Remonte en poussant dans les talons.'],
    cues: ['Kettlebell collée au corps', 'Poitrine haute'],
    mistakes: ['Dos rond'],
    easier: 'squat', harder: null,
    anim: { view: 'three', anchor: 'feet', dur: 2.4, hold: 0.15, props: ['kb'], frames: [{ ...CHEST, L1: 6, L2: 6 }, { ...SQUAT, ...CHEST }] },
  },
  {
    id: 'kb-deadlift', name: 'Soulevé de terre kettlebell', cat: 'strength', tags: ['hinge', 'glute'], eq: 'kb', impact: 'low', lvl: 1, met: 6.0,
    muscles: ['Fessiers', 'Ischio-jambiers', 'Dos'],
    steps: ['Kettlebell au sol entre les pieds.', 'Hanches en arrière, dos plat, saisis la poignée.', 'Relève-toi en poussant le sol, serre les fessiers en haut.'],
    cues: ['Dos plat', 'Pousse le sol'],
    mistakes: ['Tirer avec le dos'],
    easier: 'good-morning', harder: 'kb-swing',
    anim: { view: 'side', anchor: 'feet', dur: 2.4, hold: 0.15, props: ['kb'], frames: [hangHands({ L1: 12, L2: 12 }, 0.09, 0.15), hangHands({ t: 66, ...legs(34, -12), L1: 14, L2: 14, K1: 4, K2: 4, f1: 90, f2: 90 })] },
  },
  {
    id: 'band-squat', name: 'Squat élastique', cat: 'strength', tags: ['squat'], eq: 'band', impact: 'low', lvl: 1, met: 5.5,
    muscles: ['Quadriceps', 'Fessiers'],
    steps: ['Debout sur l\'élastique, extrémités tenues aux épaules.', 'Descends en squat.', 'Remonte en poussant contre la résistance.'],
    cues: ['Pieds bien sur l\'élastique', 'Poitrine haute'],
    mistakes: ['Laisser filer l\'élastique'],
    easier: 'squat', harder: null,
    anim: { view: 'three', anchor: 'feet', dur: 2.4, hold: 0.15, props: ['bandfeet'], frames: [{ ...SHOULDERS, L1: 6, L2: 6 }, { ...SQUAT, ...SHOULDERS }] },
  },
  {
    id: 'band-walk', name: 'Pas chassés élastique', cat: 'strength', tags: ['glute', 'activate'], eq: 'band', impact: 'low', lvl: 1, met: 4.0,
    muscles: ['Moyen fessier', 'Abducteurs'],
    steps: ['Élastique au-dessus des genoux, demi-squat.', 'Fais des pas latéraux en gardant la tension.', 'Va et viens, sans te redresser.'],
    cues: ['Reste bas', 'Genoux vers l\'extérieur'],
    mistakes: ['Pieds qui se touchent'],
    easier: null, harder: null,
    anim: { view: 'front', dur: 1.2, hold: 0.1, props: ['bandknees'], frames: [{ ...HALF_SQUAT, ...CHEST, L1: 20, L2: 10, dz: 0.04 }, { ...HALF_SQUAT, ...CHEST, L1: 10, L2: 20, dz: -0.04 }] },
  },

  // =================== Haut du corps ===================
  {
    id: 'push-up', name: 'Pompes', cat: 'strength', tags: ['push'], eq: 'none', impact: 'low', lvl: 2, met: 3.8,
    muscles: ['Pectoraux', 'Triceps', 'Épaules', 'Abdos'],
    steps: ['Planche haute, mains un peu plus larges que les épaules.', 'Descends la poitrine vers le sol, coudes à 45°.', 'Pousse pour remonter, corps gainé.'],
    cues: ['Corps en planche', 'Coudes à 45°'],
    mistakes: ['Hanches qui tombent', 'Coudes à 90° du corps'],
    easier: 'knee-push-up', harder: 'pike-push-up',
    anim: { view: 'three', anchor: 'feet', dur: 2.0, hold: 0.12, plant: { pole: [-0.75, 0.75, 0.4] }, frames: [PUSH_TOP, PUSH_LOW] },
  },
  {
    id: 'wall-push-up', name: 'Pompes au mur', cat: 'strength', tags: ['push'], eq: 'none', impact: 'low', lvl: 1, met: 3.0,
    muscles: ['Pectoraux', 'Triceps', 'Épaules'],
    steps: ['Face à un mur, à un grand pas, mains à plat à hauteur de poitrine.', 'Plie les coudes pour amener la poitrine vers le mur, corps gainé.', 'Repousse le mur jusqu\'à bras tendus.'],
    cues: ['Corps en planche', 'Coudes à 45° du corps'],
    mistakes: ['Fesses en arrière', 'Coudes écartés à l\'horizontale'],
    easier: null, harder: 'incline-push-up',
    anim: { view: 'side', anchor: 'feet', dur: 2.0, hold: 0.12, wall: wallX(WALL_TOP), plant: { pole: [-0.5, -1, 0.45] }, frames: [WALL_TOP, WALL_LOW] },
  },
  {
    id: 'knee-push-up', name: 'Pompes sur les genoux', cat: 'strength', tags: ['push'], eq: 'none', impact: 'low', lvl: 1, met: 3.5,
    muscles: ['Pectoraux', 'Triceps', 'Épaules'],
    steps: ['Genoux au sol, mains sous les épaules, corps aligné des genoux à la tête.', 'Descends la poitrine vers le sol.', 'Pousse pour remonter.'],
    cues: ['Hanches dans l\'alignement', 'Descends bas'],
    mistakes: ['Fesses en arrière'],
    easier: 'incline-push-up', harder: 'push-up',
    anim: { view: 'three', anchor: 'hands', dur: 2.0, hold: 0.12, plant: { pole: [-0.75, 0.75, 0.4] }, frames: [KNEE_TOP, KNEE_LOW] },
  },
  {
    id: 'incline-push-up', name: 'Pompes inclinées', cat: 'strength', tags: ['push'], eq: 'chair', impact: 'low', lvl: 1, met: 3.5,
    muscles: ['Pectoraux', 'Triceps', 'Épaules'],
    steps: ['Mains sur l\'assise d\'une chaise calée contre un mur, corps aligné.', 'Descends la poitrine vers la chaise.', 'Pousse pour revenir.'],
    cues: ['Corps gainé', 'Chaise stable'],
    mistakes: ['Chaise qui glisse', 'Hanches cassées'],
    easier: 'wall-push-up', harder: 'knee-push-up',
    anim: { view: 'three', anchor: 'hands', dur: 2.0, hold: 0.12, chair: { x: 0.12, noBack: true }, handsAt: 0.47, plant: { pole: [-0.75, 0.75, 0.4] }, frames: [INCL_TOP, INCL_LOW] },
  },
  {
    id: 'pike-push-up', name: 'Pompes piquées', cat: 'strength', tags: ['push', 'shoulder'], eq: 'none', impact: 'low', lvl: 3, met: 4.0,
    muscles: ['Épaules', 'Triceps', 'Haut des pectoraux'],
    steps: ['Mains et pieds au sol, hanches hautes en V inversé.', 'Fléchis les coudes pour amener la tête vers le sol.', 'Pousse pour remonter.'],
    cues: ['Hanches hautes', 'Tête entre les mains'],
    mistakes: ['Coudes trop écartés'],
    easier: 'push-up', harder: null,
    anim: { view: 'side', anchor: 'hands', dur: 2.2, hold: 0.12, plant: { pole: [-0.8, 0.4, 0.45] }, frames: [PIKE_TOP, PIKE_LOW] },
  },
  {
    id: 'chair-dips', name: 'Dips sur chaise', cat: 'strength', tags: ['push', 'arms'], eq: 'chair', impact: 'low', lvl: 2, met: 3.8,
    muscles: ['Triceps', 'Épaules', 'Pectoraux'],
    steps: ['Mains sur le bord d\'une chaise derrière toi, jambes devant.', 'Fléchis les coudes vers l\'arrière pour descendre.', 'Pousse pour remonter sans verrouiller.'],
    cues: ['Coudes vers l\'arrière', 'Dos près de la chaise'],
    mistakes: ['Épaules qui remontent aux oreilles', 'Coudes ouverts'],
    easier: 'knee-push-up', harder: null,
    anim: { view: 'three', anchor: 'hands', handsAt: 0.47, chair: { x: -0.2, flip: true }, dur: 2.0, hold: 0.12, plant: { pole: [-1, 0.2, 0.25] }, frames: [DIP_TOP, DIP_LOW] },
  },
  {
    id: 'superman', name: 'Superman', cat: 'strength', tags: ['pull'], eq: 'none', impact: 'low', lvl: 1, met: 3.0,
    muscles: ['Lombaires', 'Dos', 'Fessiers'],
    steps: ['Allongé sur le ventre, bras tendus devant.', 'Décolle en même temps bras, poitrine et jambes.', 'Tiens une seconde en haut, puis redescends.'],
    cues: ['Regard vers le sol', 'Serre les omoplates'],
    mistakes: ['Lever la tête vers le plafond'],
    easier: null, harder: 'swimmers',
    anim: { view: 'three', dur: 2.2, hold: 0.25, frames: [{ ...PRONE, ...arms(92, 92), A1: 12, A2: 12 }, { ...PRONE, lt: 90, t: 74, ...arms(110, 112), A1: 12, A2: 12, ...legs(-100, -100) }] },
  },
  {
    id: 'swimmers', name: 'Nageur', cat: 'strength', tags: ['pull'], eq: 'none', impact: 'low', lvl: 2, met: 3.5,
    muscles: ['Dos', 'Lombaires', 'Épaules'],
    steps: ['Sur le ventre, bras et jambes légèrement décollés.', 'Alterne bras et jambes opposés en petits battements.', 'Garde la poitrine décollée.'],
    cues: ['Poitrine décollée', 'Battements rapides'],
    mistakes: ['Retomber au sol entre les battements'],
    easier: 'superman', harder: null,
    anim: { view: 'three', dur: 0.8, hold: 0.05, frames: [{ ...PRONE, lt: 90, t: 78, a1: 116, e1: 116, a2: 100, e2: 100, A1: 12, A2: 12, l1: -94, k1: -94, l2: -104, k2: -104 }, { ...PRONE, lt: 90, t: 78, a2: 116, e2: 116, a1: 100, e1: 100, A1: 12, A2: 12, l2: -94, k2: -94, l1: -104, k1: -104 }] },
  },
  {
    id: 'reverse-snow-angel', name: 'Anges inversés', cat: 'strength', tags: ['pull', 'shoulder'], eq: 'none', impact: 'low', lvl: 1, met: 3.0,
    muscles: ['Haut du dos', 'Arrière d\'épaules', 'Lombaires'],
    steps: ['Allongé sur le ventre, front au sol, bras le long du corps, paumes vers le sol.', 'Décolle légèrement la poitrine et les bras.', 'Fais glisser les bras en arc de cercle jusqu\'au-dessus de la tête, puis reviens, sans toucher le sol.'],
    cues: ['Omoplates serrées', 'Mouvement lent'],
    mistakes: ['Lever la tête et casser la nuque', 'Laisser retomber les bras'],
    easier: 'superman', harder: 'swimmers',
    anim: { view: 'three', dur: 4.0, hold: 0.12, loop: true, frames: [
      { ...PRONE, lt: 90, t: 82, ar: 1, a1: -10, e1: -10, A1: 8, E1: 8, a2: -10, e2: -10, A2: 8, E2: 8 },
      { ...PRONE, lt: 90, t: 82, ar: 1, a1: -12, e1: -12, A1: 82, E1: 82, a2: -12, e2: -12, A2: 82, E2: 82 },
      { ...PRONE, lt: 90, t: 82, ar: 1, a1: -168, e1: -168, A1: 82, E1: 82, a2: -168, e2: -168, A2: 82, E2: 82 },
      { ...PRONE, lt: 90, t: 82, ar: 1, a1: -170, e1: -170, A1: 14, E1: 14, a2: -170, e2: -170, A2: 14, E2: 14 },
      { ...PRONE, lt: 90, t: 82, ar: 1, a1: -168, e1: -168, A1: 82, E1: 82, a2: -168, e2: -168, A2: 82, E2: 82 },
      { ...PRONE, lt: 90, t: 82, ar: 1, a1: -12, e1: -12, A1: 82, E1: 82, a2: -12, e2: -12, A2: 82, E2: 82 },
    ] },
  },
  {
    id: 'db-row', name: 'Rowing haltères', cat: 'strength', tags: ['pull'], eq: 'db', impact: 'low', lvl: 1, met: 5.0,
    muscles: ['Dos', 'Biceps', 'Arrière d\'épaules'],
    steps: ['Penché en avant, dos plat, haltères bras tendus.', 'Tire les haltères vers les hanches, coudes le long du corps.', 'Redescends en contrôlant.'],
    cues: ['Coudes vers le plafond', 'Dos plat'],
    mistakes: ['Dos rond', 'Tirer avec élan'],
    easier: 'superman', harder: 'renegade-row',
    anim: { view: 'side', anchor: 'feet', dur: 2.0, hold: 0.15, props: ['db'], frames: [{ ...HINGE, t: 66, ...arms(0, 0), A1: 6, A2: 6 }, { ...HINGE, t: 66, ...arms(-104, 4), A1: 10, A2: 10 }] },
  },
  {
    id: 'db-press', name: 'Développé épaules haltères', cat: 'strength', tags: ['push', 'shoulder'], eq: 'db', impact: 'low', lvl: 1, met: 5.0,
    muscles: ['Épaules', 'Triceps'],
    steps: ['Debout, haltères à hauteur d\'épaules.', 'Pousse les haltères au-dessus de la tête.', 'Redescends lentement aux épaules.'],
    cues: ['Abdos serrés', 'Ne cambre pas'],
    mistakes: ['Cambrer le dos'],
    easier: null, harder: 'db-thruster',
    anim: { view: 'front', dur: 2.0, hold: 0.15, props: ['db'], frames: [{ a1: 0, A1: 82, e1: 180, E1: 4, a2: 0, A2: 82, e2: 180, E2: 4 }, { ...UP, A1: 16, A2: 16, E1: 6, E2: 6 }] },
  },
  {
    id: 'db-lateral-raise', name: 'Élévations latérales', cat: 'strength', tags: ['shoulder'], eq: 'db', impact: 'low', lvl: 1, met: 3.5,
    muscles: ['Épaules (deltoïdes)', 'Trapèzes'],
    steps: ['Debout, un haltère dans chaque main le long du corps, coudes légèrement fléchis.', 'Monte les bras sur les côtés jusqu\'à hauteur d\'épaules.', 'Redescends lentement en 2 à 3 secondes.'],
    cues: ['Les coudes mènent le mouvement', 'Épaules basses, loin des oreilles'],
    mistakes: ['Monter au-dessus des épaules', 'Prendre de l\'élan avec le dos'],
    easier: 'band-pull-apart', harder: 'db-press',
    anim: { view: 'front', dur: 2.2, hold: 0.15, props: ['db'], frames: [{ ...arms(6, 14), A1: 10, A2: 10, E1: 8, E2: 8 }, { ...arms(8, 22), A1: 84, A2: 84, E1: 78, E2: 78 }] },
  },
  {
    id: 'db-floor-press', name: 'Développé au sol haltères', cat: 'strength', tags: ['push'], eq: 'db', impact: 'low', lvl: 1, met: 4.5,
    muscles: ['Pectoraux', 'Triceps'],
    steps: ['Allongé, genoux fléchis, coudes au sol, haltères au-dessus.', 'Pousse les haltères vers le plafond.', 'Redescends jusqu\'à poser les coudes doucement.'],
    cues: ['Coudes à 45°', 'Contrôle la descente'],
    mistakes: ['Laisser tomber les coudes'],
    easier: 'knee-push-up', harder: 'push-up',
    anim: { view: 'three', dur: 2.0, hold: 0.15, props: ['db'], frames: [{ ...SUPINE_KNEES, a1: 0, A1: 70, e1: 180, E1: 0, a2: 0, A2: 70, e2: 180, E2: 0 }, { ...SUPINE_KNEES, ...arms(180, 180), A1: 4, A2: 4, E1: 0, E2: 0 }] },
  },
  {
    id: 'db-curl', name: 'Curl biceps', cat: 'strength', tags: ['arms', 'pull'], eq: 'db', impact: 'low', lvl: 1, met: 3.5,
    muscles: ['Biceps', 'Avant-bras'],
    steps: ['Debout, haltères bras tendus, paumes vers l\'avant.', 'Fléchis les coudes pour monter les haltères.', 'Redescends lentement.'],
    cues: ['Coudes collés au corps', 'Pas d\'élan'],
    mistakes: ['Balancer le buste'],
    easier: null, harder: null,
    anim: { view: 'three', dur: 1.8, hold: 0.15, props: ['db'], frames: [{ ...arms(0, 0), A1: 8, A2: 8 }, { ...arms(4, 158), A1: 8, A2: 8 }] },
  },
  {
    id: 'db-triceps', name: 'Extension triceps haltères', cat: 'strength', tags: ['arms', 'push'], eq: 'db', impact: 'low', lvl: 1, met: 3.5,
    muscles: ['Triceps'],
    steps: ['Debout, haltères tenus bras tendus au-dessus de la tête.', 'Plie les coudes pour descendre les haltères derrière la tête, coudes pointés vers le plafond.', 'Tends les bras sans bouger les coudes.'],
    cues: ['Coudes serrés près de la tête', 'Abdos engagés, pas de cambrure'],
    mistakes: ['Coudes qui s\'ouvrent sur les côtés', 'Creuser le dos'],
    easier: 'chair-dips', harder: null,
    anim: { view: 'side', dur: 2.0, hold: 0.15, props: ['db'], frames: [{ a1: 174, e1: 178, A1: 12, E1: 6, a2: 174, e2: 178, A2: 12, E2: 6 }, { a1: 168, e1: 352, A1: 14, E1: 4, a2: 168, e2: 352, A2: 14, E2: 4 }] },
  },
  {
    id: 'renegade-row', name: 'Rowing renégat', cat: 'strength', tags: ['pull', 'core'], eq: 'db', impact: 'low', lvl: 3, met: 6.0,
    muscles: ['Dos', 'Abdos', 'Épaules'],
    steps: ['Planche haute, mains sur les haltères, pieds écartés.', 'Tire un haltère vers la hanche sans tourner le bassin.', 'Repose et alterne.'],
    cues: ['Bassin immobile', 'Pieds larges pour la stabilité'],
    mistakes: ['Rotation des hanches'],
    easier: 'db-row', harder: null,
    anim: { view: 'three', anchor: 'feet', dur: 2.4, hold: 0.12, loop: true, props: ['db'], frames: [{ ...PLANK, L1: 10, L2: 10 }, { ...PLANK, L1: 10, L2: 10, a1: -128, e1: 8 }, { ...PLANK, L1: 10, L2: 10 }, { ...PLANK, L1: 10, L2: 10, a2: -128, e2: 8 }] },
  },
  {
    id: 'db-thruster', name: 'Thruster haltères', cat: 'strength', tags: ['squat', 'push', 'cardio'], eq: 'db', impact: 'low', lvl: 2, met: 8.0,
    muscles: ['Corps entier', 'Cuisses', 'Épaules', 'Cardio'],
    steps: ['Haltères aux épaules, descends en squat.', 'Remonte avec force et pousse les haltères au-dessus de la tête dans le même élan.', 'Ramène aux épaules et enchaîne.'],
    cues: ['Un seul mouvement fluide', 'Utilise l\'élan des jambes'],
    mistakes: ['Pousser avant d\'être debout'],
    easier: 'db-squat', harder: null,
    anim: { view: 'three', anchor: 'feet', dur: 2.0, hold: 0.1, props: ['db'], frames: [{ ...SQUAT, ...SHOULDERS }, { ...UP, A1: 14, A2: 14 }] },
  },
  {
    id: 'band-row', name: 'Rowing élastique', cat: 'strength', tags: ['pull'], eq: 'band', impact: 'low', lvl: 1, met: 4.0,
    muscles: ['Dos', 'Biceps', 'Arrière d\'épaules'],
    steps: ['Élastique accroché devant toi à hauteur de poitrine.', 'Tire les poignées vers le bas des côtes, coudes près du corps.', 'Serre les omoplates puis relâche lentement.'],
    cues: ['Serre les omoplates', 'Épaules basses'],
    mistakes: ['Hausser les épaules'],
    easier: 'superman', harder: null,
    anim: { tempo: [1, 1.4], view: 'three', anchor: 'feet', dur: 2.0, hold: 0.15, band: { to: [0.95, 1.05, 0] }, frames: [{ t: 4, ...legs(10, -10), ...arms(84, 86), A1: 8, A2: 8 }, { t: 0, ...legs(10, -10), ...arms(-42, 82), A1: 10, A2: 10 }] },
  },
  {
    id: 'band-pull-apart', name: 'Écarté élastique', cat: 'strength', tags: ['pull', 'shoulder'], eq: 'band', impact: 'low', lvl: 1, met: 3.5,
    muscles: ['Arrière d\'épaules', 'Haut du dos'],
    steps: ['Élastique tenu à deux mains devant toi, bras tendus.', 'Écarte les bras jusqu\'à ce que l\'élastique touche la poitrine.', 'Reviens lentement.'],
    cues: ['Bras tendus', 'Omoplates serrées'],
    mistakes: ['Plier les coudes'],
    easier: null, harder: 'band-row',
    anim: { view: 'front', dur: 1.8, hold: 0.15, props: ['bandhands'], frames: [{ ...arms(90, 90), A1: 2, E1: -6, A2: 2, E2: -6 }, { ...arms(90, 90), A1: 84, E1: 86, A2: 84, E2: 86 }] },
  },
  {
    id: 'band-press', name: 'Développé élastique', cat: 'strength', tags: ['push'], eq: 'band', impact: 'low', lvl: 1, met: 4.0,
    muscles: ['Pectoraux', 'Triceps', 'Épaules'],
    steps: ['Élastique accroché derrière toi à hauteur de poitrine.', 'Pousse les poignées devant toi, bras tendus.', 'Reviens lentement.'],
    cues: ['Abdos serrés', 'Pousse droit devant'],
    mistakes: ['Cambrer le dos'],
    easier: 'incline-push-up', harder: 'push-up',
    anim: { view: 'three', anchor: 'feet', dur: 1.8, hold: 0.15, band: { to: [-0.7, 1.2, 0] }, frames: [{ l1: 18, k1: 4, l2: -14, k2: -14, a1: -40, e1: 88, A1: 40, E1: -8, a2: -40, e2: 88, A2: 40, E2: -8 }, { l1: 18, k1: 4, l2: -14, k2: -14, ...arms(86, 88), A1: 6, A2: 6 }] },
  },
  {
    id: 'pull-up', name: 'Tractions', cat: 'strength', tags: ['pull'], eq: 'bar', impact: 'low', lvl: 3, met: 5.0,
    muscles: ['Grand dorsal', 'Biceps', 'Haut du dos'],
    steps: ['Suspendu à la barre, mains un peu plus larges que les épaules.', 'Tire jusqu\'à passer le menton au-dessus de la barre.', 'Redescends lentement bras tendus.'],
    cues: ['Poitrine vers la barre', 'Descente contrôlée'],
    mistakes: ['Balancer les jambes', 'Demi-amplitude'],
    easier: 'band-row', harder: null,
    anim: { view: 'front', hang: 2.12, dur: 2.2, hold: 0.15, frames: [{ ...arms(0, 0), A1: 160, E1: 165, A2: 160, E2: 165, ...legs(6, -22) }, { ...arms(0, 0), A1: 96, E1: 186, A2: 96, E2: 186, ...legs(6, -22) }] },
  },

  // =================== Abdos / gainage ===================
  {
    id: 'plank', name: 'Gainage', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 1, met: 3.0, hold: true,
    muscles: ['Abdos', 'Transverse', 'Épaules'],
    steps: ['Sur les avant-bras, coudes sous les épaules.', 'Corps aligné de la tête aux talons.', 'Serre abdos et fessiers et respire.'],
    cues: ['Corps en ligne droite', 'Respire calmement'],
    mistakes: ['Fesses en l\'air', 'Dos creusé'],
    easier: 'bird-dog', harder: 'plank-up-down',
    anim: { view: 'three', anchor: 'hands', frames: [{ ...FPLANK }] },
  },
  {
    id: 'knee-side-plank', name: 'Gainage latéral sur genoux', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 1, met: 2.8, hold: true, side: true,
    muscles: ['Obliques', 'Moyen fessier', 'Épaules'],
    steps: ['Sur le côté, en appui sur l\'avant-bras, coude sous l\'épaule, genoux fléchis vers l\'arrière.', 'Monte le bassin pour aligner épaules, hanches et genoux.', 'Tiens la position. Change de côté à mi-temps.'],
    cues: ['Bassin poussé vers l\'avant', 'Respire calmement'],
    mistakes: ['Hanches qui s\'affaissent', 'Épaule qui remonte vers l\'oreille'],
    easier: null, harder: 'side-plank',
    anim: { view: 'front', frames: [KNEE_SIDE] },
  },
  {
    id: 'side-plank', name: 'Gainage latéral', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 2, met: 3.0, hold: true, side: true,
    muscles: ['Obliques', 'Moyen fessier', 'Épaules'],
    steps: ['Sur le côté, avant-bras au sol, coude sous l\'épaule.', 'Soulève les hanches : corps aligné.', 'Tiens sans laisser tomber le bassin.'],
    cues: ['Hanches hautes', 'Coude sous l\'épaule'],
    mistakes: ['Bassin qui s\'affaisse'],
    easier: 'knee-side-plank', harder: null,
    anim: { view: 'front', frames: [{ r: 72, a1: 0, e1: 90, A1: 0, E1: 0, a2: 180, e2: 180, A2: 0, E2: 0, l1: 0, k1: 0, L1: -72, K1: -72, l2: 0, k2: 0, L2: 72, K2: 72 }] },
  },
  {
    id: 'shoulder-taps', name: 'Planche épaules touchées', cat: 'core', tags: ['core', 'push'], eq: 'none', impact: 'low', lvl: 2, met: 4.0,
    muscles: ['Abdos', 'Épaules', 'Obliques'],
    steps: ['Planche haute, pieds écartés.', 'Touche l\'épaule opposée avec une main.', 'Alterne sans faire bouger le bassin.'],
    cues: ['Bassin immobile', 'Lentement'],
    mistakes: ['Balancer les hanches'],
    easier: 'plank', harder: 'renegade-row',
    anim: { view: 'three', anchor: 'feet', dur: 2.0, hold: 0.15, loop: true, frames: [{ ...PLANK, L1: 9, L2: 9 }, { ...PLANK, L1: 9, L2: 9, a1: 70, e1: 175, A1: -10, E1: -70 }, { ...PLANK, L1: 9, L2: 9 }, { ...PLANK, L1: 9, L2: 9, a2: 70, e2: 175, A2: -10, E2: -70 }] },
  },
  {
    id: 'plank-up-down', name: 'Planche haute-basse', cat: 'core', tags: ['core', 'push'], eq: 'none', impact: 'low', lvl: 2, met: 4.5,
    muscles: ['Abdos', 'Triceps', 'Épaules'],
    steps: ['Pars en gainage sur les avant-bras.', 'Monte en planche haute une main après l\'autre.', 'Redescends sur les avant-bras, et alterne la main qui commence.'],
    cues: ['Hanches stables', 'Pieds écartés'],
    mistakes: ['Bassin qui bascule'],
    easier: 'plank', harder: 'renegade-row',
    anim: { view: 'three', anchor: 'feet', dur: 2.2, hold: 0.15, loop: true, frames: [{ ...FPLANK, L1: 8, L2: 8 }, { ...FPLANK, L1: 8, L2: 8, t: 77, a1: 0, e1: 0, A1: 6 }, { ...PLANK, L1: 8, L2: 8 }, { ...FPLANK, L1: 8, L2: 8, t: 77, a2: 0, e2: 0, A2: 6 }] },
  },
  {
    id: 'bear-plank', name: 'Planche de l\'ours', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 2, met: 3.5, hold: true,
    muscles: ['Abdos', 'Épaules', 'Cuisses'],
    steps: ['À quatre pattes, orteils repliés.', 'Décolle les genoux de quelques centimètres.', 'Garde le dos plat comme une table.'],
    cues: ['Genoux à 3 cm du sol', 'Dos plat'],
    mistakes: ['Monter les fesses'],
    easier: 'bird-dog', harder: 'mountain-climbers',
    anim: { view: 'three', anchor: 'hands', frames: [{ t: 80, ...arms(0, 0), A1: 4, A2: 4, ...legs(8, -84), f1: 8, f2: 8 }] },
  },
  {
    id: 'dead-bug', name: 'Dead bug', cat: 'core', tags: ['core', 'activate'], eq: 'none', impact: 'low', lvl: 1, met: 3.0,
    muscles: ['Abdos profonds', 'Transverse'],
    steps: ['Sur le dos, bras vers le plafond, genoux pliés à 90° au-dessus des hanches.', 'Descends un bras derrière la tête et la jambe opposée vers le sol.', 'Reviens et alterne, le bas du dos reste collé au sol.'],
    cues: ['Bas du dos plaqué au sol', 'Lentement'],
    mistakes: ['Dos qui se décolle'],
    easier: null, harder: 'hollow-hold',
    anim: { view: 'side', dur: 3.6, hold: 0.15, loop: true, frames: [
      { t: -90, ...arms(180, 180), A1: 6, A2: 6, ...legs(180, 90), f1: 180, f2: 180 },
      { t: -90, a1: 265, e1: 265, a2: 180, e2: 180, A1: 6, A2: 6, l1: 180, k1: 90, l2: 98, k2: 98, f1: 180, f2: 190 },
      { t: -90, ...arms(180, 180), A1: 6, A2: 6, ...legs(180, 90), f1: 180, f2: 180 },
      { t: -90, a2: 265, e2: 265, a1: 180, e1: 180, A1: 6, A2: 6, l2: 180, k2: 90, l1: 98, k1: 98, f2: 180, f1: 190 },
    ] },
  },
  {
    id: 'bird-dog', name: 'Bird dog', cat: 'core', tags: ['core', 'activate'], eq: 'none', impact: 'low', lvl: 1, met: 2.8,
    muscles: ['Lombaires', 'Abdos', 'Fessiers'],
    steps: ['À quatre pattes, dos plat.', 'Tends un bras devant et la jambe opposée derrière.', 'Reviens et alterne.'],
    cues: ['Dos comme une table', 'Allonge-toi'],
    mistakes: ['Cambrer', 'Lever la jambe trop haut'],
    easier: null, harder: 'plank',
    anim: { view: 'side', anchor: 'hands', dur: 3.6, hold: 0.2, loop: true, frames: [{ ...QUAD }, { ...QUAD, a1: 96, e1: 96, l2: -88, k2: -88, f2: -10 }, { ...QUAD }, { ...QUAD, a2: 96, e2: 96, l1: -88, k1: -88, f1: -10 }] },
  },
  {
    id: 'bicycle-crunch', name: 'Crunch vélo', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 2, met: 3.8,
    muscles: ['Obliques', 'Grands droits'],
    steps: ['Sur le dos, mains derrière la tête, épaules décollées.', 'Amène un coude vers le genou opposé en tendant l\'autre jambe.', 'Alterne comme un pédalage lent.'],
    cues: ['Tourne le buste, pas juste les coudes', 'Lentement'],
    mistakes: ['Tirer sur la nuque'],
    easier: 'crunch', harder: null,
    anim: { view: 'three', dur: 1.6, hold: 0.1, frames: [{ lt: -90, t: -52, w: 22, ...HEAD, l1: 150, k1: 70, l2: 104, k2: 104 }, { lt: -90, t: -52, w: -22, ...HEAD, l2: 150, k2: 70, l1: 104, k1: 104 }] },
  },
  {
    id: 'crunch', name: 'Crunch', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 1, met: 3.0,
    muscles: ['Grands droits'],
    steps: ['Sur le dos, genoux fléchis, pieds au sol.', 'Enroule le haut du dos pour décoller les épaules.', 'Redescends lentement.'],
    cues: ['Souffle en montant', 'Regard vers les genoux'],
    mistakes: ['Tirer sur la nuque'],
    easier: 'dead-bug', harder: 'bicycle-crunch',
    anim: { view: 'side', dur: 1.8, hold: 0.15, frames: [{ ...SUPINE_KNEES, ...arms(120, 120) }, { ...SUPINE_KNEES, lt: -90, t: -46, h: 12, ...arms(112, 112) }] },
  },
  {
    id: 'heel-taps', name: 'Touches de talons', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 1, met: 2.8,
    muscles: ['Obliques', 'Grand droit'],
    steps: ['Sur le dos, genoux fléchis, pieds à plat, épaules décollées du sol.', 'Incline le buste sur le côté pour toucher le talon avec la main.', 'Alterne d\'un côté à l\'autre sans reposer les épaules.'],
    cues: ['Épaules décollées en permanence', 'Bas du dos plaqué'],
    mistakes: ['Tirer sur la nuque', 'Reposer la tête entre chaque touche'],
    easier: 'crunch', harder: 'bicycle-crunch',
    anim: { view: 'three', dur: 1.6, hold: 0.12, frames: [heelTap(1), heelTap(-1)] },
  },
  {
    id: 'leg-raises', name: 'Relevés de jambes', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 2, met: 3.5,
    muscles: ['Abdos inférieurs', 'Fléchisseurs de hanche'],
    steps: ['Sur le dos, mains sous les fesses, jambes tendues.', 'Monte les jambes à la verticale.', 'Redescends lentement sans toucher le sol.'],
    cues: ['Dos collé au sol', 'Descente lente'],
    mistakes: ['Dos qui se cambre'],
    easier: 'reverse-crunch', harder: 'hollow-hold',
    anim: { view: 'side', dur: 2.4, hold: 0.12, frames: [{ ...SUPINE, ...legs(96, 96) }, { ...SUPINE, ...legs(178, 178) }] },
  },
  {
    id: 'reverse-crunch', name: 'Crunch inversé', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 2, met: 3.5,
    muscles: ['Abdos inférieurs'],
    steps: ['Sur le dos, genoux pliés au-dessus des hanches.', 'Enroule le bassin pour amener les genoux vers la poitrine.', 'Redescends lentement.'],
    cues: ['Décolle le bassin', 'Pas d\'élan'],
    mistakes: ['Balancer les jambes'],
    easier: 'dead-bug', harder: 'leg-raises',
    anim: { view: 'side', dur: 1.8, hold: 0.15, frames: [{ ...SUPINE, ...legs(180, 90), f1: 180, f2: 180 }, { ...SUPINE, lt: -118, t: -92, ...legs(218, 128), f1: 200, f2: 200 }] },
  },
  {
    id: 'hollow-hold', name: 'Position creuse', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 3, met: 3.0, hold: true,
    muscles: ['Abdos', 'Transverse'],
    steps: ['Sur le dos, bras tendus derrière la tête.', 'Décolle épaules et jambes tendues, bas du dos plaqué au sol.', 'Tiens la position en forme de banane.'],
    cues: ['Bas du dos au sol', 'Plus les jambes sont basses, plus c\'est dur'],
    mistakes: ['Dos cambré'],
    easier: 'dead-bug', harder: null,
    anim: { view: 'side', frames: [{ lt: -84, t: -68, ...arms(-104, -104), A1: 8, A2: 8, ...legs(104, 104) }] },
  },
  {
    id: 'russian-twist', name: 'Rotations russes', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 2, met: 3.5,
    muscles: ['Obliques', 'Abdos'],
    steps: ['Assis, buste incliné en arrière, pieds décollés ou au sol.', 'Tourne le buste pour amener les mains d\'un côté.', 'Puis de l\'autre, en contrôle.'],
    cues: ['Dos droit', 'Tourne les épaules'],
    mistakes: ['Dos rond'],
    easier: 'crunch', harder: null,
    anim: { view: 'three', dur: 1.6, hold: 0.12, armsRel: true, frames: [{ t: -42, w: -38, ...legs(128, 50), ...arms(72, 84), A1: 6, A2: 6, E1: -34, E2: -34 }, { t: -42, w: 38, ...legs(128, 50), ...arms(72, 84), A1: 6, A2: 6, E1: -34, E2: -34 }] },
  },
  {
    id: 'flutter-kicks', name: 'Battements de jambes', cat: 'core', tags: ['core'], eq: 'none', impact: 'low', lvl: 2, met: 3.8,
    muscles: ['Abdos inférieurs', 'Fléchisseurs de hanche'],
    steps: ['Sur le dos, mains sous les fesses, jambes tendues décollées.', 'Fais de petits battements alternés.', 'Garde le bas du dos au sol.'],
    cues: ['Petits battements', 'Dos plaqué'],
    mistakes: ['Jambes trop basses si le dos se cambre'],
    easier: 'dead-bug', harder: 'hollow-hold',
    anim: { view: 'side', dur: 0.7, hold: 0.0, frames: [{ ...SUPINE, t: -84, l1: 112, k1: 112, l2: 96, k2: 96 }, { ...SUPINE, t: -84, l2: 112, k2: 112, l1: 96, k1: 96 }] },
  },
  {
    id: 'hanging-knee-raise', name: 'Relevés de genoux suspendu', cat: 'core', tags: ['core'], eq: 'bar', impact: 'low', lvl: 2, met: 4.0,
    muscles: ['Abdos', 'Fléchisseurs de hanche', 'Avant-bras'],
    steps: ['Suspendu à la barre, bras tendus.', 'Monte les genoux vers la poitrine.', 'Redescends lentement sans balancer.'],
    cues: ['Pas de balancier', 'Enroule le bassin'],
    mistakes: ['Utiliser l\'élan'],
    easier: 'reverse-crunch', harder: null,
    anim: { view: 'three', hang: 2.12, dur: 2.0, hold: 0.15, frames: [{ ...arms(180, 180), A1: 14, A2: 14, E1: 14, E2: 14, ...legs(4, -6) }, { ...arms(180, 180), A1: 14, A2: 14, E1: 14, E2: 14, t: -8, ...legs(104, 8) }] },
  },

  // =================== Échauffement / mobilité ===================
  {
    id: 'march', name: 'Marche genoux hauts', cat: 'mobility', tags: ['raise', 'cardio'], eq: 'none', impact: 'low', lvl: 1, met: 4.0,
    muscles: ['Cardio', 'Fléchisseurs de hanche'],
    steps: ['Marche sur place en montant bien les genoux.', 'Balance les bras.', 'Accélère progressivement.'],
    cues: ['Genoux hauts', 'Respire'],
    mistakes: [],
    easier: null, harder: 'high-knees',
    anim: { view: 'three', dur: 1.2, hold: 0.1, frames: [{ l1: 85, k1: 0, l2: 0, k2: 0, ...RUN1 }, { l2: 85, k2: 0, l1: 0, k1: 0, ...RUN2 }] },
  },
  {
    id: 'step-jacks', name: 'Jumping jacks sans saut', cat: 'mobility', tags: ['raise', 'cardio'], eq: 'none', impact: 'low', lvl: 1, met: 5.0,
    muscles: ['Cardio', 'Épaules'],
    steps: ['Écarte une jambe sur le côté en montant les bras.', 'Ramène la jambe en baissant les bras.', 'Alterne les côtés, rythme dynamique.'],
    cues: ['Bras bien en haut', 'Rythme soutenu'],
    mistakes: [],
    easier: 'march', harder: 'jumping-jacks',
    anim: { view: 'front', dur: 2.2, hold: 0.08, loop: true, frames: [{ A1: 12, E1: 10, A2: 12, E2: 10 }, { A1: 160, E1: 170, A2: 160, E2: 170, L1: 24, K1: 24, dz: 0.06 }, { A1: 12, E1: 10, A2: 12, E2: 10 }, { A1: 160, E1: 170, A2: 160, E2: 170, L2: 24, K2: 24, dz: -0.06 }] },
  },
  {
    id: 'arm-circles', name: 'Moulinets de bras', cat: 'mobility', tags: ['mobilize'], eq: 'none', impact: 'low', lvl: 1, met: 2.8,
    muscles: ['Épaules'],
    steps: ['Debout, bras tendus.', 'Fais de grands cercles vers l\'arrière.', 'Amplitude maximale, en douceur.'],
    cues: ['Grands cercles', 'Épaules relâchées'],
    mistakes: [],
    easier: null, harder: null,
    anim: { view: 'three', dur: 2.0, cycle: true, hold: 0, frames: [{ ...arms(0, 0), A1: 12, A2: 12 }, { ...arms(90, 90), A1: 12, A2: 12 }, { ...arms(180, 180), A1: 12, A2: 12 }, { ...arms(270, 270), A1: 12, A2: 12 }, { ...arms(360, 360), A1: 12, A2: 12 }] },
  },
  {
    id: 'hip-circles', name: 'Cercles de hanches', cat: 'mobility', tags: ['mobilize'], eq: 'none', impact: 'low', lvl: 1, met: 2.5,
    muscles: ['Hanches', 'Bas du dos'],
    steps: ['Mains sur les hanches, pieds largeur d\'épaules.', 'Dessine de grands cercles avec le bassin.', 'Change de sens à mi-temps.'],
    cues: ['Grands cercles', 'Genoux souples'],
    mistakes: [],
    easier: null, harder: null,
    anim: { view: 'front', dur: 2.4, loop: true, hold: 0, frames: [{ ...HIPS, L1: 12, L2: 12, r: -8, dz: 0.06 }, { ...HIPS, L1: 12, L2: 12, t: -6, dx: 0.06 }, { ...HIPS, L1: 12, L2: 12, r: 8, dz: -0.06 }, { ...HIPS, L1: 12, L2: 12, t: 6, dx: -0.06 }] },
  },
  {
    id: 'leg-swings', name: 'Balancier de jambe', cat: 'mobility', tags: ['mobilize'], eq: 'none', impact: 'low', lvl: 1, met: 2.8, side: true,
    muscles: ['Hanches', 'Ischio-jambiers'],
    steps: ['Debout sur une jambe, une main en appui si besoin.', 'Balance l\'autre jambe d\'avant en arrière.', 'Augmente l\'amplitude progressivement.'],
    cues: ['Buste stable', 'Mouvement fluide'],
    mistakes: ['Se pencher'],
    easier: null, harder: null,
    anim: { view: 'side', anchor: 'foot2', dur: 1.4, hold: 0.05, frames: [{ ...HIPS, l1: 62, k1: 56, f1: 140 }, { ...HIPS, l1: -36, k1: -40 }] },
  },
  {
    id: 'torso-twists', name: 'Rotations du buste', cat: 'mobility', tags: ['mobilize'], eq: 'none', impact: 'low', lvl: 1, met: 2.8,
    muscles: ['Colonne', 'Obliques'],
    steps: ['Debout, pieds largeur d\'épaules, bras ouverts.', 'Tourne le buste d\'un côté puis de l\'autre.', 'Les hanches restent face à l\'avant.'],
    cues: ['Hanches fixes', 'Suis tes mains du regard'],
    mistakes: [],
    easier: null, harder: null,
    anim: { view: 'front', dur: 2.0, hold: 0.1, armsRel: true, frames: [{ w: 45, L1: 10, L2: 10, ...arms(90, 90), A1: 80, A2: 80, E1: 62, E2: 62 }, { w: -45, L1: 10, L2: 10, ...arms(90, 90), A1: 80, A2: 80, E1: 62, E2: 62 }] },
  },
  {
    id: 'cat-cow', name: 'Chat-vache', cat: 'mobility', tags: ['mobilize'], eq: 'none', impact: 'low', lvl: 1, met: 2.3,
    muscles: ['Colonne', 'Dos'],
    steps: ['À quatre pattes.', 'Inspire en creusant le dos, regard vers le haut.', 'Expire en arrondissant le dos, regard vers le nombril.'],
    cues: ['Suis ta respiration', 'Mouvement lent'],
    mistakes: [],
    easier: null, harder: null,
    anim: { view: 'side', anchor: 'hands', dur: 4.0, hold: 0.2, frames: [{ ...QUAD, lt: 64, t: 96, h: -30 }, { ...QUAD, lt: 98, t: 62, h: 42 }] },
  },
  {
    id: 'worlds-greatest', name: 'Fente avec rotation', cat: 'mobility', tags: ['mobilize'], eq: 'none', impact: 'low', lvl: 1, met: 3.0, side: true,
    muscles: ['Hanches', 'Colonne', 'Ischio-jambiers'],
    steps: ['Grande fente avant, mains au sol à l\'intérieur du pied avant.', 'Ouvre le bras du côté de la jambe avant vers le plafond.', 'Suis la main du regard, reviens et recommence.'],
    cues: ['Ouvre la poitrine', 'Jambe arrière tendue'],
    mistakes: ['Genou avant qui rentre'],
    easier: null, harder: null,
    anim: { view: 'three', anchor: 'foot1', dur: 4.0, hold: 0.2, frames: [WGS_LOW, WGS_MID, WGS_OPEN] },
  },
  {
    id: 'inchworm', name: 'Chenille', cat: 'mobility', tags: ['mobilize', 'raise'], eq: 'none', impact: 'low', lvl: 1, met: 4.0,
    muscles: ['Ischio-jambiers', 'Épaules', 'Abdos'],
    steps: ['Debout, penche-toi et pose les mains au sol.', 'Avance les mains jusqu\'en planche.', 'Reviens en marchant avec les mains, puis redresse-toi.'],
    cues: ['Jambes presque tendues', 'Planche gainée'],
    mistakes: [],
    easier: null, harder: 'step-back-burpee',
    anim: { view: 'three', anchor: 'feet', dur: 4.4, hold: 0.15, key: 2, frames: [{ ...STAND_TALL }, { t: 122, ...legs(-8, -8), ...arms(10, 10) }, { ...PLANK }] },
  },
  {
    id: 'squat-reach', name: 'Squat bras en l\'air', cat: 'mobility', tags: ['activate', 'raise'], eq: 'none', impact: 'low', lvl: 1, met: 5.0,
    muscles: ['Cuisses', 'Fessiers', 'Épaules'],
    steps: ['Descends en squat, bras devant.', 'Remonte en tendant les bras au-dessus de la tête.', 'Monte sur la pointe des pieds en haut.'],
    cues: ['Grandis-toi en haut', 'Rythme fluide'],
    mistakes: [],
    easier: 'march', harder: 'squat-jumps',
    anim: { view: 'three', anchor: 'feet', dur: 2.2, hold: 0.12, frames: [{ ...SQUAT, ...FWD }, { ...UP, f1: 24, f2: 24 }] },
  },

  // =================== Étirements (retour au calme) ===================
  {
    id: 'quad-stretch', name: 'Étirement des quadriceps', cat: 'stretch', tags: ['stretch'], eq: 'none', impact: 'low', lvl: 1, met: 2.3, side: true, hold: true,
    muscles: ['Quadriceps', 'Fléchisseurs de hanche'],
    steps: ['Debout sur une jambe.', 'Attrape la cheville de l\'autre jambe et ramène le talon vers la fesse.', 'Genoux serrés, bassin légèrement basculé.'],
    cues: ['Genoux côte à côte', 'Respire lentement'],
    mistakes: ['Cambrer le dos'],
    easier: null, harder: null,
    anim: { view: 'side', anchor: 'foot2', frames: [QUAD_STRETCH] },
  },
  {
    id: 'hamstring-stretch', name: 'Étirement des ischios', cat: 'stretch', tags: ['stretch'], eq: 'none', impact: 'low', lvl: 1, met: 2.3, hold: true,
    muscles: ['Ischio-jambiers', 'Mollets'],
    steps: ['Assis, jambes tendues devant toi.', 'Penche-toi en avant depuis les hanches, dos long.', 'Va chercher tes tibias ou tes pieds sans forcer.'],
    cues: ['Dos long', 'Expire en descendant'],
    mistakes: ['Arrondir le dos pour aller plus loin'],
    easier: null, harder: null,
    anim: { view: 'side', frames: [HAM_STRETCH] },
  },
  {
    id: 'childs-pose', name: 'Posture de l\'enfant', cat: 'stretch', tags: ['stretch'], eq: 'none', impact: 'low', lvl: 1, met: 2.0, hold: true,
    muscles: ['Dos', 'Hanches', 'Épaules'],
    steps: ['À genoux, assieds-toi sur les talons.', 'Allonge le buste vers l\'avant, bras tendus au sol.', 'Relâche tout et respire profondément.'],
    cues: ['Fesses vers les talons', 'Respiration lente'],
    mistakes: [],
    easier: null, harder: null,
    anim: { view: 'side', frames: [CHILD] },
  },
  {
    id: 'cobra', name: 'Cobra', cat: 'stretch', tags: ['stretch'], eq: 'none', impact: 'low', lvl: 1, met: 2.0, hold: true,
    muscles: ['Abdos', 'Fléchisseurs de hanche', 'Colonne'],
    steps: ['Allongé sur le ventre, mains sous les épaules.', 'Pousse doucement pour redresser la poitrine, bassin au sol.', 'Épaules basses, respire.'],
    cues: ['Bassin au sol', 'Épaules loin des oreilles'],
    mistakes: ['Forcer dans le bas du dos'],
    easier: null, harder: null,
    anim: { view: 'side', frames: [COBRA] },
  },
  {
    id: 'chest-opener', name: 'Ouverture de poitrine', cat: 'stretch', tags: ['stretch'], eq: 'none', impact: 'low', lvl: 1, met: 2.0, hold: true,
    muscles: ['Pectoraux', 'Épaules'],
    steps: ['Debout, croise les doigts derrière le dos.', 'Tends les bras et éloigne les mains du dos.', 'Ouvre la poitrine, regard légèrement vers le haut.'],
    cues: ['Omoplates serrées', 'Respire dans la poitrine'],
    mistakes: [],
    easier: null, harder: null,
    anim: { view: 'side', frames: [{ h: -14, a1: -38, e1: -34, A1: 4, E1: -18, a2: -38, e2: -34, A2: 4, E2: -18 }] },
  },
  {
    id: 'hip-flexor-stretch', name: 'Étirement du psoas', cat: 'stretch', tags: ['stretch'], eq: 'none', impact: 'low', lvl: 1, met: 2.0, side: true, hold: true,
    muscles: ['Fléchisseurs de hanche', 'Quadriceps'],
    steps: ['Un genou au sol, l\'autre pied devant (fente basse).', 'Avance doucement le bassin.', 'Serre le fessier de la jambe arrière.'],
    cues: ['Buste droit', 'Bassin vers l\'avant'],
    mistakes: ['Cambrer'],
    easier: null, harder: null,
    anim: { view: 'side', anchor: 'foot1', frames: [{ t: -4, l1: 74, k1: -16, l2: -36, k2: -96, f2: -176, ...HIPS }] },
  },
  {
    id: 'figure-four', name: 'Étirement des fessiers', cat: 'stretch', tags: ['stretch'], eq: 'none', impact: 'low', lvl: 1, met: 2.0, side: true, hold: true,
    muscles: ['Fessiers', 'Piriforme'],
    steps: ['Sur le dos, pose la cheville droite sur le genou gauche.', 'Ramène la jambe gauche vers toi en tenant l\'arrière de la cuisse.', 'Relâche les épaules.'],
    cues: ['Genou ouvert', 'Respire'],
    mistakes: [],
    easier: null, harder: null,
    anim: { view: 'three', frames: [FIG4] },
  },
  {
    id: 'side-stretch', name: 'Étirement latéral', cat: 'stretch', tags: ['stretch'], eq: 'none', impact: 'low', lvl: 1, met: 2.0, side: true, hold: true,
    muscles: ['Obliques', 'Grand dorsal'],
    steps: ['Debout, monte un bras au-dessus de la tête.', 'Penche-toi du côté opposé.', 'Allonge tout le flanc.'],
    cues: ['Bassin fixe', 'Allonge-toi vers le haut'],
    mistakes: ['Pencher le buste en avant'],
    easier: null, harder: null,
    anim: { view: 'front', frames: [{ r: -16, L1: 8, L2: 8, A1: 158, E1: 196, A2: 8, E2: 4 }] },
  },
  {
    id: 'downward-dog', name: 'Chien tête en bas', cat: 'stretch', tags: ['stretch'], eq: 'none', impact: 'low', lvl: 1, met: 2.5, hold: true,
    muscles: ['Ischio-jambiers', 'Mollets', 'Épaules'],
    steps: ['Mains et pieds au sol, hanches vers le plafond.', 'Pousse le sol avec les mains, allonge le dos.', 'Rapproche doucement les talons du sol.'],
    cues: ['Dos long', 'Talons vers le sol'],
    mistakes: ['Dos rond'],
    easier: 'childs-pose', harder: null,
    anim: { view: 'side', anchor: 'hands', frames: [{ t: 132, ...arms(48, 48), A1: 10, A2: 10, ...legs(-38, -38), f1: 60, f2: 60 }] },
  },
  {
    id: 'calf-stretch', name: 'Étirement des mollets', cat: 'stretch', tags: ['stretch'], eq: 'none', impact: 'low', lvl: 1, met: 2.0, side: true, hold: true,
    muscles: ['Mollets', 'Tendon d\'Achille'],
    steps: ['Face à un mur, mains posées dessus, une jambe en arrière tendue.', 'Plie la jambe avant et avance le bassin, talon arrière collé au sol.', 'Tiens sans à-coups. Change de jambe à mi-temps.'],
    cues: ['Talon arrière au sol', 'Pied arrière bien droit'],
    mistakes: ['Talon qui décolle', 'Pied arrière tourné vers l\'extérieur'],
    easier: null, harder: null,
    anim: { view: 'side', anchor: 'feet', wall: wallX(CALF_STRETCH), frames: [CALF_STRETCH] },
  },
  {
    id: 'shoulder-stretch', name: 'Étirement des épaules', cat: 'stretch', tags: ['stretch'], eq: 'none', impact: 'low', lvl: 1, met: 2.0, side: true, hold: true,
    muscles: ['Arrière d\'épaule', 'Haut du dos'],
    steps: ['Debout, tends un bras en travers de la poitrine.', 'Avec l\'autre main, ramène-le doucement contre toi, au-dessus du coude.', 'Épaules basses, tiens la position. Change de bras à mi-temps.'],
    cues: ['Épaule loin de l\'oreille', 'Étirement doux, sans douleur'],
    mistakes: ['Tirer sur le coude', 'Tourner le buste'],
    easier: null, harder: null,
    anim: { view: 'three', frames: [SHOULDER_STRETCH] },
  },
];

// Tempo : en renfo et en abdos, on freine la descente (≈ 1,4 fois plus lente que la montée)
for (const ex of EXERCISES) {
  if (ex.cat === 'strength' || ex.cat === 'core') {
    const t = autoTempo(ex.anim);
    if (t) ex.anim.tempo = t;
  }
}

export const BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

export const EQUIPMENT = [
  { id: 'db', name: 'Haltères' },
  { id: 'kb', name: 'Kettlebell' },
  { id: 'band', name: 'Élastique' },
  { id: 'chair', name: 'Chaise' },
  { id: 'rope', name: 'Corde à sauter' },
  { id: 'bar', name: 'Barre de traction' },
];

export const CATEGORIES = {
  cardio: 'Cardio',
  strength: 'Renfo',
  core: 'Abdos',
  mobility: 'Mobilité',
  stretch: 'Étirement',
};
