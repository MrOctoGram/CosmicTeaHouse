// v1.23 Verlauf der Produktion für die Statistik: alle 5 Minuten ein Messpunkt, die letzten 7 Tage.
// Nur auf diesem Gerät gespeichert (reine Anzeige, kein Spielfortschritt).
const KEY = 'orbit-oolong-history-v1';
export const HISTORY_STEP = 5 * 60 * 1000;
export const HISTORY_MAX = 7 * 24 * 12;
export interface Sample { t: number; v: number }

export function loadHistory(): Sample[] {
  try { const raw = localStorage.getItem(KEY); const a = raw ? JSON.parse(raw) : []; return Array.isArray(a) ? a : []; } catch { return []; }
}

export function recordSample(v: number, now = Date.now(), list = loadHistory()): Sample[] {
  const lastT = list.length ? list[list.length - 1].t : 0;
  if (list.length && now - lastT < HISTORY_STEP * 0.9) return list;
  const next = [...list, { t: now, v }].slice(-HISTORY_MAX);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* voll oder gesperrt: dann eben ohne Verlauf */ }
  return next;
}

/** Punkte für eine kleine Kurve (logarithmisch, damit frühe und späte Werte sichtbar bleiben). */
export function sparkPath(list: Sample[], w: number, h: number): string {
  if (list.length < 2) return '';
  const ys = list.map((s) => Math.log10(Math.max(1, s.v)));
  const min = Math.min(...ys), max = Math.max(...ys);
  const span = max - min || 1;
  const t0 = list[0].t, t1 = list[list.length - 1].t, dt = t1 - t0 || 1;
  return list.map((s, i) => `${i ? 'L' : 'M'}${((s.t - t0) / dt * w).toFixed(1)} ${(h - (ys[i] - min) / span * h).toFixed(1)}`).join(' ');
}
