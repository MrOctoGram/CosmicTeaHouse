// v1.21 Postkarten am Tresen: Stammgäste schicken Grüße. Einmal am Tag liegt ein kleines Trinkgeld bei.
// Achtung: engine.ts darf diese Datei nicht importieren (Werte aus engine.ts nur in Funktionen benutzen).
import type { GameState } from './engine';
import { earn, tps } from './engine';
import type { SpeciesId } from './data';

/** Trinkgeld entspricht so vielen Sekunden Produktion (mindestens 25 Münzen). */
export const POSTCARD_TIP_SECONDS = 180;

export function postcardReady(s: GameState, sp: SpeciesId, day: number): boolean {
  return s.postcards[sp] !== day;
}

/** Liest die Postkarte. Gibt das Trinkgeld zurück (0, wenn heute schon gelesen). */
export function readPostcard(s: GameState, sp: SpeciesId, day: number): number {
  if (!postcardReady(s, sp, day)) return 0;
  s.postcards[sp] = day;
  const tip = Math.max(25, Math.round(tps(s) * POSTCARD_TIP_SECONDS));
  earn(s, tip);
  return tip;
}

/** Welche der drei Nachrichten: wächst mit den gelesenen Kapiteln, wechselt sonst täglich. */
export function postcardMessage(chapters: number, day: number): number {
  const max = Math.max(1, Math.min(3, chapters));
  return chapters >= 3 ? day % 3 : max - 1;
}
