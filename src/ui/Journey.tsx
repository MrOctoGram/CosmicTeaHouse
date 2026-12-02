// Sternenreise (Prestige): aufbrechen in einen neuen Sektor, Reisetagebuch mit Vorteilen, Sektoren und Souvenirs.
import { useState, useEffect } from 'preact/hooks';
import {
  grandGoal, JOURNEY_UNLOCK, JourneyKeep, MARK_BONUS, PERKS, PERK_BRANCHES, SECTORS, SOUVENIRS, SectorId, TREASURE_BONUS, buyPerk,
  buyTreasure, embark, hasPerk, journeyAvailable, journeyMarks, journeyMultiplier, lifetimeTotal, marksForLifetime, nextMarkIn, perkOpen,
  setJourneyAuto, setJourneyKeep, treasureCost,
} from '../game/engine';
import { game, notify, replaceGame } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { FestJourneyBox } from './Festival';
import { useL } from './hooks';
import { closeModal, toast, ui } from './uistate';
import { PlaceIntro } from './Intro';
import { FarTab } from './Far';
import { fmtDecimal } from '../i18n/numbers';

const INK = '#3B2A2F';
const SECTOR_COLORS: Record<SectorId, [string, string]> = {
  home: ['#232650', '#F2B5B0'],
  nebula: ['#3E5C6E', '#9CC08B'],
  frost: ['#2E4A7A', '#E6F7FA'],
  ember: ['#5A2A2A', '#FFB45A'],
  quiet: ['#1E2040', '#C9D7F2'],
};

/** Kleines Planetenbild für jeden Sektor. */
function SectorArt({ id }: { id: SectorId }) {
  const [sky, planet] = SECTOR_COLORS[id];
  return (
    <svg class="sector-art" viewBox="0 0 120 70" aria-hidden="true">
      <rect width="120" height="70" rx="10" fill={sky} />
      <g fill="#FFF8D6">{[[14, 12], [96, 18], [70, 8], [24, 52], [108, 56]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.4 : 2} />)}</g>
      <circle cx="60" cy="38" r="20" fill={planet} stroke={INK} stroke-width="3" />
      {id === 'home' && <ellipse cx="60" cy="40" rx="34" ry="7" fill="none" stroke="#F2B5B0" stroke-width="3" transform="rotate(-12 60 40)" />}
      {id === 'nebula' && <path d="M8 50 q20 -14 40 -2 q20 10 40 -4 q16 -8 26 0" fill="none" stroke="#C9E8D2" stroke-width="5" opacity="0.7" />}
      {id === 'frost' && <path d="M52 30 l8 -8 l8 8 l-8 8 z M44 44 l4 -4 l4 4 l-4 4 z" fill="#FFFFFF" stroke={INK} stroke-width="1.5" />}
      {id === 'ember' && <path d="M60 22 q10 10 4 20 q-4 6 -8 0 q-6 -10 4 -20 z" fill="#E86A3A" stroke={INK} stroke-width="1.5" />}
      {id === 'quiet' && <path d="M48 34 a12 12 0 1 0 18 -10 a9 9 0 1 1 -18 10 z" fill="#FFF0B3" stroke={INK} stroke-width="1.5" />}
    </svg>
  );
}

function GoTab() {
  const { L, f, fill } = useL();
  const [target, setTarget] = useState<SectorId>(() => SECTORS.find((s) => !game.journey.visited.includes(s)) ?? 'home');
  const [confirm, setConfirm] = useState(false);
  const j = game.journey;
  const can = journeyAvailable(game);
  const marks = journeyMarks(game);
  const keep = j.keep;
  const toggleKeep = (k: keyof JourneyKeep) => { setJourneyKeep(game, { [k]: !keep[k] }); play('page'); notify(); };
  const go = () => {
    const next = embark(game, target);
    if (!next) return;
    play('discover');
    closeModal();
    ui.place = 'shop';
    replaceGame(next);
    toast(fill(L.journey.arrived, { name: L.journey.sectors[target].name, n: next.journey.marks }), 'good');
  };
  return (
    <div class="journey-go">
      <p>{L.journey.intro}</p>
      <p class="muted small-text">{fill(L.journey.current, { name: L.journey.sectors[j.sector].name })}</p>
      <MarkMeter />
      <FestJourneyBox />
      {!can && <p class="garden-wait">{fill(L.journey.locked, { n: f(JOURNEY_UNLOCK), have: f(game.totalEarned) })}</p>}
      {can && (<>
        <p><strong>{fill(L.journey.gain, { n: marks })}</strong> <span class="muted small-text">{L.journey.gainHint}</span></p>
        <h3>{L.journey.chooseSector}</h3>
        <div class="sector-grid" role="radiogroup" aria-label={L.journey.chooseSector}>
          {SECTORS.map((id) => {
            const seen = j.visited.includes(id);
            return (
              <button key={id} type="button" role="radio" aria-checked={target === id} class={`sector-card ${target === id ? 'on' : ''}`} onClick={() => { setTarget(id); setConfirm(false); }}>
                <SectorArt id={id} />
                <strong>{L.journey.sectors[id].name}</strong>
                <span class="small-text">{L.journey.sectors[id].desc}</span>
                <span class="small-text muted">
                  {seen ? L.journey.visited : id !== 'home' ? fill(L.journey.souvenir, { name: L.inventory.extras[SOUVENIRS[id as Exclude<SectorId, 'home'>]] }) : ''}
                </span>
              </button>
            );
          })}
        </div>
        <h3>{L.journey.keepTitle}</h3>
        <p class="muted small-text">{L.journey.keepIntro}</p>
        <div class="keep-list">
          {(Object.keys(keep) as (keyof JourneyKeep)[]).map((k) => (
            <label key={k} class="keep-item">
              <input type="checkbox" checked={keep[k]} onChange={() => toggleKeep(k)} />
              <span>{L.journey.keep[k]}</span>
            </label>
          ))}
        </div>
        <p class="muted small-text">{L.journey.resetNote}</p>
        {!confirm
          ? <button type="button" class="btn primary" onClick={() => setConfirm(true)}>{fill(L.journey.go, { name: L.journey.sectors[target].name })}</button>
          : (
            <div class="confirm-box" role="alert">
              <p><strong>{L.journey.confirm}</strong></p>
              <div class="row">
                <button type="button" class="btn primary" onClick={go}>{L.journey.confirmYes}</button>
                <button type="button" class="btn ghost" onClick={() => setConfirm(false)}>{L.journey.confirmNo}</button>
              </div>
            </div>
          )}
      </>)}
    </div>
  );
}

/** Marken auf einen Blick: gesammelt, beim Aufbruch dazu, nächste Marke, Weg zum Großen Teehaus. */
function MarkMeter() {
  const { L, f, fill, pct } = useL();
  const j = game.journey;
  const pending = journeyMarks(game);
  const reach = marksForLifetime(lifetimeTotal(game), game);
  return (
    <div class="mark-meter">
      <p><strong>{fill(L.reise.marksTotal, { n: j.marksTotal, pct: pct(MARK_BONUS * j.marksTotal) })}</strong></p>
      <p class="small-text">
        {pending > 0 && <><span class="chip on">{fill(L.reise.pending, { n: pending })}</span> </>}
        <span class="muted">{fill(L.reise.nextMark, { n: f(nextMarkIn(game)) })}</span>
      </p>
      <div class="goal-line">
        <span class="small-text">{fill(L.reise.goal, { n: Math.min(reach, grandGoal(game)), goal: grandGoal(game) })}</span>
        <span class="stage-bar wide"><span style={{ width: `${Math.min(1, reach / grandGoal(game)) * 100}%` }} /></span>
      </div>
    </div>
  );
}

function BookTab() {
  const { L, fill, lang } = useL();
  const j = game.journey;
  const x = (n: number) => `×${fmtDecimal(n, lang)}`;
  const auto = (['buy', 'stars', 'orders'] as const).filter((k) => hasPerk(game, k === 'buy' ? 'autobuy' : k === 'stars' ? 'starnet' : 'butler'));
  const tCost = treasureCost(j.treasure);
  return (
    <div>
      <p>{L.journey.bookIntro}</p>
      <p><strong>{fill(L.journey.marks, { n: j.marks })}</strong></p>
      <div class="perk-tree">
        {PERK_BRANCHES.map((br) => (
          <section key={br} class={`perk-branch br-${br}`}>
            <h3>{L.reise.branches[br]}</h3>
            <ul class="perk-list">
              {PERKS.filter((p) => p.branch === br).map((p) => {
                const owned = hasPerk(game, p.id);
                const open = perkOpen(game, p.id);
                return (
                  <li key={p.id} class={`perk ${owned ? 'owned' : open ? 'open' : 'closed'}`}>
                    <div>
                      <strong>{L.journey.perks[p.id].name}</strong>
                      <span class="small-text">{L.journey.perks[p.id].desc}</span>
                      {!owned && !open && p.req && <span class="small-text muted">{fill(L.reise.needs, { name: L.journey.perks[p.req].name })}</span>}
                    </div>
                    {owned
                      ? <span class="chip on">{L.journey.owned}</span>
                      : <button type="button" class="btn small primary" disabled={!open || j.marks < p.cost} onClick={() => { if (buyPerk(game, p.id)) { play('upgrade'); notify(); } }}>{fill(L.journey.buy, { n: p.cost })}</button>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <section class="treasure card">
        <h3>{L.reise.treasure.title}</h3>
        <p class="small-text">{L.reise.treasure.desc}</p>
        <p class="small-text"><strong>{fill(L.reise.treasure.level, { n: j.treasure, x: x(Math.pow(1 + TREASURE_BONUS, j.treasure)) })}</strong></p>
        <button type="button" class="btn small primary" disabled={j.marks < tCost} onClick={() => { if (buyTreasure(game)) { play('upgrade'); notify(); } }}>{fill(L.reise.treasure.buy, { n: tCost })}</button>
      </section>
      {auto.length > 0 && (
        <section class="auto-box">
          <h3>{L.reise.auto.title}</h3>
          {auto.map((k) => (
            <label key={k} class="keep-item">
              <input type="checkbox" checked={j.auto[k]} onChange={() => { setJourneyAuto(game, { [k]: !j.auto[k] }); play('page'); notify(); }} />
              <span>{L.reise.auto[k]}</span>
            </label>
          ))}
        </section>
      )}
    </div>
  );
}

function MapTab() {
  const { L } = useL();
  const j = game.journey;
  return (
    <div>
      <p>{L.journey.mapIntro}</p>
      <ul class="postcards">
        {SECTORS.map((id) => {
          const seen = j.visited.includes(id);
          return (
            <li key={id} class={`postcard ${seen ? '' : 'unseen'} ${j.sector === id ? 'here' : ''}`}>
              <SectorArt id={id} />
              <div>
                <strong>{L.journey.sectors[id].name}</strong>
                <span class="small-text">{seen ? L.journey.sectors[id].postcard : L.journey.sectors[id].desc}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function JourneyModal({ tab: start }: { tab?: 'go' | 'book' | 'map' | 'far' }) {
  const { L, fill, pct } = useL();
  const [tab, setTab] = useState<'go' | 'book' | 'map' | 'far'>(start ?? 'go');
  useEffect(() => { if (start) setTab(start); }, [start]);
  const j = game.journey;
  return (
    <Modal title={L.journey.title} wide>
      <PlaceIntro id="journey" />
      <p class="muted small-text">{fill(L.journey.count, { n: j.count, pct: pct(journeyMultiplier(game) - 1) })} · {fill(L.journey.marks, { n: j.marks })}</p>
      <div class="chips tabbar" role="tablist">
        {(['go', 'book', 'map', 'far'] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} class={`chip ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>{t === 'far' ? L.ferne.tab : L.journey.tabs[t]}</button>
        ))}
      </div>
      {tab === 'go' ? <GoTab /> : tab === 'book' ? <BookTab /> : tab === 'map' ? <MapTab /> : <FarTab />}
    </Modal>
  );
}
