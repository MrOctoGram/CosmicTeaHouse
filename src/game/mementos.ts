// v1.18 Fotoalbum der Stammgäste: Geschenke und Schnappschüsse, die man im Laden aufstellen kann.
// Rein kosmetisch: Nichts davon gibt Boni (außer den zwei Sammel-Erfolgen).
// Achtung: engine.ts importiert diese Datei; Werte aus engine.ts nur innerhalb von Funktionen benutzen.
import type { GameState } from './engine';
import { hasArrived } from './engine';
import { bookComplete } from './dex';
import { SPECIES, STORY_CHAPTERS, SpeciesId } from './data';
import type { InviteId } from './finale';
import { INVITES, inviteDone } from './finale';

export type GiftKind =
  | 'mug' | 'patch' | 'rocket' | 'globe' | 'jar' | 'plush' | 'lantern' | 'wreath' | 'scroll'
  | 'crystal' | 'vase' | 'prism' | 'geode' | 'bonsai' | 'stone' | 'shell' | 'inkwell' | 'kite'
  // v1.20: Geschenke zum Großen Fest
  | 'festFrame' | 'jellyLamp' | 'emberBell' | 'garland' | 'druse' | 'mobile' | 'wheelClock' | 'cinnamonJar' | 'goldCup'
  // v1.20 Ferne Gäste
  | 'cocoon' | 'mothlamp' | 'fogbell' | 'thawcube' | 'hotbottle' | 'alarmclock'
  | 'sparkler' | 'glassflake' | 'firework' | 'musicbox' | 'tuningfork' | 'songshell';

/** Drei Geschenke je Stammgast: nach Kapitel 1, 2 und 3 ihrer Geschichte. */
export const GIFTS: Record<SpeciesId, [GiftKind, GiftKind, GiftKind]> = {
  crew: ['mug', 'patch', 'rocket'],
  glorbs: ['jar', 'globe', 'plush'],
  vexari: ['wreath', 'scroll', 'lantern'],
  lumids: ['vase', 'prism', 'crystal'],
  pebbles: ['stone', 'bonsai', 'geode'],
  squids: ['shell', 'inkwell', 'kite'],
  moths: ['cocoon', 'mothlamp', 'fogbell'],
  tardis: ['thawcube', 'hotbottle', 'alarmclock'],
  newts: ['sparkler', 'glassflake', 'firework'],
  whales: ['musicbox', 'tuningfork', 'songshell'],
};

export type PhotoId = `arrive_${SpeciesId}` | 'critic' | 'fish' | 'cookie' | 'pirates' | 'journey' | 'garden' | 'group' | 'wedding' | 'stammtisch' | 'festival';
export const SPECIAL_PHOTOS = ['garden', 'fish', 'cookie', 'critic', 'pirates', 'journey', 'group'] as const;

export interface MementoDef { id: string; kind: 'gift' | 'photo' | 'trophy'; round?: number; species?: SpeciesId; gift?: GiftKind; photo?: PhotoId; check: (s: GameState) => boolean; fest?: InviteId | 'photo' }

/** v1.20: Was jeder eingeladene Gast zum Großen Fest mitbringt. */
export const FEST_GIFTS: Record<InviteId, GiftKind> = {
  crew: 'festFrame', glorbs: 'jellyLamp', vexari: 'emberBell', lumids: 'garland', pebbles: 'druse', squids: 'mobile', bitter: 'wheelClock', kruemel: 'cinnamonJar', critic: 'goldCup',
};

export const MEMENTOS: MementoDef[] = [
  ...SPECIES.flatMap((sp) => GIFTS[sp.id].map((g, i): MementoDef => ({
    id: `gift:${sp.id}:${i}`, kind: 'gift', species: sp.id, gift: g,
    check: (s) => s.readChapters[sp.id] >= Math.min(STORY_CHAPTERS, i + 1),
  }))),
  ...SPECIES.map((sp): MementoDef => ({ id: `photo:arrive_${sp.id}`, kind: 'photo', species: sp.id, photo: `arrive_${sp.id}`, check: (s) => hasArrived(s, sp.id) && s.totalEarned > 0 })),
  { id: 'photo:garden', kind: 'photo', photo: 'garden', check: (s) => s.garden.rounds >= 1 },
  { id: 'photo:fish', kind: 'photo', photo: 'fish', check: (s) => Object.keys(s.fishing.caught).length >= 1 },
  { id: 'photo:cookie', kind: 'photo', photo: 'cookie', check: (s) => s.bakery.rounds >= 1 },
  { id: 'photo:critic', kind: 'photo', photo: 'critic', check: (s) => s.criticStars >= 1 },
  { id: 'photo:pirates', kind: 'photo', photo: 'pirates', check: (s) => s.pirates.wins >= 1 },
  { id: 'photo:journey', kind: 'photo', photo: 'journey', check: (s) => s.journey.count >= 1 },
  // v1.20: Belohnung fürs volle Gästebuch.
  { id: 'photo:group', kind: 'photo', photo: 'group', check: (s) => !!s.dex && bookComplete(s, 'guests') },
  // v1.20: Teehochzeit von Quarz und Funkel, alle sechs Freundschaften geschlossen.
  { id: 'photo:wedding', kind: 'photo', photo: 'wedding', check: (s) => (s.bonds?.love ?? 0) >= 5 },
  { id: 'photo:stammtisch', kind: 'photo', photo: 'stammtisch', check: (s) => Object.values(s.bonds?.steps ?? {}).filter((n) => (n ?? 0) >= 3).length >= 6 },
  // v1.20: Pokale aus dem Teepokal (das Material richtet sich nach der besten Punktzahl).
  ...Array.from({ length: 8 }, (_, i): MementoDef => ({ id: `trophy:${i}`, kind: 'trophy', round: i, check: (s) => s.contest?.won?.[i] !== undefined })),
  // v1.20: Vom Großen Fest. Die Geschenke kommen zum Fest (oder danach per Post), sobald der Gast zugesagt hat.
  { id: 'photo:festival', kind: 'photo', photo: 'festival', fest: 'photo', check: (s) => (s.grand?.celebrated ?? 0) >= 1 },
  ...INVITES.map((d): MementoDef => ({
    id: `fest:${d.id}`, kind: 'gift', gift: FEST_GIFTS[d.id], fest: d.id,
    species: SPECIES.some((sp) => sp.id === d.id) ? (d.id as SpeciesId) : undefined,
    check: (s) => (s.grand?.celebrated ?? 0) >= 1 && inviteDone(s, d.id),
  })),
];

// Die Sammel-Erfolge zählen nur die Stücke der Stammgäste; die Fest-Stücke haben ihren eigenen Abschnitt.
export const GIFT_COUNT = MEMENTOS.filter((m) => m.kind === 'gift' && !m.fest).length;
export const PHOTO_COUNT = MEMENTOS.filter((m) => m.kind === 'photo' && !m.fest).length;
export const TROPHY_COUNT = MEMENTOS.filter((m) => m.kind === 'trophy').length;
export const FEST_COUNT = MEMENTOS.filter((m) => m.fest).length;
/** So viele Stücke passen auf die zwei Bilderleisten im Laden. */
export const SHELF_MAX = 6;
/** Neue Stücke wandern von selbst auf die Leiste, solange dort weniger als so viele stehen. */
const AUTO_PLACE = 3;

export const mementoDef = (id: string) => MEMENTOS.find((m) => m.id === id);

/** Bekommen = einmal freigeschaltet (bleibt, auch wenn z. B. eine Reise Zähler zurücksetzt). */
export function hasMemento(s: GameState, id: string): boolean {
  return (s.album.seen ?? []).includes(id) || !!mementoDef(id)?.check(s);
}

/** Neu freigeschaltete Stücke eintragen (und ggf. aufstellen); gibt ihre IDs zurück. */
export function newMementos(s: GameState): string[] {
  const seen = (s.album.seen ??= []);
  const shelf = (s.album.shelf ??= []);
  const got: string[] = [];
  for (const m of MEMENTOS) {
    if (seen.includes(m.id) || !m.check(s)) continue;
    seen.push(m.id);
    got.push(m.id);
    // Der erste Pokal kommt immer auf die Leiste (wenn noch Platz ist).
    if (shelf.length < AUTO_PLACE || (m.id === 'trophy:0' && shelf.length < SHELF_MAX)) shelf.push(m.id);
  }
  return got;
}

/** Ein Stück auf die Leiste stellen oder wieder abnehmen. */
export function toggleShelf(s: GameState, id: string): boolean {
  const shelf = (s.album.shelf ??= []);
  const i = shelf.indexOf(id);
  if (i >= 0) { shelf.splice(i, 1); return true; }
  if (!hasMemento(s, id) || shelf.length >= SHELF_MAX) return false;
  shelf.push(id);
  return true;
}

export const giftsOwned = (s: GameState) => MEMENTOS.filter((m) => m.kind === 'gift' && !m.fest && hasMemento(s, m.id)).length;
export const photosOwned = (s: GameState) => MEMENTOS.filter((m) => m.kind === 'photo' && !m.fest && hasMemento(s, m.id)).length;
export const festOwned = (s: GameState) => MEMENTOS.filter((m) => m.fest && hasMemento(s, m.id)).length;
export const trophiesOwned = (s: GameState) => MEMENTOS.filter((m) => m.kind === 'trophy' && hasMemento(s, m.id)).length;
