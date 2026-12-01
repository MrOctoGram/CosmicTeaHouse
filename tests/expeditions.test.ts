import { describe, expect, it } from 'vitest';
import { newGame, deserialize, serialize, embark, tick, JOURNEY_UNLOCK, ACHIEVEMENTS, globalMultiplier } from '../src/game/engine';
import {
  PLANETS, harborUnlocked, syncHarbor, startTrip, collectTrip, tripDuration, tripFinds, planetVisible, freeShip, ships,
  upgradeHarbor, HARBOR_COSTS, returnedNews, brewFar, FAR_BUFF, atlasMultiplier, checkPlan, crewSeats, CARDS_PER_PLANET,
} from '../src/game/expeditions';
import { cellarStage, refineTea, storeTea, cellarNextIn, cellarReward } from '../src/game/cellar';
import { SIGNATURES } from '../src/game/data';

const H = 3_600_000;
const rng0 = () => 0.99; // nie Glücksfund
function ready(now = 1e12) {
  const s = newGame(now);
  s.arrived.vexari = 1;
  s.arrived.glorbs = 1;
  syncHarbor(s);
  return s;
}

describe('Tee-Expeditionen', () => {
  it('Hafen öffnet mit Z’ix und bleibt offen', () => {
    const s = newGame();
    expect(harborUnlocked(s)).toBe(false);
    s.arrived.vexari = 1;
    const ev = tick(s, 0.1, Math.random, false);
    expect(ev.some((e) => e.type === 'harbor')).toBe(true);
    delete s.arrived.vexari;
    expect(harborUnlocked(s)).toBe(true);
  });

  it('eine Reise läuft in echter Zeit und bringt Funde, Münzen und eine Postkarte', () => {
    const now = 1e12;
    const s = ready(now);
    const t = startTrip(s, { planet: 'candy', crew: ['glorbs'], herbs: false, cookies: false }, now)!;
    expect(t).toBeTruthy();
    expect(t.end - t.start).toBe(10 * 60_000);
    expect(collectTrip(s, t.id, now + 60_000, rng0)).toBeNull();
    expect(returnedNews(s, now + 11 * 60_000)).toEqual(['candy']);
    expect(returnedNews(s, now + 12 * 60_000)).toEqual([]);
    const r = collectTrip(s, t.id, now + 11 * 60_000, rng0)!;
    // 2 Grundfunde + Blubb mag Eis
    expect(r.n).toBe(3);
    expect(s.expeditions.stock.kandis).toBe(3);
    expect(r.firstVisit).toBe(true);
    expect(r.card).toBe(0);
    expect(s.expeditions.planets).toContain('candy');
    expect(s.expeditions.trips).toHaveLength(0);
  });

  it('Postkarten kommen der Reihe nach, danach zufällig', () => {
    const s = ready();
    let now = 1e12;
    const cards: number[] = [];
    for (let i = 0; i < CARDS_PER_PLANET + 1; i++) {
      const t = startTrip(s, { planet: 'candy', crew: ['crew'], herbs: false, cookies: false }, now)!;
      now = t.end;
      const r = collectTrip(s, t.id, now, () => 0.5)!;
      cards.push(r.card);
      if (i === CARDS_PER_PLANET) expect(r.newCard).toBe(false);
    }
    expect(cards.slice(0, 3)).toEqual([0, 1, 2]);
  });

  it('Crew-Eigenheiten, Proviant und Heimvorteil wirken', () => {
    const s = ready();
    s.pantry.items.herbs = 4;
    s.pantry.items.bait = 4;
    const base = tripDuration(s, { planet: 'cloud', crew: ['glorbs'], herbs: false, cookies: false });
    expect(tripDuration(s, { planet: 'cloud', crew: ['crew'], herbs: false, cookies: false })).toBe(Math.round(base * 0.85));
    expect(tripDuration(s, { planet: 'cloud', crew: ['glorbs'], herbs: true, cookies: false })).toBe(Math.round(base * 0.8));
    expect(tripFinds(s, { planet: 'cloud', crew: ['crew'], herbs: false, cookies: true })).toBe(4); // 2 + Ada mag Blüte + Kekse
    s.journey.sector = 'frost';
    s.journey.visited = ['home', 'frost'];
    expect(tripFinds(s, { planet: 'comet', crew: ['crew'], herbs: false, cookies: false })).toBe(3); // 2 + Heimvorteil
    // Proviant wird verbraucht, mit Opa Gneis nicht
    startTrip(s, { planet: 'cloud', crew: ['crew'], herbs: true, cookies: true }, 0);
    expect(s.pantry.items.herbs).toBe(2);
    expect(s.pantry.items.bait).toBe(2);
  });

  it('Gneis spart Proviant, Ink bringt Sternensalz, Glücksfund verdoppelt', () => {
    const s = ready();
    s.arrived.pebbles = 1; s.arrived.squids = 1;
    s.expeditions.level = 2;
    s.pantry.items.herbs = 2;
    const t = startTrip(s, { planet: 'whisper', crew: ['pebbles', 'squids'], herbs: true, cookies: false }, 0);
    expect(t).toBeNull(); // Flüstersee ist ohne Stille Bahn unbekannt
    const t2 = startTrip(s, { planet: 'smoke', crew: ['pebbles', 'squids'], herbs: true, cookies: false }, 0)!;
    expect(s.pantry.items.herbs).toBe(2);
    const r = collectTrip(s, t2.id, t2.end, () => 0)!;
    expect(r.lucky).toBe(true);
    expect(r.n).toBe(2 * 3); // (2 + Gneis mag Stein) × 2
    expect(r.sea).toEqual({ item: 'seasalt', n: 1 });
  });

  it('Schiffe, Plätze und Ausbau', () => {
    const s = ready();
    expect(ships(s)).toEqual(['saucer']);
    expect(crewSeats(s)).toBe(2);
    s.coins = 1e12;
    for (let i = 1; i < HARBOR_COSTS.length; i++) expect(upgradeHarbor(s)).toBe(true);
    expect(upgradeHarbor(s)).toBe(false);
    expect(ships(s)).toEqual(['saucer', 'jug', 'sugar']);
    expect(crewSeats(s)).toBe(3);
    startTrip(s, { planet: 'candy', crew: ['vexari'], herbs: false, cookies: false }, 0);
    expect(freeShip(s, 'cloud')).toBe('jug');
    expect(checkPlan(s, { planet: 'cloud', crew: ['vexari'], herbs: false, cookies: false })).toBe('crew');
  });

  it('Sektoren decken Planeten auf, der Teegarten braucht die Hauptgeschichte', () => {
    const s = ready();
    expect(PLANETS.filter((p) => planetVisible(s, p.id)).map((p) => p.id)).toEqual(['candy', 'cloud', 'smoke']);
    s.journey.visited = ['home', 'nebula'];
    expect(planetVisible(s, 'glimmer')).toBe(true);
    s.expeditions.planets = ['candy', 'cloud', 'smoke', 'glimmer', 'mycel', 'comet', 'aurora', 'cinnamon'];
    expect(planetVisible(s, 'garden')).toBe(false);
    s.story.main = 8;
    expect(planetVisible(s, 'garden')).toBe(true);
    expect(freeShip(s, 'garden')).toBe('black');
  });

  it('Fernaufguss und Atlas-Bonus', () => {
    const s = ready();
    s.expeditions.stock.cinnamon = 1;
    expect(brewFar(s, 'cinnamon')).toBe(true);
    expect(s.buffs.find((b) => b.id === FAR_BUFF)?.clickMult).toBe(4);
    expect(brewFar(s, 'cinnamon')).toBe(false);
    const before = globalMultiplier(s);
    s.expeditions.planets = ['candy', 'cloud'];
    expect(atlasMultiplier(s)).toBeCloseTo(1.02);
    expect(globalMultiplier(s) / before).toBeCloseTo(1.02);
  });

  it('veredelter Tee im Keller reift doppelt so schnell', () => {
    const s = ready();
    s.kitchen.level = 2;
    s.discovered = [SIGNATURES[0].id];
    s.buildings.kettle = 100;
    expect(storeTea(s, 0, SIGNATURES[0].id, 0)).toBe(true);
    s.expeditions.stock.kandis = 1;
    expect(refineTea(s, 0, 'kandis', 2 * H)).toBe(true);
    const slot = s.cellar.slots[0]!;
    // 2 Std. normal + 1 Std. doppelt = 4 Std. Reife → Edel
    expect(cellarStage(slot, 3 * H)).toBe(2);
    expect(cellarNextIn(slot, 3 * H)).toBe(4 * H);
    expect(cellarReward(s, slot, 3 * H)).toBeGreaterThan(0);
    expect(refineTea(s, 0, 'kandis', 3 * H)).toBe(false);
  });

  it('bleibt über die Sternenreise erhalten, der Hafen beginnt neu', () => {
    const s = ready();
    s.totalEarned = JOURNEY_UNLOCK;
    s.expeditions.level = 4;
    s.expeditions.stock.morel = 5;
    s.expeditions.planets = ['candy'];
    startTrip(s, { planet: 'candy', crew: ['glorbs'], herbs: false, cookies: false }, 0);
    const n = embark(s, 'nebula')!;
    expect(n.expeditions.level).toBe(1);
    expect(n.expeditions.stock.morel).toBe(5);
    expect(n.expeditions.trips).toHaveLength(1);
    expect(harborUnlocked(n)).toBe(true);
  });

  it('alte Spielstände laden ohne Expeditionen', () => {
    const s = newGame();
    const raw = JSON.parse(serialize(s));
    delete raw.expeditions;
    const d = deserialize(JSON.stringify(raw));
    expect(d.expeditions.level).toBe(1);
    expect(d.expeditions.trips).toEqual([]);
    expect(ACHIEVEMENTS.some((a) => a.id === 'expSecret')).toBe(true);
  });
});
