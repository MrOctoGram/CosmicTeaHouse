// v1.17 Teekeller: Tee reift in echter Zeit (auch wenn das Spiel zu ist) und wird wertvoller.
// Nichts verdirbt: Ein Tee bleibt auf seiner höchsten Stufe liegen, bis man ihn verkostet.
// Achtung: engine.ts importiert diese Datei; Werte aus engine.ts nur innerhalb von Funktionen benutzen.
import type { GameState } from './engine';
import { steadyTps } from './engine';
import { SIGNATURES } from './data';
import type { FarItem } from './expeditions';

/** v1.20: `far` = mit einer Fernzutat veredelt (ab `farAt` reift der Tee doppelt so schnell). */
export interface CellarSlot { sig: string; at: number; seen: number; far?: FarItem; farAt?: number }
export interface CellarState {
  slots: (CellarSlot | null)[];
  /** Wie viele Tees schon verkostet wurden. */
  opened: number;
  /** Kellerbuch: höchste je verkostete Stufe je Tee. */
  best: Record<string, number>;
}

export const newCellar = (): CellarState => ({ slots: [null, null], opened: 0, best: {} });

const H = 3_600_000;
/** Reifestufen: ab wie vielen Stunden, und wie viele Sekunden Produktion das Verkosten bringt. */
export const CELLAR_STAGES = [
  { hours: 0, reward: 0 },
  { hours: 1, reward: 600 },
  { hours: 4, reward: 2_700 },
  { hours: 12, reward: 9_000 },
  { hours: 24, reward: 21_600 },
] as const;
export const CELLAR_MAX_STAGE = CELLAR_STAGES.length - 1;
/** Dauerhafter Bonus je Tee, der einmal legendär verkostet wurde. */
export const CELLAR_LEGEND_BONUS = 0.005;
export const CELLAR_MAX_SLOTS = 5;

export const cellarUnlocked = (s: GameState) => s.kitchen.level >= 2;

export function cellarSlotCount(s: GameState): number {
  return Math.min(CELLAR_MAX_SLOTS, 2 + (s.kitchen.level >= 3 ? 1 : 0) + (s.kitchen.level >= 5 ? 1 : 0) + (s.cellar.opened >= 10 ? 1 : 0));
}

/** Plätze an die aktuelle Anzahl anpassen (nie einen belegten Platz wegwerfen). */
export function syncCellar(s: GameState): void {
  const n = cellarSlotCount(s);
  while (s.cellar.slots.length < n) s.cellar.slots.push(null);
}

/** v1.20: Veredelter Tee reift doppelt so schnell und bringt beim Verkosten mehr. */
export const REFINE_SPEED = 2;
export const REFINE_REWARD = 1.25;

/** Wirksames Alter in Millisekunden (veredelt zählt die Zeit danach doppelt). */
export function cellarAge(slot: CellarSlot, now: number): number {
  const raw = Math.max(0, now - slot.at);
  if (!slot.far || slot.farAt === undefined) return raw;
  const before = Math.max(0, Math.min(raw, slot.farAt - slot.at));
  return before + (raw - before) * REFINE_SPEED;
}

export function cellarStage(slot: CellarSlot, now: number): number {
  const h = cellarAge(slot, now) / H;
  let st = 0;
  for (let i = 0; i < CELLAR_STAGES.length; i++) if (h >= CELLAR_STAGES[i].hours) st = i;
  return st;
}

/** Millisekunden bis zur nächsten Stufe (0 = schon ganz gereift). */
export function cellarNextIn(slot: CellarSlot, now: number): number {
  const st = cellarStage(slot, now);
  if (st >= CELLAR_MAX_STAGE) return 0;
  const left = CELLAR_STAGES[st + 1].hours * H - cellarAge(slot, now);
  return Math.max(0, slot.far ? left / REFINE_SPEED : left);
}

/** Anteil bis zur nächsten Stufe (0..1). */
export function cellarProgress(slot: CellarSlot, now: number): number {
  const st = cellarStage(slot, now);
  if (st >= CELLAR_MAX_STAGE) return 1;
  const a = CELLAR_STAGES[st].hours * H, b = CELLAR_STAGES[st + 1].hours * H;
  return Math.min(1, Math.max(0, (cellarAge(slot, now) - a) / (b - a)));
}

export function cellarReward(s: GameState, slot: CellarSlot, now: number): number {
  return Math.floor(steadyTps(s) * CELLAR_STAGES[cellarStage(slot, now)].reward * (slot.far ? REFINE_REWARD : 1));
}

/** Tee einlagern. Nur entdeckte Tees, ein Tee darf mehrfach liegen. */
export function storeTea(s: GameState, idx: number, sig: string, now: number): boolean {
  syncCellar(s);
  if (!cellarUnlocked(s) || idx < 0 || idx >= s.cellar.slots.length || s.cellar.slots[idx]) return false;
  if (!s.discovered.includes(sig)) return false;
  s.cellar.slots[idx] = { sig, at: now, seen: 0 };
  return true;
}

/** v1.20: Einen liegenden Tee mit einer Fernzutat veredeln (einmal je Krug). */
export function refineTea(s: GameState, idx: number, item: FarItem, now: number): boolean {
  const slot = s.cellar.slots[idx];
  if (!slot || slot.far || (s.expeditions?.stock[item] ?? 0) < 1) return false;
  if (cellarStage(slot, now) >= CELLAR_MAX_STAGE) return false;
  s.expeditions.stock[item]--;
  slot.far = item;
  slot.farAt = now;
  return true;
}

/** Verkosten: bringt Münzen je nach Stufe und trägt den Tee ins Kellerbuch ein. Gibt die Münzen zurück (oder -1). */
export function openTea(s: GameState, idx: number, now: number): number {
  const slot = s.cellar.slots[idx];
  if (!slot) return -1;
  const st = cellarStage(slot, now);
  const coins = cellarReward(s, slot, now);
  s.cellar.slots[idx] = null;
  if (st > 0) {
    s.coins += coins;
    s.totalEarned += coins;
    s.cellar.opened++;
    s.cellar.best[slot.sig] = Math.max(s.cellar.best[slot.sig] ?? 0, st);
  }
  syncCellar(s);
  return coins;
}

/** Wie viele Tees eine neue Stufe erreicht haben, seit man zuletzt in den Keller geschaut hat. */
export function cellarNews(s: GameState, now: number): number {
  return s.cellar.slots.filter((x) => x && cellarStage(x, now) > x.seen).length;
}

export function markCellarSeen(s: GameState, now: number): void {
  for (const x of s.cellar.slots) if (x) x.seen = cellarStage(x, now);
}

export function cellarLegends(s: GameState): number {
  return Object.values(s.cellar.best).filter((v) => v >= CELLAR_MAX_STAGE).length;
}

/** Kellerbuch-Bonus auf die Produktion. */
export function cellarMultiplier(s: GameState): number {
  return 1 + CELLAR_LEGEND_BONUS * cellarLegends(s);
}

export const CELLAR_BOOK_SIZE = SIGNATURES.length;

/** Zwei Duftnoten je Tee und Stufe (stabil), für kleine Verkostungsnotizen. */
export function cellarNotes(sig: string, stage: number, n: number): [number, number] {
  let h = (stage + 1) * 0x9e3779b1;
  for (let i = 0; i < sig.length; i++) h = Math.imul(h ^ sig.charCodeAt(i), 0x01000193) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  const a = h % n;
  const b = (a + 1 + ((h >>> 8) % (n - 1))) % n;
  return [a, b];
}
