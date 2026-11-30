import { newGame, tps, GameState } from '../src/game/engine';
import { ACTIVE, CASUAL, BotProfile, botStep, seededRng } from '../src/game/bot';
import { SPECIES, PROTOTYPE_GOAL, BUILDINGS } from '../src/game/data';
import { formatNumber, formatTime } from '../src/i18n/numbers';
import { de } from '../src/i18n/de';
const fmt = (n: number) => formatNumber(n, 'words', 'de', de);
const fmtTime = (n: number) => formatTime(n, de);

function run(name: string, p: BotProfile, maxSeconds: number) {
  const s: GameState = newGame(0);
  const rng = seededRng(7);
  const since = { t: 0 };
  const marks = [60, 600, 1800, 3600, 5400, 7200, 10800];
  const firstBuy: Record<string, number> = {};
  const arrivals: Record<string, number> = {};
  let goalAt = -1;
  console.log(`\n=== ${name} ===`);
  for (let t = 0; t < maxSeconds; t++) {
    botStep(s, p, 1, rng, since);
    for (const b of BUILDINGS) if (s.buildings[b.id] > 0 && firstBuy[b.id] === undefined) firstBuy[b.id] = s.time;
    for (const sp of SPECIES) if (s.arrived[sp.id] !== undefined && arrivals[sp.id] === undefined) arrivals[sp.id] = s.time;
    if (goalAt < 0 && s.totalEarned >= PROTOTYPE_GOAL) goalAt = s.time;
    if (marks.includes(s.time)) console.log(`t=${fmtTime(s.time)}  TpS=${fmt(tps(s))}  gesamt=${fmt(s.totalEarned)}  Karte=${s.menu.filter(Boolean).length}  Rezepte=${s.discovered.length}`);
  }
  console.log('Erstes Gebäude:', Object.entries(firstBuy).map(([k, v]) => `${k} ${fmtTime(v)}`).join(', '));
  console.log('Ankunft Spezies:', Object.entries(arrivals).map(([k, v]) => `${k} ${fmtTime(v)}`).join(', '));
  console.log('Prototyp-Ziel (100 Mio.):', goalAt >= 0 ? fmtTime(goalAt) : 'nicht erreicht');
}

run('Aktiv (4 Klicks/s, fängt Sternschnuppen, prüft alle 5 s)', ACTIVE, 10800);
run('Gelegentlich (0,5 Klicks/s, prüft alle 2 min)', CASUAL, 10800);
