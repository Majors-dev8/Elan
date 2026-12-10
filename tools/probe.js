// Affiche les positions brutes (relatives au bassin) d'une pose : node tools/probe.js '{"t":62,...}'
import { rawPose, floorOf } from '../js/coach/pose.js';
const p = JSON.parse(process.argv[2] || '{}');
const s = rawPose(p);
const f = (v) => '[' + v.map((x) => x.toFixed(2)).join(', ') + ']';
console.log('sol', floorOf(p).toFixed(2));
console.log('épaules', f(s.arm1[0]), f(s.arm2[0]), 'tête', f(s.head));
console.log('genoux ', f(s.leg1[1]), f(s.leg2[1]));
console.log('chevil.', f(s.leg1[2]), f(s.leg2[2]));
console.log('mains  ', f(s.arm1[2]), f(s.arm2[2]), 'coudes', f(s.arm1[1]), f(s.arm2[1]));
