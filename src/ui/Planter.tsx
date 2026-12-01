// v1.20 Pflanztisch im Gewächshaus: Samen einpflanzen, wachsen sehen, ernten, kreuzen.
import { useState } from 'preact/hooks';
import {
  POTS_MAX, PLANTS, PlantId, crossPartners, harvestPot, plantDef, plantSeed, potCount, potLeft, potProgress, potReady, potStage, seedCount, syncPots,
} from '../game/herbarium';
import { game, notify, settings } from '../store';
import { formatNumber } from '../i18n/numbers';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { clock } from './Minigames';
import { PlantArt } from './PlantArt';
import { closeModal, openModal, toast } from './uistate';

const INK = '#3B2A2F';

function shortTime(ms: number): string {
  const s = Math.ceil(ms / 1000);
  if (s >= 3600) { const h = Math.floor(s / 3600); const m = Math.ceil((s % 3600) / 60); return m ? `${h} h ${m} min` : `${h} h`; }
  return clock(s);
}

/** Kleine Verbindung zwischen zwei Töpfen, die sich kreuzen können. */
function CrossLink() {
  return (
    <svg class="pl-link" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20 q-9 -6 -9 -12 q0 -4 4 -4 q3 0 5 3 q2 -3 5 -3 q4 0 4 4 q0 6 -9 12 z" fill="#F2B5B0" stroke={INK} stroke-width="2" stroke-linejoin="round" />
    </svg>
  );
}

export function PlanterModal() {
  const { L, fill } = useL();
  const D = L.dex.plants;
  const now = Date.now();
  syncPots(game);
  const pots = game.plants.pots;
  const open = potCount(game);
  const [pick, setPick] = useState<number | null>(null);
  const [pop, setPop] = useState<{ idx: number; text: string; gold: boolean } | null>(null);
  const seeds = PLANTS.filter((p) => seedCount(game, p.id) > 0);
  const num = (n: number) => formatNumber(n, settings.numberFormat, settings.lang, L);

  const plant = (idx: number, id: PlantId) => {
    if (!plantSeed(game, idx, id, Date.now())) return;
    play('page');
    setPick(null);
    notify();
  };
  const harvest = (idx: number) => {
    const r = harvestPot(game, idx, Date.now());
    if (!r) return;
    const name = D.list[r.plant].name;
    play(r.gold || r.cross ? 'star' : 'catch');
    setPop({ idx, text: r.gold ? fill(D.harvestedGold, { name }) : fill(D.harvested, { name }), gold: r.gold });
    window.setTimeout(() => setPop((p) => (p?.idx === idx ? null : p)), 2200);
    toast(`${r.gold ? fill(D.harvestedGold, { name }) : fill(D.harvested, { name })} ${fill(D.harvestMore, { herbs: r.herbs, coins: num(r.coins) })}`, 'good', `harvest-${idx}`);
    if (r.cross) toast(fill(D.crossFound, { name: D.list[r.cross].name }), 'ach', 'cross');
    notify();
  };

  const slots = Array.from({ length: POTS_MAX }, (_, i) => i);
  const crossAt = (i: number) => crossPartners(game, i, now).some((c) => c.idx === i + 1);
  return (
    <Modal title={D.table} wide>
      <p class="muted small-text">{D.tableIntro}</p>
      <ol class="pl-row">
        {slots.map((i) => {
          const pot = pots[i] ?? null;
          const locked = i >= open && !pot;
          const ready = potReady(game, pot, now);
          return (
            <li key={i} class={`pl-pot card ${locked ? 'locked' : ''} ${ready ? 'ready' : ''} ${pick === i ? 'on' : ''}`}>
              <span class="pl-num small-text">{fill(D.pot, { n: i + 1 })}</span>
              <div class="pl-art">
                {pot ? <PlantArt id={pot.plant} stage={potStage(game, pot, now)} class={`pl-plant ${ready ? 'bloom' : ''}`} />
                  : <svg class="pl-plant" viewBox="-50 -116 100 136" aria-hidden="true"><g stroke={INK} stroke-width="3" stroke-linejoin="round" opacity={locked ? 0.35 : 1}><path d="M-24 -4 h48 l-6 22 q-18 4 -36 0 z" fill="#C8693F" /><rect x="-28" y="-12" width="56" height="10" rx="3" fill="#D9824F" /></g></svg>}
                {pop?.idx === i && <span class={`pl-pop ${pop.gold ? 'gold' : ''}`}>{pop.text}</span>}
              </div>
              {locked ? <span class="small-text muted pl-state">{D.lockedPot}</span>
                : pot ? (<>
                  <strong class="pl-name">{D.list[pot.plant].name}</strong>
                  {ready ? <button type="button" class="btn small primary" onClick={() => harvest(i)}>{D.harvest}</button> : (<>
                    <span class="pl-bar" aria-hidden="true"><i style={{ width: `${100 * potProgress(game, pot, now)}%` }} /></span>
                    <span class="small-text muted pl-state">{fill(D.growing, { t: shortTime(potLeft(game, pot, now)) })}</span>
                  </>)}
                </>) : (
                  <button type="button" class="btn small" disabled={!seeds.length} onClick={() => setPick(pick === i ? null : i)}>{D.plantHere}</button>
                )}
              {crossAt(i) && <span class="pl-cross" title={D.crossHint}><CrossLink /></span>}
            </li>
          );
        })}
      </ol>
      {pick !== null && (
        <fieldset class="pl-seeds">
          <legend>{D.choose}</legend>
          <div class="pl-seed-list">
            {seeds.map((p) => (
              <button key={p.id} type="button" class="pl-seed card" onClick={() => plant(pick, p.id)}>
                <PlantArt id={p.id} stage={4} class="pl-seed-art" />
                <strong>{D.list[p.id].name}</strong>
                <span class="small-text muted">{fill(D.have, { n: seedCount(game, p.id) })} · {shortTime(plantDef(p.id).minutes * 60_000)}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <section class="pl-inv">
        <h4>{D.seeds}</h4>
        {seeds.length ? (
          <ul class="pl-inv-list">
            {seeds.map((p) => <li key={p.id}><PlantArt id={p.id} stage={0} pot={false} class="pl-inv-art" /><span>{D.list[p.id].name}</span><b>{seedCount(game, p.id)}</b></li>)}
          </ul>
        ) : <p class="muted small-text">{D.noSeeds}</p>}
      </section>
      <div class="row dex-foot">
        <button type="button" class="btn ghost" onClick={() => { closeModal(); openModal({ kind: 'dex', book: 'plants' }); }}>{L.dex.books.plants.title}</button>
        <button type="button" class="btn ghost" onClick={closeModal}>{L.ui.close}</button>
      </div>
    </Modal>
  );
}

/** Töpfe als Teil der Gewächshaus-Szene (800×420): ein Regalbrett mit den Pflanzen des Pflanztischs. */
export function PlanterShelf({ x = 556, y = 236, w = 210 }: { x?: number; y?: number; w?: number }) {
  const now = Date.now();
  const pots = game.plants.pots;
  const n = Math.max(potCount(game), pots.length);
  if (!n) return null;
  const step = w / n;
  return (
    <g class="planter-shelf" aria-hidden="true">
      <rect x={x - 8} y={y} width={w + 16} height="9" rx="3" fill="#B9855A" stroke={INK} stroke-width="3" />
      <path d={`M${x + 6} ${y + 9} l6 14 M${x + w - 6} ${y + 9} l-6 14`} stroke={INK} stroke-width="3" stroke-linecap="round" />
      {Array.from({ length: n }, (_, i) => {
        const pot = pots[i];
        const cx = x + step * (i + 0.5);
        return (
          <g key={i} transform={`translate(${cx - 20} ${y - 52})`}>
            {pot ? <PlantArt id={pot.plant} stage={potStage(game, pot, now)} width="40" height="54" />
              : <svg width="40" height="54" viewBox="-50 -116 100 136"><g stroke={INK} stroke-width="3" stroke-linejoin="round"><path d="M-24 -4 h48 l-6 22 q-18 4 -36 0 z" fill="#C8693F" /><rect x="-28" y="-12" width="56" height="10" rx="3" fill="#D9824F" /></g></svg>}
            {potReady(game, pot ?? null, now) && <circle cx="34" cy="6" r="5" fill="#FFE08A" stroke={INK} stroke-width="2" class="planter-ping" />}
          </g>
        );
      })}
    </g>
  );
}
