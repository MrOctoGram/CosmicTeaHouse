// Langzeit-Simulation über viele Reisen: Wie lange dauert es bis zum Großen Teehaus?
import { newGame, GameState, marksForLifetime, lifetimeTotal, GRAND_GOAL_MARKS, tps } from '../src/game/engine';
import { ACTIVE, botStep, journeyBotStep, seededRng } from '../src/game/bot';
import { formatNumber, formatTime } from '../src/i18n/numbers';
import { de } from '../src/i18n/de';
const fmt = (n: number) => formatNumber(n, 'abbr', 'de', de);
const ft = (n: number) => formatTime(n, de);
declare const process: { argv: string[] };
const hours = Number(process.argv[2] ?? 24);
let s: GameState = newGame(0);
const rng = seededRng(7);
let since = { t: 0 };
let runStart = 0;
let finaleAt = -1;
const DT = 2;
for (let t = 0; t < hours * 3600; t += DT) {
  botStep(s, ACTIVE, DT, rng, since);
  if (finaleAt < 0 && marksForLifetime(lifetimeTotal(s), s) >= GRAND_GOAL_MARKS) finaleAt = t;
  if (t % 60 === 0) {
    const next = journeyBotStep(s, t - runStart);
    if (next) {
      console.log(`${ft(t).padEnd(14)} Reise ${String(next.journey.count).padStart(2)} nach ${ft(t - runStart).padEnd(12)} verdient ${fmt(s.totalEarned).padEnd(10)} Marken ${next.journey.marksTotal} (frei ${next.journey.marks}) Einträge ${next.journey.perks.length} TpS ${fmt(tps(s))}`);
      s = next;
      since = { t: 0 };
      runStart = t;
    }
  }
}
console.log(`Großes Teehaus (${GRAND_GOAL_MARKS} Marken): ${finaleAt >= 0 ? ft(finaleAt) : 'nicht erreicht'} · Marken jetzt ${marksForLifetime(lifetimeTotal(s), s)}`);
