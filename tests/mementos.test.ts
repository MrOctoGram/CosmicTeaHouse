import { describe, expect, it } from 'vitest';
import { newGame, deserialize, serialize, tick, embark, JOURNEY_UNLOCK, checkAchievements } from '../src/game/engine';
import { GIFT_COUNT, MEMENTOS, PHOTO_COUNT, SHELF_MAX, hasMemento, newMementos, toggleShelf } from '../src/game/mementos';

describe('v1.18 Erinnerungen', () => {
  it('Geschenke kommen mit den Kapiteln, Fotos mit besonderen Momenten', () => {
    const s = newGame(0);
    newMementos(s);
    // v1.36: Das erste Foto kommt erst mit der ersten Münze, damit der Start ruhig bleibt.
    expect(hasMemento(s, 'photo:arrive_crew')).toBe(false);
    s.totalEarned = 1;
    newMementos(s);
    expect(hasMemento(s, 'photo:arrive_crew')).toBe(true);
    expect(hasMemento(s, 'gift:crew:0')).toBe(false);
    s.readChapters.crew = 2;
    const got = newMementos(s);
    expect(got).toEqual(['gift:crew:0', 'gift:crew:1']);
    s.criticStars = 1;
    expect(newMementos(s)).toEqual(['photo:critic']);
    expect(newMementos(s)).toEqual([]);
    expect(GIFT_COUNT).toBe(30);
    expect(PHOTO_COUNT).toBe(19); // v1.20: Gruppenfoto, Hochzeit, Stammtisch, dazu vier Sektorgäste
    expect(new Set(MEMENTOS.map((m) => m.id)).size).toBe(MEMENTOS.length);
  });

  it('neue Stücke melden sich als Ereignis und wandern bis drei von selbst auf die Leiste', () => {
    const s = newGame(0);
    s.totalEarned = 1;
    const ev = tick(s, 1, () => 0.5);
    expect(ev.some((e) => e.type === 'memento' && e.id === 'photo:arrive_crew')).toBe(true);
    s.readChapters.crew = 3;
    tick(s, 1, () => 0.5);
    expect(s.album.shelf).toEqual(['photo:arrive_crew', 'gift:crew:0', 'gift:crew:1']);
  });

  it('Leiste: höchstens sechs, nur Erhaltenes, Abnehmen geht immer', () => {
    const s = newGame(0);
    s.readChapters.crew = 3; s.readChapters.glorbs = 3;
    newMementos(s);
    expect(toggleShelf(s, 'gift:squids:0')).toBe(false);
    expect(s.album.shelf).toEqual(['gift:crew:0', 'gift:crew:1', 'gift:crew:2']);
    for (const id of ['gift:glorbs:0', 'gift:glorbs:1', 'gift:glorbs:2']) expect(toggleShelf(s, id)).toBe(true);
    expect(s.album.shelf!.length).toBe(SHELF_MAX);
    expect(toggleShelf(s, 'photo:arrive_crew')).toBe(false);
    expect(toggleShelf(s, 'gift:crew:0')).toBe(true);
    expect(s.album.shelf).not.toContain('gift:crew:0');
  });

  it('bleibt über Speichern und Reisen, alte Spielstände bekommen alles still dazu', () => {
    const s = newGame(0);
    s.readChapters.crew = 1;
    newMementos(s);
    const back = deserialize(serialize(s));
    expect(back.album.seen).toEqual(s.album.seen);
    s.totalEarned = JOURNEY_UNLOCK;
    const n = embark(s, 'nebula')!;
    expect(n.album.shelf).toEqual(s.album.shelf);
    const old = JSON.parse(serialize(newGame(0)));
    old.readChapters.crew = 3;
    old.album = { gear: [] };
    const m = deserialize(JSON.stringify(old));
    expect(m.album.seen).toContain('gift:crew:2');
    expect(m.album.shelf!.length).toBe(3);
    expect(newMementos(m)).toEqual([]);
  });

  it('Sammel-Erfolge', () => {
    const s = newGame(0);
    for (const k of Object.keys(s.readChapters) as (keyof typeof s.readChapters)[]) s.readChapters[k] = 3;
    newMementos(s);
    checkAchievements(s);
    expect(s.achievements).toContain('gifts6');
    expect(s.achievements).toContain('giftsAll');
  });
});
