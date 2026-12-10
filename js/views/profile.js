// Profil : informations, objectifs, niveau, matériel, son, profils, sauvegarde.
import { h, svgIcon, toast, confirmSheet, sheet } from '../ui/dom.js';
import * as store from '../state/store.js';
import { EQUIPMENT } from '../data/exercises.js';
import { levelLabel, intervalParams, LEVEL_MIN, LEVEL_MAX } from '../engine/generator.js';
import { navigate } from '../main.js';

export function render(root) {
  const screen = h('div', { class: 'screen' });
  root.append(screen);
  draw();

  function draw() {
    screen.replaceChildren();
    const p = store.profile();
    const st = store.settings();

    screen.append(h('div', { class: 'hello' },
      h('div', { class: 'stack', style: { gap: '6px' } }, h('h1', {}, p.name), h('p', { class: 'muted' }, `${levelLabel(p.level)} · ${p.goalSessions} séances par semaine`)),
      h('span', { class: 'avatar', style: { '--c': p.color } }, p.name.slice(0, 1).toUpperCase())));

    // --- Infos ---
    const field = (key, label, attrs = {}) => h('div', { class: 'field' }, h('label', { for: 'f-' + key }, label),
      h('input', { class: 'input', id: 'f-' + key, value: p[key] ?? '', ...attrs, onchange: (e) => {
        let v = e.target.value;
        if (attrs.type === 'number') v = parseFloat(String(v).replace(',', '.')) || null;
        if (key === 'name' && !String(v).trim()) return;
        if (key === 'weightKg' && v) store.addMeasure({ weightKg: v });
        store.updateProfile({ [key]: v }); toast('Enregistré.');
      } }));
    screen.append(h('section', { class: 'section' }, h('h2', {}, 'Moi'),
      field('name', 'Prénom'),
      h('div', { class: 'grid-2' },
        field('weightKg', 'Poids (kg)', { type: 'number', inputmode: 'decimal', step: 0.1 }),
        field('heightCm', 'Taille (cm)', { type: 'number', inputmode: 'numeric' })),
      field('birthYear', 'Année de naissance', { type: 'number', inputmode: 'numeric' })));

    // --- Objectifs ---
    const stepper = (key, min, max, step, fmt) => {
      const out = h('output', { class: 'num', style: { fontSize: '26px' } }, fmt(p[key]));
      const set = (v) => { v = Math.max(min, Math.min(max, v)); store.updateProfile({ [key]: v }); out.textContent = fmt(v); p[key] = v; if (key === 'level') lvlInfo.textContent = lvlText(v); };
      return h('div', { class: 'stepper' },
        h('button', { 'aria-label': 'Moins', onclick: () => set(p[key] - step) }, '−'), out,
        h('button', { 'aria-label': 'Plus', onclick: () => set(p[key] + step) }, '+'));
    };
    const lvlText = (l) => { const ip = intervalParams(l); return `${levelLabel(l)} : ${ip.work} s d'effort, ${ip.rest} s de récupération`; };
    const lvlInfo = h('small', {}, lvlText(p.level));
    const row = (label, sub, ctrl) => h('div', { class: 'switch-row' }, h('span', {}, h('b', {}, label), sub), ctrl);
    screen.append(h('section', { class: 'section' }, h('h2', {}, 'Objectifs'),
      h('div', { class: 'option-list' },
        row('Séances par semaine', null, stepper('goalSessions', 2, 6, 1, (v) => v)),
        row('Minutes par semaine', h('small', {}, 'OMS : 150 à 300'), stepper('goalMinutes', 60, 400, 15, (v) => v)),
        row('Durée habituelle', null, stepper('preferredMinutes', 15, 45, 5, (v) => `${v}'`)),
        row('Intensité', lvlInfo, stepper('level', LEVEL_MIN, LEVEL_MAX, 0.25, (v) => String(v).replace('.', ','))))));

    // --- Matériel ---
    screen.append(h('section', { class: 'section' }, h('h2', {}, 'Matériel'),
      h('div', { class: 'chips' }, EQUIPMENT.map((e) => h('button', {
        class: 'chip', 'aria-pressed': String(p.equipment.includes(e.id)),
        onclick: (ev) => {
          const eq = p.equipment.includes(e.id) ? p.equipment.filter((x) => x !== e.id) : [...p.equipment, e.id];
          p.equipment = eq; store.updateProfile({ equipment: eq });
          ev.currentTarget.setAttribute('aria-pressed', String(eq.includes(e.id)));
        },
      }, e.name))),
      h('div', { class: 'option-list' }, toggle('Sans saut', 'Remplace les exercices sautés', p.lowImpact, (v) => store.updateProfile({ lowImpact: v })))));

    // --- Son ---
    const vol = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: st.musicVolume, 'aria-label': 'Volume de la musique', onchange: (e) => store.updateSettings({ musicVolume: +e.target.value }) });
    screen.append(h('section', { class: 'section' }, h('h2', {}, 'Pendant la séance'),
      h('div', { class: 'option-list' },
        toggle('Voix du coach', 'Annonces, encouragements, décompte', st.voice, (v) => store.updateSettings({ voice: v })),
        toggle('Consignes de posture', 'Le coach rappelle les points clés', st.coachTips, (v) => store.updateSettings({ coachTips: v })),
        toggle('Musique', 'Générée par l\'appli, suit l\'intensité', st.music, (v) => store.updateSettings({ music: v })),
        toggle('Bips', '3, 2, 1 avant chaque changement', st.beeps, (v) => store.updateSettings({ beeps: v })),
        toggle('Vibrations', 'Sur Android', st.vibrate, (v) => store.updateSettings({ vibrate: v }))),
      h('div', { class: 'card stack' }, h('span', { class: 'label' }, 'Volume de la musique'), vol)));

    // --- Profils ---
    const others = store.profiles();
    screen.append(h('section', { class: 'section' }, h('h2', {}, 'Profils'),
      h('div', { class: 'list' }, others.map((x) => h('button', {
        class: 'list-item', onclick: () => { if (x.id !== p.id) { store.switchProfile(x.id); toast(`Profil de ${x.name}`); draw(); } },
      }, h('span', { class: 'avatar', style: { '--c': x.color } }, x.name.slice(0, 1).toUpperCase()),
      h('span', { class: 'main' }, h('b', {}, x.name), h('span', {}, x.id === p.id ? 'Profil actuel' : 'Toucher pour changer'))))),
      h('button', { class: 'btn ghost block', onclick: () => navigate('bienvenue') }, svgIcon('plus'), 'Ajouter un profil'),
      h('p', { class: 'muted small' }, 'Chaque profil a ses séances, son niveau et ses mesures. Sur deux téléphones, chacun installe l\'appli et crée son profil.')));

    // --- Données ---
    const fileInput = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { store.importData(await f.text()); toast('Sauvegarde restaurée.'); navigate('', { replace: true }); } catch (err) { toast(err.message); }
    } });
    screen.append(h('section', { class: 'section' }, h('h2', {}, 'Mes données'),
      h('p', { class: 'muted small' }, 'Tout est enregistré sur ce téléphone, rien n\'est envoyé sur internet. Exporte une sauvegarde de temps en temps pour ne rien perdre.'),
      h('div', { class: 'grid-2' },
        h('button', { class: 'btn soft', onclick: exportFile }, 'Exporter'),
        h('button', { class: 'btn soft', onclick: () => fileInput.click() }, 'Importer')),
      fileInput,
      h('a', { class: 'btn ghost block', href: '#/methode' }, 'La méthode et les études'),
      h('div', { class: 'grid-2' },
        h('button', { class: 'link-btn', onclick: () => confirmSheet(`Supprimer le profil de ${p.name} ?`, 'Ses séances, mesures et bilans seront effacés de ce téléphone.', 'Supprimer', () => { store.deleteProfile(p.id); navigate(store.profile() ? '' : 'bienvenue', { replace: true }); }, { danger: true }) }, 'Supprimer ce profil'),
        h('button', { class: 'link-btn', onclick: installHelp }, 'Installer l\'appli'))));
  }

  function toggle(label, sub, value, onChange) {
    return h('label', { class: 'switch-row' }, h('span', {}, h('b', {}, label), sub ? h('small', {}, sub) : null),
      h('input', { type: 'checkbox', class: 'switch', checked: value, onchange: (e) => onChange(e.target.checked) }));
  }

  function exportFile() {
    const blob = new Blob([store.exportData()], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `elan-sauvegarde-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function installHelp() {
    sheet('Installer Élan', h('div', { class: 'prose' },
      h('h3', {}, 'iPhone (Safari)'),
      h('p', {}, 'Touche le bouton Partager, puis « Sur l\'écran d\'accueil ».'),
      h('h3', {}, 'Android (Chrome)'),
      h('p', {}, 'Touche le menu ⋮, puis « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ».'),
      h('p', { class: 'muted small' }, 'Une fois installée, l\'appli s\'ouvre en plein écran et fonctionne sans connexion.')));
  }
}
