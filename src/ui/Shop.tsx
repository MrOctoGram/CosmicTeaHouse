import { HouseCard } from './House';
import { useState } from 'preact/hooks';
import { BUILDINGS, BUILDING_STAGES } from '../game/data';
import {
  availableUpgrades, bestBuilding, buildingCost, buildingStage, nextStageAt, buildingGain, buildingPayback, buildingUnlocked, buyBuilding, buyUpgrade,
  maxAffordable, tps, undoPurchase, teeduftPoints
} from '../game/engine';
import { game, notify, saveSettings, settings } from '../store';
import { buzz, play, unlockAudio } from '../audio';
import { BuildingIcon, StageStars, UpgradeIcon } from './art';
import { StagedBuilding } from './stageArt';
import { useL } from './hooks';
import { toast } from './uistate';
import type { Dict } from '../i18n';
import type { UpgradeView } from '../game/engine';
import { NextBuy } from './Komfort';
import { potReact } from './PotMind';
import { celebrate } from './Juice';
import { AffordBar } from './Rueckmeldung';

const AMOUNTS: Settings['buyAmount'][] = [1, 10, 100, 'max'];
type Settings = typeof settings;

export function upgradeText(u: UpgradeView, L: Dict, fill: (t: string, p: Record<string, string | number>) => string) {
  if (u.building !== undefined && u.tier !== undefined && u.extra) {
    return { name: L.sog.extraUpgrades[u.building][u.tier], desc: fill(L.sog.extraDesc, { name: L.buildings[u.building].name }) };
  }
  if (u.building !== undefined && u.tier !== undefined) {
    return { name: L.buildingUpgrades[u.building][u.tier], desc: fill(L.ui.buildingUpgradeDesc, { name: L.buildings[u.building].name }) };
  }
  const t = L.upgrades[u.id as keyof Dict['upgrades']];
  if (u.kind === 'scent') return { name: t.name, desc: `${t.desc} ${fill(L.reise.scent.stat, { n: teeduftPoints(game) })}` };
  return t;
}

export function Buildings() {
  const { L, f, ft, fill } = useL();
  const best = bestBuilding(game);
  const rate = tps(game);

  const amountFor = (id: (typeof BUILDINGS)[number]['id'], e?: MouseEvent): number => {
    if (e?.shiftKey) return 10;
    if (e?.ctrlKey || e?.metaKey) return 100;
    if (settings.buyAmount === 'max') return Math.max(1, maxAffordable(game, id));
    return settings.buyAmount;
  };

  const buy = (id: (typeof BUILDINGS)[number]['id'], e: MouseEvent) => {
    unlockAudio();
    const n = amountFor(id, e);
    const before = buildingStage(game.buildings[id]);
    if (buyBuilding(game, id, n)) {
      const after = buildingStage(game.buildings[id]);
      if (id === 'garden' && before === 0 && !game.garden.played) toast(L.mini.gardenOfferToast, 'good', 'garden-offer');
      if (after > before && after > 1) {
        play('discover');
        potReact('stage');
        celebrate(after >= 4 ? 'big' : 'small');
        toast(fill(L.ui.stageUp, { name: L.buildings[id].name, n: after }), 'good', `stage-${id}`);
      } else { play('buy'); buzz(8); }
      notify();
    }
  };

  return (
    <section class="card panel" aria-labelledby="buildings-title">
      <div class="panel-head">
        <h2 id="buildings-title">{L.ui.buildings}</h2>
        <div class="seg" role="group" aria-label={L.ui.buyAmount}>
          {AMOUNTS.map((a) => (
            <button key={String(a)} type="button" aria-pressed={settings.buyAmount === a} class={settings.buyAmount === a ? 'on' : ''}
              onClick={() => { settings.buyAmount = a; saveSettings(); notify(); }}>
              {a === 'max' ? L.ui.max : `×${a}`}
            </button>
          ))}
        </div>
      </div>

      <NextBuy />
      <HouseCard />
      {game.undo && game.undo.until > game.time && (
        <button type="button" class="undo" onClick={() => { if (undoPurchase(game)) { play('page'); notify(); } }}>
          {fill(L.ui.undo, { s: Math.ceil(game.undo.until - game.time) })} · {fill(L.ui.bought, { n: game.undo.count, name: L.buildings[game.undo.buildingId].name })}
        </button>
      )}

      <ul class="buildings">
        {BUILDINGS.map((b, i) => {
          if (!buildingUnlocked(game, i)) {
            if (i > 0 && !buildingUnlocked(game, i - 1)) return null;
            // Ausblick: Umriss des nächsten Gebäudes und wie nah man dran ist.
            const need = b.baseCost * 0.5;
            const near = Math.min(1, game.totalEarned / need);
            return (
              <li key={b.id} class="building locked">
                <span class="b-icon-wrap silhouette" aria-hidden="true"><StagedBuilding id={b.id} stage={1} class="b-icon" /></span>
                <span class="b-main">
                  <span class="b-name">{L.sog.lockedTeaser}</span>
                  <span class="b-sub">{fill(L.sog.lockedProgress, { n: f(need) })}</span>
                  <span class="b-stage"><span class="stage-bar"><span style={{ width: `${near * 100}%` }} /></span></span>
                </span>
              </li>
            );
          }
          const n = settings.buyAmount === 'max' ? Math.max(1, maxAffordable(game, b.id)) : settings.buyAmount;
          const cost = buildingCost(game, b.id, n);
          const can = cost <= game.coins;
          const gainEach = buildingGain(game, b.id);
          const wait = rate > 0 ? (cost - game.coins) / rate : Infinity;
          const isBest = best === b.id;
          return (
            <li key={b.id}>
              <button type="button" class={`building ${can ? 'can' : 'cannot'} ${isBest ? 'best' : ''}`} onClick={(e) => buy(b.id, e as MouseEvent)}
                aria-disabled={!can} title={L.buildings[b.id].flavor}>
                <span class={`b-icon-wrap st${buildingStage(game.buildings[b.id])}`}>
                  <StagedBuilding id={b.id} stage={Math.max(1, buildingStage(game.buildings[b.id]))} class="b-icon" />
                  <StageStars stage={buildingStage(game.buildings[b.id])} class="b-stars" />
                </span>
                <span class="b-main">
                  <span class="b-name">{L.buildings[b.id].name}{isBest && <span class="best-tag"> ★ {L.ui.bestBuy}</span>}</span>
                  <span class="b-sub">
                    {fill(L.ui.perUnit, { n: f(gainEach) })}{can ? ` · ${fill(L.ui.payback, { time: ft(buildingPayback(game, b.id)) })}` : Number.isFinite(wait) ? ` · ${fill(L.ui.affordIn, { time: ft(wait) })}` : ''}
                  </span>
                  {!can && <AffordBar cost={cost} />}
                  {game.buildings[b.id] > 0 && <StageLine count={game.buildings[b.id]} />}
                </span>
                <span class="b-side">
                  <span class="b-count">{game.buildings[b.id]}</span>
                  <span class={`b-cost ${can ? 'ok' : ''}`}>{n > 1 ? `×${n} ` : ''}{f(cost)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const UPGRADES_SHORT = 5;

export function Upgrades() {
  const { L, f, fill } = useL();
  const [all, setAll] = useState(false);
  const full = availableUpgrades(game).slice(0, 12);
  const list = all ? full : full.slice(0, UPGRADES_SHORT);
  return (
    <section class="card panel" aria-labelledby="upgrades-title">
      <div class="panel-head"><h2 id="upgrades-title">{L.ui.upgrades}</h2></div>
      {list.length === 0 && <p class="muted">{L.ui.noUpgrades}</p>}
      <ul class="upgrades">
        {list.map((u) => {
          const t = upgradeText(u, L, fill);
          const can = u.cost <= game.coins;
          return (
            <li key={u.id}>
              <button type="button" class={`upgrade ${can ? 'can' : 'cannot'}`} aria-disabled={!can}
                onClick={() => {
                  unlockAudio();
                  if (buyUpgrade(game, u.id)) {
                    play('upgrade');
                    buzz(12);
                    toast(t.name, 'good');
                    notify();
                  }
                }}>
                {u.building ? <BuildingIcon id={u.building} class="u-icon" /> : <UpgradeIcon kind={u.kind ?? ''} decor={u.decor} class="u-icon" />}
                <span class="u-main"><span class="u-name">{t.name}</span><span class="u-desc">{t.desc}</span></span>
                <span class={`u-cost ${can ? 'ok' : ''}`}>{f(u.cost)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {full.length > UPGRADES_SHORT && (
        <button type="button" class="link-btn more-upgrades" onClick={() => setAll(!all)}>
          {all ? L.v1.upgrades.showLess : fill(L.v1.upgrades.showAll, { n: full.length })}
        </button>
      )}
    </section>
  );
}

function StageLine({ count }: { count: number }) {
  const { L, fill } = useL();
  const stage = buildingStage(count);
  const next = nextStageAt(count);
  const prevAt = [0, ...BUILDING_STAGES][stage];
  const progress = next ? (count - prevAt) / (next - prevAt) : 1;
  return (
    <span class="b-stage">
      <strong>{fill(L.ui.stage, { n: stage })}</strong>
      <span class="stage-bar"><span style={{ width: `${progress * 100}%` }} /></span>
      <span>{next ? fill(L.ui.nextStage, { n: next }) : L.ui.maxStage}</span>
    </span>
  );
}
