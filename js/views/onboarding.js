// Premier lancement (ou ajout d'un profil) : prénom, corps, niveau, matériel, objectif.
import { h, clear, svgIcon } from '../ui/dom.js';
import * as store from '../state/store.js';
import { EQUIPMENT } from '../data/exercises.js';
import { navigate } from '../main.js';

export function render(root) {
  const adding = store.profiles().length > 0;
  const d = { name: '', weightKg: 70, heightCm: '', birthYear: '', level: 1.5, equipment: [], lowImpact: false, goalSessions: 3, preferredMinutes: 25 };
  let step = 0;

  const screen = h('div', { class: 'welcome' });
  root.append(screen);

  const levels = [
    { v: 1, name: 'Débutant', desc: 'Je reprends le sport ou je bouge peu. 30 s d\'effort, 30 s de récupération.' },
    { v: 2, name: 'Intermédiaire', desc: 'Je fais du sport de temps en temps. 40 s d\'effort, 20 s de récupération.' },
    { v: 3, name: 'Avancé', desc: 'Je m\'entraîne régulièrement. 45 s d\'effort, 15 s de récupération.' },
  ];

  function dots() {
    return h('div', { class: 'dots', 'aria-label': `Étape ${step + 1} sur 5` }, [0, 1, 2, 3, 4].map((i) => h('i', { class: i === step ? 'on' : '' })));
  }

  function footer(label, ok, valid = true) {
    return h('div', { class: 'sticky-cta' }, h('div', { class: 'stack' },
      h('button', { class: 'btn pulse block', disabled: !valid, onclick: ok }, label),
      step > 0 ? h('button', { class: 'link-btn', onclick: () => { step--; draw(); } }, 'Retour') :
        adding ? h('button', { class: 'link-btn', onclick: () => history.back() }, 'Annuler') : null));
  }

  function draw() {
    clear(screen);
    screen.append(dots());
    if (step === 0) {
      const input = h('input', { class: 'input', id: 'name', autocomplete: 'given-name', value: d.name, placeholder: 'Ton prénom', oninput: (e) => { d.name = e.target.value; btn.disabled = !d.name.trim(); } });
      const btn = footer('Continuer', () => { step++; draw(); }, !!d.name.trim()).querySelector('button');
      screen.append(
        h('div', { class: 'stack', style: { gap: '18px' } },
          h('div', { class: 'brand' }, 'Élan'),
          h('div', { class: 'brand-ribbon', 'aria-hidden': 'true' },
            h('i', { class: 'ph-warmup', style: { '--f': 2 } }), ...[0, 1, 2, 3].flatMap(() => [h('i', { class: 'ph-work', style: { '--f': 3 } }), h('i', { class: 'ph-rest', style: { '--f': 1.4 } })]), h('i', { class: 'ph-cooldown', style: { '--f': 2 } })),
          h('p', { style: { fontSize: '19px', maxWidth: '30ch' } }, adding ? 'Nouveau profil. Chacun garde ses séances, son niveau et ses progrès.' : 'Des séances guidées de 20 à 30 minutes pour perdre du poids et se renforcer, à la maison.')),
        h('div', { class: 'field' }, h('label', { for: 'name' }, 'Comment t\'appelles-tu ?'), input),
        btn.parentElement.parentElement,
      );
      setTimeout(() => input.focus(), 60);
    } else if (step === 1) {
      const num = (key, label, attrs) => h('div', { class: 'field' }, h('label', { for: key }, label),
        h('input', { class: 'input', id: key, type: 'number', inputmode: 'decimal', value: d[key], oninput: (e) => { d[key] = e.target.value; }, ...attrs }));
      screen.append(
        h('h1', {}, 'Ton corps'),
        h('p', { class: 'muted' }, 'Pour estimer les calories et suivre ton évolution. Tout reste sur ce téléphone.'),
        h('div', { class: 'grid-2' }, num('weightKg', 'Poids (kg)', { min: 30, max: 250, step: 0.1 }), num('heightCm', 'Taille (cm)', { min: 120, max: 230 })),
        num('birthYear', 'Année de naissance (facultatif)', { min: 1930, max: new Date().getFullYear() - 10, inputmode: 'numeric' }),
        footer('Continuer', () => { step++; draw(); }),
      );
    } else if (step === 2) {
      const list = h('div', { class: 'option-list', role: 'radiogroup', 'aria-label': 'Niveau' });
      const paint = () => list.querySelectorAll('.option').forEach((o) => o.setAttribute('aria-checked', String(+o.dataset.v === Math.round(d.level))));
      for (const l of levels) {
        list.append(h('button', { class: 'option', role: 'radio', 'data-v': l.v, onclick: () => { d.level = l.v === 1 ? 1.25 : l.v === 2 ? 2 : 3; paint(); } },
          h('b', {}, l.name), h('span', {}, l.desc), h('i', { class: 'tick' })));
      }
      d.level = d.level || 1.25;
      paint();
      screen.append(h('h1', {}, 'Ton niveau'), h('p', { class: 'muted' }, 'L\'appli ajuste ensuite toute seule selon ton ressenti après chaque séance.'), list, footer('Continuer', () => { step++; draw(); }));
    } else if (step === 3) {
      const chips = h('div', { class: 'chips' }, EQUIPMENT.map((e) => h('button', {
        class: 'chip', 'aria-pressed': String(d.equipment.includes(e.id)),
        onclick: (ev) => {
          d.equipment = d.equipment.includes(e.id) ? d.equipment.filter((x) => x !== e.id) : [...d.equipment, e.id];
          ev.currentTarget.setAttribute('aria-pressed', String(d.equipment.includes(e.id)));
        },
      }, e.name)));
      const sw = h('input', { type: 'checkbox', class: 'switch', checked: d.lowImpact, onchange: (e) => { d.lowImpact = e.target.checked; }, 'aria-label': 'Sans saut' });
      screen.append(
        h('h1', {}, 'Ton matériel'),
        h('p', { class: 'muted' }, 'Rien n\'est obligatoire : toutes les séances marchent sans matériel. Coche ce que tu as, il sera utilisé.'),
        chips,
        h('div', { class: 'option-list' }, h('label', { class: 'switch-row' }, h('span', {}, h('b', {}, 'Sans saut'), h('small', {}, 'Pour les voisins du dessous ou les articulations fragiles.')), sw)),
        footer('Continuer', () => { step++; draw(); }),
      );
    } else if (step === 4) {
      const out = h('output', { class: 'num', style: { fontSize: '40px' } }, d.goalSessions);
      const minutes = h('div', { class: 'segmented' }, [20, 25, 30].map((m) => h('button', {
        'aria-pressed': String(d.preferredMinutes === m),
        onclick: (e) => { d.preferredMinutes = m; minutes.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); },
      }, m, h('small', {}, 'min'))));
      const info = h('p', { class: 'muted small' });
      const upd = () => { out.textContent = d.goalSessions; info.textContent = `Soit environ ${d.goalSessions * d.preferredMinutes} minutes par semaine. L'OMS recommande au moins 150 minutes d'activité modérée, et davantage pour perdre du poids.`; };
      minutes.addEventListener('click', upd);
      upd();
      screen.append(
        h('h1', {}, 'Ton rythme'),
        h('div', { class: 'card stack' },
          h('span', { class: 'label' }, 'Séances par semaine'),
          h('div', { class: 'stepper' },
            h('button', { 'aria-label': 'Moins', onclick: () => { d.goalSessions = Math.max(2, d.goalSessions - 1); upd(); } }, '−'),
            out,
            h('button', { 'aria-label': 'Plus', onclick: () => { d.goalSessions = Math.min(6, d.goalSessions + 1); upd(); } }, '+'))),
        h('div', { class: 'stack' }, h('span', { class: 'label' }, 'Durée habituelle'), minutes),
        info,
        footer(adding ? 'Créer le profil' : 'C\'est parti', finish),
      );
    }
  }

  function finish() {
    const weight = parseFloat(String(d.weightKg).replace(',', '.')) || 70;
    store.createProfile({
      name: d.name.trim() || 'Moi',
      weightKg: weight,
      heightCm: parseInt(d.heightCm, 10) || null,
      birthYear: parseInt(d.birthYear, 10) || null,
      level: d.level,
      equipment: d.equipment,
      lowImpact: d.lowImpact,
      goalSessions: d.goalSessions,
      preferredMinutes: d.preferredMinutes,
      goalMinutes: Math.max(150, d.goalSessions * d.preferredMinutes),
    });
    navigate('', { replace: true });
  }

  draw();
}
