// Lecteur de séance plein écran.
import { h, svgIcon, sheet, fmtClock, confirmSheet } from '../ui/dom.js';
import * as store from '../state/store.js';
import { current } from '../state/current.js';
import { timeline, PREP_SEC } from '../engine/generator.js';
import { estimateKcal } from '../engine/metrics.js';
import { BY_ID } from '../data/exercises.js';
import { Runner } from '../player/runner.js';
import { sfx, coachVoice, music, vibrate, unlock, PHASE_ENERGY } from '../player/audio.js';
import { Coach, webglAvailable } from '../coach/coach3d.js';
import { thumbImg } from '../ui/thumbs.js';
import { phaseOf, PHASE_NAMES, exerciseSheet } from './parts.js';
import { navigate } from '../main.js';

export function render(root, params) {
  const plan = current.plan;
  if (!plan) { navigate('', { replace: true }); return; }
  const profile = store.profile();
  const settings = store.settings();
  const steps = timeline(plan);
  const resumeData = params[0] === 'reprise' ? store.resume() : null;

  coachVoice.enabled = settings.voice;
  music.enabled = settings.music;
  music.volume = settings.musicVolume;
  sfx.enabled = settings.beeps;

  // ---------- Structure ----------
  const el = h('div', { class: 'player', 'data-phase': 'prep' });
  const ribbonEl = h('div', { class: 'ribbon' });
  const segs = steps.map((s) => { const i = h('i', { class: 'ph-' + phaseOf(s), style: { flex: String(s.dur) } }); ribbonEl.append(i); return i; });
  const metaLeft = h('span', {});
  const metaRight = h('span', {});
  const soundBtn = h('button', { class: 'icon-btn', 'aria-label': 'Réglages du son', onclick: soundSheet }, svgIcon(settings.voice || settings.music ? 'sound' : 'mute'));
  const top = h('div', { class: 'player-top' },
    h('button', { class: 'icon-btn', 'aria-label': 'Arrêter la séance', onclick: askStop }, svgIcon('close')),
    h('div', { class: 'player-progress' }, ribbonEl, h('div', { class: 'player-meta' }, metaLeft, metaRight)),
    soundBtn);

  const coachWrap = h('div', { class: 'coach-wrap' });
  const nextUp = h('div', { class: 'next-up', hidden: true });
  const sideFlag = h('div', { class: 'side-flag', hidden: true });
  const stage = h('div', { class: 'player-stage' }, coachWrap, nextUp, sideFlag);

  const phaseName = h('div', { class: 'phase-name' });
  const exName = h('button', { class: 'ex-name', style: { all: 'unset', display: 'block', cursor: 'pointer', fontFamily: 'var(--display)', fontWeight: 800, fontSize: 'clamp(32px, 9vw, 46px)', lineHeight: 0.95, marginTop: '4px' }, onclick: () => openInfo() });
  const cue = h('div', { class: 'cue' });
  const timer = h('div', { class: 'timer', 'aria-live': 'off' }, '0');
  const info = h('div', { class: 'player-info' }, h('div', { class: 'what' }, phaseName, exName, cue), timer);

  const playBtn = h('button', { class: 'play', 'aria-label': 'Pause', onclick: () => togglePlay() }, svgIcon('pause'));
  const controls = h('div', { class: 'player-controls' },
    h('div', { class: 'side' }, h('button', { class: 'icon-btn', 'aria-label': 'Exercice précédent', onclick: () => runner.prev() }, svgIcon('prev'))),
    playBtn,
    h('div', { class: 'side right' },
      h('button', { class: 'icon-btn', 'aria-label': 'Voir les consignes', onclick: () => openInfo() }, svgIcon('info')),
      h('button', { class: 'icon-btn', 'aria-label': 'Exercice suivant', onclick: () => runner.next() }, svgIcon('next'))));

  el.append(top, stage, info, controls);
  root.append(el);

  let coach = null;
  if (webglAvailable()) {
    coach = new Coach(coachWrap, { zoom: 1.05 });
  }
  let shownId = null;
  const showExercise = (id) => {
    if (id === shownId) return;
    shownId = id;
    if (coach) { coach.setMirror(false); coach.setExercise(BY_ID[id].anim); coach.start(); }
    else { coachWrap.replaceChildren(thumbImg(id, 'coach-canvas')); }
  };

  // ---------- Moteur ----------
  const runner = new Runner(steps, {
    onEvent,
    tips: settings.coachTips,
    startIndex: resumeData?.index || 0,
    startOffset: resumeData?.offset || 0,
  });

  function onEvent(e) {
    switch (e.type) {
      case 'step': paintStep(e.step, e.index); break;
      case 'say': coachVoice.say(e.text, { interrupt: e.interrupt }); break;
      case 'beep': sfx.tick(); if (settings.vibrate) vibrate(40); break;
      case 'go': sfx.go(); if (settings.vibrate) vibrate(220); break;
      case 'rest': sfx.rest(); if (settings.vibrate) vibrate([90, 70, 90]); break;
      case 'half': sfx.half(); if (settings.vibrate) vibrate([60, 50, 60]); break;
      case 'end': finish(e.completed); break;
      default: break;
    }
  }

  function paintStep(s, index) {
    const ph = phaseOf(s);
    el.dataset.phase = ph;
    segs.forEach((seg, i) => { seg.classList.toggle('past', i < index); seg.classList.toggle('cur', i === index); });
    const ex = BY_ID[s.id];
    showExercise(s.id);
    coach?.setMirror(false);
    phaseName.textContent = ph === 'rest' ? (s.label || 'Récupération') : PHASE_NAMES[ph];
    exName.textContent = ex.name;
    // pendant la récupération, le coach montre déjà l'exercice suivant
    if (s.kind === 'rest' || s.kind === 'prep') {
      // le nom de l'exercice à venir est déjà affiché : on donne la première consigne
      cue.textContent = (ex.side ? 'Un côté puis l\'autre. ' : '') + (ex.cues[0] || '');
      phaseName.textContent = (ph === 'rest' ? (s.label || 'Récupération') : PHASE_NAMES[ph]);
      nextUp.hidden = true;
    } else {
      cue.textContent = ex.cues[(s.round || 0) % ex.cues.length] || '';
      const nxt = steps.slice(index + 1).find((x) => x.kind === 'work');
      if (nxt && s.phase === 'main') {
        nextUp.replaceChildren(thumbImg(nxt.id, ''), h('span', {}, 'Ensuite : ' + BY_ID[nxt.id].name));
        nextUp.hidden = false;
      } else nextUp.hidden = true;
    }
    sideFlag.hidden = !(ex.side && s.kind === 'work');
    sideFlag.textContent = 'Côté droit';
    // méta : tour et position dans le circuit
    if (s.phase === 'main' && s.kind === 'work') {
      const circ = s.blocks > 1 ? `Circuit ${String.fromCharCode(65 + s.block)} · ` : '';
      metaLeft.textContent = `${circ}Tour ${s.round + 1}/${s.rounds} · ${s.idx + 1}/${s.count}`;
    } else if (s.kind === 'work') {
      metaLeft.textContent = `${PHASE_NAMES[ph]} · ${s.idx + 1}/${s.count}`;
    } else metaLeft.textContent = PHASE_NAMES[ph];
    music.setEnergy(PHASE_ENERGY[ph === 'work' ? 'work' : ph] ?? 0.5);
    lastShown = -1;
  }

  let lastShown = -1;
  function paintClock() {
    const rem = Math.ceil(runner.remaining() - 0.001);
    if (rem !== lastShown) {
      lastShown = rem;
      timer.textContent = rem;
      metaRight.textContent = `${fmtClock(runner.total - runner.elapsedTotal())} restantes`;
      const s = runner.step;
      if (BY_ID[s.id]?.side && s.kind === 'work') {
        const second = runner.stepElapsed() >= s.dur / 2;
        sideFlag.textContent = second ? 'Côté gauche' : 'Côté droit';
        if (coach && coach.mirror !== second) coach.setMirror(second);
      }
    }
  }

  // ---------- Boucle ----------
  const loop = setInterval(() => { runner.tick(); if (!runner.done) paintClock(); }, 100);
  let saveTick = 0;
  const saver = setInterval(() => {
    if (runner.done || runner.paused) return;
    if (++saveTick % 2 === 0) store.saveResume({ plan, index: runner.index, offset: runner.stepElapsed() });
  }, 2500);

  // ---------- Écran allumé ----------
  let wakeLock = null;
  const requestWake = async () => {
    try { if ('wakeLock' in navigator && document.visibilityState === 'visible') wakeLock = await navigator.wakeLock.request('screen'); } catch { /* ignoré */ }
  };
  const onVis = () => { if (document.visibilityState === 'visible') { requestWake(); runner.tick(); } };
  document.addEventListener('visibilitychange', onVis);
  requestWake();

  // ---------- Actions ----------
  async function togglePlay() {
    if (runner.paused) {
      await unlock();
      runner.start();
      music.start(PHASE_ENERGY[phaseOf(runner.step)] ?? 0.5);
      if (!music.playing && settings.music) music.start();
      coach?.setPaused(false);
      playBtn.replaceChildren(svgIcon('pause')); playBtn.setAttribute('aria-label', 'Pause');
    } else {
      runner.pause();
      music.pause();
      coachVoice.stop();
      coach?.setPaused(true);
      playBtn.replaceChildren(svgIcon('play')); playBtn.setAttribute('aria-label', 'Reprendre');
    }
  }

  function askStop() {
    const wasPaused = runner.paused;
    if (!wasPaused) togglePlay();
    const done = runner.elapsedTotal() - PREP_SEC;
    const s = sheet('Arrêter la séance ?', h('div', { class: 'stack', style: { gap: '10px' } },
      h('p', { class: 'muted' }, `Tu as fait ${fmtClock(Math.max(0, done))} sur ${fmtClock(runner.total - PREP_SEC)}.`),
      h('button', { class: 'btn pulse block', onclick: () => { s.close(); if (!wasPaused) togglePlay(); } }, 'Continuer la séance'),
      done > 60 ? h('button', { class: 'btn block', onclick: () => { s.close(); runner.finish(false); } }, 'Terminer et enregistrer') : null,
      h('button', { class: 'btn ghost block', onclick: () => { s.close(); confirmSheet('Abandonner ?', 'La séance ne sera pas enregistrée.', 'Abandonner', () => { store.saveResume(null); navigate('', { replace: true }); }, { danger: true }); } }, 'Abandonner sans enregistrer')));
  }

  function openInfo() {
    const wasPaused = runner.paused;
    if (!wasPaused) togglePlay();
    exerciseSheet(runner.step.id, { onClose: () => { if (!wasPaused && runner.paused && !runner.done) togglePlay(); } });
  }

  function soundSheet() {
    const st = store.settings();
    const row = (key, label, sub, apply) => {
      const sw = h('input', { type: 'checkbox', class: 'switch', checked: st[key], onchange: (e) => { store.updateSettings({ [key]: e.target.checked }); settings[key] = e.target.checked; apply(e.target.checked); paintIcon(); } });
      return h('label', { class: 'switch-row' }, h('span', {}, h('b', {}, label), sub ? h('small', {}, sub) : null), sw);
    };
    const vol = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: st.musicVolume, 'aria-label': 'Volume de la musique', oninput: (e) => { music.setVolume(+e.target.value); store.updateSettings({ musicVolume: +e.target.value }); } });
    sheet('Son', h('div', { class: 'stack', style: { gap: '14px' } },
      h('div', { class: 'option-list' },
        row('voice', 'Voix du coach', 'Annonces, décompte et consignes', (v) => { coachVoice.enabled = v; if (!v) coachVoice.stop(); }),
        row('music', 'Musique', 'Rythmée pendant l\'effort, douce pendant la récup', (v) => { music.enabled = v; if (v && !runner.paused) music.start(PHASE_ENERGY[phaseOf(runner.step)]); else music.stop(); }),
        row('beeps', 'Bips', '3, 2, 1 avant chaque changement', (v) => { sfx.enabled = v; }),
        row('vibrate', 'Vibrations', 'Sur Android', () => {})),
      h('div', { class: 'card stack' }, h('span', { class: 'label' }, 'Volume de la musique'), vol),
      coachVoice.available ? null : h('p', { class: 'muted small' }, 'La voix n\'est pas disponible sur ce navigateur.')));
  }
  const paintIcon = () => soundBtn.replaceChildren(svgIcon(settings.voice || settings.music ? 'sound' : 'mute'));

  function finish(completed) {
    clearInterval(loop); clearInterval(saver);
    music.stop(1.2);
    const doneSec = Math.max(0, runner.elapsedTotal() - PREP_SEC);
    if (completed) { sfx.finish(); coachVoice.say('Séance terminée. Bravo, tu peux être fier de toi !', { interrupt: true }); }
    const doneIds = [...new Set(steps.filter((s) => s.kind === 'work' && s.phase === 'main' && s.start < runner.elapsedTotal()).map((s) => s.id))];
    current.result = {
      planSummary: { focus: plan.focus, minutes: plan.minutes, level: plan.level },
      plannedSec: runner.total - PREP_SEC,
      actualSec: Math.round(doneSec),
      kcal: estimateKcal(steps, profile.weightKg || 70, runner.elapsedTotal()),
      exercises: doneIds,
      completed: completed || doneSec >= (runner.total - PREP_SEC) * 0.95,
    };
    store.saveResume(null);
    navigate('bilan', { replace: true });
  }

  // ---------- Démarrage ----------
  if (resumeData) {
    paintStep(runner.step, runner.index);
    paintClock();
    playBtn.replaceChildren(svgIcon('play'));
    playBtn.setAttribute('aria-label', 'Reprendre');
    cue.textContent = 'Séance en pause. Touche lecture pour reprendre.';
  } else {
    runner.start();
    paintClock();
    music.start(PHASE_ENERGY.prep);
  }

  return () => {
    clearInterval(loop); clearInterval(saver);
    document.removeEventListener('visibilitychange', onVis);
    wakeLock?.release?.().catch(() => {});
    music.stop(0.3);
    coachVoice.stop();
    coach?.dispose();
  };
}
