// v1.3 „Lebendiger Laden“: Tagesablauf nach echter Uhrzeit, Wetter des Tages und Tagestafel.
// Alles rein kosmetisch und ohne Einfluss auf die Wirtschaft des Spiels.

export type DayPhase = 'morning' | 'noon' | 'afternoon' | 'evening' | 'night';

export function dayPhase(d: Date): DayPhase {
  const h = d.getHours();
  if (h >= 6 && h < 11) return 'morning';
  if (h >= 11 && h < 14) return 'noon';
  if (h >= 14 && h < 17) return 'afternoon';
  if (h >= 17 && h < 23) return 'evening';
  return 'night';
}

export const isSunday = (d: Date) => d.getDay() === 0;

/** Wie voll der Laden wirkt: morgens ruhig, abends voll, nachts fast leer, sonntags etwas mehr. */
export function crowdFactor(d: Date): number {
  const base: Record<DayPhase, number> = { morning: 0.7, noon: 1, afternoon: 0.85, evening: 1.25, night: 0.5 };
  return base[dayPhase(d)] + (isSunday(d) ? 0.15 : 0);
}

/** Eine Zahl pro Kalendertag, damit Tafel und Wetter einen Tag lang gleich bleiben. */
export function daySeed(d: Date): number {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function hash(n: number): number {
  let x = (n ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

/** Ungefähr jeder vierte Tag ist ein Regentag. */
export const rainyDay = (d: Date) => hash(daySeed(d)) % 100 < 26;

/** Ungefähr jeder sechste trockene Tag ist ein Meteorschauer-Tag (nicht verwechseln mit dem Sternenregen zum Fangen): Sternschnuppen ziehen an allen Fenstern vorbei. */
export const starShowerDay = (d: Date) => !rainyDay(d) && hash(daySeed(d) * 17 + 5) % 100 < 18;

export type Weather = 'clear' | 'rain' | 'stars';
export const weatherOf = (d: Date): Weather => (rainyDay(d) ? 'rain' : starShowerDay(d) ? 'stars' : 'clear');

/** Index des Tafelspruchs für heute. */
export const boardIndex = (d: Date, n: number) => (n > 0 ? hash(daySeed(d) * 7 + 3) % n : 0);

/** Tee des Tages aus den bereits entdeckten Rezepten. */
export function dailySpecial(d: Date, discovered: string[]): string | null {
  if (!discovered.length) return null;
  return discovered[hash(daySeed(d) * 13 + 1) % discovered.length];
}

/** Kleiner Zufall pro Gast und Tag (stabile Gewohnheiten). */
export const dayPick = (d: Date, salt: number, n: number) => (n > 0 ? hash(daySeed(d) * 31 + salt) % n : 0);
