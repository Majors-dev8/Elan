// Calories, progression (autorégulation par l'effort perçu), statistiques et suggestion du jour.
import { BY_ID } from '../data/exercises.js';
import { LEVEL_MIN, LEVEL_MAX, FOCUS } from './generator.js';

// ---- Dépense énergétique ----
// kcal/min = MET × 3,5 × poids (kg) / 200  (ACSM ; MET du Compendium)
// En circuit à récupération courte, la fréquence cardiaque reste élevée :
// le Compendium donne 8,0 MET pour un circuit vigoureux, 4,3 modéré. On applique donc
// un plancher aux exercices de force du circuit et une récupération active à 3,5 MET.
export const REST_MET = 3.5;
export const CIRCUIT_FLOOR_MET = 5.0;
export const kcalPerMin = (met, kg) => (met * 3.5 * kg) / 200;

export function stepMet(step) {
  if (step.kind === 'prep') return 1.5;
  if (step.kind === 'rest') return step.transition ? 2.5 : REST_MET;
  const met = BY_ID[step.id]?.met ?? 4;
  return step.phase === 'main' ? Math.max(CIRCUIT_FLOOR_MET, met) : met;
}

export function stepKcal(step, kg) {
  return kcalPerMin(stepMet(step), kg) * (step.dur / 60);
}

export function estimateKcal(steps, kg, upTo = Infinity) {
  let k = 0;
  for (const s of steps) {
    if (s.start >= upTo) break;
    const part = Math.min(s.dur, upTo - s.start);
    k += stepKcal({ ...s, dur: part }, kg);
  }
  return Math.round(k);
}

// ---- Effort perçu (échelle CR10 de Borg) ----
export const RPE_LABELS = {
  1: 'Très facile', 2: 'Facile', 3: 'Modéré', 4: 'Un peu dur', 5: 'Dur',
  6: 'Dur +', 7: 'Très dur', 8: 'Très dur +', 9: 'Presque maximal', 10: 'Maximal',
};

// Autorégulation : on vise un effort perçu de 6 à 8.
export function progress(level, rpe, completed) {
  let delta = 0;
  let message;
  if (rpe >= 9) {
    delta = -0.25;
    message = 'Séance très exigeante : la prochaine sera un peu plus douce.';
  } else if (!completed) {
    // une séance écourtée peut l'être pour d'autres raisons que la difficulté :
    // on ne baisse que si l'effort était déjà élevé
    if (rpe >= 7) {
      delta = -0.25;
      message = 'Séance écourtée et difficile : la prochaine sera un peu plus douce.';
    } else {
      message = 'Séance écourtée : on garde le même niveau.';
    }
  } else if (rpe <= 5) {
    delta = 0.25;
    message = 'Trop facile ? La prochaine séance sera un cran plus intense.';
  } else {
    message = 'Pile dans la zone efficace. On garde ce niveau.';
  }
  const next = Math.max(LEVEL_MIN, Math.min(LEVEL_MAX, Math.round((level + delta) * 4) / 4));
  return { level: next, delta: next - level, message };
}

// ---- Dates ----
export const DAY = 86400000;
export function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
export function startOfWeek(d) {
  const x = startOfDay(d);
  const wd = (x.getDay() + 6) % 7; // lundi = 0
  x.setDate(x.getDate() - wd);
  return x;
}
export const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

// ---- Statistiques ----
export function weekSummary(sessions, now = new Date()) {
  const start = startOfWeek(now);
  const days = Array.from({ length: 7 }, (_, i) => ({ date: new Date(start.getTime() + i * DAY), minutes: 0, sessions: 0 }));
  let minutes = 0, count = 0, kcal = 0;
  for (const s of sessions) {
    const d = new Date(s.date);
    const i = Math.floor((startOfDay(d) - start) / DAY);
    if (i < 0 || i > 6) continue;
    const m = s.actualSec / 60;
    days[i].minutes += m;
    days[i].sessions += 1;
    minutes += m; count += 1; kcal += s.kcal || 0;
  }
  return { start, days, minutes: Math.round(minutes), sessions: count, kcal: Math.round(kcal) };
}

export function weeklyHistory(sessions, weeks = 8, now = new Date()) {
  const cur = startOfWeek(now);
  const out = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const start = new Date(cur);
    start.setDate(start.getDate() - w * 7);
    const end = new Date(start); end.setDate(end.getDate() + 7);
    let minutes = 0, load = 0, count = 0;
    for (const s of sessions) {
      const d = new Date(s.date);
      if (d >= start && d < end) { minutes += s.actualSec / 60; load += s.load || 0; count++; }
    }
    out.push({ start, minutes: Math.round(minutes), load: Math.round(load), sessions: count });
  }
  return out;
}

// Série : nombre de semaines consécutives où l'objectif de séances est atteint
// (la semaine en cours compte si l'objectif est déjà atteint).
export function weekStreak(sessions, goalSessions, now = new Date()) {
  const hist = weeklyHistory(sessions, 104, now);
  let streak = 0;
  for (let i = hist.length - 1; i >= 0; i--) {
    const ok = hist[i].sessions >= goalSessions;
    if (i === hist.length - 1) { if (ok) streak++; continue; }
    if (ok) streak++; else break;
  }
  return streak;
}

export function totals(sessions) {
  let minutes = 0, kcal = 0;
  for (const s of sessions) { minutes += s.actualSec / 60; kcal += s.kcal || 0; }
  return { sessions: sessions.length, minutes: Math.round(minutes), kcal: Math.round(kcal) };
}

export function activeDays(sessions) {
  const set = new Map();
  for (const s of sessions) {
    const k = dayKey(s.date);
    set.set(k, (set.get(k) || 0) + s.actualSec / 60);
  }
  return set;
}

// ---- Suggestion du jour ----
export function suggestion(sessions, profile, now = new Date()) {
  const sorted = [...sessions].sort((a, b) => new Date(b.date) - new Date(a.date));
  const last = sorted[0];
  const week = weekSummary(sessions, now);
  const minutes = profile.preferredMinutes || 25;
  const hours = last ? (now - new Date(last.date)) / 3600000 : Infinity;
  const doneToday = last && dayKey(last.date) === dayKey(now);

  if (doneToday) {
    return { focus: 'mobilite', minutes: 20, rest: true, reason: 'Séance déjà faite aujourd\'hui. Si tu veux bouger encore, une mobilité douce aide à récupérer.' };
  }
  const yesterday = last && dayKey(last.date) === dayKey(new Date(now.getTime() - DAY));
  if (last && yesterday && hours < 36 && (last.rpe || 0) >= 8) {
    return { focus: 'mobilite', minutes: 20, reason: 'Ta dernière séance était très intense. Récupération active aujourd\'hui : les progrès se font aussi au repos.' };
  }
  // deux séances intenses de suite sur deux jours : on alterne
  const lastFocus = last?.focus;
  let focus = 'complet';
  let reason = 'Le format le plus efficace pour perdre du poids en gardant du muscle.';
  if (lastFocus === 'complet' || lastFocus === 'bruleur') {
    focus = hours < 48 ? 'renfo' : 'bruleur';
    reason = hours < 48
      ? 'Hier c\'était cardio. Aujourd\'hui, on renforce : le muscle entretient la dépense au repos.'
      : `Dernière séance ${FOCUS[lastFocus].name.toLowerCase()}. On monte le cardio aujourd'hui.`;
  } else if (['renfo', 'bas', 'haut', 'abdos'].includes(lastFocus)) {
    focus = hours < 48 ? 'bruleur' : 'complet';
    reason = hours < 48
      ? 'Dernière séance en renforcement. Place au cardio par intervalles pour brûler un maximum.'
      : 'On reprend avec le format complet : force et cardio en alternance.';
  } else if (!last) {
    reason = 'Pour commencer : force et cardio en alternance, le format le plus complet.';
  }
  const goal = profile.goalMinutes || 150;
  const left = Math.max(0, goal - week.minutes);
  let mins = minutes;
  const daysLeft = 7 - ((now.getDay() + 6) % 7);
  if (left > 0 && daysLeft <= 2 && left > minutes) mins = 30;
  return { focus, minutes: mins, reason, weekLeft: left };
}
