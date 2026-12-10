// Progrès : régularité, minutes hebdomadaires, poids et tour de taille, bilans de forme, historique.
import { h, svgIcon, sheet, confirmSheet, toast, fmtDateShort, fmtKg, plural } from '../ui/dom.js';
import * as store from '../state/store.js';
import { totals, weeklyHistory, activeDays, startOfWeek, dayKey, DAY, weekStreak } from '../engine/metrics.js';
import { barChart, lineChart } from '../ui/charts.js';
import { sessionRow } from './home.js';
import { navigate } from '../main.js';

export function render(root) {
  const screen = h('div', { class: 'screen' });
  root.append(screen);
  draw();

  function draw() {
    screen.replaceChildren();
    const p = store.profile();
    const sessions = store.sessions();
    const t = totals(sessions);
    const streak = weekStreak(sessions, p.goalSessions);

    screen.append(h('div', { class: 'topbar' }, h('h1', {}, 'Progrès')));
    screen.append(h('div', { class: 'card stats' },
      stat(t.sessions, plural(t.sessions, 'séance', 'séances').replace(/^\d+ /, '')),
      stat(Math.round(t.minutes / 6) / 10 >= 10 ? Math.round(t.minutes / 60) + ' h' : t.minutes, Math.round(t.minutes / 6) / 10 >= 10 ? 'au total' : 'minutes'),
      stat(streak, streak > 1 ? 'semaines de suite' : 'semaine de suite')));

    // --- Minutes par semaine ---
    const hist = weeklyHistory(sessions, 8);
    screen.append(h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', {}, 'Minutes par semaine'), h('span', { class: 'muted small' }, '8 dernières semaines')),
      h('div', { class: 'card' }, barChart(hist.map((w, i) => ({
        label: `${w.start.getDate()}/${w.start.getMonth() + 1}`,
        highlight: i === hist.length - 1,
        value: w.minutes,
        tip: `${i === hist.length - 1 ? 'Cette semaine : ' : `Semaine du ${w.start.getDate()}/${w.start.getMonth() + 1} : `}${w.minutes} min, ${plural(w.sessions, 'séance', 'séances')}`,
      })), { goal: p.goalMinutes, unit: 'min' })),
      h('p', { class: 'muted small' }, `Ligne pointillée : ton objectif de ${p.goalMinutes} minutes. Repère de l'OMS : 150 à 300 minutes par semaine.`)));

    // --- Régularité ---
    screen.append(h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', {}, 'Régularité'), h('span', { class: 'muted small' }, '16 dernières semaines')),
      h('div', { class: 'card stack' }, calendar(sessions), h('div', { class: 'legend' },
        h('span', { style: { '--c': 'var(--line)' } }, 'Repos'),
        h('span', { style: { '--c': 'color-mix(in srgb, var(--calm) 45%, var(--line))' } }, 'Moins de 20 min'),
        h('span', { style: { '--c': 'color-mix(in srgb, var(--calm) 75%, var(--line))' } }, '20 à 30 min'),
        h('span', { style: { '--c': 'var(--calm)' } }, '30 min et plus')))));

    // --- Poids & tour de taille ---
    const ms = store.measures();
    const weights = ms.filter((m) => m.weightKg).map((m) => ({ date: m.date, value: m.weightKg }));
    const waists = ms.filter((m) => m.waistCm).map((m) => ({ date: m.date, value: m.waistCm }));
    const body = h('div', { class: 'stack', style: { gap: '12px' } });
    if (weights.length) {
      const delta = weights.length > 1 ? weights[weights.length - 1].value - weights[0].value : 0;
      body.append(h('div', { class: 'card stack' },
        h('div', { class: 'spread' }, h('b', {}, 'Poids'), h('span', { class: 'muted small' }, weights.length > 1 ? `${delta <= 0 ? '−' : '+'}${fmtKg(Math.abs(delta))} kg depuis le ${fmtDateShort(weights[0].date)}` : `${fmtKg(weights[0].value)} kg`)),
        weights.length > 1 ? lineChart(weights, { unit: 'kg' }) : h('p', { class: 'muted small' }, 'Ajoute une mesure dans quelques jours pour voir la courbe.')));
    }
    if (waists.length) {
      const delta = waists.length > 1 ? waists[waists.length - 1].value - waists[0].value : 0;
      body.append(h('div', { class: 'card stack' },
        h('div', { class: 'spread' }, h('b', {}, 'Tour de taille'), h('span', { class: 'muted small' }, waists.length > 1 ? `${delta <= 0 ? '−' : '+'}${fmtKg(Math.abs(delta))} cm` : `${fmtKg(waists[0].value)} cm`)),
        waists.length > 1 ? lineChart(waists, { unit: 'cm', decimals: 0 }) : null));
    }
    screen.append(h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', {}, 'Mesures'), h('button', { class: 'btn small', onclick: addMeasure }, svgIcon('plus'), 'Ajouter')),
      body,
      h('p', { class: 'muted small' }, 'Pèse-toi le matin, à jeun, une fois par semaine : le poids varie de 1 à 2 kg d\'un jour à l\'autre. Le tour de taille (au niveau du nombril) reflète mieux la graisse abdominale.')));

    // --- Bilan de forme ---
    const tests = store.tests();
    const last = tests[tests.length - 1];
    const first = tests[0];
    const diff = (k) => (last && first && last !== first ? last[k] - first[k] : null);
    const testRow = (label, k, unit) => h('div', { class: 'spread', style: { padding: '8px 0', borderTop: '1px solid var(--line)' } },
      h('span', {}, label),
      h('span', {}, h('b', { class: 'num', style: { fontSize: '24px' } }, last?.[k] ?? '–'), ` ${unit}`, diff(k) ? h('span', { class: 'tag calm', style: { marginLeft: '8px' } }, `${diff(k) > 0 ? '+' : ''}${diff(k)}`) : null));
    screen.append(h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', {}, 'Bilan de forme'), h('button', { class: 'btn small', onclick: () => navigate('bilan-forme') }, last ? 'Refaire' : 'Faire le bilan')),
      h('div', { class: 'card' },
        last ? h('div', {},
          h('p', { class: 'muted small', style: { marginBottom: '6px' } }, `Dernier bilan le ${fmtDateShort(last.date)}${first !== last ? `, comparé au ${fmtDateShort(first.date)}` : ''}`),
          testRow('Pompes en 1 min', 'pushups', ''),
          testRow('Squats en 1 min', 'squats', ''),
          testRow('Gainage', 'plankSec', 's'))
          : h('p', { class: 'muted' }, 'Trois tests simples (pompes, squats, gainage) à refaire toutes les 4 à 6 semaines pour mesurer tes progrès en force et en endurance.'))));

    // --- Historique ---
    if (sessions.length) {
      screen.append(h('section', { class: 'section' },
        h('h2', {}, 'Historique'),
        h('div', { class: 'list' }, sessions.slice(0, 40).map((s) => {
          const r = sessionRow(s);
          r.append(h('button', { class: 'icon-btn', style: { background: 'transparent' }, 'aria-label': 'Supprimer cette séance', onclick: () => confirmSheet('Supprimer cette séance ?', 'Elle disparaîtra de tes statistiques.', 'Supprimer', () => { store.deleteSession(s.id); draw(); }, { danger: true }) }, svgIcon('trash')));
          return r;
        }))));
    }
  }

  function addMeasure() {
    const p = store.profile();
    const w = h('input', { class: 'input', type: 'number', inputmode: 'decimal', step: 0.1, value: p.weightKg || '', id: 'w' });
    const ws = h('input', { class: 'input', type: 'number', inputmode: 'decimal', step: 0.5, id: 'ws', placeholder: 'facultatif' });
    const s = sheet('Nouvelle mesure', h('div', { class: 'stack', style: { gap: '14px' } },
      h('div', { class: 'grid-2' },
        h('div', { class: 'field' }, h('label', { for: 'w' }, 'Poids (kg)'), w),
        h('div', { class: 'field' }, h('label', { for: 'ws' }, 'Tour de taille (cm)'), ws)),
      h('button', { class: 'btn pulse block', onclick: () => {
        const wk = parseFloat(String(w.value).replace(',', '.'));
        const wc = parseFloat(String(ws.value).replace(',', '.'));
        if (!wk && !wc) { toast('Indique au moins une valeur.'); return; }
        store.addMeasure({ weightKg: wk || null, waistCm: wc || null });
        s.close(); draw(); toast('Mesure enregistrée.');
      } }, 'Enregistrer')));
  }
}

function calendar(sessions) {
  const days = activeDays(sessions);
  const weeks = 16;
  const start = startOfWeek(new Date());
  start.setDate(start.getDate() - (weeks - 1) * 7);
  const today = new Date();
  const cal = h('div', { class: 'calendar', role: 'img', 'aria-label': `${days.size} jours actifs sur les ${weeks} dernières semaines` });
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(start.getTime() + i * DAY);
    const m = days.get(dayKey(d)) || 0;
    const cls = d > today ? 'future' : m >= 30 ? 'l3' : m >= 20 ? 'l2' : m > 0 ? 'l1' : '';
    cal.append(h('i', { class: cls, title: m ? `${fmtDateShort(d)} : ${Math.round(m)} min` : fmtDateShort(d) }));
  }
  return cal;
}

const stat = (v, l) => h('div', { class: 'stat' }, h('span', { class: 'num' }, v), h('small', {}, l));
