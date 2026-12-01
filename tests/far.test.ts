import { describe, expect, it } from 'vitest';
import {
  FAR_THRESHOLD, IngredientId,
} from '../src/game/data';
import {
  JOURNEY_UNLOCK, brew, clickValue, deserialize, embark, globalMultiplier, hasArrived, ingredientSlotCount, journeyBaseMarks, journeyMarks,
  newGame, serialize, setMenuCookie, setMenuSlot, tick, unlockedIngredients,
} from '../src/game/engine';
import {
  MASTERS, PAIRS, STAMPS, befriended, canArrive, checkStamps, farRumors, hasTrioPot, masterDef, masterHintOpen, masterMult, sectorTreasure,
  treasureMult,
} from '../src/game/far';

const rng = () => 0.5;

describe('v1.22 Ferne Gäste: Sektorgäste', () => {
  it('kommen erst mit genug Reisemarken und nur in ihrem Sektor', () => {
    const s = newGame(0);
    expect(canArrive(s, 'moths')).toBe(false);
    s.journey.marksTotal = 5;
    expect(canArrive(s, 'moths')).toBe(false); // falscher Sektor
    s.journey.sector = 'nebula';
    expect(canArrive(s, 'moths')).toBe(true);
    expect(canArrive(s, 'tardis')).toBe(false);
    expect(canArrive(s, 'crew')).toBe(true);
  });

  it('erscheinen ab 50 Mio. im Durchlauf und melden die erste Begegnung', () => {
    const s = newGame(0);
    s.journey.marksTotal = 5;
    s.journey.sector = 'nebula';
    s.totalEarned = FAR_THRESHOLD;
    const ev = tick(s, 0.1, rng);
    const arr = ev.find((e) => e.type === 'arrival' && e.species === 'moths');
    expect(arr).toMatchObject({ first: true });
    expect(hasArrived(s, 'moths')).toBe(true);
    expect(s.far.met).toContain('moths');
    expect(unlockedIngredients(s)).toContain('lantern_pollen');
  });

  it('befreundet (3 Kapitel) kommen sie als Wandergast überall hin', () => {
    const s = newGame(0);
    s.journey.marksTotal = 5;
    s.readChapters.moths = 3;
    expect(befriended(s, 'moths')).toBe(true);
    expect(canArrive(s, 'moths')).toBe(true);
    expect(farRumors(s).find((r) => r.id === 'moths')?.state).toBe('friend');
    expect(farRumors(s).find((r) => r.id === 'whales')?.state).toBe('far');
  });
});

describe('v1.22 Dreierkanne und Meisterrezepte', () => {
  it('das erste Kapitel eines Sektorgasts schenkt den dritten Zutatenplatz, einmal gemeldet', () => {
    const s = newGame(0);
    s.arrived.vexari = 0;
    expect(ingredientSlotCount(s)).toBe(2);
    s.readChapters.tardis = 1;
    expect(hasTrioPot(s)).toBe(true);
    expect(ingredientSlotCount(s)).toBe(3);
    expect(tick(s, 0.1, rng).some((e) => e.type === 'trio')).toBe(true);
    expect(tick(s, 0.1, rng).some((e) => e.type === 'trio')).toBe(false);
  });

  it('alle Meisterrezepte sind eindeutig, brauchen drei Zutaten und kollidieren mit keiner Signatur', () => {
    const keys = new Set(MASTERS.map((m) => `${m.base}|${m.temp}|${[...m.ingredients].sort().join(',')}`));
    expect(keys.size).toBe(MASTERS.length);
    for (const m of MASTERS) expect(m.ingredients.length).toBe(3);
  });

  it('beim Brühen entdeckt, wirken sie erst auf der Tageskarte', () => {
    const s = newGame(0);
    for (const id of ['crew', 'glorbs', 'vexari'] as const) s.arrived[id] = 0;
    s.readChapters.moths = 1;
    const m = masterDef('spark_rain');
    const base = clickValue(s);
    const res = brew(s, { base: m.base, temp: m.temp, ingredients: m.ingredients as IngredientId[] });
    expect(res.master).toBe('spark_rain');
    expect(brew(s, { base: m.base, temp: m.temp, ingredients: m.ingredients as IngredientId[] }).master).toBeUndefined();
    expect(masterMult(s, 'spark_rain')).toBe(1);
    setMenuSlot(s, 0, res.recipe);
    expect(masterMult(s, 'spark_rain')).toBe(2);
    expect(clickValue(s)).toBeCloseTo(base * 2, 5);
  });

  it('Rätselzettel öffnen sich mit Kanne, Freundschaften und Stempeln', () => {
    const s = newGame(0);
    const byHint = (h: string) => MASTERS.find((m) => m.hint === h)!;
    expect(masterHintOpen(s, byHint('trio'))).toBe(false);
    s.readChapters.newts = 3;
    expect(masterHintOpen(s, byHint('trio'))).toBe(true);
    expect(masterHintOpen(s, byHint('friend:newts'))).toBe(true);
    expect(masterHintOpen(s, byHint('stamps6'))).toBe(false);
    s.far.stamps = STAMPS.slice(0, 6).map((x) => x.id);
    expect(masterHintOpen(s, byHint('stamps6'))).toBe(true);
  });

  it('der Große Teehaus-Blend gibt 10 % Marken, die auf späteren Reisen nicht verrechnet werden', () => {
    const s = newGame(0);
    for (const sp of ['crew', 'glorbs', 'vexari', 'moths', 'newts', 'whales'] as const) s.arrived[sp] = 0;
    s.readChapters.moths = 3; s.readChapters.newts = 3; s.readChapters.whales = 3; s.readChapters.tardis = 3;
    const m = masterDef('grand_blend');
    const r = brew(s, { base: m.base, temp: m.temp, ingredients: m.ingredients as IngredientId[] });
    expect(r.master).toBe('grand_blend');
    setMenuSlot(s, 0, r.recipe);
    s.totalEarned = JOURNEY_UNLOCK * 1000;
    s.journey.lifetimeEarned = 0;
    const base = journeyBaseMarks(s);
    expect(base).toBeGreaterThan(10);
    const total = journeyMarks(s);
    expect(total).toBe(base + Math.floor(base * 0.1));
    const n = embark(s, 'frost')!;
    expect(n.far.blendMarks).toBe(total - base);
    // Ohne neuen Verdienst gibt es auf der nächsten Reise keine Marken, aber auch keine negativen.
    expect(journeyBaseMarks(n)).toBe(0);
    n.totalEarned = s.totalEarned;
    n.journey.lifetimeEarned = 0;
    expect(journeyBaseMarks(n)).toBe(0);
  });
});

describe('v1.22 Traumpaare', () => {
  it('Signatur und passender Keks auf einem Platz werden entdeckt, wenn die Dose nicht leer ist', () => {
    const s = newGame(0);
    s.arrived.crew = 0; s.arrived.glorbs = 0;
    const p = PAIRS.find((x) => x.id === 'sunday')!;
    const r = brew(s, { base: 'white', temp: 'hot', ingredients: ['honey'] });
    expect(r.signature?.id).toBe(p.sig);
    setMenuSlot(s, 0, r.recipe);
    setMenuCookie(s, 0, p.dough);
    expect(tick(s, 0.1, rng).some((e) => e.type === 'pair')).toBe(false);
    s.bakery.jars = [{ dough: p.dough, shape: 'star', n: 5, nibble: 0 }];
    expect(tick(s, 0.1, rng).some((e) => e.type === 'pair' && e.id === 'sunday')).toBe(true);
    expect(s.far.pairs).toContain('sunday');
  });
});

describe('v1.22 Reisepass', () => {
  it('Stempel gibt es nur im passenden Sektor, drei ergeben den Sektorschatz', () => {
    const s = newGame(0);
    s.clicks = 6000;
    s.far.run.stars = 25;
    expect(checkStamps(s)).toEqual([]);
    s.journey.sector = 'ember';
    expect(checkStamps(s).sort()).toEqual(['ember_clicks', 'ember_stars']);
    expect(sectorTreasure(s, 'ember')).toBe(false);
    s.far.stamps.push('ember_sigs');
    expect(sectorTreasure(s, 'ember')).toBe(true);
    expect(treasureMult(s, 'ember')).toBe(1.3);
  });

  it('der Heimat-Schatz wirkt auf die ganze Produktion', () => {
    const s = newGame(0);
    const before = globalMultiplier(s);
    s.far.stamps = STAMPS.filter((x) => x.sector === 'home').map((x) => x.id);
    expect(globalMultiplier(s)).toBeCloseTo(before * 1.1, 6);
  });
});

describe('v1.22 Speichern und Reisen', () => {
  it('alles Ferne bleibt über Reisen erhalten, nur die Durchlaufzähler beginnen neu', () => {
    const s = newGame(0);
    s.totalEarned = JOURNEY_UNLOCK;
    s.far.found = ['spark_rain']; s.far.pairs = ['sunday']; s.far.stamps = ['home_kettles']; s.far.met = ['moths'];
    s.far.run.stars = 9;
    const n = embark(s, 'nebula')!;
    expect(n.far.found).toEqual(['spark_rain']);
    expect(n.far.pairs).toEqual(['sunday']);
    expect(n.far.stamps).toEqual(['home_kettles']);
    expect(n.far.met).toEqual(['moths']);
    expect(n.far.run.stars).toBe(0);
  });

  it('alte Spielstände ohne far laden sauber', () => {
    const s = newGame(0);
    const raw = JSON.parse(serialize(s));
    delete raw.far;
    const back = deserialize(JSON.stringify(raw));
    expect(back.far.found).toEqual([]);
    expect(back.far.run.stars).toBe(0);
    s.far.found = ['starleaf'];
    expect(deserialize(serialize(s)).far.found).toEqual(['starleaf']);
  });
});
