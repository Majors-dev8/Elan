// Démarrage de l'appli et navigation.
import { h, clear, ICONS } from './ui/dom.js';
import * as store from './state/store.js';

const routes = {
  '': () => import('./views/home.js'),
  'composer': () => import('./views/composer.js'),
  'apercu': () => import('./views/preview.js'),
  'seance': () => import('./views/player.js'),
  'bilan': () => import('./views/summary.js'),
  'progres': () => import('./views/progress.js'),
  'exercices': () => import('./views/library.js'),
  'exercice': () => import('./views/exercise.js'),
  'profil': () => import('./views/profile.js'),
  'methode': () => import('./views/method.js'),
  'bilan-forme': () => import('./views/fitness-test.js'),
  'bienvenue': () => import('./views/onboarding.js'),
};

const TABS = [
  { href: '#/', key: '', label: 'Accueil', icon: 'home' },
  { href: '#/progres', key: 'progres', label: 'Progrès', icon: 'chart' },
  { href: '#/composer', key: 'composer', label: 'Séance', icon: 'play', start: true },
  { href: '#/exercices', key: 'exercices', label: 'Exercices', icon: 'list' },
  { href: '#/profil', key: 'profil', label: 'Profil', icon: 'user' },
];
const NO_TABS = new Set(['seance', 'bienvenue', 'apercu', 'bilan', 'bilan-forme']);

const app = document.getElementById('app');
const tabbar = document.getElementById('tabbar');
let cleanup = null;
let token = 0;

function renderTabs(key) {
  clear(tabbar);
  for (const t of TABS) {
    const a = h('a', { href: t.href, class: t.start ? 'start' : '', 'aria-current': t.key === key ? 'page' : null });
    const ic = h('span', { html: ICONS[t.icon] });
    if (t.start) a.append(h('span', { class: 'disc' }, ic.firstElementChild));
    else a.append(ic.firstElementChild);
    a.append(h('span', {}, t.label));
    tabbar.append(a);
  }
}

export function navigate(path, { replace = false } = {}) {
  const url = '#/' + path.replace(/^#?\/?/, '');
  if (replace) history.replaceState(null, '', url); else history.pushState(null, '', url);
  route();
}

async function route() {
  const my = ++token;
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  let key = parts[0] || '';
  const params = parts.slice(1).map(decodeURIComponent);
  if (!store.profile() && key !== 'bienvenue') { navigate('bienvenue', { replace: true }); return; }
  if (!routes[key]) key = '';
  const mod = await routes[key]();
  if (my !== token) return;
  if (cleanup) { try { cleanup(); } catch (e) { console.warn(e); } cleanup = null; }
  clear(app);
  tabbar.hidden = NO_TABS.has(key);
  if (!tabbar.hidden) renderTabs(key);
  window.scrollTo(0, 0);
  cleanup = (await mod.render(app, params)) || null;
}

window.addEventListener('popstate', route);
window.addEventListener('hashchange', route);
route();

// Hors ligne + mises à jour. En local, le service worker n'est actif qu'avec ?sw
// (sinon le cache masquerait les modifications pendant le développement).
const SW_ON = 'serviceWorker' in navigator && location.protocol !== 'file:'
  && (!/localhost|127\.0\.0\.1/.test(location.hostname) || new URLSearchParams(location.search).has('sw'));
if (SW_ON) {
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    // une nouvelle version est installée : on l'active seulement hors séance,
    // pour ne jamais recharger l'appli pendant un exercice
    const apply = () => {
      if (reg.waiting && navigator.serviceWorker.controller && !location.hash.startsWith('#/seance')) reg.waiting.postMessage('skip');
    };
    apply();
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed') apply(); });
    });
    window.addEventListener('hashchange', apply);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch((e) => console.warn('Service worker', e));
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || location.hash.startsWith('#/seance')) return;
    reloading = true;
    location.reload();
  });
}
