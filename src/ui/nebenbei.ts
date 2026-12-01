// v1.12 „Nebenbei“: Das Spiel soll stundenlang offen bleiben können, ohne Akku und Lüfter zu fordern.
// Ruhemodus: Schaut niemand hin (Fenster ohne Fokus oder länger keine Eingabe), halten die
// Animationen an und die Oberfläche zeichnet nur noch einmal pro Sekunde neu. Das Spiel selbst läuft weiter.
import type { GameEvent } from '../game/engine';
import { dict } from '../i18n';
import { notify, restState, settings } from '../store';
import type { ActId } from './Activities';

/** Ohne Eingabe so lange, bis der Laden döst. */
export const REST_AFTER_MS = 90_000;
/** Mindestabstand zwischen zwei Hinweisen des Browsers. */
export const NOTIFY_GAP_MS = 10 * 60_000;

let lastInput = Date.now();
let started = false;
let lastNotified = 0;

/** Soll der Laden gerade dösen? (rein, damit testbar) */
export function shouldRest(o: { enabled: boolean; focused: boolean; hidden: boolean; idleMs: number; busy: boolean }): boolean {
  if (!o.enabled || o.busy) return false;
  return o.hidden || !o.focused || o.idleMs >= REST_AFTER_MS;
}

function setRest(on: boolean): void {
  if (restState.on === on) return;
  restState.on = on;
  document.documentElement.classList.toggle('resting', on);
  notify();
}

/** Minispiele brauchen volle Bildrate, auch wenn man kurz nichts drückt (z. B. beim Warten auf den Biss). */
let busyCheck: () => boolean = () => false;

function check(): void {
  setRest(shouldRest({
    enabled: settings.saver !== false,
    focused: document.hasFocus(),
    hidden: document.hidden,
    idleMs: Date.now() - lastInput,
    busy: busyCheck(),
  }));
}

export function startNebenbei(isBusy: () => boolean): void {
  busyCheck = isBusy;
  if (started || typeof window === 'undefined') return;
  started = true;
  const wake = () => { lastInput = Date.now(); if (restState.on) check(); };
  for (const ev of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'] as const) window.addEventListener(ev, wake, { passive: true });
  window.addEventListener('focus', () => { lastInput = Date.now(); check(); });
  window.addEventListener('blur', check);
  document.addEventListener('visibilitychange', check);
  window.setInterval(check, 3000);
  check();
}

/** Neu prüfen, z. B. nachdem die Einstellung geändert wurde. */
export function recheckRest(): void { if (started) check(); }

const READY_EVENTS: Partial<Record<GameEvent['type'], ActId>> = {
  cupsReady: 'cups', gardenReady: 'garden', weedsReady: 'weeds', fishReady: 'fishing', bakeReady: 'bakery', piratesReady: 'pirates',
};

/** Leiser Browser-Hinweis, wenn ein Minispiel bereit ist und man gerade woanders ist (nur nach Zustimmung). */
export function maybeNotifyReady(e: GameEvent, now = Date.now()): boolean {
  const act = READY_EVENTS[e.type];
  if (!act || !settings.notifyReady) return false;
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  if (!document.hidden && document.hasFocus()) return false;
  if (now - lastNotified < NOTIFY_GAP_MS) return false;
  lastNotified = now;
  const L = dict(settings.lang);
  try {
    const n = new Notification(L.meta.title, {
      body: L.nebenbei.notifyBody.replace('{name}', L.v1.activities.names[act]),
      tag: 'orbit-oolong-ready', silent: true, icon: 'icons/icon-192.png',
    });
    n.onclick = () => { window.focus(); n.close(); };
  } catch { /* z. B. auf Android nur über den Service Worker möglich: dann eben kein Hinweis */ }
  return true;
}

/** Fragt nach der Erlaubnis für Hinweise; gibt zurück, ob sie jetzt erteilt ist. */
export async function askNotifyPermission(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try { return (await Notification.requestPermission()) === 'granted'; } catch { return false; }
}
