import { describe, expect, it } from 'vitest';
import {
  embark, journeyMarks, buyPerk, journeyAvailable, setJourneyKeep, upgradeKitchen, kitchenMultiplier, cupsCooldown, CUPS_COOLDOWN, finishWeeds, weedsAvailable, weedsUnlocked, toggleDecorHidden, visibleDecor, setDecorVariant, decorVariant, buyUpgrade as buyUp,
  offlineCapHours, offlineEfficiency, chaptersUnlocked, applyOffline, upgradeGreenhouse, greenDecorUnlocked, toggleGreenDecor, setShop, cupsAvailable, finishCups, chooseStory, checkAchievements, achievementMultiplier, setTeapot, teapotUnlocked, availableUpgrades, brew, buildingProduction, buildingStage, buyUpgrade, finishDecor, decorRating, guestRecipe, INGREDIENT_TOPPING, finishGarden, gardenAvailable, gardenBeds, gardenCooldownLeft, harvestPoints, herbUnlocked, GARDEN_BONUS_MAX, GARDEN_COOLDOWN, GARDEN_FULL_POINTS, MOONLILY_AT, nextStageAt, pourAccuracy, buildingCost, buyBuilding, click, deserialize, exportCode, importCode, matchScore,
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
  it('aktiver Bot erreicht das Prototyp-Ziel in 90–150 Minuten', () => {
    const s = newGame(0);
    const rng = seededRng(7);
    const since = { t: 0 };
    let at = -1;
    for (let t = 0; t < 3 * 3600 && at < 0; t++) {
      botStep(s, ACTIVE, 1, rng, since);
      if (s.totalEarned >= PROTOTYPE_GOAL) at = s.time;
    }
    expect(at).toBeGreaterThan(90 * 60);
    expect(at).toBeLessThan(150 * 60);
  });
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
    expect(journeyMarks(s)).toBe(6);
    setJourneyKeep(s, { teapot: false });
    const n = embark(s, 'nebula')!;
    expect(n.coins).toBe(0);
    expect(n.buildings.kettle).toBe(0);
    expect(n.journey.marks).toBe(6);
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
