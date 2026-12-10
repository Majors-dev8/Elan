// La méthode : les principes scientifiques utilisés par l'appli, avec leurs sources.
import { h, svgIcon } from '../ui/dom.js';

const SECTIONS = [
  {
    title: 'Combien bouger',
    body: [
      'L\'Organisation mondiale de la santé recommande 150 à 300 minutes d\'activité modérée par semaine (ou 75 à 150 minutes d\'activité intense), plus du renforcement musculaire au moins deux jours par semaine.',
      'Pour perdre du poids, l\'American College of Sports Medicine observe qu\'au-delà de 250 minutes par semaine la perte devient nettement plus marquée. Ton objectif hebdomadaire est réglable dans le profil.',
    ],
    refs: [0, 1],
  },
  {
    title: 'Pourquoi des intervalles',
    body: [
      'Alterner effort et récupération permet de travailler plus intensément qu\'en continu. Une méta-analyse de 2019 montre une réduction de la masse grasse 28,5 % plus importante avec le travail par intervalles qu\'avec un effort continu modéré.',
      'Une autre montre des résultats comparables sur la composition corporelle pour environ 40 % de temps en moins. C\'est ce qui rend des séances de 20 à 30 minutes efficaces.',
    ],
    refs: [2, 3],
  },
  {
    title: 'Pourquoi mélanger force et cardio',
    body: [
      'Le cardio est le meilleur levier pour réduire la masse grasse, mais le renforcement musculaire améliore la composition du corps et préserve les muscles quand on mange moins. Garder ses muscles, c\'est garder une dépense de base élevée.',
      'Le format Complet alterne donc un exercice de force et un exercice cardio. Les circuits alternent aussi le haut et le bas du corps : le cœur reste sollicité pendant que chaque muscle récupère.',
    ],
    refs: [4, 5],
  },
  {
    title: 'Le déroulé d\'une séance',
    body: [
      'Échauffement en quatre temps (méthode RAMP) : élever la température et le rythme cardiaque, activer les muscles clés, mobiliser les articulations, puis préparer aux mouvements plus vifs.',
      'Ensuite les circuits, puis un retour au calme avec des étirements tenus, quand les muscles sont chauds.',
    ],
    refs: [6],
  },
  {
    title: 'Une difficulté qui s\'adapte',
    body: [
      'Après chaque séance, tu notes ton effort de 1 à 10 (échelle de Borg). Effort × durée donne la « charge » de la séance, un outil validé pour suivre l\'entraînement.',
      'La zone efficace se situe entre 6 et 8. En dessous, la séance suivante est un peu plus intense (plus d\'effort, moins de récupération). Au-dessus de 8, ou si tu as écourté une séance déjà difficile, elle s\'allège.',
      'L\'appli propose aussi d\'alterner les formats et conseille une séance de mobilité le lendemain d\'une séance très dure : les progrès se font pendant la récupération.',
    ],
    refs: [7],
  },
  {
    title: 'Les calories affichées',
    body: [
      'Chaque exercice a une intensité en MET tirée du Compendium des activités physiques. Calories par minute = MET × 3,5 × poids (kg) ÷ 200. C\'est une estimation : l\'écart réel peut atteindre 20 à 30 %.',
    ],
    refs: [8, 9],
  },
  {
    title: 'Et l\'alimentation ?',
    body: [
      'Le sport seul fait perdre du poids lentement : c\'est l\'association d\'un léger déficit calorique et de l\'activité qui fonctionne le mieux, et le sport aide surtout à ne pas reprendre.',
      'Pour garder tes muscles, vise environ 1,2 à 1,6 g de protéines par kilo de poids et par jour, réparties sur les repas. Dors suffisamment : le manque de sommeil augmente l\'appétit.',
    ],
    refs: [1, 10],
  },
  {
    title: 'Sécurité',
    body: [
      'Une douleur vive ou articulaire n\'est pas normale : arrête l\'exercice et choisis la variante plus facile. En cas de maladie cardiaque, d\'hypertension, de grossesse ou de reprise après une longue pause, demande d\'abord l\'avis de ton médecin.',
    ],
    refs: [],
  },
];

const REFS = [
  'Bull FC et al. World Health Organization 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med 2020;54:1451–1462.',
  'Donnelly JE et al. ACSM Position Stand: Appropriate physical activity intervention strategies for weight loss and prevention of weight regain for adults. Med Sci Sports Exerc 2009;41(2):459–471.',
  'Viana RB et al. Is interval training the magic bullet for fat loss? A systematic review and meta-analysis comparing moderate-intensity continuous training with high-intensity interval training (HIIT). Br J Sports Med 2019;53:655–664.',
  'Wewege M et al. The effects of high-intensity interval training vs. moderate-intensity continuous training on body composition in overweight and obese adults: a systematic review and meta-analysis. Obes Rev 2017;18:635–646.',
  'Willis LH et al. Effects of aerobic and/or resistance training on body mass and fat mass in overweight or obese adults. J Appl Physiol 2012;113:1831–1837.',
  'Cava E, Yeat NC, Mittendorfer B. Preserving healthy muscle during weight loss. Adv Nutr 2017;8(3):511–519.',
  'Jeffreys I. Warm-up revisited: the RAMP method of optimizing warm-ups. Professional Strength and Conditioning 2007;6:12–18.',
  'Foster C et al. A new approach to monitoring exercise training. J Strength Cond Res 2001;15(1):109–115.',
  'Ainsworth BE et al. 2011 Compendium of Physical Activities: a second update of codes and MET values. Med Sci Sports Exerc 2011;43(8):1575–1581.',
  'Herrmann SD et al. 2024 Adult Compendium of Physical Activities. J Sport Health Sci 2024;13(1):6–12.',
  'Morton RW et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. Br J Sports Med 2018;52:376–384.',
];

export function render(root) {
  const screen = h('div', { class: 'screen' },
    h('div', { class: 'topbar' }, h('button', { class: 'icon-btn', 'aria-label': 'Retour', onclick: () => history.back() }, svgIcon('back'))),
    h('h1', {}, 'La méthode'),
    h('p', { class: 'muted', style: { fontSize: '18px', maxWidth: '40ch' } }, 'Ce que dit la recherche, et comment l\'appli s\'en sert pour construire tes séances.'),
    ...SECTIONS.map((s) => h('section', { class: 'prose' },
      h('h3', {}, s.title),
      ...s.body.map((b) => h('p', {}, b)),
      s.refs.length ? h('p', { class: 'source' }, 'Sources : ' + s.refs.map((i) => `[${i + 1}]`).join(' ')) : null)),
    h('section', { class: 'prose' }, h('h3', {}, 'Références'), h('ol', { class: 'refs' }, REFS.map((r) => h('li', {}, r)))));
  root.append(screen);
}
