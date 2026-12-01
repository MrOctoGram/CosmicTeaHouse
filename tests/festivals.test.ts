import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { deserialize, embark, newGame, serialize, tick, unlockedIngredients, applyOffline, GameEvent } from '../src/game/engine';
import {
  FESTIVALS, VISIT_GAP_MS, WEEK_GOALS, activeFestival, buyFestItem, catchDrift, daysUntil, festEnv, festItemShown, festSpecial, festYear,
  finishVisit, holidayToday, visitReady, weekEvent, weekNumber, festDef, addTokens, toggleFestYearRound,
} from '../src/game/festivals';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h, 0, 0);
let clock = at(2026, 12, 1).getTime();
const rng = () => 0.5;

beforeEach(() => { festEnv.off = false; festEnv.force = null; festEnv.now = () => clock; });
afterEach(() => { festEnv.off = true; festEnv.now = () => Date.now(); });

describe('v1.20 Feste nach Kalender', () => {
  it('Festfenster inklusive Jahreswechsel', () => {
    expect(activeFestival(at(2026, 12, 1))?.id).toBe('winter');
    expect(activeFestival(at(2027, 1, 6))?.id).toBe('winter');
    expect(activeFestival(at(2027, 1, 7))).toBeNull();
    expect(activeFestival(at(2027, 3, 21))?.id).toBe('blossom');
    expect(activeFestival(at(2027, 4, 22))).toBeNull();
    expect(activeFestival(at(2027, 8, 12))?.id).toBe('meteor');
    expect(activeFestival(at(2027, 9, 8))?.id).toBe('lantern');
    expect(activeFestival(at(2027, 10, 8))?.id).toBe('lantern');
    expect(activeFestival(at(2027, 6, 1))).toBeNull();
    expect(festYear(festDef('winter'), at(2027, 1, 3))).toBe(2026);
  });
  it('das Laternenfest umfasst die echte Mondfest-Vollmondnacht der nächsten Jahre', () => {
    for (let y = 2026; y <= 2035; y++) {
      const hit = Array.from({ length: 40 }, (_, i) => new Date(y, 8, 1 + i)).filter((d) => festSpecial(festDef('lantern'), d));
      expect(hit.length, String(y)).toBe(1);
      expect(activeFestival(hit[0])?.id, String(y)).toBe('lantern');
    }
  });
  it('Countdown bis zum nächsten Fest', () => {
    expect(daysUntil(festDef('winter'), at(2026, 12, 3))).toBe(0);
    expect(daysUntil(festDef('blossom'), at(2027, 3, 1))).toBe(20);
    expect(daysUntil(festDef('winter'), at(2027, 1, 7))).toBe(328);
  });
  it('Schalter aus: kein Fest, keine Woche', () => {
    festEnv.off = true;
    expect(activeFestival(at(2026, 12, 1))).toBeNull();
    expect(weekEvent(newGame(), at(2027, 6, 1))).toBeNull();
  });
  it('Feiertage: Neujahr, Tag des Tees, Ladengeburtstag erst ab dem zweiten Jahr', () => {
    const s = newGame(at(2026, 6, 2).getTime());
    expect(holidayToday(s, at(2027, 1, 1))).toBe('newyear');
    expect(holidayToday(s, at(2027, 5, 21))).toBe('teaday');
    expect(holidayToday(s, at(2026, 6, 2))).toBeNull();
    expect(holidayToday(s, at(2027, 6, 2))).toBe('birthday');
  });
});

describe('v1.20 Wochenereignisse', () => {
  it('jede Woche ein Ereignis, Montag bis Sonntag gleich, nächste Woche ein anderes', () => {
    const s = newGame();
    expect(weekNumber(at(2027, 6, 7))).toBe(weekNumber(at(2027, 6, 13)));
    expect(weekNumber(at(2027, 6, 14))).toBe(weekNumber(at(2027, 6, 13)) + 1);
    // Ganz am Anfang ist nur Kometen- und Kannenwoche möglich.
    const ids = new Set(Array.from({ length: 8 }, (_, i) => weekEvent(s, at(2027, 6, 7 + i * 7))));
    expect([...ids].every((x) => x === 'comet' || x === 'teapot')).toBe(true);
    expect(weekEvent(s, at(2026, 12, 10))).toBeNull(); // Wintermarkt
  });
  it('Wochenziel zählt nur Neues und belohnt einmal', () => {
    clock = at(2027, 6, 7).getTime();
    const s = newGame(clock);
    const w = weekEvent(s)!;
    tick(s, 1, rng);
    expect(s.fest.week?.id).toBe(w);
    if (w === 'teapot') s.clicks += WEEK_GOALS.teapot; else s.starsCaught += WEEK_GOALS.comet;
    const ev: GameEvent[] = tick(s, 1, rng);
    expect(ev.some((e) => e.type === 'fest' && e.kind === 'weekDone')).toBe(true);
    expect(s.fest.stamps).toContain(w);
    const ev2 = tick(s, 1, rng);
    expect(ev2.some((e) => e.type === 'fest' && e.kind === 'weekDone')).toBe(false);
  });
});

describe('v1.20 Festablauf', () => {
  it('Festbeginn wird einmal gemeldet, Festzutat steht im Brühtisch', () => {
    clock = at(2026, 12, 2).getTime();
    const s = newGame(clock);
    const ev = tick(s, 1, rng);
    expect(ev.filter((e) => e.type === 'fest' && e.kind === 'start')).toHaveLength(1);
    expect(tick(s, 1, rng).some((e) => e.type === 'fest' && e.kind === 'start')).toBe(false);
    expect(unlockedIngredients(s)).toContain('kluntje');
    clock = at(2027, 2, 1).getTime();
    expect(unlockedIngredients(s)).not.toContain('kluntje');
  });
  it('Fundstücke erscheinen nur sichtbar und geben Festwährung', () => {
    clock = at(2026, 12, 2).getTime();
    const s = newGame(clock);
    tick(s, 400, rng, false);
    expect(s.fest.drift).toBeNull();
    tick(s, 1, rng, true);
    expect(s.fest.drift).not.toBeNull();
    expect(catchDrift(s)).toBe(1);
    expect(s.fest.tokens.winter).toBe(1);
  });
  it('Festtee auf der Karte bringt nebenbei Festwährung', () => {
    clock = at(2026, 12, 2).getTime();
    const s = newGame(clock);
    s.menu = [FESTIVALS[0].recipe];
    tick(s, 960, rng, true);
    expect(s.fest.earned.winter ?? 0).toBeGreaterThanOrEqual(4);
  });
  it('Festbude: kaufen nur im Fest, Stücke bleiben und lassen sich ganzjährig aufstellen', () => {
    clock = at(2026, 12, 2).getTime();
    const s = newGame(clock);
    expect(buyFestItem(s, 'winter:lights')).toBe(false);
    addTokens(s, 'winter', 12);
    expect(buyFestItem(s, 'winter:lights')).toBe(true);
    expect(s.fest.tokens.winter).toBe(2);
    expect(buyFestItem(s, 'winter:cozy')).toBe(false); // Geschenk, nicht käuflich
    expect(festItemShown(s, 'winter:lights')).toBe(true);
    clock = at(2027, 3, 1).getTime();
    expect(festItemShown(s, 'winter:lights')).toBe(false);
    toggleFestYearRound(s, 'winter:lights');
    expect(festItemShown(s, 'winter:lights')).toBe(true);
    addTokens(s, 'winter', 100);
    expect(buyFestItem(s, 'winter:tree')).toBe(false); // nach dem Fest kein Kauf
  });
  it('Festgast: drei Besuche, mit Festwährung und 12 Stunden Abstand, Geschenk am Ende', () => {
    clock = at(2026, 12, 2).getTime();
    const s = newGame(clock);
    expect(visitReady(s)).toBe(true);
    expect(finishVisit(s, 0)).toBeNull();
    expect(visitReady(s)).toBe(false);
    addTokens(s, 'winter', 30);
    expect(visitReady(s)).toBe(false);
    clock += VISIT_GAP_MS;
    expect(visitReady(s)).toBe(true);
    finishVisit(s, 1);
    addTokens(s, 'winter', 40);
    clock += VISIT_GAP_MS;
    expect(finishVisit(s, 0)).toBe('winter:cozy');
    expect(s.fest.items).toContain('winter:cozy');
    expect(visitReady(s)).toBe(false);
  });
  it('bleibt über Sternenreise und Speichern erhalten', () => {
    clock = at(2026, 12, 2).getTime();
    const s = newGame(clock);
    addTokens(s, 'winter', 50);
    buyFestItem(s, 'winter:lights');
    s.totalEarned = 2e9; s.journey.lifetimeEarned = 0;
    const n = embark(s, 'frost')!;
    expect(n.fest.items).toContain('winter:lights');
    expect(n.fest.tokens.winter).toBe(40);
    const back = deserialize(serialize(n));
    expect(back.fest.items).toContain('winter:lights');
    const old = JSON.parse(serialize(newGame())); delete old.fest;
    expect(deserialize(JSON.stringify(old)).fest.items).toEqual([]);
  });
  it('Abwesenheit gibt ein paar Festmünzen, gedeckelt', () => {
    clock = at(2026, 12, 2).getTime();
    const s = newGame(clock);
    s.lastSaved = clock - 10 * 3600_000;
    applyOffline(s, clock);
    expect(s.fest.earned.winter).toBe(6);
  });
});
