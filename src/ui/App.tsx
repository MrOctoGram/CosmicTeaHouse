import { useEffect } from 'preact/hooks';
import { BUILDINGS, PROTOTYPE_GOAL, SIGNATURES, SPECIES } from '../game/data';
import {
  ACHIEVEMENTS, availableUpgrades, buildingCost, buildingUnlocked, cupsAvailable, gardenAvailable, greenhouseUnlocked, journeyAvailable, journeyVisible, kitchenUnlocked, hasArrived, menuSlotCount, tps,
} from '../game/engine';
import { debugEnabled, game, initialOffline, notify, onGameEvent, onOffline, saveSettings, settings, startLoop } from '../store';
import { applyVolumes, play, unlockAudio } from '../audio';
import { Coin, setGuestGear } from './art';
import { useL, useTick } from './hooks';
import { Buildings, Upgrades, upgradeText } from './Shop';
import { Brewing, MenuPanel, RecipeBook } from './Menu';
import { Arrival, DebugBar, Goal, SettingsPanel, Stats, Story, Welcome } from './Panels';
import { Scene } from './Scene';
import { DecorateGame, GardenGame, clock } from './Minigames';
import { TeapotStyler } from './TeapotStyler';
import { OutsideModal, ShopStyler } from './ShopStyler';
import { CupsGame } from './CupsGame';
import { GreenDecorModal, GreenhouseScene } from './Greenhouse';
import { KitchenDecorModal, KitchenScene } from './Kitchen';
import { WeedsGame } from './WeedsGame';
import { Inventory } from './Inventory';
import { JourneyModal } from './Journey';
import { APP_VERSION, Achievements, Changelog } from './Extras';
import { openModal, toast, ui } from './uistate';
import { sigText } from './text';
import { dict } from '../i18n';

function Header() {
  const { L, f, fill, pct } = useL();
  const rate = tps(game);
  return (
    <header class="top card">
      <div class="brand">
        <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><g stroke="#3B2A2F" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M8 16 h22 v8 q0 10 -11 10 q-11 0 -11 -10 z" fill="#9CC08B" /><path d="M30 18 q7 0 6 6 q-1 5 -7 4" fill="none" /><path d="M15 11 q-3 -4 0 -7 M22 11 q-3 -4 0 -7" fill="none" /></g></svg>
        <h1>{L.meta.title}</h1>
      </div>
      <div class="money" aria-live="off">
        <Coin width="30" height="30" />
        <span class="coins" title={L.ui.coins}>{f(game.coins)}</span>
        <span class="coins-label">{L.ui.coins}</span>
        <span class="rate">{fill(L.ui.perSecond, { n: f(rate) })}</span>
        {game.buffs.filter((b) => b.until > game.time).map((b) => (
          <span key={b.id} class="buff">{b.id === 'rush' ? L.ui.buffRush : b.id === 'herbs' ? fill(L.ui.buffHerbs, { pct: `+${pct(b.prodMult - 1)}` }) : L.ui.buffCeremony} · {b.until - game.time > 99 ? clock(b.until - game.time) : `${Math.ceil(b.until - game.time)} s`}</span>
        ))}
      </div>
      <nav class="top-actions">
        <button type="button" class="btn pink" onClick={() => openModal({ kind: 'book' })}>{L.ui.recipeBook} {game.discovered.length}/{SIGNATURES.length}</button>
        {journeyVisible(game) && (
          <button type="button" class={`btn journey-btn ${journeyAvailable(game) ? 'ready' : ''}`} onClick={() => openModal({ kind: 'journey' })}>
            {L.journey.button}{game.journey.count > 0 && <span class="news-tag">{L.journey.sectors[game.journey.sector].name}</span>}
          </button>
        )}
        <button type="button" class="btn" onClick={() => openModal({ kind: 'stats' })}>{L.ui.stats}</button>
        <button type="button" class="btn" onClick={() => openModal({ kind: 'achievements' })}>{L.ach.button} {game.achievements.length}/{ACHIEVEMENTS.length}</button>
        <button type="button" class="btn news" onClick={() => openModal({ kind: 'changelog' })}>{L.changelog.button}<span class="news-tag">v{APP_VERSION}</span></button>
        <button type="button" class="icon-btn" aria-label={settings.muted ? L.ui.soundOn : L.ui.soundOff} title={settings.muted ? L.ui.soundOn : L.ui.soundOff}
          onClick={() => { unlockAudio(); settings.muted = !settings.muted; saveSettings(); applyVolumes(); notify(); }}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 9 h4 l5 -4 v14 l-5 -4 h-4 z" />
            {settings.muted ? <path d="M17 9 l5 6 M22 9 l-5 6" /> : <path d="M17 8 q3 4 0 8 M19.5 5.5 q5 6.5 0 13" />}
          </svg>
        </button>
        <button type="button" class="icon-btn" aria-label={L.ui.settings} title={L.ui.settings} onClick={() => openModal({ kind: 'settings' })}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="3.5" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></svg>
        </button>
      </nav>
    </header>
  );
}

function Goals() {
  const { L, f, ft, fill } = useL();
  const rate = tps(game);
  const goals: { text: string; progress?: number; color: string }[] = [];

  const next = SPECIES.find((sp) => !hasArrived(game, sp.id));
  if (next) goals.push({ text: fill(L.ui.goalSpecies, { name: L.species[next.id].name, n: f(next.threshold) }), progress: game.totalEarned / next.threshold, color: '#E9A23B' });
  else if (!game.goalSeen) goals.push({ text: fill(L.ui.goalPrototype, { n: f(PROTOTYPE_GOAL) }), progress: game.totalEarned / PROTOTYPE_GOAL, color: '#E9A23B' });

  let cheapest: { text: string; cost: number } | null = null;
  BUILDINGS.forEach((b, i) => {
    if (!buildingUnlocked(game, i)) return;
    const cost = buildingCost(game, b.id);
    if (cost > game.coins && (!cheapest || cost < cheapest.cost)) cheapest = { text: L.buildings[b.id].name, cost };
  });
  for (const u of availableUpgrades(game)) {
    if (u.cost > game.coins && (!cheapest || u.cost < cheapest.cost)) cheapest = { text: `upgrade:${upgradeText(u, L, fill).name}`, cost: u.cost };
  }
  if (cheapest) {
    const c = cheapest as { text: string; cost: number };
    const isUp = c.text.startsWith('upgrade:');
    const name = isUp ? c.text.slice(8) : c.text;
    const text = rate > 0
      ? fill(isUp ? L.ui.goalUpgrade : L.ui.goalBuilding, { name, time: ft((c.cost - game.coins) / rate) })
      : fill(isUp ? L.ui.goalUpgradeNeed : L.ui.goalNeed, { name, n: f(c.cost - game.coins) });
    goals.push({ text, progress: game.coins / c.cost, color: '#9CC08B' });
  }

  if (menuSlotCount(game) > 0) {
    const sig = SIGNATURES.find((s) => hasArrived(game, s.species) && !game.discovered.includes(s.id));
    if (sig) goals.push({ text: fill(L.ui.goalRecipe, { hint: sigText(sig.id, L).hint }), color: '#A9D8E0' });
  }

  return (
    <section class="goals" aria-label={L.ui.nextGoals}>
      <h2 class="goals-title">{L.ui.nextGoals}</h2>
      {goals.map((g, i) => (
        <div key={i} class="goal card">
          <span>{g.text}</span>
          {g.progress !== undefined && (
            <span class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, g.progress) * 100)}>
              <span style={{ width: `${Math.min(1, g.progress) * 100}%`, background: g.color }} />
            </span>
          )}
        </div>
      ))}
    </section>
  );
}

const FULLSCREEN = new Set(['garden', 'decorate', 'cups', 'weeds']);

function Toasts() {
  // Im Vollbild-Minispiel würden Toasts die Spielfläche verdecken; sie warten bis danach.
  if (FULLSCREEN.has(ui.modal.kind)) return null;
  return (
    <div class="toasts" role="status" aria-live="polite">
      {ui.toasts.map((t) => <div key={t.id} class={`toast card ${t.tone ?? ''}`}>{t.text}</div>)}
    </div>
  );
}

function Modals() {
  const m = ui.modal;
  switch (m.kind) {
    case 'brewing': return <Brewing slot={m.slot} />;
    case 'book': return <RecipeBook />;
    case 'stats': return <Stats />;
    case 'settings': return <SettingsPanel />;
    case 'story': return <Story species={m.species} chapter={m.chapter} />;
    case 'welcome': return <Welcome seconds={m.seconds} coins={m.coins} away={m.away} capped={m.capped} />;
    case 'goal': return <Goal />;
    case 'arrival': return <Arrival species={m.species} />;
    case 'garden': return <GardenGame />;
    case 'teapot': return <TeapotStyler />;
    case 'decorate': return <DecorateGame key={m.sig} sig={m.sig} />;
    case 'shop': return <ShopStyler tab={m.tab} />;
    case 'outside': return <OutsideModal />;
    case 'cups': return <CupsGame />;
    case 'changelog': return <Changelog />;
    case 'achievements': return <Achievements />;
    case 'greenDecor': return <GreenDecorModal />;
    case 'kitchenDecor': return <KitchenDecorModal />;
    case 'weeds': return <WeedsGame />;
    case 'inventory': return <Inventory />;
    case 'journey': return <JourneyModal />;
    default: return null;
  }
}

/** Teeladen, Gewächshaus und Teeküche: Orte in derselben Spalte. */
function Places() {
  const { L } = useL();
  const places = (['shop', 'kitchen', 'greenhouse'] as const).filter((p) => p === 'shop' || (p === 'kitchen' ? kitchenUnlocked(game) : greenhouseUnlocked(game)));
  const place = places.includes(ui.place) ? ui.place : 'shop';
  const dot = (p: string) => (p === 'greenhouse' && gardenAvailable(game)) || (p === 'kitchen' && cupsAvailable(game));
  return (
    <>
      {places.length > 1 && (
        <div class="place-tabs" role="tablist" aria-label={L.places.label}>
          {places.map((p) => (
            <button key={p} type="button" role="tab" aria-selected={place === p} class={`place-tab ${place === p ? 'on' : ''}`}
              onClick={() => { ui.place = p; notify(); }}>
              {L.places[p]}
              {place !== p && dot(p) && <span class="dot" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
      {place === 'greenhouse' ? <GreenhouseScene /> : place === 'kitchen' ? <KitchenScene /> : <Scene />}
    </>
  );
}

function Tabs() {
  const { L } = useL();
  const tabs: { id: typeof ui.tab; label: string }[] = [
    { id: 'shop', label: L.ui.tabShop },
    { id: 'buildings', label: L.ui.tabBuildings },
    { id: 'upgrades', label: L.ui.tabUpgrades },
    { id: 'menu', label: L.ui.tabMenu },
  ];
  return (
    <nav class="tabs" aria-label="Navigation">
      {tabs.map((t) => (
        <button key={t.id} type="button" class={ui.tab === t.id ? 'on' : ''} aria-pressed={ui.tab === t.id} onClick={() => { ui.tab = t.id; notify(); }}>{t.label}</button>
      ))}
    </nav>
  );
}

export function App() {
  useTick();
  const { L, fill } = useL();
  setGuestGear(game.journey.sector);

  useEffect(() => {
    startLoop();
    if (initialOffline.seconds > 0) openModal({ kind: 'welcome', ...initialOffline });
    const offOffline = onOffline((r) => { if (r.seconds >= 300 && ui.modal.kind !== 'welcome') openModal({ kind: 'welcome', ...r }); });
    // Neue Version: Wer schon gespielt hat, bekommt einmal die Neuigkeiten gezeigt.
    if (settings.seenVersion !== APP_VERSION) {
      if (game.totalEarned > 0 || settings.seenVersion) openModal({ kind: 'changelog' });
      settings.seenVersion = APP_VERSION;
      saveSettings();
    }
    if (!settings.decorHintShown && game.discovered.some((id) => !game.decor[id])) {
      settings.decorHintShown = true;
      saveSettings();
      setTimeout(() => toast(textsNow().mini.decorHintToast, 'good'), 1500);
    }
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    const offEvents = onGameEvent((e) => {
      const Lx = textsNow();
      switch (e.type) {
        case 'arrival':
          play('arrival');
          openModal({ kind: 'arrival', species: e.species });
          break;
        case 'chapter':
          toast(fill(Lx.ui.chapterReady, { name: Lx.species[e.species].regular }), 'good');
          break;
        case 'goal':
          play('discover');
          openModal({ kind: 'goal' });
          break;
        case 'starSpawn':
          play('star');
          break;
        case 'criticArrived':
          play('critic');
          toast(Lx.ui.criticArrived);
          break;
        case 'criticSuccess':
          play('discover');
          toast(Lx.ui.criticSuccess, 'good');
          break;
        case 'criticGone':
          toast(Lx.ui.criticGone);
          break;
        case 'gardenReady':
          toast(Lx.mini.gardenReadyToast, 'good', 'garden-ready');
          break;
        case 'cupsReady':
          toast(Lx.cups.readyToast, 'info', 'cups-ready');
          break;
        case 'weedsReady':
          toast(Lx.weeds.readyToast, 'info', 'weeds-ready');
          break;
        case 'achievement': {
          const a = (Lx.ach.list as Record<string, { name: string }>)[e.id];
          play('upgrade');
          toast(fill(Lx.ach.unlocked, { name: a?.name ?? e.id }), 'good');
          break;
        }
      }
    });
    return () => { offEvents(); offOffline(); };
  }, []);

  useEffect(() => {
    document.documentElement.lang = settings.lang;
    document.title = `${L.meta.title} · ${L.meta.tagline}`;
  }, [settings.lang]);

  return (
    <div class={`app ${settings.reduceMotion ? 'calm' : ''}`} data-tab={ui.tab}>
      {debugEnabled && <DebugBar />}
      <Header />
      <Goals />
      <main class="layout">
        <div class="col-left">
          <div class="area-shop"><Places /></div>
          <div class="area-menu"><MenuPanel /></div>
        </div>
        <div class="col-right">
          <div class="area-upgrades"><Upgrades /></div>
          <div class="area-buildings"><Buildings /></div>
        </div>
      </main>
      <Tabs />
      <Toasts />
      <Modals />
    </div>
  );
}

/** Texte außerhalb des Render-Zyklus (für Ereignisse). */
function textsNow() {
  return dict(settings.lang);
}
