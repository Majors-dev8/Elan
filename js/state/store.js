// Données locales (sur l'appareil uniquement) : profils, séances, mesures, bilans.
const KEY = 'elan.v1';

const DEFAULT_SETTINGS = {
  voice: true,
  music: true,
  musicVolume: 0.55,
  beeps: true,
  vibrate: true,
  coachTips: true,
};

export const PROFILE_COLORS = ['#E8335F', '#1E96C8', '#F2A81D', '#2FAF83', '#7B61FF'];

function empty() {
  return { version: 1, activeProfileId: null, profiles: {}, sessions: [], measures: [], tests: [], resume: null };
}

let state = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    return { ...empty(), ...JSON.parse(raw) };
  } catch {
    return empty();
  }
}

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Sauvegarde impossible', e); }
  listeners.forEach((fn) => fn(state));
}

export const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const getState = () => state;

// ---- Profils ----
export function profiles() { return Object.values(state.profiles).sort((a, b) => a.createdAt - b.createdAt); }
export function profile() { return state.profiles[state.activeProfileId] || null; }

export function createProfile(data) {
  const id = uid('u');
  const n = Object.keys(state.profiles).length;
  state.profiles[id] = {
    id,
    name: 'Moi',
    color: PROFILE_COLORS[n % PROFILE_COLORS.length],
    heightCm: null,
    weightKg: 70,
    birthYear: null,
    level: 1.5,
    goalMinutes: 150,
    goalSessions: 3,
    preferredMinutes: 25,
    equipment: [],
    lowImpact: false,
    createdAt: Date.now(),
    ...data,
    settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
  };
  state.activeProfileId = id;
  if (data.weightKg) addMeasure({ weightKg: data.weightKg }, id, false);
  persist();
  return state.profiles[id];
}

export function updateProfile(patch, id = state.activeProfileId) {
  const p = state.profiles[id];
  if (!p) return;
  state.profiles[id] = { ...p, ...patch, settings: { ...p.settings, ...(patch.settings || {}) } };
  persist();
}

export function switchProfile(id) {
  if (state.profiles[id]) { state.activeProfileId = id; persist(); }
}

export function deleteProfile(id) {
  delete state.profiles[id];
  state.sessions = state.sessions.filter((s) => s.profileId !== id);
  state.measures = state.measures.filter((s) => s.profileId !== id);
  state.tests = state.tests.filter((s) => s.profileId !== id);
  if (state.activeProfileId === id) state.activeProfileId = Object.keys(state.profiles)[0] || null;
  persist();
}

export const settings = () => ({ ...DEFAULT_SETTINGS, ...(profile()?.settings || {}) });
export function updateSettings(patch) { updateProfile({ settings: patch }); }

// ---- Séances ----
export function sessions(id = state.activeProfileId) {
  return state.sessions.filter((s) => s.profileId === id).sort((a, b) => new Date(b.date) - new Date(a.date));
}
export function addSession(s) {
  const rec = { id: uid('s'), profileId: state.activeProfileId, date: new Date().toISOString(), ...s };
  state.sessions.push(rec);
  persist();
  return rec;
}
export function updateSession(id, patch) {
  const i = state.sessions.findIndex((s) => s.id === id);
  if (i >= 0) { state.sessions[i] = { ...state.sessions[i], ...patch }; persist(); }
}
export function deleteSession(id) { state.sessions = state.sessions.filter((s) => s.id !== id); persist(); }
export function recentExerciseIds(n = 2) {
  return sessions().slice(0, n).flatMap((s) => s.exercises || []);
}

// ---- Mesures (poids, tour de taille) ----
export function measures(id = state.activeProfileId) {
  return state.measures.filter((m) => m.profileId === id).sort((a, b) => new Date(a.date) - new Date(b.date));
}
export function addMeasure(m, id = state.activeProfileId, save = true) {
  state.measures.push({ id: uid('m'), profileId: id, date: new Date().toISOString(), ...m });
  if (m.weightKg && state.profiles[id]) state.profiles[id].weightKg = m.weightKg;
  if (save) persist();
}
export function deleteMeasure(mid) { state.measures = state.measures.filter((m) => m.id !== mid); persist(); }

// ---- Bilans de forme ----
export function tests(id = state.activeProfileId) {
  return state.tests.filter((t) => t.profileId === id).sort((a, b) => new Date(a.date) - new Date(b.date));
}
export function addTest(t) { state.tests.push({ id: uid('t'), profileId: state.activeProfileId, date: new Date().toISOString(), ...t }); persist(); }
export function deleteTest(tid) { state.tests = state.tests.filter((t) => t.id !== tid); persist(); }

// ---- Reprise d'une séance interrompue ----
export function saveResume(r) { state.resume = r ? { ...r, profileId: state.activeProfileId, savedAt: Date.now() } : null; persist(); }
export function resume() {
  const r = state.resume;
  if (!r || r.profileId !== state.activeProfileId) return null;
  if (Date.now() - r.savedAt > 3 * 3600 * 1000) return null;
  return r;
}

// ---- Sauvegarde / restauration ----
export function exportData() {
  return JSON.stringify({ ...state, exportedAt: new Date().toISOString(), app: 'elan' }, null, 2);
}
export function importData(json) {
  const d = JSON.parse(json);
  if (!d || d.app !== 'elan' || !d.profiles) throw new Error('Ce fichier n\'est pas une sauvegarde Élan.');
  state = { ...empty(), ...d };
  delete state.exportedAt; delete state.app;
  persist();
}
export function resetAll() { state = empty(); persist(); }
