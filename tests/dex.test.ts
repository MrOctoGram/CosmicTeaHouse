import { describe, expect, it } from 'vitest';
import { newGame, deserialize, serialize, tick, embark, finishBaking, JOURNEY_UNLOCK, steadyTps, teapotUnlocked, teeduftPoints } from '../src/game/engine';
import { BOOKS, bookEntries, bookProgress, bookComplete, dexMultiplier, entryState, syncDex, sketchShiny, recordEarl, allBooksComplete, dexAll } from '../src/game/dex';
import {
  PLANTS, HYBRIDS, addSeeds, harvestPot, plantSeed, potCount, potReady, syncPots, syncPlantGifts, crossOf, gardenSeeds, weedSeeds, seedCount,
} from '../src/game/herbarium';

const H = 3_600_000;

describe('v1.20 Sammelbücher', () => {
  it('hat vier Bücher mit eindeutigen Einträgen in der geplanten Größe', () => {
    expect(new Set(dexAll().map((e) => e.id)).size).toBe(dexAll().length);
    expect(bookEntries('guests').length).toBe(21); // v1.22: dazu die vier Sektorgäste
    expect(bookEntries('cookies').length).toBe(19);
    expect(bookEntries('plants').length).toBe(22);
    expect(bookEntries('fish').length).toBe(8);
  });

  it('trägt ein, vergibt Gold und Meilensteine, und alles bleibt nach einer Reise', () => {
    const s = newGame(0);
    s.cups.crew = 40; // Gunststufe 1
    const ev = syncDex(s);
    expect(ev.some((e) => e.type === 'dex' && e.id === 'guests:crew')).toBe(true);
    expect(entryState(s, bookEntries('guests')[1])).toBe('unknown');
    sketchShiny(s, 'glorbs');
    sketchShiny(s, 'glorbs');
    sketchShiny(s, 'glorbs');
    const ev2 = syncDex(s);
    expect(ev2.filter((e) => e.type === 'dex' && e.id === 'guests:shiny-glorbs').length).toBe(2); // eingetragen und Gold
    // Drei weitere Einträge: 5 von 21 = 24 %, ein sechster überschreitet 25 %.
    recordEarl(s, true);
    s.criticStars = 1;
    s.arrived.glorbs = 0;
    s.cups.glorbs = 40;
    syncDex(s);
    s.story.main = 1;
    const ev3 = syncDex(s);
    expect(ev3.some((e) => e.type === 'dexMilestone' && e.book === 'guests' && e.pct === 25)).toBe(true);
    expect(dexMultiplier(s)).toBeCloseTo(1.01);
    s.totalEarned = JOURNEY_UNLOCK * 4;
    const n = embark(s, 'nebula')!;
    expect(n.dex.got).toContain('guests:crew');
    expect(n.dex.ms).toContain('guests:25');
    expect(dexMultiplier(n)).toBeCloseTo(1.01);
  });

  it('Backstube: Meisterblech, Goldkeks, Kohlekeks und Glückskeks', () => {
    const s = newGame(0);
    finishBaking(s, 'butter', 'star', 4, 2, 0, 3);
    finishBaking(s, 'butter', 'moon', 6, 1, 1, 0);
    finishBaking(s, 'choco', 'planet', 7, 0, 0, 0);
    syncDex(s);
    expect(s.dex.got).toEqual(expect.arrayContaining(['cookies:butter-star', 'cookies:butter-moon', 'cookies:coal', 'cookies:lucky', 'cookies:gold']));
    expect(s.dex.gold).toEqual(expect.arrayContaining(['cookies:butter-moon', 'cookies:choco-planet', 'cookies:coal']));
    expect(s.dex.gold).not.toContain('cookies:butter-star');
    expect(s.dex.cookies['butter-moon'].n).toBe(1);
  });

  it('alte Spielstände bekommen ihre Einträge still, ohne Neu-Marker', () => {
    const s = newGame(0);
    s.bakery.baked = ['butter-star'];
    s.fishing.caught = { teabag: { n: 2, best: 10 } };
    const raw = JSON.parse(serialize(s));
    delete raw.dex;
    delete raw.plants;
    const t = deserialize(JSON.stringify(raw));
    expect(t.dex.got).toEqual(expect.arrayContaining(['cookies:butter-star', 'fish:teabag']));
    expect(t.dex.viewed).toEqual(expect.arrayContaining(t.dex.got));
    expect(tick(t, 1, () => 0.5).some((e) => e.type === 'dex')).toBe(false);
  });

  it('Teeduft zählt neue Einträge, aber Fische und Kekssorten nicht doppelt', () => {
    const s = newGame(0);
    const before = teeduftPoints(s);
    s.bakery.baked = ['butter-star'];
    syncDex(s);
    expect(teeduftPoints(s) - before).toBe(1); // nur über bakery.baked
    recordEarl(s, false);
    syncDex(s);
    expect(teeduftPoints(s) - before).toBe(2);
  });

  it('alle Bücher voll schaltet den Doktorhut frei', () => {
    const s = newGame(0);
    expect(teapotUnlocked(s, 'mortar')).toBe(false);
    s.dex.ms = BOOKS.map((b) => `${b}:100`);
    expect(allBooksComplete(s)).toBe(true);
    expect(teapotUnlocked(s, 'mortar')).toBe(true);
  });
});

describe('v1.20 Pflanztisch', () => {
  const ready = () => {
    const s = newGame(0);
    s.buildings.garden = 1;
    syncPlantGifts(s);
    return s;
  };

  it('Start: zwei Töpfe und zwei Minzsamen von Earl, mehr Töpfe mit dem Gewächshaus', () => {
    const s = ready();
    expect(potCount(s)).toBe(2);
    expect(seedCount(s, 'mint')).toBe(2);
    s.greenhouse.level = 6;
    syncPots(s);
    expect(s.plants.pots.length).toBe(6);
  });

  it('wächst in echter Zeit, nichts welkt, Ernte gibt Eintrag, Samen, Kräuter und Münzen', () => {
    const s = ready();
    expect(plantSeed(s, 0, 'mint', 0)).toBe(true);
    expect(potReady(s, s.plants.pots[0], 19 * 60_000)).toBe(false);
    expect(harvestPot(s, 0, 19 * 60_000)).toBeNull();
    const r = harvestPot(s, 0, 100 * H, () => 0.99)!;
    expect(r.first).toBe(true);
    expect(r.gold).toBe(false);
    expect(r.herbs).toBe(1);
    expect(r.seeds).toBe(1);
    expect(s.pantry.items.herbs).toBe(1);
    syncDex(s);
    expect(s.dex.got).toContain('plants:mint');
  });

  it('Kreuzung: passende Nachbarn, spätestens beim dritten Versuch', () => {
    const s = ready();
    s.greenhouse.level = 3;
    addSeeds(s, 'chamomile', 3, 'garden');
    addSeeds(s, 'mint', 3, 'garden');
    expect(crossOf('chamomile', 'mint')!.id).toBe('honeymint');
    let got = null;
    for (let i = 0; i < 3 && !got; i++) {
      plantSeed(s, 0, 'mint', 0);
      plantSeed(s, 1, 'chamomile', 0);
      got = harvestPot(s, 0, H, () => 0.99)!.cross;
      harvestPot(s, 1, H, () => 0.99);
    }
    expect(got).toBe('honeymint');
    expect(seedCount(s, 'honeymint')).toBe(1);
  });

  it('jede Pflanze ist erreichbar: Samenquelle oder Kreuzung aus erreichbaren Eltern', () => {
    for (const h of HYBRIDS) for (const p of h.parents!) expect(PLANTS.find((x) => x.id === p)!.src).not.toBe('cross');
    const s = ready();
    gardenSeeds(s, 80, () => 0.99);
    weedSeeds(s, 20, () => 0.1);
    expect(seedCount(s, 'chamomile') + seedCount(s, 'mint')).toBeGreaterThan(2);
    expect(seedCount(s, 'clover')).toBe(1);
    expect(seedCount(s, 'dandelion')).toBe(1);
    s.story.main = 3;
    s.journey.visited = ['frost'];
    s.cups.vexari = 200; s.arrived.vexari = 0;
    syncPlantGifts(s);
    expect(seedCount(s, 'teabush')).toBe(1);
    expect(seedCount(s, 'frostbell')).toBe(1);
    expect(seedCount(s, 'emberpepper')).toBe(1);
  });

  it('Spielstand mit Töpfen übersteht Speichern, Laden und eine Reise', () => {
    const s = ready();
    plantSeed(s, 0, 'mint', 1000);
    s.totalEarned = JOURNEY_UNLOCK * 4;
    expect(steadyTps(s)).toBeGreaterThanOrEqual(0);
    const t = deserialize(serialize(s));
    expect(t.plants.pots[0]?.plant).toBe('mint');
    const n = embark(t, 'home')!;
    expect(n.plants.pots[0]?.plant).toBe('mint');
    expect(bookProgress(n, 'plants').total).toBe(22);
    expect(bookComplete(n, 'plants')).toBe(false);
  });
});
