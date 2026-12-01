// v1.33 Teehaus-Ausbau: Karte über den Gebäuden mit der nächsten Ausbaustufe.
import { HOUSE_MAX, buildHouse, canBuildHouse, houseMultiplier, houseNext, totalBuildings } from '../game/engine';
import { game, notify } from '../store';
import { play } from '../audio';
import { useL } from './hooks';
import { AffordBar } from './Rueckmeldung';
import { celebrate } from './Juice';
import { toast, ui } from './uistate';

export function HouseCard() {
  const { L, f, fill, pct } = useL();
  const H = L.house;
  const stage = game.house ?? 1;
  const total = totalBuildings(game);
  // Erst zeigen, wenn das Teehaus schon ein wenig lebt.
  if (stage === 1 && total < 10) return null;
  const next = houseNext(game);
  const can = canBuildHouse(game);
  const build = () => {
    if (!buildHouse(game)) return;
    const name = H.names[game.house - 1];
    play('discover');
    ui.place = 'shop';
    ui.tab = 'shop';
    notify();
    setTimeout(() => celebrate('big'), 300);
    toast(fill(H.built, { name }), 'good', 'house');
  };
  return (
    <section class={`house-card ${can ? 'ready' : ''}`} aria-labelledby="house-title">
      <div class="house-head">
        <h3 id="house-title">{H.title}</h3>
        <span class="small-text muted">{fill(H.stage, { n: stage, max: HOUSE_MAX, name: H.names[stage - 1] })}</span>
      </div>
      <ol class="house-steps" aria-hidden="true">
        {H.names.map((_, i) => <li key={i} class={i < stage ? 'done' : i === stage ? 'next' : ''} />)}
      </ol>
      {next ? (
        <>
          <p class="house-next"><strong>{fill(H.next, { name: H.names[next.stage - 1] })}</strong></p>
          {H.descs[next.stage] && <p class="small-text house-desc">{H.descs[next.stage]}</p>}
          <p class={`small-text ${total >= next.need ? 'good' : 'muted'}`}>{fill(H.needs, { n: Math.min(total, next.need), need: next.need })}</p>
          <div class="house-buy">
            <button type="button" class={`btn ${can ? 'primary' : ''}`} disabled={!can} onClick={build}>{H.build} · {f(next.cost)}</button>
            {!can && total >= next.need && <AffordBar cost={next.cost} />}
          </div>
        </>
      ) : <p class="small-text good"><strong>{stage >= HOUSE_MAX ? H.done : H.soon}</strong></p>}
      {stage > 1 && <p class="small-text muted">{fill(H.bonus, { pct: `+${pct(houseMultiplier(game) - 1)}` })}</p>}
    </section>
  );
}
