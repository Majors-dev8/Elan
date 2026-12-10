// Moteur du lecteur : avance dans le déroulé selon l'horloge réelle et produit
// les annonces du coach (voix, bips, vibrations). Sans DOM : testable sous Node.
import { BY_ID } from '../data/exercises.js';

const ENCOURAGE = [
  'Plus que dix secondes !', 'Tiens bon, c\'est bientôt fini !', 'Allez, on ne lâche rien !',
  'Dix secondes, donne tout !', 'Encore un effort !', 'Tu y es presque !',
];
const REST_TIPS = ['Respire profondément.', 'Bois une gorgée d\'eau si besoin.', 'Secoue les bras, relâche les épaules.', 'Inspire par le nez, souffle par la bouche.'];

const name = (id) => BY_ID[id]?.name || '';

export class Runner {
  constructor(steps, { now = () => performance.now(), onEvent = () => {}, startIndex = 0, startOffset = 0, tips = true } = {}) {
    this.steps = steps;
    this.now = now;
    this.emit = onEvent;
    this.tips = tips;
    this.index = startIndex;
    this.stepStart = null; // horodatage du début de l'étape (ms), corrigé des pauses
    this.offset = startOffset; // secondes déjà écoulées dans l'étape (reprise)
    this.paused = true;
    this.pausedAt = null;
    this.fired = new Set();
    this.done = false;
    this.rand = Math.random;
  }

  get step() { return this.steps[this.index]; }
  get total() { const l = this.steps[this.steps.length - 1]; return l.start + l.dur; }

  stepElapsed() {
    if (this.stepStart == null) return this.offset;
    const ref = this.paused ? this.pausedAt : this.now();
    return (ref - this.stepStart) / 1000;
  }
  remaining() { return Math.max(0, this.step.dur - this.stepElapsed()); }
  elapsedTotal() { return Math.min(this.total, this.step.start + Math.min(this.step.dur, this.stepElapsed())); }

  start() {
    if (this.done) return;
    const t = this.now();
    if (this.stepStart == null) {
      this.stepStart = t - this.offset * 1000;
      this.paused = false;
      this._enter();
    } else if (this.paused) {
      this.stepStart += t - this.pausedAt;
      this.paused = false;
      this.emit({ type: 'resume' });
    }
  }

  pause() {
    if (this.paused || this.done) return;
    this.paused = true;
    this.pausedAt = this.now();
    this.emit({ type: 'pause' });
  }

  toggle() { if (this.paused) this.start(); else this.pause(); }

  goTo(i) {
    if (i < 0 || i >= this.steps.length) return;
    this.index = i;
    this.fired.clear();
    const t = this.now();
    this.stepStart = t;
    if (this.paused) this.pausedAt = t;
    this._enter();
  }
  next() {
    // saute directement au prochain exercice (on ignore la récupération)
    let i = this.index + 1;
    if (this.steps[i]?.kind === 'rest') i++;
    if (i >= this.steps.length) return this.finish(false);
    this.goTo(i);
  }
  prev() {
    let i = this.stepElapsed() > 3 ? this.index : this.index - 1;
    while (i > 0 && this.steps[i].kind === 'rest') i--;
    this.goTo(Math.max(0, i));
  }

  finish(completed = true) {
    if (this.done) return;
    this.done = true;
    this.paused = true;
    this.pausedAt = this.now();
    this.emit({ type: 'end', completed });
  }

  // à appeler régulièrement (animation frame ou intervalle)
  tick() {
    if (this.paused || this.done || this.stepStart == null) return;
    let el = this.stepElapsed();
    // on peut avoir sauté plusieurs étapes si l'appli était en arrière-plan
    while (el >= this.step.dur) {
      const over = el - this.step.dur;
      if (this.index >= this.steps.length - 1) { this.finish(true); return; }
      this.index++;
      this.fired.clear();
      this.stepStart = this.now() - over * 1000;
      this._enter(over > 1.5);
      el = this.stepElapsed();
    }
    this._cues(el);
  }

  _once(key, fn) { if (!this.fired.has(key)) { this.fired.add(key); fn(); } }

  _enter(silent = false) {
    const s = this.step;
    this.emit({ type: 'step', step: s, index: this.index });
    if (silent) return;
    const ex = BY_ID[s.id];
    const say = (text, interrupt = true) => this.emit({ type: 'say', text, interrupt });
    if (s.kind === 'prep') {
      say(`Prépare-toi. On commence par ${name(s.id)}.`);
      return;
    }
    if (s.kind === 'work') {
      this.emit({ type: 'go' });
      const prev = this.steps[this.index - 1];
      let intro = '';
      if (s.phase === 'warmup' && s.idx === 0) intro = 'Échauffement. ';
      if (s.phase === 'cooldown' && s.idx === 0) intro = 'Retour au calme. ';
      if (s.phase === 'main' && s.idx === 0 && s.round === s.rounds - 1 && s.rounds > 1) intro = 'Dernier tour ! ';
      const side = ex?.side ? ', côté droit' : '';
      // pendant l'échauffement et les étirements, les exercices s'enchaînent sans pause
      if (prev?.kind === 'rest' && s.phase === 'main') say(intro + (intro ? '' : 'C\'est parti ! ') + (side ? `Côté droit.` : ''));
      else say(intro + name(s.id) + side + '.');
      return;
    }
    if (s.kind === 'rest') {
      this.emit({ type: 'rest' });
      if (s.transition && s.phase === 'cooldown') say(`Bravo, le plus dur est fait. Retour au calme dans un instant, avec ${name(s.id)}.`);
      else if (s.transition) say(`Fin de l'échauffement. Le circuit commence par ${name(s.id)}.`);
      else if (s.long) {
        const next = this.steps[this.index + 1];
        const last = next && next.round === next.rounds - 1;
        say(`${s.label}. Récupère bien. ${last ? 'Le prochain est le dernier tour. ' : ''}On repart avec ${name(s.id)}.`);
      } else say(`Repos. Ensuite : ${name(s.id)}.`);
    }
  }

  _cues(el) {
    const s = this.step;
    const rem = s.dur - el;
    const ex = BY_ID[s.id];
    // bips 3, 2, 1 avant chaque changement (sauf entre deux étirements)
    const beepable = s.kind !== 'work' || s.phase === 'main' || this.steps[this.index + 1]?.kind !== 'work' || s.phase !== this.steps[this.index + 1]?.phase;
    if (beepable) for (const n of [3, 2, 1]) if (rem <= n && rem > n - 1) this._once('b' + n, () => this.emit({ type: 'beep', n }));
    if (s.kind === 'work') {
      // annonce du suivant quand les exercices s'enchaînent sans pause
      const nxt = this.steps[this.index + 1];
      if (nxt?.kind === 'work' && s.dur >= 20 && rem <= 6 && rem > 5) this._once('next', () => this.emit({ type: 'say', text: `Ensuite : ${name(nxt.id)}.` }));
      // changement de côté
      if (ex?.side && el >= s.dur / 2) this._once('side', () => { this.emit({ type: 'half' }); this.emit({ type: 'say', text: 'Change de côté.', interrupt: true }); });
      // consigne de posture
      if (this.tips && s.dur >= 25 && el >= (ex?.side ? s.dur * 0.25 : s.dur * 0.38) && ex?.cues?.length) {
        this._once('tip', () => {
          const c = ex.cues[(s.round || 0) % ex.cues.length];
          this.emit({ type: 'say', text: c + '.', tip: true });
        });
      }
      if (s.phase === 'main' && s.dur >= 30 && rem <= 10.5 && rem > 9.5) {
        this._once('enc', () => this.emit({ type: 'say', text: ENCOURAGE[Math.floor(this.rand() * ENCOURAGE.length)] }));
      }
    }
    if (s.kind === 'rest' && s.long && el >= 6 && s.dur >= 40) {
      this._once('rtip', () => this.emit({ type: 'say', text: REST_TIPS[Math.floor(this.rand() * REST_TIPS.length)] }));
    }
  }
}
