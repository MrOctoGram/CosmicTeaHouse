import { describe, expect, it } from 'vitest';
import { newGame, deserialize, serialize, tick, tps, lifetimeForMarks, grandGoal, GRAND_GOAL_MARKS, shopLockMet, SHOP_LOCKS } from '../src/game/engine';
import {
  INVITES, INVITE_MARKS, KRUEMEL_CHAPTERS, celebrateFest, festReady, finishKruemel, inviteDone, invitesDone, kruemelReady,
  newSteep, steepAvailable, steepMultiplier, STEEP_BONUS,
} from '../src/game/finale';
import { FEST_COUNT, GIFT_COUNT, PHOTO_COUNT, hasMemento, newMementos } from '../src/game/mementos';

/** Spielstand kurz vor dem Ziel: Reichweite `marks` Reisemarken in diesem Aufguss. */
function at(marks: number) {
  const s = newGame(0);
  s.journey.lifetimeEarned = lifetimeForMarks(marks);
  return s;
}

describe('v1.20 Das Große Fest', () => {
  it('Einladungen öffnen sich ab 1000 Reisemarken und zählen erst ab dann', () => {
    const s = at(INVITE_MARKS - 10);
    s.bakery.total = 500;
    tick(s, 1, () => 0.5);
    expect(s.grand.opened).toBe(false);
    s.journey.lifetimeEarned = lifetimeForMarks(INVITE_MARKS + 5);
    const ev = tick(s, 1, () => 0.5);
    expect(s.grand.opened).toBe(true);
    expect(ev.some((e) => e.type === 'festInvites')).toBe(true);
    // Die Crew sagt sofort zu, alte Kekse zählen nicht.
    expect(inviteDone(s, 'crew')).toBe(true);
    expect(inviteDone(s, 'glorbs')).toBe(false);
    s.bakery.total += 12;
    const ev2 = tick(s, 1, () => 0.5);
    expect(ev2.some((e) => e.type === 'inviteDone' && e.id === 'glorbs')).toBe(true);
    expect(invitesDone(s)).toBe(2);
  });

  it('das Fest wartet bei 2000 Marken, auch ohne alle Zusagen, und lässt sich nur einmal feiern', () => {
    const s = at(GRAND_GOAL_MARKS + 5);
    const ev = tick(s, 1, () => 0.5);
    expect(ev.some((e) => e.type === 'finale')).toBe(true);
    expect(festReady(s)).toBe(true);
    expect(steepAvailable(s)).toBe(false);
    expect(celebrateFest(s, 1, 1000)).toBe(true);
    expect(festReady(s)).toBe(false);
    expect(celebrateFest(s, 0)).toBe(false);
    expect(s.grand.toasts).toEqual([1]);
    expect(steepAvailable(s)).toBe(true);
  });

  it('Festgeschenke und Festfoto kommen nach dem Fest, ohne die alten Sammelzahlen zu ändern', () => {
    const s = at(GRAND_GOAL_MARKS + 5);
    tick(s, 1, () => 0.5);
    s.bakery.total += 20;
    tick(s, 1, () => 0.5);
    newMementos(s);
    expect(hasMemento(s, 'photo:festival')).toBe(false);
    celebrateFest(s, 0, 1000);
    newMementos(s);
    expect(hasMemento(s, 'photo:festival')).toBe(true);
    expect(hasMemento(s, 'fest:crew')).toBe(true);
    expect(hasMemento(s, 'fest:vexari')).toBe(false);
    expect(GIFT_COUNT).toBe(30);
    expect(PHOTO_COUNT).toBe(19); // inkl. Gruppenfoto, Hochzeit, Stammtisch und vier Sektorgäste
    expect(FEST_COUNT).toBe(INVITES.length + 1);
  });

  it('der Neue Aufguss setzt Laden und Marken zurück, behält Tagebuch, Sektoren und Kosmetik', () => {
    const s = at(GRAND_GOAL_MARKS + 5);
    tick(s, 1, () => 0.5);
    s.buildings.kettle = 40;
    s.journey.perks = ['p1' as never];
    s.journey.visited = ['home', 'nebula'];
    s.journey.marks = 300;
    s.journey.marksTotal = 2005;
    s.shop.wall = 2;
    expect(newSteep(s)).toBeNull();
    celebrateFest(s, 0);
    const before = tps(s);
    const n = newSteep(s)!;
    expect(n).not.toBeNull();
    expect(n.buildings.kettle).toBe(0);
    expect(n.journey.marks).toBe(0);
    expect(n.journey.marksTotal).toBe(0);
    expect(n.journey.lifetimeEarned).toBe(0);
    expect(n.journey.finale).toBe(false);
    expect(n.journey.perks).toEqual(['p1']);
    expect(n.journey.visited).toEqual(['home', 'nebula']);
    expect(n.shop.wall).toBe(2);
    expect(n.grand.aufguss).toBe(2);
    expect(n.grand.celebrated).toBe(1);
    expect(steepMultiplier(n)).toBe(1 + STEEP_BONUS);
    expect(festReady(n)).toBe(false);
    expect(before).toBeGreaterThan(0);
    // Das nächste Fest verlangt mehr Reichweite.
    expect(grandGoal(n)).toBeGreaterThan(GRAND_GOAL_MARKS);
    n.journey.lifetimeEarned = lifetimeForMarks(GRAND_GOAL_MARKS + 5);
    tick(n, 1, () => 0.5);
    expect(n.journey.finale).toBe(false);
    n.journey.lifetimeEarned = lifetimeForMarks(grandGoal(n) + 5);
    tick(n, 1, () => 0.5);
    expect(festReady(n)).toBe(true);
  });

  it('neue Paletten öffnen sich mit dem Aufguss, der Festwalzer mit dem Fest', () => {
    const s = newGame(0);
    expect(shopLockMet(s, SHOP_LOCKS['festwalzer'])).toBe(false);
    expect(shopLockMet(s, SHOP_LOCKS['wall-7'])).toBe(false);
    s.grand.celebrated = 1;
    s.grand.aufguss = 2;
    expect(shopLockMet(s, SHOP_LOCKS['festwalzer'])).toBe(true);
    expect(shopLockMet(s, SHOP_LOCKS['wall-7'])).toBe(true);
    expect(shopLockMet(s, SHOP_LOCKS['wall-8'])).toBe(false);
  });

  it('Krümels Lehrjahr: ein Kapitel nach dem anderen, erst im zweiten Aufguss', () => {
    const s = newGame(0);
    expect(kruemelReady(s)).toBe(false);
    s.grand.aufguss = 2;
    s.grand.celebrated = 1;
    s.grand.steepStart = s.journey.count;
    expect(kruemelReady(s)).toBe(true);
    expect(finishKruemel(s, 1, 0)).toBe(false);
    expect(finishKruemel(s, 0, 1)).toBe(true);
    expect(kruemelReady(s)).toBe(false);
    s.journey.count += 1;
    expect(finishKruemel(s, 1, 0)).toBe(true);
    expect(s.grand.kruemelChoices).toEqual([1, 0]);
    expect(KRUEMEL_CHAPTERS).toBe(6);
  });

  it('alte Spielstände bekommen ein leeres Fest, der Stand übersteht Speichern und Laden', () => {
    const s = newGame(0);
    const raw = JSON.parse(serialize(s));
    delete raw.grand;
    const old = deserialize(JSON.stringify(raw))!;
    expect(old.grand.aufguss).toBe(1);
    expect(old.grand.celebrated).toBe(0);
    s.grand.celebrated = 1;
    s.grand.aufguss = 2;
    s.grand.kruemelChoices = [1];
    const back = deserialize(serialize(s))!;
    expect(back.grand.aufguss).toBe(2);
    expect(back.grand.kruemelChoices).toEqual([1]);
  });
});
