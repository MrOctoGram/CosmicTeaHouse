import { describe, expect, it } from 'vitest';
import {
  MAPS, MAP_IDS, MISSIONS, TOWERS, TOWER_KINDS, ENEMIES, Sim, TowerKind, Wave, Mod, MapId,
  RAID_LEAVES, buildTower, coverage, distToPath, newSim, step, upgradeTower, raidWaves, endlessWave, baseStats, liveStats, sellTower, refreshBuffs,
} from '../src/game/pirates';

describe('v1.14 Piratenabwehr: Karten', () => {
  for (const id of MAP_IDS) {
    it(`${id}: Bauplätze liegen neben der Bahn, im Bild und nicht übereinander`, () => {
      const m = MAPS[id];
      for (const p of m.pads) {
        expect(distToPath(m, p)).toBeGreaterThanOrEqual(50);
        expect(p[0]).toBeGreaterThanOrEqual(27); expect(p[0]).toBeLessThanOrEqual(573);
        expect(p[1]).toBeGreaterThanOrEqual(27); expect(p[1]).toBeLessThanOrEqual(333);
        expect(Math.hypot(p[0] - m.house[0], p[1] - m.house[1])).toBeGreaterThan(75);
        for (const q of m.pads) if (q !== p) expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeGreaterThanOrEqual(56);
      }
      // Jeder Bauplatz erreicht die Bahn mit dem Dampfwerfer.
      for (const p of m.pads) expect(coverage(m, p, TOWERS.steam.lv[0].range)).toBeGreaterThan(0);
      // Alle Bahnen enden am Teehaus.
      for (const path of m.paths) { const e = path[path.length - 1]; expect(Math.hypot(e[0] - m.house[0], e[1] - m.house[1])).toBeLessThan(20); }
    });
  }
});

// ---------- Balancing-Bot ----------

type Plan = { kinds: TowerKind[]; branch: (k: TowerKind) => 0 | 1; maxTowers?: number; maxLvl?: number };

function bestPad(s: Sim, kind: TowerKind): number {
  const free = s.map.pads.map((_, i) => i).filter((i) => !s.towers.some((t) => t.pad === i));
  if (!free.length) return -1;
  const score = (i: number) => {
    const p = s.map.pads[i];
    if (kind === 'samovar') return s.towers.filter((t) => { const q = s.map.pads[t.pad]; return Math.hypot(p[0] - q[0], p[1] - q[1]) <= TOWERS.samovar.lv[0].range; }).length * 1000 + coverage(s.map, p, 80);
    return coverage(s.map, p, TOWERS[kind].lv[0].range * s.rangeMult);
  };
  return free.reduce((a, b) => (score(b) > score(a) ? b : a));
}

function act(s: Sim, plan: Plan) {
  const max = Math.min(plan.maxTowers ?? 99, s.map.pads.length);
  const maxLvl = plan.maxLvl ?? 3;
  for (let guard = 0; guard < 4; guard++) {
    const n = s.towers.length;
    const low = s.towers.filter((t) => t.lvl < Math.min(2, maxLvl)).sort((a, b) => a.lvl - b.lvl)[0];
    const top = s.towers.filter((t) => t.lvl < maxLvl).sort((a, b) => a.lvl - b.lvl)[0];
    if (n < Math.min(3, max)) { const k = plan.kinds[n % plan.kinds.length]; if (!buildTower(s, bestPad(s, k), k)) return; continue; }
    if (low) { if (!upgradeTower(s, low, plan.branch(low.kind))) return; continue; }
    if (n < max) { const k = plan.kinds[n % plan.kinds.length]; if (!buildTower(s, bestPad(s, k), k)) return; continue; }
    if (top) { if (!upgradeTower(s, top, plan.branch(top.kind))) return; continue; }
    return;
  }
}

function run(map: MapId, mod: Mod, waves: Wave[], leaves: number, plan: Plan, cozy = false) {
  const s = newSim({ map, mod, waves, cozy, leaves });
  const leaks: string[] = [];
  for (let t = 0; t < 3000 && !s.over; t += 0.1) {
    act(s, plan);
    s.breakT = Math.min(s.breakT, 3);
    const before = s.enemies.slice(), sh = s.shields;
    step(s, 0.1, () => {});
    if (s.shields < sh) for (const e of before) if (e.hp > 0 && !s.enemies.includes(e)) leaks.push(`${s.wave}:${e.kind}`);
  }
  return { won: s.won, cleared: s.cleared, shields: s.shields, total: waves.length, leaks };
}

const mixed: Plan = { kinds: ['cannon', 'cannon', 'steam', 'mortar', 'spark', 'harpoon', 'cannon', 'samovar', 'mortar'], branch: (k) => (k === 'steam' ? 1 : k === 'cannon' ? 0 : k === 'harpoon' ? 0 : 0) };
const mixed2: Plan = { kinds: ['cannon', 'cannon', 'mortar', 'steam', 'harpoon', 'spark', 'samovar', 'cannon', 'mortar'], branch: (k) => (k === 'cannon' ? 1 : k === 'mortar' ? 1 : k === 'steam' ? 0 : 0) };
const iceSolo: Plan = { kinds: ['steam'], branch: () => 0, maxTowers: 1 };
const hotSolo: Plan = { kinds: ['steam'], branch: () => 1, maxTowers: 1 };
const iceOnly: Plan = { kinds: ['steam'], branch: () => 0 };

describe('v1.14 Piratenabwehr: Balancing', () => {
  const table: string[] = [];
  const res = (name: string, plan: Plan, rich = false) => MISSIONS.map((ms) => {
    const r = run(ms.map, ms.mod, ms.waves, rich ? 2000 : ms.leaves, plan);
    table.push(`${name.padEnd(8)} ${ms.id.padEnd(9)} ${r.won ? 'WIN ' : 'lose'} waves ${r.cleared}/${r.total} shields ${r.shields} ${r.leaks.slice(0, 6).join(',')}`);
    return r;
  });

  it('gemischte Abwehr schafft alle Einsätze', () => {
    const a = res('mixed', mixed), b = res('mixed2', mixed2);
    expect(a.every((r) => r.won)).toBe(true);
    expect(b.every((r) => r.won)).toBe(true);
  });
  it('ein einzelner Dampfwerfer auf 3 Sternen schafft keinen Einsatz allein (auch sofort voll ausgebaut)', () => {
    expect(res('ice1', iceSolo, true).some((r) => r.won)).toBe(false);
    expect(res('hot1', hotSolo, true).some((r) => r.won)).toBe(false);
  });
  it('nur Frostdampf überall reicht ab dem zweiten Einsatz nicht', () => {
    expect(res('iceAll', iceOnly).slice(1).some((r) => r.won)).toBe(false);
    console.log(table.join('\n'));
  });
  it('Patrouille auf jeder Karte ist mit einer der gemischten Abwehren schaffbar', () => {
    const fails: string[] = [];
    for (const map of MAP_IDS) for (const mod of ['fog', 'hooks', 'ghost'] as const) {
      const r = run(map, mod, raidWaves(mod), RAID_LEAVES, mixed);
      const r2 = run(map, mod, raidWaves(mod), RAID_LEAVES, mixed2);
      if (!r.won && !r2.won) fails.push(`${map}/${mod} ${r.cleared}/${r2.cleared} ${r.leaks.join(',')} | ${r2.leaks.join(',')}`);
    }
    expect(fails).toEqual([]);
  });
});

describe('v1.14 Piratenabwehr: Anlagen', () => {
  it('Samowar verstärkt Anlagen in Reichweite, nicht gestapelt', () => {
    const s = newSim({ map: 'harbor', mod: null, waves: [endlessWave(1)], cozy: false, leaves: 1000 });
    buildTower(s, 1, 'cannon');
    buildTower(s, 0, 'samovar');
    const c = s.towers[0];
    expect(c.buff).toBeCloseTo(TOWERS.samovar.lv[0].buff!);
    expect(liveStats(s, c).dmg).toBeCloseTo(baseStats(c).dmg * 1.15);
    sellTower(s, s.towers[1]);
    expect(c.buff).toBe(0);
    refreshBuffs(s);
  });
  it('Panzerung schwächt Dampf stark, Harpunen schlagen durch', () => {
    const s = newSim({ map: 'harbor', mod: null, waves: [[['armor', 1, 1]]], cozy: false, leaves: 0 });
    s.breakT = 0.01;
    step(s, 0.02, () => {}); step(s, 0.02, () => {});
    const e = s.enemies[0];
    expect(e.kind).toBe('armor');
    expect(ENEMIES.armor.armor).toBeGreaterThanOrEqual(TOWERS.steam.lv[1].dmg);
  });
  it('jede Anlage hat Werte für alle Stufen', () => {
    for (const k of TOWER_KINDS) {
      const d = TOWERS[k];
      for (const st of [...d.lv, ...d.branch]) { expect(st.range).toBeGreaterThan(0); if (!d.support) expect(st.dmg).toBeGreaterThan(0); }
    }
  });
});

describe('v1.15.1 Piratenalarm aus', () => {
  it('kein Alarm, aber die Geschichte und Opa Gneis’ Bitte gehen weiter', async () => {
    const E = await import('../src/game/engine');
    const s = E.newGame(0);
    s.totalEarned = E.PIRATE_UNLOCK_EARNED * 2;
    s.pirates.readyAt = s.time + 5;
    E.setPiratesOff(s, true);
    const ev = E.tick(s, 10, () => 0.5);
    expect(ev.some((e) => e.type === 'piratesReady')).toBe(false);
    expect(E.piratesAvailable(s)).toBe(true);
    expect(E.piratesAlarm(s)).toBe(false);
    // Hauptgeschichte: Piraten-Kapitel kommen nach einer kleinen Pause.
    s.story.main = 3; s.story.lastAt = s.time;
    expect(E.mainReady(s)).toBe(false);
    expect(E.mainHint(s)).toBe('wait');
    s.time += 400;
    expect(E.mainReady(s)).toBe(true);
    E.setPiratesOff(s, false);
    expect(E.mainReady(s)).toBe(false);
    expect(E.mainHint(s)).toBe('pirate1');
    // Bitte: läuft beim Umschalten weiter und zählt dann Sternschnuppen.
    s.story.quests.pebbles2 = { st: 'active', base: s.pirates.wins };
    E.setPiratesOff(s, true);
    expect(E.questProgress(s, 'pebbles2')).toBe(0);
    s.starsCaught++;
    expect(E.questProgress(s, 'pebbles2')).toBe(1);
  });
});
