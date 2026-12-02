// Zustand der Oberfläche (offene Fenster, Hinweise). Unabhängig vom Spielstand.
import { debugEnabled, game, notify } from '../store';
import type { SpeciesId } from '../game/data';
import type { FishId } from '../game/engine';

export type ModalState =
  | { kind: 'none' }
  | { kind: 'brewing'; slot?: number; serve?: ServeTarget }
  | { kind: 'book'; page?: 'sigs' | 'masters' | 'pairs' }
  | { kind: 'stats' }
  | { kind: 'settings' }
  | { kind: 'story'; species: SpeciesId; chapter: number }
  | { kind: 'welcome'; seconds: number; coins: number; away?: number; capped?: boolean }
  | { kind: 'goal' }
  | { kind: 'finale' }
  | { kind: 'festPrep' }
  | { kind: 'festival'; replay?: boolean }
  | { kind: 'steep' }
  | { kind: 'kruemel'; chapter: number }
  | { kind: 'arrival'; species: SpeciesId }
  | { kind: 'trio' }
  | { kind: 'garden' }
  | { kind: 'decorate'; sig: string }
  | { kind: 'teapot' }
  | { kind: 'shop'; tab?: 'inside' | 'outside' | 'music' }
  | { kind: 'outside' }
  | { kind: 'cups' }
  | { kind: 'changelog' }
  | { kind: 'achievements' }
  | { kind: 'greenDecor' }
  | { kind: 'kitchenDecor' }
  | { kind: 'pantry' }
  | { kind: 'fishdex'; id?: FishId }
  | { kind: 'dex'; book?: import('../game/dex').BookId; id?: string }
  | { kind: 'planter' }
  | { kind: 'postcard'; species: SpeciesId }
  | { kind: 'keys' }
  | { kind: 'cellar' }
  | { kind: 'expedition'; planet?: import('../game/expeditions').PlanetId }
  | { kind: 'tripcard'; planet: import('../game/expeditions').PlanetId; card: number; result?: import('../game/expeditions').TripResult }
  | { kind: 'atlas' }
  | { kind: 'weeds' }
  | { kind: 'inventory' }
  | { kind: 'journey'; tab?: 'go' | 'book' | 'map' | 'far' }
  | { kind: 'activities' }
  | { kind: 'fishing' }
  | { kind: 'bakery' }
  | { kind: 'pirates' }
  | { kind: 'orders' }
  | { kind: 'campaign'; chapter: number }
  | { kind: 'quest'; species: SpeciesId }
  | { kind: 'chat'; species: SpeciesId }
  | { kind: 'bond'; pair?: import('../game/bonds').PairId; love?: boolean; step: number; replay?: boolean }
  | { kind: 'birthday'; species: SpeciesId }
  | { kind: 'storybook' }
  | { kind: 'cloud'; link?: string }
  | { kind: 'tasks' }
  | { kind: 'talents'; tree?: import('../game/talents').TalentTree }
  | { kind: 'contest'; round?: number; view?: 'poster' | 'prep' }
  | { kind: 'album'; tab?: 'guests' | 'cookies' | 'plants' | 'fish' | 'memories' | 'ach' }
  | { kind: 'fest' }
  | { kind: 'festVisit' }
  | { kind: 'festHoliday'; id: import('../game/festivals').HolidayId };

export interface Toast {
  id: number;
  text: string;
  tone?: 'good' | 'info' | 'alert' | 'ach';
  key?: string;
}

/** v1.13: Wunsch, der direkt vom Brühtisch aus serviert wird. */
export type ServeTarget = { kind: 'order'; id: number } | { kind: 'critic' };

/** v1.13: Monsieur Infusé geht gerade (glücklich oder enttäuscht); die Szene zeigt ihn kurz beim Hinausgehen. */
export const criticExit = { mood: null as null | 'happy' | 'sad', until: 0 };
export function criticLeaves(mood: 'happy' | 'sad'): void {
  criticExit.mood = mood;
  criticExit.until = Date.now() + 2600;
}

export const ui = {
  modal: { kind: 'none' } as ModalState,
  queue: [] as ModalState[],
  toasts: [] as Toast[],
  tab: 'shop' as 'shop' | 'buildings' | 'upgrades' | 'menu',
  /** Welcher Ort in der Szene gezeigt wird: Teeladen oder Gewächshaus. */
  place: 'shop' as 'shop' | 'greenhouse' | 'kitchen' | 'harbor',
};

let toastId = 1;

/** Fenster mit Reitern: Ein zweiter Aufruf springt im offenen Fenster zum gewünschten Reiter, statt sich anzustellen. */
const TABBED: ModalState['kind'][] = ['album', 'dex', 'journey', 'shop', 'talents'];

export function openModal(m: ModalState): void {
  if (ui.modal.kind === 'none') ui.modal = m;
  else if (ui.modal.kind === m.kind && TABBED.includes(m.kind)) ui.modal = m;
  else ui.queue.push(m);
  notify();
}

export function closeModal(): void {
  ui.modal = ui.queue.shift() ?? { kind: 'none' };
  notify();
}

/** `key`: ein älterer Hinweis mit gleichem Schlüssel wird ersetzt statt gestapelt. */
export function toast(text: string, tone: Toast['tone'] = 'info', key?: string): void {
  // Ruhiger Start: Bis die erste Münze verdient ist, keine Erfolgs-Hinweise über der Kanne.
  if ((tone === 'good' || tone === 'ach') && game.totalEarned <= 0) return;
  const id = toastId++;
  const rest = key ? ui.toasts.filter((t) => t.key !== key) : ui.toasts;
  ui.toasts = [...rest.slice(-3), { id, text, tone, key }];
  notify();
  setTimeout(() => {
    ui.toasts = ui.toasts.filter((t) => t.id !== id);
    notify();
  }, 4500);
}

// Debug (?debug): Fenster und Orte von außen öffnen, z. B. für den automatischen Kontrast-Check.
if (debugEnabled && typeof window !== 'undefined') Object.assign(window, { __ui: ui, __notify: notify });
