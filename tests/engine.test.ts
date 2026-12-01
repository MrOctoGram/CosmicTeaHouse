import { describe, expect, it } from 'vitest';
import {
  embark, journeyMarks, buyPerk, journeyAvailable, setJourneyKeep, upgradeKitchen, kitchenMultiplier, cupsCooldown, CUPS_COOLDOWN, finishWeeds, weedsAvailable, weedsUnlocked, toggleDecorHidden, visibleDecor, setDecorVariant, decorVariant, buyUpgrade as buyUp,
  marksForLifetime, lifetimeForMarks, nextMarkIn, journeyMultiplier, buyTreasure, treasureCost, teeduftPoints, scentMultiplier, GRAND_GOAL_MARKS,
  buildingExtraId, buildingGain, catchStar, buffProdMult, SHOWER_STARS,
  offlineCapHours, offlineEfficiency, chaptersUnlocked, applyOffline, upgradeGreenhouse, greenDecorUnlocked, toggleGreenDecor, setShop, cupsAvailable, finishCups, chooseStory, checkAchievements, achievementMultiplier, setTeapot, teapotUnlocked, availableUpgrades, brew, buildingProduction, buildingStage, buyUpgrade, finishDecor, decorRating, decorBreakdown, serveOrderWith, serveCritic, recipeMeetsWant, RATING_WEIGHTS, STAR_AT, guestRecipe, INGREDIENT_TOPPING, finishGarden, gardenAvailable, gardenBeds, gardenCooldownLeft, harvestPoints, herbUnlocked, GARDEN_BONUS_MAX, GARDEN_COOLDOWN, GARDEN_FULL_POINTS, MOONLILY_AT, nextStageAt, pourAccuracy, buildingCost, buyBuilding, click, deserialize, exportCode, importCode, matchScore,
  menuMultiplier, menuSlotCount, newGame, serialize, setMenuSlot, tick, tps, undoPurchase,
} from '../src/game/engine';
import { ACTIVE, CASUAL, botStep, seededRng } from '../src/game/bot';
import { REGULAR_FROM_LEVEL, favorThreshold } from '../src/game/data';
import { effectiveLight } from '../src/game/engine';
import { PROTOTYPE_GOAL, SIGNATURES } from '../src/game/data';

describe('Gebäude', () => {
  it('Preis wächst geometrisch und Mehrfachkauf summiert', () => {
    const s = newGame(0);
    const one = buildingCost(s, 'kettle');
    expect(one).toBe(15);
    expect(buildingCost(s, 'kettle', 2)).toBeCloseTo(15 + 15 * 1.17, 0);
  });
  it('Kauf zieht Münzen ab und lässt sich rückgängig machen', () => {
    const s = newGame(0);
    s.coins = 100;
    expect(buyBuilding(s, 'kettle', 1)).toBe(true);
    expect(s.buildings.kettle).toBe(1);
    expect(s.coins).toBe(85);
    expect(undoPurchase(s)).toBe(true);
    expect(s.buildings.kettle).toBe(0);
    expect(s.coins).toBe(100);
  });
  it('kein Kauf ohne Geld', () => {
    const s = newGame(0);
    expect(buyBuilding(s, 'kettle', 1)).toBe(false);
  });
});

describe('Ausbaustufen', () => {
  it('Stufen nach Stückzahl', () => {
    expect([0, 1, 9, 10, 24, 25, 50, 100, 150, 400].map(buildingStage)).toEqual([0, 1, 1, 2, 2, 3, 4, 5, 6, 6]);
    expect(nextStageAt(3)).toBe(10);
    expect(nextStageAt(150)).toBeNull();
  });
});

describe('Minispiele', () => {
  it('Garten: wiederspielbar mit Abklingzeit, Bestwert zählt dauerhaft', () => {
    const s = newGame(0);
    expect(gardenAvailable(s)).toBe(false);
    s.buildings.garden = 2;
    expect(gardenAvailable(s)).toBe(true);
    const before = buildingProduction(s, 'garden');
    const r1 = finishGarden(s, GARDEN_FULL_POINTS / 2);
    expect(r1.newBest).toBe(true);
    expect(buildingProduction(s, 'garden')).toBeCloseTo(before * (1 + GARDEN_BONUS_MAX * 0.5));
    expect(gardenAvailable(s)).toBe(false);
    expect(gardenCooldownLeft(s)).toBe(GARDEN_COOLDOWN);
    expect(s.buffs.some((b) => b.id === 'herbs')).toBe(true);
    const ev = tick(s, GARDEN_COOLDOWN, seededRng(1));
    expect(ev.some((e) => e.type === 'gardenReady')).toBe(true);
    expect(gardenAvailable(s)).toBe(true);
    const r2 = finishGarden(s, 5);
    expect(r2.newBest).toBe(false);
    expect(s.garden.best).toBe(GARDEN_FULL_POINTS / 2);
    expect(s.garden.last).toBe(5);
    expect(s.garden.rounds).toBe(2);
    expect(finishGarden(s, 999).score).toBe(1);
  });
  it('Garten: Kräuter, Combo, Gold, Beete, Mondlilie', () => {
    const s = newGame(0);
    expect(harvestPoints('mint', false, 1)).toBe(1);
    expect(harvestPoints('chamomile', true, 1)).toBe(6);
    expect(harvestPoints('moonlily', false, 3)).toBe(5);
    s.buildings.garden = 1;
    expect(gardenBeds(s)).toBe(6);
    s.buildings.garden = 10;
    expect(gardenBeds(s)).toBe(9);
    expect(herbUnlocked(s, 'moonlily')).toBe(false);
    finishGarden(s, MOONLILY_AT);
    expect(herbUnlocked(s, 'moonlily')).toBe(true);
  });
  it('Garten erholt sich offline', () => {
    const s = newGame(0);
    s.buildings.garden = 1;
    finishGarden(s, 10);
    s.lastSaved = 0;
    applyOffline(s, 15 * 60 * 1000);
    expect(gardenCooldownLeft(s)).toBe(5 * 60);
    applyOffline(s, 60 * 60 * 1000);
    expect(gardenAvailable(s)).toBe(true);
  });
  it('Eingießen: Linie trifft, Überlauf zählt nicht', () => {
    expect(pourAccuracy(0.85)).toBe(1);
    expect(pourAccuracy(1.05)).toBe(0);
    expect(pourAccuracy(0.6)).toBeGreaterThan(0);
    expect(pourAccuracy(0.6)).toBeLessThan(0.5);
  });
  it('Anrichten: Aufschlüsselung entspricht der Sternewertung', () => {
    expect(RATING_WEIGHTS.pour + RATING_WEIGHTS.match + RATING_WEIGHTS.care).toBeCloseTo(1);
    const sig = SIGNATURES.find((x) => x.id === 'honey_white')!;
    const d = { cup: 1, pour: 0.85, art: 'tulip' as const, pattern: 'stripes' as const, toppings: [{ kind: INGREDIENT_TOPPING[sig.ingredients[0]], x: 0, y: 0 }] };
    const b = decorBreakdown('honey_white', d);
    expect(b.stars).toBe(decorRating('honey_white', d).stars);
    expect(b.stars).toBe(b.score >= STAR_AT[2] ? 3 : b.score >= STAR_AT[1] ? 2 : 1);
    expect(b.wantHave.length).toBe(1);
    expect(b.touches).toEqual({ toppings: 1, art: true, side: false, pattern: true });
  });
  it('Anrichten: nur für entdeckte Rezepte, Trinkgeld nur beim ersten Mal oder für mehr Sterne', () => {
    const s = newGame(0);
    const plain = { cup: 1, pour: 0.6, toppings: [{ kind: 'heart' as const, x: 0, y: 0 }] };
    expect(finishDecor(s, 'honey_white', plain)).toBe(0);
    s.discovered.push('honey_white');
    expect(finishDecor(s, 'honey_white', plain)).toBeGreaterThan(0);
    expect(s.decor.honey_white.cup).toBe(1);
    expect(finishDecor(s, 'honey_white', plain)).toBe(0);
    const sig = SIGNATURES.find((x) => x.id === 'honey_white')!;
    const fancy = {
      cup: 2, pour: 0.85, kind: 'goblet' as const, pattern: 'rim' as const, art: 'heart' as const, side: 'cookie' as const,
      toppings: sig.ingredients.map((i) => ({ kind: INGREDIENT_TOPPING[i], x: 0, y: 0 })),
    };
    expect(decorRating('honey_white', fancy).stars).toBe(3);
    expect(decorRating('honey_white', plain).stars).toBeLessThan(3);
    expect(finishDecor(s, 'honey_white', fancy)).toBeGreaterThan(0);
    expect(s.decor.honey_white.stars).toBe(3);
    const back = deserialize(serialize(s));
    expect(back.decor.honey_white.kind).toBe('goblet');
    expect(back.decor.honey_white.toppings.length).toBeGreaterThan(0);
  });
  it('Gäste trinken, was auf der Tageskarte steht', () => {
    const s = newGame(0);
    expect(guestRecipe(s, 'crew')).toBeNull();
    s.totalEarned = 1000;
    tick(s, 1, seededRng(1));
    const crewSig = SIGNATURES.find((x) => x.species === 'crew')!;
    setMenuSlot(s, 0, brew(s, crewSig).recipe);
    expect(guestRecipe(s, 'crew')?.base).toBe(crewSig.base);
    expect(guestRecipe(s, 'glorbs', 5)).not.toBeNull();
  });
  it('alte Spielstände ohne Minispiel-Felder laden', () => {
    const raw = JSON.parse(serialize(newGame(0)));
    delete raw.garden;
    delete raw.decor;
    const s = deserialize(JSON.stringify(raw));
    expect(s.garden.played).toBe(false);
    expect(s.decor).toEqual({});
  });
  it('alter einmaliger Garten wird zum Bestwert', () => {
    const raw = JSON.parse(serialize(newGame(0)));
    raw.garden = { played: true, score: 0.5 };
    const s = deserialize(JSON.stringify(raw));
    expect(s.garden.best).toBe(GARDEN_FULL_POINTS / 2);
    expect(s.garden.score).toBeCloseTo(0.5);
    expect(s.garden.readyAt).toBe(0);
  });
});

describe('Teekanne gestalten', () => {
  it('freie Teile sofort, besondere erst nach Bedingung', () => {
    const s = newGame(0);
    expect(setTeapot(s, { body: 2, lid: 1, pattern: 'hearts', face: 'happy', hat: 'bow' })).toBe(true);
    expect(s.teapot.body).toBe(2);
    expect(teapotUnlocked(s, 'stars')).toBe(false);
    expect(setTeapot(s, { ...s.teapot, pattern: 'stars' })).toBe(false);
    s.starsCaught = 5;
    expect(setTeapot(s, { ...s.teapot, pattern: 'stars' })).toBe(true);
    expect(setTeapot(s, { ...s.teapot, body: 99 })).toBe(false);
    expect(deserialize(serialize(s)).teapot.pattern).toBe('stars');
  });
  it('v1.11: Name, Musterfarbe und Accessoire; Kochmütze erst nach 3 Backschichten', () => {
    const s = newGame(0);
    expect(setTeapot(s, { ...s.teapot, name: '  Frau   Oolong mit sehr langem Namen', accent: 3, acc: 'scarf' })).toBe(true);
    expect(s.teapot.name).toBe('Frau Oolong mi');
    expect(s.teapot.acc).toBe('scarf');
    expect(setTeapot(s, { ...s.teapot, accent: 99 })).toBe(false);
    expect(setTeapot(s, { ...s.teapot, hat: 'chef' })).toBe(false);
    s.bakery.rounds = 3;
    expect(setTeapot(s, { ...s.teapot, hat: 'chef' })).toBe(true);
    const back = deserialize(serialize(s));
    expect(back.teapot).toMatchObject({ name: 'Frau Oolong mi', accent: 3, acc: 'scarf', hat: 'chef' });
    // Alte Spielstände ohne die neuen Felder bekommen die Standardwerte.
    const raw = JSON.parse(serialize(s));
    raw.teapot = { body: 1, lid: 1, pattern: 'dots', face: 'smile', hat: 'none' };
    expect(deserialize(JSON.stringify(raw)).teapot).toMatchObject({ accent: 0, acc: 'none', name: '' });
  });
  it('v1.11: Vorhänge und Tresendecke im Laden, Samt erst mit Kronleuchter', () => {
    const s = newGame(0);
    expect(setShop(s, { ...s.shop, curtain: 'lace', runner: 'checks' })).toBe(true);
    expect(s.shop.curtain).toBe('lace');
    expect(setShop(s, { ...s.shop, curtain: 'velvet' })).toBe(false);
    s.upgrades.push('chandelier');
    expect(setShop(s, { ...s.shop, curtain: 'velvet' })).toBe(true);
    expect(setShop(s, { ...s.shop, runner: 'bogus' as never })).toBe(false);
  });
});

describe('Tafel-Upgrades', () => {
  it('dritte Tafel erst nach der zweiten, dann drei Plätze', () => {
    const s = newGame(0);
    s.arrived.glorbs = 1;
    s.arrived.vexari = 2;
    s.coins = 1e9;
    expect(availableUpgrades(s).some((u) => u.id === 'board3')).toBe(false);
    expect(buyUpgrade(s, 'board2')).toBe(true);
    expect(availableUpgrades(s).some((u) => u.id === 'board3')).toBe(true);
    expect(buyUpgrade(s, 'board3')).toBe(true);
    expect(menuSlotCount(s)).toBe(3);
    expect(s.menu).toHaveLength(3);
  });
  it('alte Spielstände mit dritter ohne zweite Tafel werden repariert', () => {
    const s = newGame(0);
    s.arrived.glorbs = 1;
    s.arrived.vexari = 2;
    s.upgrades.push('board3');
    const back = deserialize(serialize(s));
    expect(back.upgrades).toContain('board2');
    expect(menuSlotCount(back)).toBe(3);
    expect(back.menu).toHaveLength(3);
  });
});

describe('Klicks und Produktion', () => {
  it('Klick bringt Münzen', () => {
    const s = newGame(0);
    click(s);
    expect(s.coins).toBeGreaterThan(0);
    expect(s.clicks).toBe(1);
  });
  it('tick produziert TpS × Zeit', () => {
    const s = newGame(0);
    s.coins = 15;
    buyBuilding(s, 'kettle');
    const rate = tps(s);
    const before = s.coins;
    tick(s, 10, seededRng(1));
    expect(s.coins - before).toBeCloseTo(rate * 10, 3);
  });
});

describe('Rezepte und Karte', () => {
  it('Signaturrezept passt sehr gut zur eigenen Spezies', () => {
    for (const sig of SIGNATURES) expect(matchScore(sig, sig.species)).toBeGreaterThanOrEqual(0.8);
  });
  it('Werte bleiben zwischen 0 und 1', () => {
    const m = matchScore({ base: 'black', temp: 'iced', ingredients: [] }, 'crew');
    expect(m).toBeGreaterThanOrEqual(0);
    expect(m).toBeLessThanOrEqual(1);
  });
  it('Karte erhöht den Multiplikator, sobald Glorbs da sind', () => {
    const s = newGame(0);
    expect(menuSlotCount(s)).toBe(0);
    s.totalEarned = 1000;
    tick(s, 1, seededRng(1));
    expect(menuSlotCount(s)).toBeGreaterThan(0);
    const res = brew(s, SIGNATURES.find((x) => x.species === 'crew')!);
    setMenuSlot(s, 0, res.recipe);
    expect(res.newDiscovery).toBe(true);
    expect(menuMultiplier(s)).toBeGreaterThan(1);
  });
});

describe('Ankünfte und Offline', () => {
  it('Glorbs kommen bei 1000 verdienten Münzen', () => {
    const s = newGame(0);
    s.totalEarned = 999;
    const ev1 = tick(s, 1, seededRng(1));
    expect(ev1.some((e) => e.type === 'arrival')).toBe(false);
    s.totalEarned = 1000;
    const ev2 = tick(s, 1, seededRng(1));
    expect(ev2.some((e) => e.type === 'arrival' && e.species === 'glorbs')).toBe(true);
  });
  it('Offline-Fortschritt ist gedeckelt und unter 60 s null', () => {
    const s = newGame(0);
    s.coins = 15;
    buyBuilding(s, 'kettle');
    s.lastSaved = 0;
    expect(applyOffline(s, 30_000).coins).toBe(0);
    s.lastSaved = 0;
    const r = applyOffline(s, 100 * 3600 * 1000);
    expect(r.seconds).toBe(3 * 3600);
    expect(r.capped).toBe(true);
    expect(r.coins).toBeGreaterThan(0);
  });
  it('Nachtschicht-Upgrades verlängern die Offline-Zeit bis 24 Stunden', () => {
    const s = newGame(0);
    s.coins = 15;
    buyBuilding(s, 'kettle');
    expect(offlineCapHours(s)).toBe(3);
    s.upgrades.push('night1', 'night2', 'night3', 'night4', 'night5');
    expect(offlineCapHours(s)).toBe(24);
    const before = offlineEfficiency(s);
    s.upgrades.push('dream1');
    expect(offlineEfficiency(s)).toBeCloseTo(before * 1.25);
    s.lastSaved = 0;
    expect(applyOffline(s, 30 * 3600 * 1000).seconds).toBe(24 * 3600);
  });
});

describe('Speichern', () => {
  it('serialize/deserialize und Export-Code sind verlustfrei', () => {
    const s = newGame(0);
    s.coins = 1234.5;
    s.buildings.drone = 3;
    const back = deserialize(serialize(s, 99));
    expect(back.coins).toBe(1234.5);
    expect(back.buildings.drone).toBe(3);
    expect(importCode(exportCode(s)).buildings.drone).toBe(3);
  });
  it('kaputte Spielstände werden abgelehnt', () => {
    expect(() => deserialize('{"foo":1}')).toThrow();
    expect(() => importCode('%%%')).toThrow();
  });
});

describe('Balancing per Bot', () => {
  it('aktiver Bot erreicht das Prototyp-Ziel in 75–150 Minuten', () => {
    const s = newGame(0);
    const rng = seededRng(7);
    const since = { t: 0 };
    let at = -1;
    for (let t = 0; t < 3 * 3600 && at < 0; t++) {
      botStep(s, ACTIVE, 1, rng, since);
      if (s.totalEarned >= PROTOTYPE_GOAL) at = s.time;
    }
    expect(at).toBeGreaterThan(75 * 60);
    expect(at).toBeLessThan(150 * 60);
   }, 20_000); // läuft ~3 s allein, im vollen Parallel-Lauf (Piraten-Simulationen) länger
  it('gelegentlicher Bot trifft die Kieselinge in unter 3 Stunden', () => {
    // Das Sternenfest ist für aktives Spielen plus Offline-Zeit gedacht; nebenbei soll man
    // trotzdem in einem Nachmittag bis zur fünften Spezies kommen.
    const s = newGame(0);
    const rng = seededRng(7);
    const since = { t: 0 };
    let at = -1;
    for (let t = 0; t < 3 * 3600 && at < 0; t++) {
      botStep(s, CASUAL, 1, rng, since);
      if (s.arrived.pebbles !== undefined) at = s.time;
    }
    expect(at).toBeGreaterThan(0);
  });
});

describe('v0.6: Gewächshaus, Laden, Tassen, Geschichten', () => {
  it('Gewächshaus lässt sich ausbauen und stärkt den Kräutergarten', () => {
    const s = newGame(0);
    s.buildings.garden = 5;
    const base = buildingProduction(s, 'garden');
    s.coins = 1e12;
    expect(upgradeGreenhouse(s)).toBe(true);
    expect(s.greenhouse.level).toBe(2);
    expect(buildingProduction(s, 'garden')).toBeCloseTo(base * 1.15);
    expect(greenDecorUnlocked(s, 'statue')).toBe(false);
    for (let i = 0; i < 10; i++) upgradeGreenhouse(s);
    expect(s.greenhouse.level).toBe(6);
    expect(toggleGreenDecor(s, 'statue')).toBe(true);
    expect(s.greenhouse.decor).toContain('statue');
  });
  it('Teeküche stärkt Wasserkocher und verkürzt das Spülen', () => {
    const s = newGame(0);
    s.buildings.kettle = 10;
    const base = buildingProduction(s, 'kettle');
    s.coins = 1e12;
    expect(upgradeKitchen(s)).toBe(true);
    expect(kitchenMultiplier(s)).toBeCloseTo(1.25);
    expect(buildingProduction(s, 'kettle')).toBeCloseTo(base * 1.25);
    expect(cupsCooldown(s)).toBeLessThan(CUPS_COOLDOWN);
    for (let i = 0; i < 10; i++) upgradeKitchen(s);
    expect(s.kitchen.level).toBe(6);
  });
  it('Unkraut jäten zahlt Trinkgeld, Blumen kosten Punkte', () => {
    const s = newGame(0);
    s.totalEarned = 1e6;
    expect(weedsUnlocked(s)).toBe(true);
    expect(weedsAvailable(s)).toBe(true);
    expect(finishWeeds(s, 20, 1)).toBeGreaterThan(0);
    expect(weedsAvailable(s)).toBe(false);
    expect(s.weedGame.best).toBe(20);
    const t = newGame(0);
    expect(finishWeeds(t, 3, 1)).toBe(0);
  });
  it('Versteckte Einrichtung behält ihren Bonus', () => {
    const s = newGame(0);
    s.totalEarned = 1e6; s.coins = 1e6; s.buildings.kettle = 20;
    expect(buyUp(s, 'bunting')).toBe(true);
    const before = tps(s);
    expect(toggleDecorHidden(s, 'bunting')).toBe(true);
    expect(visibleDecor(s).has('bunting')).toBe(false);
    expect(tps(s)).toBeCloseTo(before);
    expect(setDecorVariant(s, 'bunting', 2)).toBe(true);
    expect(decorVariant(s, 'bunting')).toBe(2);
    expect(setDecorVariant(s, 'chandelier', 1)).toBe(false);
    const again = deserialize(serialize(s));
    expect(again.shopDecor.hidden).toContain('bunting');
  });
  it('Sternenreise: Neustart mit Marken, Erfolge bleiben, Kosmetik optional', () => {
    const s = newGame(0);
    s.totalEarned = 4e9; s.coins = 1e9; s.buildings.kettle = 50; s.achievements = ['first'];
    s.teapot = { ...s.teapot, body: 3 } as typeof s.teapot;
    s.shopDecor = { hidden: ['bunting'], variant: { bunting: 2 } };
    expect(journeyAvailable(s)).toBe(true);
    expect(journeyMarks(s)).toBe(7);
    setJourneyKeep(s, { teapot: false });
    const n = embark(s, 'nebula')!;
    expect(n.coins).toBe(0);
    expect(n.buildings.kettle).toBe(0);
    expect(n.journey.marks).toBe(7);
    expect(n.journey.marksTotal).toBe(7);
    expect(n.journey.sector).toBe('nebula');
    expect(n.journey.visited).toContain('nebula');
    expect(n.achievements).toContain('first');
    expect(n.shopDecor.hidden).toContain('bunting');
    expect(n.teapot).toEqual(newGame(0).teapot);
    expect(buyPerk(n, 'headstart')).toBe(true);
    expect(buyPerk(n, 'spirit')).toBe(false);
    n.totalEarned = 1e9;
    const m = embark(n, 'ember')!;
    expect(m.buildings.kettle).toBe(10);
    expect(m.journey.count).toBe(2);
    const again = deserialize(serialize(m));
    expect(again.journey.perks).toContain('headstart');
    expect(embark(newGame(0), 'frost')).toBeNull();
  });
  it('Ladengestaltung funktioniert nach einer Reise, Freischaltungen bleiben', () => {
    const s = newGame(0);
    s.totalEarned = 4e9; s.upgrades.push('neon'); s.buildings.lounge = 3;
    expect(setShop(s, { ...s.shop, light: 'night', outside: ['lanterns'] })).toBe(true);
    const n = embark(s, 'nebula')!;
    expect(n.shop.light).toBe('night');
    expect(setShop(n, { ...n.shop, pattern: 'stripes' })).toBe(true);
    expect(setShop(n, { ...n.shop, light: 'day' })).toBe(true);
    expect(setShop(n, { ...n.shop, light: 'night' })).toBe(true);
    expect(setShop(n, { ...n.shop, view: 'twins' })).toBe(false);
  });
  it('Gelesene Kapitel melden sich nach einer Reise nicht erneut', () => {
    const ready = (read: number) => {
      const g = newGame(0);
      g.arrived.crew = 0; g.buildings.kettle = 200; g.buildings.lounge = 50; g.readChapters.crew = read;
      // Knapp unter der Schwelle zum ersten Kapitel: der nächste Takt schaltet es frei.
      g.cups.crew = favorThreshold(REGULAR_FROM_LEVEL) - 0.01;
      expect(chaptersUnlocked(g, 'crew')).toBe(0);
      return g;
    };
    const a = ready(0);
    expect(tick(a, 1, seededRng(1)).some((e) => e.type === 'chapter')).toBe(true);
    const b = ready(99);
    expect(tick(b, 1, seededRng(1)).some((e) => e.type === 'chapter')).toBe(false);
  });
  it('Echte Tageszeit wählt das Licht nach der Uhrzeit', () => {
    expect(effectiveLight('auto', 12)).toBe('day');
    expect(effectiveLight('auto', 18)).toBe('dusk');
    expect(effectiveLight('auto', 23)).toBe('night');
    expect(effectiveLight('night', 12)).toBe('night');
    const s = newGame(0);
    expect(setShop(s, { ...s.shop, light: 'auto' })).toBe(true);
  });
  it('Schildtexte werden gesäubert und gekürzt', () => {
    const s = newGame(0);
    expect(setShop(s, { ...s.shop, neonText: '  Oolong   Bar\u0007 und noch mehr', signText: 'Toms Teestube' })).toBe(true);
    expect(s.shop.neonText).toBe('Oolong Bar u');
    expect(s.shop.signText).toBe('Toms Teestube');
    expect(deserialize(serialize(s)).shop.signText).toBe('Toms Teestube');
  });
  it('Glutstation verdreifacht das Antippen', () => {
    const s = newGame(0);
    const base = click(s);
    s.journey.sector = 'ember';
    expect(click(s)).toBeCloseTo(base * 3);
  });
  it('Ladengestaltung lehnt gesperrte Teile ab', () => {
    const s = newGame(0);
    expect(setShop(s, { ...s.shop, view: 'twins' })).toBe(false);
    expect(setShop(s, { ...s.shop, wall: 2, pattern: 'stripes' })).toBe(true);
    expect(s.shop.wall).toBe(2);
  });
  it('Tassen einsammeln zahlt Trinkgeld und startet die Abklingzeit', () => {
    const s = newGame(0);
    s.arrived.glorbs = 0;
    expect(cupsAvailable(s)).toBe(true);
    const coins = finishCups(s, 10, 1);
    expect(coins).toBeGreaterThan(0);
    expect(cupsAvailable(s)).toBe(false);
    expect(finishCups(s, 2, 5)).toBe(0);
  });
  it('Antworten in Geschichten werden gespeichert und markieren das Kapitel als gelesen', () => {
    const s = newGame(0);
    expect(chooseStory(s, 'crew', 0, 1)).toBe(false);
    while (chaptersUnlocked(s, 'crew') < 1) s.cups.crew = s.cups.crew * 2 + 10;
    expect(chooseStory(s, 'crew', 0, 1)).toBe(true);
    expect(s.storyChoices['crew:0']).toBe(1);
    expect(s.readChapters.crew).toBe(1);
    expect(chooseStory(s, 'crew', 2, 0)).toBe(false);
    const back = deserialize(serialize(s));
    expect(back.storyChoices['crew:0']).toBe(1);
  });
  it('Erfolge werden einmal vergeben und erhöhen die Produktion', () => {
    const s = newGame(0);
    s.clicks = 150;
    expect(checkAchievements(s)).toContain('click100');
    expect(checkAchievements(s)).not.toContain('click100');
    expect(achievementMultiplier(s)).toBeGreaterThan(1);
  });
});

import {
  FISH, FISH_COOLDOWN, finishFishing, fishingAvailable, fishingUnlocked, pickFish,
  finishBaking, cookieProdMult, cookieClickMult, cookieFavorMult, bakeryUnlocked, JAR_MAX, cookieInterval,
  finishPirates, piratesAvailable, PIRATE_WAVES,
  spawnOrder, orderSatisfied, serveOrder, ordersUnlocked, COOKIE_ORDER_COST, steadyTps, clickValue,
} from '../src/game/engine';

describe('v1.0: Sternenangeln', () => {
  it('weite Würfe bringen öfter seltene Fische, der Sektor seinen eigenen', () => {
    const s = newGame(0);
    const rng = seededRng(7);
    const rare = (d: number) => Array.from({ length: 2000 }, () => pickFish(s, d, rng)).filter((c) => FISH.find((f) => f.id === c.id)!.rarity >= 3).length;
    expect(rare(1)).toBeGreaterThan(rare(0.1) * 3);
    s.journey.sector = 'nebula';
    const jelly = Array.from({ length: 2000 }, () => pickFish(s, 0.55, rng)).filter((c) => c.id === 'jelly').length;
    s.journey.sector = 'home';
    const jellyHome = Array.from({ length: 2000 }, () => pickFish(s, 0.55, rng)).filter((c) => c.id === 'jelly').length;
    expect(jelly).toBeGreaterThan(jellyHome * 1.8);
  });
  it('Fang wird ins Fangbuch eingetragen, bezahlt und startet die Abklingzeit', () => {
    const s = newGame(0);
    s.totalEarned = 50_000;
    expect(fishingUnlocked(s)).toBe(true);
    expect(fishingAvailable(s)).toBe(true);
    const r = finishFishing(s, [{ id: 'carp', size: 40 }, { id: 'carp', size: 52 }, { id: 'teabag', size: 10 }]);
    expect(r.fresh).toEqual(['carp', 'teabag']);
    expect(r.coins).toBeGreaterThan(0);
    expect(s.fishing.caught.carp).toEqual({ n: 2, best: 52 });
    expect(fishingAvailable(s)).toBe(false);
    expect(s.fishing.readyAt).toBe(s.time + FISH_COOLDOWN);
  });
});

describe('v1.0: Keksbäckerei', () => {
  it('Kekse kommen in die Dose, wirken und werden genascht', () => {
    const s = newGame(0);
    expect(bakeryUnlocked(s)).toBe(false);
    s.buildings.kettle = 1;
    expect(bakeryUnlocked(s)).toBe(true);
    const base = steadyTps(s);
    expect(finishBaking(s, 'butter', 'star', 5, 3)).toBe(13);
    expect(s.bakery.jars).toEqual([{ dough: 'butter', shape: 'star', n: 13, nibble: 0 }]);
    expect(cookieProdMult(s)).toBeCloseTo(1.24);
    expect(steadyTps(s)).toBeGreaterThanOrEqual(base);
    expect(cookieClickMult(s)).toBe(1);
    // Gäste naschen alle 20 s einen Keks
    s.bakery.readyAt = 0;
    tick(s, cookieInterval('star') * 3, seededRng(1), false);
    expect(s.bakery.jars[0].n).toBe(10);
    expect(s.bakery.baked).toEqual(['butter-star']);
  });
  it('andere Sorte bekommt eine eigene Dose, Planeten ergeben mehr, Dose hat eine Obergrenze', () => {
    const s = newGame(0);
    finishBaking(s, 'butter', 'star', 2, 0);
    finishBaking(s, 'choco', 'planet', 10, 0);
    expect(s.bakery.jars.map((j) => [j.dough, j.n])).toEqual([['butter', 4], ['choco', 26]]);
    expect(cookieClickMult(s)).toBe(1.5);
    finishBaking(s, 'choco', 'planet', 40, 0);
    expect(s.bakery.jars[1].n).toBe(JAR_MAX);
    finishBaking(s, 'matcha', 'moon', 3, 0);
    expect(cookieFavorMult(s)).toBe(1.5);
    expect(s.bakery.baked).toHaveLength(3);
  });
  it('leere Dose meldet sich', () => {
    const s = newGame(0);
    finishBaking(s, 'butter', 'star', 0, 1);
    const ev = tick(s, 21, seededRng(2), false);
    expect(s.bakery.jars).toEqual([]);
    expect(ev.some((e) => e.type === 'jarEmpty')).toBe(true);
  });
});

describe('v1.0: Piratenabwehr', () => {
  it('Belohnung je Welle, Sieg zählt, Niederlage kostet nichts', () => {
    const s = newGame(0);
    s.totalEarned = 1e6;
    s.coins = 1000;
    expect(piratesAvailable(s)).toBe(true);
    const lost = finishPirates(s, 2, false);
    expect(lost).toBeGreaterThan(0);
    expect(s.coins).toBe(1000 + lost);
    expect(s.pirates.wins).toBe(0);
    expect(piratesAvailable(s)).toBe(false);
    s.pirates.readyAt = 0;
    const won = finishPirates(s, PIRATE_WAVES, true);
    expect(won).toBeGreaterThan(lost);
    expect(s.pirates).toMatchObject({ wins: 1, best: PIRATE_WAVES, rounds: 2 });
  });
});

describe('v1.0: Bestellungen', () => {
  it('Wunsch nach Aroma und Temperatur wird mit der Tageskarte erfüllt', () => {
    const s = newGame(0);
    expect(ordersUnlocked(s)).toBe(false);
    s.arrived.glorbs = 0;
    syncMenu(s);
    expect(ordersUnlocked(s)).toBe(true);
    const o = spawnOrder(s, () => 0.99)!;
    expect(o).toMatchObject({ species: 'glorbs', want: { kind: 'wish', aroma: 'cosmic', temp: 'iced' } });
    expect(orderSatisfied(s, o)).toBe(false);
    setMenuSlot(s, 0, { base: 'white', temp: 'iced', ingredients: ['comet_ice'] });
    expect(orderSatisfied(s, o)).toBe(true);
    const cupsBefore = s.cups.glorbs;
    const coins = serveOrder(s, o.id)!;
    expect(coins).toBeGreaterThan(0);
    expect(s.cups.glorbs).toBeGreaterThan(cupsBefore);
    expect(s.orders.list).toHaveLength(0);
    expect(s.orders.served).toBe(1);
    expect(s.orders.bySpecies.glorbs).toBe(1);
    // v1.3: der Gast merkt sich, was er zuletzt bekommen hat.
    expect(s.orders.last?.glorbs).toEqual({ kind: 'wish', aroma: 'cosmic', temp: 'iced' });
  });
  it('Keks-Wunsch braucht Kekse in der Dose und verbraucht sie', () => {
    const s = newGame(0);
    s.bakery.rounds = 1;
    s.kitchen.level = 1;
    s.totalEarned = 1e9;
    finishBaking(s, 'choco', 'star', 3, 0);
    const o = { id: 99, species: 'crew' as const, want: { kind: 'cookie' as const, dough: 'choco' as const }, until: s.time + 100 };
    s.orders.list = [o];
    expect(orderSatisfied(s, o)).toBe(true);
    serveOrder(s, 99);
    expect(s.bakery.jars[0].n).toBe(6 - COOKIE_ORDER_COST);
  });
  it('Bestellungen laufen ab und erscheinen nur, wenn das Spiel sichtbar ist', () => {
    const s = newGame(0);
    s.arrived.glorbs = 0;
    syncMenu(s);
    s.orders.nextAt = 0;
    tick(s, 1, seededRng(3), false);
    expect(s.orders.list).toHaveLength(0);
    tick(s, 1, seededRng(3), true);
    expect(s.orders.list).toHaveLength(1);
    tick(s, 8 * 60 + 2, seededRng(3), false);
    expect(s.orders.list).toHaveLength(0);
  });
});

describe('v1.0: Spielstand und Reise', () => {
  it('alte Spielstände ohne neue Felder laden', () => {
    const s = newGame(0);
    const raw = JSON.parse(serialize(s));
    delete raw.fishing; delete raw.bakery; delete raw.pirates; delete raw.orders; delete raw.album;
    const back = deserialize(JSON.stringify(raw));
    expect(back.fishing.caught).toEqual({});
    expect(back.bakery.jars).toEqual([]);
    expect(back.orders.list).toEqual([]);
    expect(back.album.gear).toEqual([]);
  });
  it('Sammlungen bleiben über die Sternenreise erhalten, die Keksdose nicht', () => {
    const s = newGame(0);
    s.totalEarned = 2e9;
    finishFishing(s, [{ id: 'koi', size: 60 }]);
    finishBaking(s, 'matcha', 'moon', 4, 0);
    finishPirates(s, 6, true);
    tick(s, 1, seededRng(4), false);
    const n = embark(s, 'frost')!;
    expect(n.fishing.caught.koi?.best).toBe(60);
    expect(n.bakery.baked).toEqual(['matcha-moon']);
    expect(n.bakery.jars).toEqual([]);
    expect(n.pirates.wins).toBe(1);
    expect(n.album.gear).toContain('crew:home');
    tick(n, 1, seededRng(5), false);
    expect(n.album.gear).toContain('crew:frost');
  });
  it('Schokokekse erhöhen den Klickwert', () => {
    const s = newGame(0);
    const before = clickValue(s);
    finishBaking(s, 'choco', 'moon', 3, 0);
    expect(clickValue(s)).toBeCloseTo(before * 1.5);
  });
});

function syncMenu(s: ReturnType<typeof newGame>) {
  while (s.menu.length < menuSlotCount(s)) s.menu.push(null);
}

import { finishMain, mainReady, questFor, acceptQuest, completeQuest, questProgress, chatFor, finishChat, MAIN_CHAPTERS } from '../src/game/engine';

describe('v1.1 Piraten-Kampagne', () => {
  it('Missionen zählen nur, wenn die aktuelle Mission gewonnen wird', () => {
    const s = newGame(0);
    finishPirates(s, 4, true, { kind: 'mission', idx: 1 });
    expect(s.pirates.mission).toBe(0);
    finishPirates(s, 4, true, { kind: 'mission', idx: 0 });
    expect(s.pirates.mission).toBe(1);
    finishPirates(s, 2, false, { kind: 'mission', idx: 1 });
    expect(s.pirates.mission).toBe(1);
  });
  it('Endlosmodus merkt sich die beste Welle', () => {
    const s = newGame(0);
    finishPirates(s, 7, false, { kind: 'endless' });
    finishPirates(s, 3, false, { kind: 'endless' });
    expect(s.pirates.endless).toBe(7);
  });
});

describe('v1.1 Geschichte', () => {
  it('Hauptkapitel folgen den Meilensteinen und speichern die Antwort', () => {
    const s = newGame(0);
    expect(mainReady(s)).toBe(false);
    s.totalEarned = 5000;
    expect(mainReady(s)).toBe(true);
    expect(finishMain(s, 1, 0)).toBe(0);
    expect(finishMain(s, 0, 1)).toBeGreaterThan(0);
    expect(s.story.main).toBe(1);
    expect(s.story.choices[0]).toBe(1);
    expect(mainReady(s)).toBe(false);
    s.fishing.rounds = 1;
    expect(mainReady(s)).toBe(true);
  });
  it('das letzte Kapitel kommt kurz nach dem Flaggschiff', () => {
    const s = newGame(0);
    s.story.main = MAIN_CHAPTERS - 1;
    s.story.lastAt = s.time;
    expect(mainReady(s)).toBe(false);
    s.time += 121;
    expect(mainReady(s)).toBe(true);
  });
  it('Bitten zählen erst ab dem Annehmen und geben Gunst', () => {
    const s = newGame(0);
    s.totalEarned = 1e6;
    s.arrived.crew = 0;
    s.cups.crew = favorThreshold(REGULAR_FROM_LEVEL) + 1;
    s.readChapters.crew = 1;
    s.fishing.caught = { teabag: { n: 5, best: 10 } };
    const q = questFor(s, 'crew');
    expect(q).toEqual({ id: 'crew1', st: 'offer' });
    expect(acceptQuest(s, 'crew1')).toBe(true);
    expect(questProgress(s, 'crew1')).toBe(0);
    s.fishing.caught.teabag!.n += 3;
    expect(questFor(s, 'crew')?.st).toBe('ready');
    const cups = s.cups.crew;
    expect(completeQuest(s, 'crew1')).toBeGreaterThan(0);
    expect(s.cups.crew).toBeGreaterThan(cups);
    // Die zweite Bitte erst nach dem zweiten Kapitel.
    expect(questFor(s, 'crew')).toBeNull();
    s.readChapters.crew = 2;
    // Bestellungs-Bitten gibt es erst, wenn Bestellungen freigeschaltet sind.
    expect(questFor(s, 'crew')?.id).toBe(menuSlotCount(s) > 0 ? 'crew2' : undefined);
  });
  it('Plaudereien erscheinen bei Stammgästen und lassen sich beenden', () => {
    const s = newGame(0);
    s.arrived.crew = 0;
    s.cups.crew = favorThreshold(REGULAR_FROM_LEVEL) + 1;
    s.readChapters.crew = 3;
    s.story.chatAt = 0;
    tick(s, 1, seededRng(3));
    expect(chatFor(s, 'crew')).not.toBeNull();
    expect(finishChat(s, 'crew')).toBeGreaterThan(0);
    expect(chatFor(s, 'crew')).toBeNull();
    expect(s.story.chats.length).toBe(1);
  });
  it('Geschichte übersteht Speichern und Sternenreise', () => {
    const s = newGame(0);
    s.story.main = 3;
    s.story.choices = [0, 1, 0];
    s.story.quests.crew1 = { st: 'done', base: 0 };
    const back = deserialize(serialize(s));
    expect(back.story.main).toBe(3);
    expect(back.story.quests.crew1.st).toBe('done');
  });
});

describe('v1.5: Noch eine Tasse', () => {
  it('Zwischen-Verbesserungen erscheinen bei 5 Stück und wirken ×1,5', () => {
    const s = newGame(0);
    s.buildings.drone = 5;
    const up = availableUpgrades(s).find((u) => u.id === buildingExtraId('drone', 0));
    expect(up?.extra).toBe(true);
    const before = buildingProduction(s, 'drone');
    s.coins = up!.cost;
    expect(buyUpgrade(s, up!.id)).toBe(true);
    expect(buildingProduction(s, 'drone')).toBeCloseTo(before * 1.5);
  });
  it('Synergien stärken beide Gebäude und zählen beim Gewinn eines Kaufs mit', () => {
    const s = newGame(0);
    s.buildings.kettle = 20;
    s.buildings.drone = 10;
    const k = buildingProduction(s, 'kettle');
    const d = buildingProduction(s, 'drone');
    const gainBefore = buildingGain(s, 'drone');
    s.coins = 1e9;
    expect(buyUpgrade(s, 'syn_kettle_drone')).toBe(true);
    expect(buildingProduction(s, 'kettle')).toBeCloseTo(k * 1.1);
    expect(buildingProduction(s, 'drone')).toBeCloseTo(d * 1.04);
    expect(buildingGain(s, 'drone')).toBeGreaterThan(gainBefore);
  });
  it('Goldener Komet stapelt sich mit dem Ansturm', () => {
    const s = newGame(0);
    s.buildings.kettle = 10;
    s.star = { x: 0.5, y: 0.5, until: 10 };
    expect(catchStar(s, () => 0.6).kind).toBe('rush'); // kein seltener Stern, dann Ansturm
    s.star = { x: 0.5, y: 0.5, until: 10 };
    expect(catchStar(s, () => 0).kind).toBe('comet');
    expect(buffProdMult(s)).toBe(7 * 77);
  });
  it('Sternenregen schickt acht kleine Sterne, auch verpasste ziehen weiter', () => {
    const s = newGame(0);
    s.buildings.kettle = 10;
    s.star = { x: 0.5, y: 0.5, until: 10 };
    const seq = [0.05, 0.5];
    let i = 0;
    const r = catchStar(s, () => seq[i++ % seq.length]);
    expect(r.kind).toBe('shower');
    expect(s.star?.mini).toBe(true);
    let tips = 0;
    for (let n = 0; n < 3; n++) { if (catchStar(s, () => 0.5).kind === 'showerTip') tips++; }
    expect(tips).toBe(3);
    expect(s.shower).toBe(SHOWER_STARS - 3);
    tick(s, 5, () => 0.5); // einen verpassen
    expect(s.star?.mini).toBe(true);
    expect(s.shower).toBe(SHOWER_STARS - 4);
  });
  it('Sternenstaub verlängert Effekte', () => {
    const s = newGame(0);
    s.upgrades.push('stardust1');
    s.star = { x: 0.5, y: 0.5, until: 10 };
    catchStar(s, () => 0.6);
    const rush = s.buffs.find((b) => b.id === 'rush')!;
    expect(rush.until - s.time).toBeCloseTo(77 * 1.2);
  });
  it('Rekorde melden jede neue Zehnerstufe, aber nicht rückwirkend nach dem Laden', () => {
    const s = newGame(0);
    s.buildings.portal = 1;
    const ev = tick(s, 1, () => 0.5);
    expect(ev.some((e) => e.type === 'record')).toBe(false);
    expect(s.bestTpsExp).toBeGreaterThan(3);
    s.buildings.portal = 50;
    expect(tick(s, 1, () => 0.5).some((e) => e.type === 'record')).toBe(true);
  });
});

describe('v1.6: Große Reise', () => {
  it('Marken wachsen mit der vierten Wurzel des Lebensverdiensts und geben +1 % je Marke', () => {
    expect(marksForLifetime(1e9)).toBe(5);
    expect(marksForLifetime(1e13)).toBe(50);
    const s = newGame(0);
    s.journey.marksTotal = 50;
    expect(journeyMultiplier(s)).toBeCloseTo(1.5);
  });
  it('neue Marken = Wert des ganzen Lebensverdiensts minus bisher erhaltene', () => {
    const s = newGame(0);
    s.journey.lifetimeEarned = 1e13;
    s.journey.marksTotal = 40;
    s.totalEarned = 2e9;
    expect(journeyMarks(s)).toBe(10);
    expect(nextMarkIn(s)).toBeGreaterThan(0);
  });
  it('alte Spielstände bekommen fehlende Marken gutgeschrieben, niemand verliert etwas', () => {
    const s = newGame(0);
    const raw = JSON.parse(serialize(s));
    raw.journey = { ...raw.journey, marks: 1, perks: ['headstart', 'compass'], lifetimeEarned: 1e13, count: 3 };
    delete raw.journey.marksTotal;
    const back = deserialize(JSON.stringify(raw));
    expect(back.journey.marksTotal).toBe(50);
    expect(back.journey.marks).toBe(1 + (50 - 5));
    const rich = JSON.parse(serialize(s));
    rich.journey = { ...rich.journey, marks: 30, perks: [], lifetimeEarned: 1e9 };
    delete rich.journey.marksTotal;
    expect(deserialize(JSON.stringify(rich)).journey.marksTotal).toBe(30);
  });
  it('Tagebuch-Einträge brauchen ihren Vorgänger', () => {
    const s = newGame(0);
    s.journey.marks = 100;
    expect(buyPerk(s, 'leaves2')).toBe(false);
    expect(buyPerk(s, 'headstart')).toBe(true);
    expect(buyPerk(s, 'leaves1')).toBe(true);
    expect(buyPerk(s, 'leaves2')).toBe(true);
    expect(journeyMultiplier(s)).toBeCloseTo(1.25 * 1.5);
  });
  it('Teeschatz wird immer teurer und wirkt dauerhaft', () => {
    const s = newGame(0);
    s.journey.marks = 1000;
    expect(buyTreasure(s)).toBe(true);
    expect(buyTreasure(s)).toBe(true);
    expect(s.journey.marks).toBe(1000 - treasureCost(0) - treasureCost(1));
    expect(treasureCost(1)).toBeGreaterThan(treasureCost(0));
    expect(journeyMultiplier(s)).toBeCloseTo(1.05 * 1.05);
  });
  it('Duftkerzen machen aus Teeduft Produktion', () => {
    const s = newGame(0);
    s.achievements = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
    expect(teeduftPoints(s)).toBe(10);
    s.upgrades.push('candle1');
    expect(scentMultiplier(s)).toBeCloseTo(1.1);
  });
  it('Fleißige Drohnen kaufen, Sternennetz fängt, Werkzeug reist mit', () => {
    const s = newGame(0);
    s.journey.perks = ['autobuy', 'starnet', 'tools'];
    s.coins = 1000;
    tick(s, 5, () => 0.5);
    expect(Object.values(s.buildings).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    s.star = { x: 0.5, y: 0.5, until: s.time + 10 };
    const ev = tick(s, 1, () => 0.5);
    expect(ev.some((e) => e.type === 'autoStar')).toBe(true);
    s.upgrades.push('bx:kettle:0', 'spoon1');
    s.totalEarned = 2e9;
    const n = embark(s, 'home')!;
    expect(n.upgrades).toEqual(['bx:kettle:0']);
  });
  it('das Große Teehaus wird einmal gefeiert', () => {
    const s = newGame(0);
    s.journey.lifetimeEarned = lifetimeForMarks(GRAND_GOAL_MARKS) * 1.01;
    expect(tick(s, 1, () => 0.5).some((e) => e.type === 'finale')).toBe(true);
    expect(tick(s, 1, () => 0.5).some((e) => e.type === 'finale')).toBe(false);
  });
});

import { addMastery, masteryLevel, masteryProgress, masteryRewardMult, cupsRules, gardenRules, weedsRules, MASTERY_GOALS, MASTERY_MIN_XP } from '../src/game/engine';

describe('v1.7 Werkzeugkiste', () => {
  it('Meisterschaft steigt mit jeder Runde, auch bei schwachen Runden', () => {
    const s = newGame(0);
    expect(masteryLevel(s, 'cups')).toBe(0);
    const r = addMastery(s, 'cups', 2);
    expect(r.xp).toBe(MASTERY_MIN_XP);
    expect(r.levels).toEqual([]);
    const r2 = addMastery(s, 'cups', MASTERY_GOALS.cups[1]);
    expect(r2.levels).toEqual([1, 2]);
    expect(masteryProgress(s, 'cups').level).toBe(2);
  });

  it('Werkzeuge verändern die Spielregeln und die Belohnung', () => {
    const s = newGame(0);
    expect(gardenRules(s).snailRate).toBeGreaterThan(0.05);
    expect(cupsRules(s).trayMax).toBe(6);
    expect(weedsRules(s).bigHp).toBe(2);
    s.mastery = { garden: 99999, cups: 99999, weeds: 99999 };
    expect(gardenRules(s).snailRate).toBeLessThan(0.03);
    expect(gardenRules(s).seconds).toBe(70);
    expect(cupsRules(s)).toMatchObject({ trayMax: 8, gentle: true, autoSink: true });
    expect(weedsRules(s)).toMatchObject({ bigHp: 1, flowerSafe: true, rake: true });
    expect(masteryRewardMult(s, 'weeds')).toBeCloseTo(1.25);
    const a = newGame(0); a.totalEarned = 1e6;
    const b = newGame(0); b.totalEarned = 1e6; b.mastery.weeds = 99999;
    expect(finishWeeds(b, 20, 0)).toBeCloseTo(finishWeeds(a, 20, 0) * 1.25);
  });

  it('volle Meisterschaft gibt Erfolge, alte Spielstände bekommen Punkte angerechnet', () => {
    const s = newGame(0);
    s.mastery.garden = 99999;
    checkAchievements(s);
    expect(s.achievements).toContain('gardenMaster');
    const old = JSON.parse(serialize(newGame(0)));
    delete old.mastery;
    old.cupsGame = { readyAt: 0, best: 25, rounds: 10 };
    const loaded = deserialize(JSON.stringify(old));
    expect(loaded.mastery.cups).toBe(150);
    expect(masteryLevel(loaded, 'cups')).toBe(2);
    expect(loaded.mastery.garden).toBe(0);
  });
});


import { DOUGH_UNLOCK, doughUnlocked, isBestPair, pairBonus, pairingMultiplier, setMenuCookie, jarInterval, buffDuration } from '../src/game/engine';

describe('v1.9 Keksregal', () => {
  it('drei Dosen gleichzeitig, eine vierte Sorte ersetzt die leerste', () => {
    const s = newGame(0);
    finishBaking(s, 'butter', 'star', 10, 0);
    finishBaking(s, 'choco', 'moon', 3, 0);
    finishBaking(s, 'matcha', 'planet', 8, 0);
    expect(s.bakery.jars).toHaveLength(3);
    expect(cookieProdMult(s)).toBeGreaterThan(1);
    expect(cookieClickMult(s)).toBe(1.5);
    expect(cookieFavorMult(s)).toBe(1.5);
    s.bakery.rounds = DOUGH_UNLOCK.lemon;
    finishBaking(s, 'lemon', 'star', 5, 0);
    expect(s.bakery.jars.map((j) => j.dough)).toEqual(['butter', 'matcha', 'lemon']);
    expect(cookieClickMult(s)).toBe(1);
  });

  it('neue Teige werden mit Backschichten frei und wirken', () => {
    const s = newGame(0);
    expect(doughUnlocked(s, 'cinnamon')).toBe(false);
    s.bakery.rounds = DOUGH_UNLOCK.cinnamon;
    expect(doughUnlocked(s, 'cinnamon')).toBe(true);
    const before = buffDuration(s);
    finishBaking(s, 'cinnamon', 'moon', 4, 0);
    expect(buffDuration(s)).toBeCloseTo(before + 0.25);
  });

  it('Keks zum Tee: Bonus, Lieblingspaar, schnelleres Naschen, alte Dose wird übernommen', () => {
    const s = newGame(0);
    s.menu = [{ base: 'white', temp: 'hot', ingredients: [] }, { base: 'green', temp: 'warm', ingredients: [] }];
    finishBaking(s, 'butter', 'star', 10, 0);
    expect(isBestPair(s.menu[0]!, 'butter')).toBe(true);
    expect(isBestPair(s.menu[1]!, 'butter')).toBe(false);
    const slow = jarInterval(s, s.bakery.jars[0]);
    setMenuCookie(s, 0, 'butter');
    setMenuCookie(s, 1, 'butter');
    expect(pairBonus(s, 0)).toBeCloseTo(0.08);
    expect(pairBonus(s, 1)).toBeCloseTo(0.04);
    expect(pairingMultiplier(s)).toBeCloseTo(1.12);
    expect(jarInterval(s, s.bakery.jars[0])).toBeCloseTo(slow / 1.5);
    s.bakery.jars = [];
    expect(pairingMultiplier(s)).toBe(1);
    const old = JSON.parse(serialize(newGame(0)));
    old.bakery = { readyAt: 0, rounds: 2, total: 9, baked: ['butter-star'], jar: { dough: 'choco', shape: 'moon', n: 7 }, nibble: 5 };
    const loaded = deserialize(JSON.stringify(old));
    expect(loaded.bakery.jars).toEqual([{ dough: 'choco', shape: 'moon', n: 7, nibble: 5 }]);
  });
});

describe('v1.13: Wünsche direkt vom Brühtisch servieren', () => {
  it('Bestellung ohne Tageskarte erfüllen, falscher Tee wird abgelehnt', () => {
    const s = newGame(0);
    s.orders.list = [{ id: 7, species: 'crew', want: { kind: 'wish', aroma: 'sweet', temp: 'warm' }, until: 999 }];
    const before = s.coins;
    expect(serveOrderWith(s, 7, { base: 'white', temp: 'hot', ingredients: ['honey'] })).toBeNull();
    const res = serveOrderWith(s, 7, { base: 'white', temp: 'warm', ingredients: ['honey'] });
    expect(res).not.toBeNull();
    expect(s.coins).toBeGreaterThan(before);
    expect(s.orders.list.length).toBe(0);
    expect(s.orders.served).toBe(1);
    expect(s.myRecipes.length).toBeGreaterThan(0);
  });
  it('Signaturwunsch: erst die Signatur zählt und wird dabei entdeckt', () => {
    const s = newGame(0);
    const want = { kind: 'sig' as const, sig: 'honey_white' };
    expect(recipeMeetsWant(want, { base: 'white', temp: 'hot', ingredients: ['honey'] })).toBe(true);
    expect(recipeMeetsWant({ kind: 'cookie', dough: 'butter' } as never, { base: 'white', temp: 'hot', ingredients: [] })).toBe(false);
    s.orders.list = [{ id: 3, species: 'crew', want, until: 999 }];
    const res = serveOrderWith(s, 3, { base: 'white', temp: 'hot', ingredients: ['honey'] });
    expect(res?.brewed.newDiscovery).toBe(true);
    expect(s.discovered).toContain('honey_white');
  });
  it('Monsieur Infusé direkt bedienen gibt einen Kritikerstern', () => {
    const s = newGame(0);
    s.critic = { temp: 'hot', aroma: 'sweet', until: 999 };
    expect(serveCritic(s, { base: 'white', temp: 'iced', ingredients: ['honey'] }, () => 0.5)).toBeNull();
    expect(s.critic).not.toBeNull();
    expect(serveCritic(s, { base: 'white', temp: 'hot', ingredients: ['honey'] }, () => 0.5)).not.toBeNull();
    expect(s.critic).toBeNull();
    expect(s.criticStars).toBe(1);
  });
});
