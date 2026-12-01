// Simulation über das Große Fest hinaus: erstes Fest, Neuer Aufguss, zweites Fest.
import { newGame, GameState, marksForLifetime, lifetimeTotal, grandGoal, tps } from '../src/game/engine';
import { ACTIVE, botStep, journeyBotStep, seededRng } from '../src/game/bot';
import { celebrateFest, festReady, newSteep, steepMultiplier } from '../src/game/finale';
import { formatNumber, formatTime } from '../src/i18n/numbers';
import { de } from '../src/i18n/de';
const fmt = (n: number) => formatNumber(n, 'abbr', 'de', de);
const ft = (n: number) => formatTime(n, de);
declare const process: { argv: string[] };
const hours = Number(process.argv[2] ?? 40);
const verbose = process.argv.includes('-v');
const probe = process.argv.includes('-p');
const marks = [2000, 3000, 4000, 5000, 6000];
let mi = 0;
let s: GameState = newGame(0);
const rng = seededRng(7);
let since = { t: 0 };
let runStart = 0;
let steepAt = -1;
const DT = 2;
for (let t = 0; t < hours * 3600; t += DT) {
  botStep(s, ACTIVE, DT, rng, since);
  if (t % 60 !== 0) continue;
  if (probe && steepAt >= 0) {
    const r = marksForLifetime(lifetimeTotal(s), s);
    while (mi < marks.length && r >= marks[mi]) { console.log(`${ft(t).padEnd(14)} Reichweite ${marks[mi]} nach ${ft(t - steepAt)}`); mi++; }
    if (mi >= marks.length) break;
  }
  if (festReady(s) && !(probe && steepAt >= 0)) {
    const n = s.grand.aufguss;
    celebrateFest(s, 0, t * 1000);
    console.log(`${ft(t).padEnd(14)} Fest ${n} gefeiert${steepAt >= 0 ? ` (${ft(t - steepAt)} nach dem Neuen Aufguss)` : ''}`);
    if (n >= 2 && !probe) break;
    const next = newSteep(s);
    if (next) {
      s = next;
      since = { t: 0 };
      runStart = t;
      steepAt = t;
      console.log(`${ft(t).padEnd(14)} Neuer Aufguss, Aufgussstärke ×${steepMultiplier(s)}`);
    }
    continue;
  }
  const next = journeyBotStep(s, t - runStart);
  if (next) {
    if (verbose || steepAt >= 0) console.log(`${ft(t).padEnd(14)} Reise ${String(next.journey.count).padStart(2)} nach ${ft(t - runStart).padEnd(12)} Marken ${next.journey.marksTotal} TpS ${fmt(tps(s))}`);
    s = next;
    since = { t: 0 };
    runStart = t;
  }
}
console.log(`Ende: Aufguss ${s.grand.aufguss}, gefeiert ${s.grand.celebrated}, Reichweite ${marksForLifetime(lifetimeTotal(s), s)} von ${grandGoal(s)}`);
