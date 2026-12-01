import { describe, expect, it } from 'vitest';
import {
  newGame, finishGarden, finishWeeds, finishBaking, finishFishing, pickFish, doughUnlocked, tick, deserialize, serialize, embark, JOURNEY_UNLOCK, GARDEN_FULL_POINTS, buffProdMult,
} from '../src/game/engine';
import { brewSea, BAIT_RARE } from '../src/game/pantry';

describe('v1.19 Vorratskammer', () => {
  it('Garten bringt Kräuter, Unkraut bringt Kompost, Kompost stärkt den Garten', () => {
    const s = newGame(0);
    const a = finishGarden(s, GARDEN_FULL_POINTS);
    expect(s.pantry.items.herbs).toBe(5);
    finishWeeds(s, 20, 0);
    expect(s.pantry.items.compost).toBe(2);
    s.time += 99999;
    const b = finishGarden(s, GARDEN_FULL_POINTS);
    expect(b.boost / a.boost).toBeCloseTo(1.25);
    expect(s.pantry.items.compost).toBe(1);
  });

  it('Kräuter machen das Blech ergiebiger und schalten Teige früher frei; Kekse bringen Köder', () => {
    const s = newGame(0);
    expect(doughUnlocked(s, 'cinnamon')).toBe(false);
    s.pantry.items.herbs = 4; s.pantry.herbsTotal = 8;
    expect(doughUnlocked(s, 'cinnamon')).toBe(true);
    expect(doughUnlocked(s, 'lemon')).toBe(false);
    const n = finishBaking(s, 'butter', 'star', 4, 0);
    expect(n).toBe(10); // 8 × 1,25
    expect(s.pantry.items.herbs).toBe(2);
    expect(s.pantry.items.bait).toBe(2);
    s.pantry.herbsOn = false;
    expect(finishBaking(s, 'butter', 'star', 4, 0)).toBe(8);
  });

  it('Köder machen seltene Fische häufiger, seltene Fische bringen Teezutaten', () => {
    const count = (bait: boolean) => {
      let rare = 0;
      let seed = 1;
      const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let i = 0; i < 4000; i++) {
        const s = newGame(0);
        s.pantry.items.bait = bait ? 1 : 0;
        const f = pickFish(s, 0.95, rng);
        if (['cinnamon', 'eel', 'koi'].includes(f.id)) rare++;
      }
      return rare;
    };
    expect(count(true) / count(false)).toBeGreaterThan(1.6);
    expect(BAIT_RARE).toBeGreaterThan(1);
    const s = newGame(0);
    finishFishing(s, [{ id: 'puffer', size: 10 }, { id: 'eel', size: 60 }, { id: 'koi', size: 50 }, { id: 'teabag', size: 9 }]);
    expect(s.pantry.items).toMatchObject({ seasalt: 1, pearl: 1, koigold: 1 });
  });

  it('Meeresaufguss gibt einen kurzen Schub und ersetzt den laufenden', () => {
    const s = newGame(0);
    s.pantry.items.koigold = 1; s.pantry.items.seasalt = 1;
    expect(brewSea(s, 'pearl')).toBe(false);
    expect(brewSea(s, 'koigold')).toBe(true);
    expect(buffProdMult(s)).toBeCloseTo(2);
    expect(brewSea(s, 'seasalt')).toBe(true);
    expect(buffProdMult(s)).toBeCloseTo(1.15);
  });

  it('Zugänge melden sich als Ereignis; Vorrat bleibt über Speichern und Reisen', () => {
    const s = newGame(0);
    finishGarden(s, 10);
    const ev = tick(s, 1, () => 0.5);
    expect(ev.some((e) => e.type === 'pantry' && e.item === 'herbs')).toBe(true);
    expect(tick(s, 1, () => 0.5).some((e) => e.type === 'pantry')).toBe(false);
    const back = deserialize(serialize(s));
    expect(back.pantry.items.herbs).toBe(s.pantry.items.herbs);
    s.totalEarned = JOURNEY_UNLOCK;
    expect(embark(s, 'nebula')!.pantry.herbsTotal).toBe(s.pantry.herbsTotal);
    const old = JSON.parse(serialize(newGame(0)));
    delete old.pantry;
    expect(deserialize(JSON.stringify(old)).pantry.items.bait).toBe(0);
  });
});
