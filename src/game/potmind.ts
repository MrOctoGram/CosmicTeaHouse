// v1.20 „Kanne mit Herz“: Persönlichkeit der Kanne. Rein kosmetisch, ohne Einfluss auf die Wirtschaft.
// Hier liegt nur reine Logik (Kalender, Auswahl der Gedanken), damit sie testbar ist. Texte stehen in src/i18n/kanne.*.ts.

/** Gesichtsausdruck für kurze Reaktionen. Ersetzt für ein paar Sekunden das gewählte Gesicht. */
export type PotMood = 'wow' | 'proud' | 'nervous' | 'worried' | 'dizzy' | 'sleep' | 'wink' | 'sad' | 'love' | 'startled';

/** Saison- und Feiertags-Outfits (nach echtem Kalender). */
export type PotOutfit = 'winter' | 'xmas' | 'newyear' | 'spring' | 'summer' | 'autumn' | 'halloween';
export const POT_OUTFITS: PotOutfit[] = ['winter', 'xmas', 'newyear', 'spring', 'summer', 'autumn', 'halloween'];
/** Was der Spieler im Kleiderschrank einstellt: automatisch nach Kalender, aus oder ein festes, schon gesehenes Outfit. */
export type PotOutfitChoice = 'auto' | 'off' | PotOutfit;

export type PotSeason = 'winter' | 'spring' | 'summer' | 'autumn';

export function potSeason(d: Date): PotSeason {
  const m = d.getMonth();
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'autumn';
}

/** Besondere Tage mit eigenem Outfit. Weitere Feste (src/game/festivals.ts) können hier ergänzt werden. */
export function potHoliday(d: Date): 'xmas' | 'newyear' | 'halloween' | null {
  const m = d.getMonth() + 1;
  const day = d.getDate();
  if ((m === 12 && day === 31) || (m === 1 && day === 1)) return 'newyear';
  if (m === 12 && day <= 26) return 'xmas';
  if (m === 10 && day >= 24) return 'halloween';
  return null;
}

/** Das Outfit, das der Kalender heute vorschlägt. */
export const calendarOutfit = (d: Date): PotOutfit => potHoliday(d) ?? potSeason(d);

/** Welches Outfit die Kanne gerade trägt (null = keins). Ein festes Outfit gibt es nur, wenn es schon gesehen wurde. */
export function wornOutfit(choice: PotOutfitChoice | undefined, d: Date, seen: readonly string[]): PotOutfit | null {
  const c = choice ?? 'auto';
  if (c === 'off') return null;
  if (c === 'auto') return calendarOutfit(d);
  return seen.includes(outfitKey(c)) || c === calendarOutfit(d) ? c : calendarOutfit(d);
}

export const outfitKey = (o: PotOutfit) => `outfit-${o}`;
export const isOutfitChoice = (v: unknown): v is PotOutfitChoice => v === 'auto' || v === 'off' || POT_OUTFITS.includes(v as PotOutfit);

// ---------- Gedanken ----------

/** Wie oft die Kanne laut denkt. Mittlere Wartezeit zwischen zwei Gedanken in Sekunden. */
export type ThoughtRate = 'often' | 'some' | 'off';
export const THOUGHT_GAP: Record<Exclude<ThoughtRate, 'off'>, number> = { often: 75, some: 200 };

/** Kleine Bilder statt Worten: sprachunabhängig und besonders unaufdringlich. */
export type ThoughtIcon = 'heart' | 'note' | 'cookie' | 'star' | 'leaf' | 'cup' | 'sparkle' | 'moon' | 'sun' | 'drop' | 'flake' | 'question';

/** Lage im Laden, aus der die Gedanken gewählt werden. */
export interface ThoughtCtx {
  phase: 'morning' | 'noon' | 'afternoon' | 'evening' | 'night';
  weather: 'clear' | 'rain' | 'stars';
  sector: 'home' | 'nebula' | 'frost' | 'ember' | 'quiet';
  outfit: PotOutfit | null;
  hat: string;
  face: string;
  named: boolean;
  jarEmpty: boolean;
  gardenReady: boolean;
  critic: boolean;
  alarm: boolean;
  orders: number;
  regulars: number;
}

/** Ein Gedanke: entweder ein Bild oder ein Text aus einer Gruppe (Gruppe + Nummer, Texte in kanne.*.ts). */
export type Thought = { icon: ThoughtIcon } | { group: ThoughtGroup; i: number };

export type ThoughtGroup =
  | 'any' | 'morning' | 'noon' | 'afternoon' | 'evening' | 'night' | 'rain' | 'stars'
  | 'nebula' | 'frost' | 'ember' | 'quiet' | 'jar' | 'garden' | 'critic' | 'alarm' | 'orders' | 'empty' | 'full'
  | 'chef' | 'crown' | 'party' | 'antenna' | 'flower' | 'beanie' | 'bow' | 'sleepy' | 'cat' | 'named'
  | PotOutfit;

/** Wie viele Texte jede Gruppe hat (der i18n-Test prüft, dass DE und EN genau so viele haben). */
export const THOUGHT_COUNTS: Record<ThoughtGroup, number> = {
  any: 16, morning: 4, noon: 3, afternoon: 3, evening: 4, night: 4, rain: 4, stars: 3,
  nebula: 3, frost: 3, ember: 3, quiet: 3, jar: 2, garden: 2, critic: 2, alarm: 3, orders: 2, empty: 2, full: 2,
  chef: 2, crown: 2, party: 2, antenna: 2, flower: 2, beanie: 2, bow: 2, sleepy: 2, cat: 3, named: 3,
  winter: 3, xmas: 4, newyear: 3, spring: 3, summer: 3, autumn: 3, halloween: 3,
};

const ICONS_BY: Partial<Record<string, ThoughtIcon[]>> = {
  morning: ['sun', 'cup'], noon: ['sun', 'cookie'], afternoon: ['cookie', 'cup'], evening: ['moon', 'heart'], night: ['moon', 'star'],
  rain: ['drop', 'cup'], stars: ['star', 'sparkle'], winter: ['flake'], xmas: ['flake', 'star'], autumn: ['leaf'], spring: ['leaf', 'heart'],
};
const ICONS_ANY: ThoughtIcon[] = ['heart', 'note', 'cookie', 'star', 'cup', 'sparkle'];

/**
 * Wählt den nächsten Gedanken. Dringende Lagen (Alarm, Kritiker, leere Keksdose, Garten) kommen zuerst dran,
 * sonst eine gewichtete Mischung aus Tageszeit, Wetter, Sektor, Aussehen und Allgemeinem.
 * `recent` sind die zuletzt gezeigten Schlüssel, die nicht gleich wiederkommen sollen.
 */
export function pickThought(c: ThoughtCtx, rnd: () => number, recent: readonly string[] = []): Thought {
  const fresh = (g: ThoughtGroup): number[] => Array.from({ length: THOUGHT_COUNTS[g] }, (_, i) => i).filter((i) => !recent.includes(`${g}:${i}`));
  const text = (g: ThoughtGroup): Thought | null => {
    const ids = fresh(g);
    return ids.length ? { group: g, i: ids[Math.floor(rnd() * ids.length)] } : null;
  };
  // Dringendes, aber nicht jedes Mal: sonst wird es zur Mahnung.
  const urgent: ThoughtGroup[] = [];
  if (c.alarm) urgent.push('alarm');
  if (c.critic) urgent.push('critic');
  if (c.jarEmpty) urgent.push('jar');
  if (c.gardenReady) urgent.push('garden');
  if (c.orders > 0) urgent.push('orders');
  for (const g of urgent) {
    if (rnd() < 0.45) { const t = text(g); if (t) return t; }
  }
  // Bilder: etwa jeder dritte Gedanke.
  if (rnd() < 0.34) {
    const pool = [...ICONS_ANY, ...(ICONS_BY[c.phase] ?? []), ...(ICONS_BY[c.weather] ?? []), ...(c.outfit ? ICONS_BY[c.outfit] ?? [] : [])];
    const pick = pool.filter((ic) => !recent.includes(`icon:${ic}`));
    if (pick.length) return { icon: pick[Math.floor(rnd() * pick.length)] };
  }
  const weighted: [ThoughtGroup, number][] = [['any', 5], [c.phase, 3]];
  if (c.weather !== 'clear') weighted.push([c.weather, 3]);
  if (c.sector !== 'home') weighted.push([c.sector, 3]);
  if (c.outfit) weighted.push([c.outfit, 2.5]);
  if (c.hat in THOUGHT_COUNTS && c.hat !== 'none') weighted.push([c.hat as ThoughtGroup, 1.5]);
  if (c.face === 'sleepy' || c.face === 'cat') weighted.push([c.face, 1.5]);
  if (c.named) weighted.push(['named', 0.8]);
  if (c.regulars === 0) weighted.push(['empty', 1.5]);
  else if (c.regulars >= 5) weighted.push(['full', 1]);
  const open = weighted.filter(([g]) => fresh(g).length > 0);
  const total = open.reduce((a, [, w]) => a + w, 0);
  let r = rnd() * total;
  for (const [g, w] of open) {
    r -= w;
    if (r <= 0) return text(g)!;
  }
  return text('any') ?? { icon: 'heart' };
}

export const thoughtKey = (t: Thought) => ('icon' in t ? `icon:${t.icon}` : `${t.group}:${t.i}`);

// ---------- Reaktionen ----------

/** Anlässe, auf die die Kanne reagiert. Jeder hat eine Mimik und (manchmal) ein paar Worte. */
export type PotReaction =
  | 'star' | 'comet' | 'criticIn' | 'criticHappy' | 'criticSad' | 'achievement' | 'record' | 'alarm' | 'served'
  | 'dizzy' | 'wake' | 'welcome' | 'arrival' | 'memento' | 'stage' | 'festival';

export const REACTIONS: Record<PotReaction, { mood: PotMood; ms: number; say: number; hop?: 'hop' | 'shake' | 'wobble' | 'spin' }> = {
  star: { mood: 'wow', ms: 2200, say: 0.35, hop: 'hop' },
  comet: { mood: 'wow', ms: 2600, say: 0.8, hop: 'hop' },
  criticIn: { mood: 'nervous', ms: 4200, say: 0.8, hop: 'shake' },
  criticHappy: { mood: 'proud', ms: 3600, say: 0.9, hop: 'hop' },
  criticSad: { mood: 'sad', ms: 3000, say: 0.7 },
  achievement: { mood: 'proud', ms: 2600, say: 0.4, hop: 'hop' },
  record: { mood: 'love', ms: 3000, say: 0.7, hop: 'spin' },
  alarm: { mood: 'worried', ms: 4500, say: 0.8, hop: 'shake' },
  served: { mood: 'wink', ms: 1800, say: 0.25 },
  dizzy: { mood: 'dizzy', ms: 3200, say: 1, hop: 'wobble' },
  wake: { mood: 'startled', ms: 1500, say: 0.6, hop: 'hop' },
  welcome: { mood: 'love', ms: 3200, say: 1, hop: 'hop' },
  arrival: { mood: 'wow', ms: 2400, say: 0.6, hop: 'hop' },
  memento: { mood: 'love', ms: 2400, say: 0.5 },
  stage: { mood: 'proud', ms: 2200, say: 0.35, hop: 'hop' },
  festival: { mood: 'love', ms: 3000, say: 0.8, hop: 'spin' },
};

/** Wie viele Sätze es je Reaktion gibt (Texte in kanne.*.ts). */
export const REACTION_COUNTS: Record<PotReaction, number> = {
  star: 3, comet: 2, criticIn: 3, criticHappy: 3, criticSad: 2, achievement: 3, record: 2, alarm: 3, served: 3,
  dizzy: 3, wake: 4, welcome: 3, arrival: 2, memento: 2, stage: 2, festival: 2,
};

/** Schnelles Klicken: ab so vielen Klicks in diesem Zeitfenster wird der Kanne schwindelig. */
export const DIZZY_CLICKS = 28;
export const DIZZY_WINDOW_MS = 4000;

/** Zählt Klicks in einem gleitenden Fenster und meldet, wenn es zu schnell wird. */
export function clickRush(times: number[], now: number): { times: number[]; dizzy: boolean } {
  const kept = times.filter((t) => now - t < DIZZY_WINDOW_MS);
  kept.push(now);
  return { times: kept, dizzy: kept.length >= DIZZY_CLICKS };
}
