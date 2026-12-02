// Endlosmodus-Messung: wie weit kommen Balancing-Bots?
import { MAP_IDS, TOWERS, Sim, TowerKind, RAID_LEAVES, buildTower, coverage, newSim, step, upgradeTower, MapId } from '../src/game/pirates';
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


const mixed: Plan = { kinds: ['cannon', 'cannon', 'steam', 'mortar', 'spark', 'harpoon', 'cannon', 'samovar', 'mortar'], branch: (k) => (k === 'steam' ? 1 : 0) };
const mixed2: Plan = { kinds: ['cannon', 'cannon', 'mortar', 'steam', 'harpoon', 'spark', 'samovar', 'cannon', 'mortar'], branch: (k) => (k === 'cannon' ? 1 : k === 'mortar' ? 1 : 0) };
const talents = { leaves: 60, shields: 3, discount: 0.15, dmg: 0.15 };
for (const [name, plan] of [['mixed', mixed], ['mixed2', mixed2]] as const) for (const bonus of [undefined, talents]) {
  const out: string[] = [];
  for (const map of MAP_IDS as MapId[]) {
    const s = newSim({ map, mod: null, waves: null, cozy: false, leaves: RAID_LEAVES, bonus });
    let firstLeak = 0;
    for (let t = 0; t < 20000 && !s.over; t += 0.1) {
      act(s, plan); s.breakT = Math.min(s.breakT, 3);
      const sh = s.shields; step(s, 0.1, () => {});
      if (s.shields < sh && !firstLeak) firstLeak = s.wave;
      if (s.wave > 80) break;
    }
    out.push(`${map}: Welle ${s.cleared} (erster Treffer ${firstLeak})`);
  }
  console.log(name, bonus ? 'Talente' : 'ohne', '|', out.join(' · '));
}
