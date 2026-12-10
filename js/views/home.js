// Accueil : semaine en cours, séance du jour, départ rapide, dernières séances.
import { h, fmtDateLong, fmtRelDay, sheet, plural, svgIcon } from '../ui/dom.js';
import * as store from '../state/store.js';
import { current } from '../state/current.js';
import { generate, timeline, FOCUS } from '../engine/generator.js';
import { weekSummary, suggestion, weekStreak } from '../engine/metrics.js';
import { ribbon } from './parts.js';
import { navigate } from '../main.js';

const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export function render(root) {
  const p = store.profile();
  const sessions = store.sessions();
  const now = new Date();
  const week = weekSummary(sessions, now);
  const sug = suggestion(sessions, p, now);
  const streak = weekStreak(sessions, p.goalSessions, now);

  const screen = h('div', { class: 'screen' });
  root.append(screen);

  // --- En-tête ---
  const hour = now.getHours();
  const hello = hour < 5 ? 'Bonsoir' : hour < 18 ? 'Bonjour' : 'Bonsoir';
  screen.append(h('header', { class: 'hello' },
    h('div', { class: 'stack', style: { gap: '6px' } },
      h('h1', {}, `${hello} ${p.name}`),
      h('p', { class: 'muted' }, fmtDateLong(now).replace(/^./, (c) => c.toUpperCase()))),
    h('button', { class: 'avatar', style: { '--c': p.color }, 'aria-label': 'Changer de profil', onclick: profileSwitcher }, p.name.slice(0, 1).toUpperCase())));

  // --- Reprise ---
  const res = store.resume();
  if (res) {
    screen.append(h('div', { class: 'banner' },
      h('p', {}, 'Séance interrompue'),
      h('button', { class: 'btn small', onclick: () => { current.plan = res.plan; navigate('seance/reprise'); } }, 'Reprendre'),
      h('button', { class: 'icon-btn', 'aria-label': 'Abandonner la séance interrompue', onclick: () => { store.saveResume(null); navigate('', { replace: true }); } }, svgIcon('close'))));
  }

  // --- Semaine ---
  const max = Math.max(30, ...week.days.map((d) => d.minutes));
  const todayIdx = (now.getDay() + 6) % 7;
  const pct = Math.min(100, (week.minutes / p.goalMinutes) * 100);
  screen.append(h('section', { class: 'section', 'aria-label': 'Ta semaine' },
    h('div', { class: 'section-head' },
      h('h2', {}, 'Ta semaine'),
      h('div', { class: 'week-total' }, h('span', { class: 'num' }, week.minutes), h('span', { class: 'muted' }, `/ ${p.goalMinutes} min`))),
    h('div', { class: 'week', role: 'img', 'aria-label': week.days.map((d, i) => `${DAY_LETTERS[i]} ${Math.round(d.minutes)} min`).join(', ') },
      week.days.map((d, i) => h('div', { class: 'day' + (i === todayIdx ? ' today' : '') },
        h('div', { class: 'bar' + (d.minutes ? '' : ' empty'), style: { height: d.minutes ? `${Math.max(8, (d.minutes / max) * 100)}%` : '4px' } }),
        h('b', {}, DAY_LETTERS[i])))),
    h('div', { class: 'goal-track', role: 'progressbar', 'aria-valuenow': Math.round(pct), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'Objectif de la semaine' }, h('i', { style: { width: pct + '%' } })),
    h('p', { class: 'muted small' }, weekLine(week, p, streak))));

  // --- Séance du jour ---
  // graine stable sur la journée : la séance du jour ne change pas à chaque visite
  const seed = [...(new Date().toDateString() + p.id + sessions.length)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const plan = generate({ minutes: sug.minutes, focus: sug.focus, level: p.level, equipment: p.equipment, lowImpact: p.lowImpact, recent: store.recentExerciseIds(), seed });
  const steps = timeline(plan);
  const f = FOCUS[sug.focus];
  screen.append(h('section', { class: 'today-card', 'aria-label': 'Séance du jour' },
    h('span', { class: 'kicker' }, sug.rest ? 'Pour aller plus loin' : 'Séance du jour'),
    h('h2', {}, `${f.name} · ${sug.minutes} min`),
    h('p', {}, sug.reason),
    ribbon(steps),
    h('div', { class: 'grid-2' },
      h('button', { class: 'btn', onclick: () => { current.plan = plan; navigate('apercu'); } }, 'Voir la séance'),
      h('button', { class: 'btn ghost', onclick: () => { current.draft = { minutes: sug.minutes }; navigate('composer'); } }, 'Personnaliser'))));

  // --- Départ rapide ---
  const quick = h('div', { class: 'quick' },
    [20, 25, 30].map((m) => h('button', { onclick: () => { current.draft = { minutes: m }; navigate('composer'); }, 'aria-label': `Séance de ${m} minutes` },
      h('span', { class: 'num' }, m), h('small', {}, 'minutes'))),
    h('button', { class: 'free', onclick: () => { current.draft = { minutes: 'libre' }; navigate('composer'); }, 'aria-label': 'Séance de durée libre' },
      h('span', { class: 'num' }, 'Libre'), h('small', {}, '10 à 60 min')));
  screen.append(h('section', { class: 'section' }, h('h2', {}, 'Départ rapide'), quick));

  // --- Dernières séances ---
  if (sessions.length) {
    screen.append(h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', {}, 'Dernières séances'), h('a', { href: '#/progres', class: 'link-btn' }, 'Tout voir')),
      h('div', { class: 'list' }, sessions.slice(0, 3).map(sessionRow))));
  } else {
    screen.append(h('section', { class: 'section' },
      h('h2', {}, 'Comment ça marche'),
      h('div', { class: 'card prose' },
        h('p', {}, 'Chaque séance suit la même structure : un échauffement progressif, des circuits par intervalles, puis un retour au calme. Le coach te montre chaque mouvement et te guide à la voix.'),
        h('p', {}, 'Après chaque séance, note ton effort : l\'appli ajuste la difficulté de la suivante.'),
        h('a', { href: '#/methode', class: 'link-btn' }, 'La méthode et les études'))));
  }

  function profileSwitcher() {
    const list = h('div', { class: 'list' }, store.profiles().map((x) => h('button', {
      class: 'list-item', onclick: () => { store.switchProfile(x.id); s.close(); navigate('', { replace: true }); },
    }, h('span', { class: 'avatar', style: { '--c': x.color } }, x.name.slice(0, 1).toUpperCase()),
    h('span', { class: 'main' }, h('b', {}, x.name), h('span', {}, x.id === p.id ? 'Profil actuel' : 'Changer pour ce profil')))));
    const s = sheet('Profils', h('div', { class: 'stack', style: { gap: '14px' } }, list,
      h('button', { class: 'btn ghost block', onclick: () => { s.close(); navigate('bienvenue'); } }, svgIcon('plus'), 'Ajouter un profil')));
  }
}

function weekLine(week, p, streak) {
  const left = Math.max(0, p.goalSessions - week.sessions);
  let txt = `${plural(week.sessions, 'séance', 'séances')} sur ${p.goalSessions} prévues`;
  if (week.kcal) txt += ` · environ ${week.kcal} kcal`;
  if (left === 0) txt += '. Objectif atteint !';
  if (streak > 1) txt += ` Série : ${streak} semaines.`;
  return txt;
}

export function sessionRow(s) {
  const f = FOCUS[s.focus];
  return h('div', { class: 'list-item' },
    h('span', { class: 'dur' }, Math.round(s.actualSec / 60) + "'"),
    h('span', { class: 'main' },
      h('b', {}, f ? f.name : 'Séance'),
      h('span', {}, [fmtRelDay(s.date), s.kcal ? `${s.kcal} kcal` : null, s.rpe ? `effort ${s.rpe}/10` : null, s.completed === false ? 'interrompue' : null].filter(Boolean).join(' · '))));
}
