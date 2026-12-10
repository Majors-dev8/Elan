// Son d'Élan : bips, voix du coach (synthèse vocale française) et musique générée en direct.
// Tout est produit par l'appareil : aucun fichier audio, aucun droit, fonctionne hors ligne.

let ctx = null;
let master, musicBus, musicFilter, sfxBus, noiseBuf;

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC({ latencyHint: 'interactive' });
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  master = ctx.createGain(); master.gain.value = 0.9;
  master.connect(comp); comp.connect(ctx.destination);
  musicFilter = ctx.createBiquadFilter(); musicFilter.type = 'lowpass'; musicFilter.frequency.value = 18000; musicFilter.Q.value = 0.8;
  musicBus = ctx.createGain(); musicBus.gain.value = 0;
  musicFilter.connect(musicBus); musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

// À appeler sur un geste de l'utilisateur (iOS exige un toucher pour activer le son).
export async function unlock() {
  const c = ensureCtx();
  if (!c) return;
  if (c.state !== 'running') { try { await c.resume(); } catch { /* ignoré */ } }
  const b = c.createBuffer(1, 1, 22050);
  const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
  // iOS : la synthèse vocale doit aussi être « réveillée » par un geste
  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0; window.speechSynthesis.speak(u);
  }
}

// ---------------- Bips ----------------
function tone(freq, dur, { type = 'sine', gain = 0.5, when = 0, attack = 0.005, bus } = {}) {
  if (!ensureCtx()) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus || sfxBus);
  o.start(t); o.stop(t + dur + 0.05);
}

export const sfx = {
  enabled: true,
  tick() { if (this.enabled) { tone(880, 0.12, { gain: 0.45 }); tone(1760, 0.06, { gain: 0.1 }); } },
  go() { if (this.enabled) { tone(1318.5, 0.45, { gain: 0.5 }); tone(659.25, 0.45, { gain: 0.25, type: 'triangle' }); } },
  rest() { if (this.enabled) { tone(784, 0.18, { gain: 0.35 }); tone(523.25, 0.35, { gain: 0.35, when: 0.16 }); } },
  half() { if (this.enabled) tone(1046.5, 0.15, { gain: 0.3, type: 'triangle' }); },
  finish() {
    if (!this.enabled) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.5, { gain: 0.35, when: i * 0.12, type: 'triangle' }));
  },
};

export function vibrate(pattern) {
  try { navigator.vibrate?.(pattern); } catch { /* ignoré */ }
}

// ---------------- Voix du coach ----------------
let voice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang && v.lang.toLowerCase().startsWith('fr'));
  if (!voices.length) return null;
  const pref = ['Google français', 'Amélie', 'Thomas', 'Audrey', 'Marie', 'Daniel', 'Microsoft Denise', 'Microsoft Henri'];
  for (const name of pref) {
    const v = voices.find((x) => x.name.includes(name));
    if (v) return v;
  }
  return voices.find((v) => v.lang === 'fr-FR') || voices[0];
}
if ('speechSynthesis' in window) {
  voice = pickVoice();
  window.speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };
}

let duckDepth = 0;
function duck(on) {
  if (!ctx || !musicBus) return;
  duckDepth = Math.max(0, duckDepth + (on ? 1 : -1));
  const t = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(t);
  musicBus.gain.setTargetAtTime(duckDepth > 0 ? music.volume * 0.28 : (music.playing ? music.volume : 0), t, 0.08);
}

export const coachVoice = {
  enabled: true,
  available: 'speechSynthesis' in window,
  say(text, { interrupt = false, rate = 1.06 } = {}) {
    if (!this.enabled || !this.available || !text) return;
    const ss = window.speechSynthesis;
    if (interrupt) ss.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = 1;
    u.volume = 1;
    u.onstart = () => duck(true);
    u.onend = u.onerror = () => duck(false);
    ss.speak(u);
  },
  stop() { if (this.available) window.speechSynthesis.cancel(); duckDepth = 0; duck(false); },
};

// ---------------- Musique générée ----------------
// Électro / house à 124 BPM en la mineur (Am – F – C – G).
// L'énergie (0 à 1) ajoute ou retire des couches et ouvre le filtre.
const BPM = 124;
const SIXTEENTH = 60 / BPM / 4;
const CHORDS = [
  [57, 60, 64], // Am
  [53, 57, 60], // F
  [48, 52, 55], // C
  [55, 59, 62], // G
];
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

function kick(t, g = 0.9) {
  const o = ctx.createOscillator(); const e = ctx.createGain();
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  e.gain.setValueAtTime(g, t);
  e.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
  o.connect(e); e.connect(musicFilter);
  o.start(t); o.stop(t + 0.4);
}
function noise(t, { dur = 0.05, freq = 8000, type = 'highpass', g = 0.25, q = 0.7 } = {}) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const e = ctx.createGain();
  e.gain.setValueAtTime(g, t);
  e.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(e); e.connect(musicFilter);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function synth(t, note, dur, { type = 'sawtooth', g = 0.12, cutoff = 1200, detune = 0, attack = 0.005, release = 0.08 } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = midi(note); o.detune.value = detune;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 2;
  const e = ctx.createGain();
  e.gain.setValueAtTime(0, t);
  e.gain.linearRampToValueAtTime(g, t + attack);
  e.gain.setValueAtTime(g, t + Math.max(attack, dur - release));
  e.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(f); f.connect(e); e.connect(musicFilter);
  o.start(t); o.stop(t + dur + 0.02);
}

export const music = {
  enabled: true,
  playing: false,
  volume: 0.55,
  energy: 0.5,
  _step: 0,
  _next: 0,
  _timer: null,

  start(energy = 0.5) {
    if (!this.enabled || !ensureCtx()) return;
    this.energy = energy;
    this._applyFilter();
    if (this.playing) return;
    this.playing = true;
    this._step = 0;
    this._next = ctx.currentTime + 0.1;
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.4);
    this._timer = setInterval(() => this._schedule(), 50);
  },
  stop(fade = 0.6) {
    if (!ctx || !this.playing) return;
    this.playing = false;
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
    clearInterval(this._timer);
    this._timer = null;
  },
  pause() { if (this.playing) { this.stop(0.2); this._paused = true; } },
  resume() { if (this._paused) { this._paused = false; this.start(this.energy); } },
  setEnergy(e) { this.energy = e; this._applyFilter(); },
  setVolume(v) {
    this.volume = v;
    if (ctx && this.playing && duckDepth === 0) musicBus.gain.setTargetAtTime(v, ctx.currentTime, 0.1);
  },
  _applyFilter() {
    if (!ctx) return;
    const f = 500 + Math.pow(this.energy, 2) * 17000;
    musicFilter.frequency.setTargetAtTime(f, ctx.currentTime, 0.6);
  },
  _schedule() {
    const ahead = 0.25;
    while (this._next < ctx.currentTime + ahead) {
      this._play(this._step, this._next);
      this._next += SIXTEENTH;
      this._step = (this._step + 1) % (16 * 4 * 2);
    }
  },
  _play(step, t) {
    const e = this.energy;
    const inBar = step % 16;
    const bar = Math.floor(step / 16) % 4;
    const chord = CHORDS[bar];
    const beat = inBar % 4 === 0;
    // Nappe : un accord par mesure, toujours présente
    if (inBar === 0) {
      chord.forEach((n, i) => {
        synth(t, n, SIXTEENTH * 16, { g: 0.035, cutoff: 900 + e * 1800, detune: i % 2 ? 7 : -7, attack: 0.4, release: 0.6 });
        synth(t, n + 12, SIXTEENTH * 16, { type: 'triangle', g: 0.02, cutoff: 3000, attack: 0.5, release: 0.6 });
      });
    }
    // Grosse caisse
    if (beat && e >= 0.6) kick(t, 0.85);
    else if ((inBar === 0 || inBar === 8) && e >= 0.35) kick(t, 0.7);
    // Charleston
    if (e >= 0.45 && inBar % 4 === 2) noise(t, { dur: 0.06, g: 0.14 + e * 0.08 });
    if (e >= 0.9 && inBar % 2 === 1) noise(t, { dur: 0.025, g: 0.05 });
    // Clap
    if (e >= 0.75 && (inBar === 4 || inBar === 12)) {
      noise(t, { dur: 0.16, freq: 1500, type: 'bandpass', g: 0.32, q: 1.2 });
      noise(t + 0.012, { dur: 0.12, freq: 1800, type: 'bandpass', g: 0.2, q: 1.2 });
    }
    // Basse « contretemps »
    if (e >= 0.4 && inBar % 4 === 2) synth(t, chord[0] - 24, SIXTEENTH * 1.6, { g: 0.2, cutoff: 300 + e * 600, type: 'sawtooth' });
    if (e >= 0.8 && inBar % 4 === 3 && bar % 2 === 1) synth(t, chord[0] - 12, SIXTEENTH * 0.9, { g: 0.1, cutoff: 700 });
    // Arpège
    if (e >= 0.85) {
      const n = chord[[0, 1, 2, 1][inBar % 4]] + 12 + (inBar >= 8 ? 12 : 0);
      synth(t, n, SIXTEENTH * 0.9, { type: 'square', g: 0.03, cutoff: 2600, release: 0.05 });
    } else if (e <= 0.3 && inBar % 4 === 0) {
      // retour au calme : notes douces et espacées
      synth(t, chord[(inBar / 4) % 3] + 12, SIXTEENTH * 6, { type: 'triangle', g: 0.035, cutoff: 2200, attack: 0.05, release: 0.4 });
    }
  },
};

export const PHASE_ENERGY = { prep: 0.4, warmup: 0.55, work: 1, rest: 0.32, cooldown: 0.2 };
