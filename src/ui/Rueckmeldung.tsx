// v1.23 Rückmeldung: Spar-Balken an Gebäuden, Produktionsverlauf und Rekorde in der Statistik.
import { useEffect, useState } from 'preact/hooks';
import { FishId, tps } from '../game/engine';
import { cellarLegends } from '../game/cellar';
import { game } from '../store';
import { useL } from './hooks';
import { HISTORY_STEP, Sample, loadHistory, recordSample, sparkPath } from './history';

/** Wie viel vom Preis schon zusammen ist. */
export function AffordBar({ cost }: { cost: number }) {
  const { L, fill, pct } = useL();
  const p = Math.max(0, Math.min(1, game.coins / Math.max(1, cost)));
  return (
    <span class="afford" title={fill(L.rueck.afford, { pct: pct(Math.floor(p * 100) / 100) })}>
      <span class="afford-bar" aria-hidden="true"><i style={{ width: `${p * 100}%` }} /></span>
    </span>
  );
}

/** Nimmt alle 5 Minuten einen Messpunkt auf (auch direkt beim Start). */
export function useHistorySampler(): void {
  useEffect(() => {
    const take = () => recordSample(tps(game));
    const first = setTimeout(take, 20_000);
    const id = setInterval(take, HISTORY_STEP);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);
}

export function StatsCurve() {
  const { L, f, fill } = useL();
  const [list] = useState<Sample[]>(() => loadHistory());
  const W = 320, H = 80;
  const d = sparkPath(list, W, H);
  return (
    <section class="stats-curve">
      <h3>{L.rueck.curve}</h3>
      {d ? (
        <>
          <svg viewBox={`-4 -4 ${W + 8} ${H + 8}`} class="spark" role="img" aria-label={`${L.rueck.curve}: ${fill(L.rueck.curveFrom, { a: f(list[0].v) })} ${fill(L.rueck.curveTo, { b: f(list[list.length - 1].v) })}`}>
            <path d={`${d} L${W} ${H} L0 ${H} Z`} class="spark-fill" />
            <path d={d} class="spark-line" />
          </svg>
          <p class="small-text spark-labels"><span>{fill(L.rueck.curveFrom, { a: f(list[0].v) })}</span><span>{fill(L.rueck.curveTo, { b: f(list[list.length - 1].v) })}</span></p>
          <p class="small-text muted">{L.rueck.curveHint}</p>
        </>
      ) : <p class="small-text muted">{L.rueck.curveEmpty}</p>}
    </section>
  );
}

export function StatsRecords() {
  const { L, f, fill } = useL();
  const R = L.rueck.rec;
  const peak = Math.max(tps(game), ...loadHistory().map((s) => s.v));
  const caught = Object.entries(game.fishing.caught) as [FishId, { n: number; best: number }][];
  const top = caught.sort((a, b) => b[1].best - a[1].best)[0];
  const rows: [string, string][] = [
    [R.tps, `${f(peak)}/s`],
    [R.fish, top ? fill(L.rueck.fishRecord, { fish: L.v1.fishing.fish[top[0]].name, n: top[1].best }) : R.fishNone],
    [R.pirates, String(game.pirates.best)],
    [R.cookies, f(game.bakery.total)],
    [R.orders, f(game.orders.served)],
    [R.legends, String(cellarLegends(game))],
    [R.journeys, String(game.journey.count)],
    [R.stars, f(game.starsCaught)],
  ];
  return (
    <section class="stats-records">
      <h3>{L.rueck.records}</h3>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
  );
}
