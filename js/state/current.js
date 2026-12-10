// État de navigation en mémoire (séance en préparation, résultat à enregistrer),
// doublé dans sessionStorage pour survivre à un rechargement.
const KEY = 'elan.current';
let cur = (() => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* ignoré */ } };

export const current = {
  get plan() { return cur.plan || null; },
  set plan(p) { cur.plan = p; save(); },
  get result() { return cur.result || null; },
  set result(r) { cur.result = r; save(); },
  get draft() { return cur.draft || null; },
  set draft(d) { cur.draft = d; save(); },
};
