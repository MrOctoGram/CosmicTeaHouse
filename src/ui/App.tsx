import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { FestCalendar, FestHoliday, FestVisit, handleFestEvent } from './Festivals';
import { BUILDINGS, PROTOTYPE_GOAL, SIGNATURES, SPECIES } from '../game/data';
import {
  ACHIEVEMENTS, availableUpgrades, buildingCost, buildingUnlocked, cupsAvailable, gardenAvailable, greenhouseUnlocked, journeyAvailable, journeyMarks, journeyVisible, marksForLifetime, lifetimeTotal, kitchenUnlocked, hasArrived, menuSlotCount, tps, grandGoal,
} from '../game/engine';
import { debug, debugEnabled, game, initialOffline, lastTickAt, notify, onGameEvent, onOffline, saveSettings, settings, startLoop } from '../store';
import { applyVolumes, buzz, play, unlockAudio, wakeAudio } from '../audio';
import { Coin, setGuestGear } from './art';
import { useL, useTick } from './hooks';
import { formatNumber } from '../i18n/numbers';
import { useFrame } from './frames';
import { Buildings, Upgrades, upgradeText } from './Shop';
import { Brewing, MenuPanel, RecipeBook } from './Menu';
import { Arrival, DebugBar, Goal, SettingsPanel, Stats, Story, Welcome } from './Panels';
import { FestPrep, FestReady, FestivalStage, KruemelModal, SteepModal } from './Festival';
import { inviteName } from './Mementos';
import { INVITES, festReady, invitesDone, kruemelReady } from '../game/finale';
import { Scene } from './Scene';
import { DecorateGame, GardenGame, clock } from './Minigames';
import { TeapotStyler } from './TeapotStyler';
import { OutsideModal, ShopStyler } from './ShopStyler';
import { CupsGame } from './CupsGame';
import { GreenDecorModal, GreenhouseScene } from './Greenhouse';
import { KitchenDecorModal, KitchenScene } from './Kitchen';
import { PantryModal } from './Pantry';
import { FishDexModal } from './FishDex';
import { dexNewsTotal, entryName } from './Dex';
import { allBooksComplete, dexAll, dexEntry } from '../game/dex';
import { PlanterModal } from './Planter';
import { albumNews, initSeen, newIn } from './collections';
import { PlaceIntro } from './Intro';
import { mementoToast } from './Mementos';
import { CellarModal } from './Cellar';
import { AtlasModal, ExpeditionModal, HarborScene, TripcardModal } from './Expeditions';
import { harborUnlocked, waitingTrips } from '../game/expeditions';
import { ContestModal, contestToast } from './Contest';
import { cellarNews, cellarUnlocked } from '../game/cellar';
import { WeedsGame } from './WeedsGame';
import { Inventory } from './Inventory';
import { JourneyModal } from './Journey';
import { TrioModal } from './Far';
import { canArrive } from '../game/far';
import { APP_VERSION, Achievements, Changelog } from './Extras';
import { ActivitiesModal, readyActivities } from './Activities';
import { FishingGame } from './Fishing';
import { BakeryGame } from './Bakery';
import { PiratesGame } from './Pirates';
import { ChatModal, MainChapterModal, QuestModal, StoryBook } from './Campaign';
import { BirthdayModal, BondSceneModal } from './Bonds';
import { pairDef } from '../game/bonds';
import { OrdersModal } from './Orders';
import { AlbumModal } from './Album';
import { CloudModal, CloudOverlay } from './Cloud';
import { TasksModal } from './Tasks';
import { cloudAvailable, startCloud, takeSyncLink } from '../cloud';
import { criticLeaves, openModal, toast, ui } from './uistate';
import { sigText } from './text';
import { dict } from '../i18n';
import { reloadNow, update } from '../update';
import { maybeNotifyReady, startNebenbei } from './nebenbei';
import { CompactBar, CompactToggle, MINIGAME_MODALS, tabTitle } from './Compact';
import { TalentsModal } from './Talents';
import { TALENT_TREES, talentFree } from '../game/talents';
import { KeysModal, PostcardModal, exactNumber, useShortcuts } from './Komfort';
import { SwipeDots, useSwipeTabs } from './Handy';
import { SaveStatus, useAccessClasses } from './Zugang';
import { celebrate } from './Juice';
import { useHistorySampler } from './Rueckmeldung';
import { fmtDecimal } from '../i18n/numbers';

/** Kleine Strich-Symbole für die Kopfzeile. */
function TopIcon({ name }: { name: 'tree' | 'book' | 'rocket' | 'trophy' | 'more' | 'stats' | 'news' | 'gear' | 'sound' | 'mute' }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      {name === 'tree' && <><path d="M12 21 V11" /><path d="M12 14 l-5 -4 M12 12 l5 -4" /><circle cx="6" cy="8" r="2.6" /><circle cx="18" cy="7" r="2.6" /><circle cx="12" cy="5" r="2.6" /></>}
      {name === 'book' && <><path d="M4 5 q4 -2 8 1 q4 -3 8 -1 v14 q-4 -2 -8 1 q-4 -3 -8 -1 z" /><path d="M12 6 v14" /></>}
      {name === 'rocket' && <><path d="M12 3 q6 4 5 12 h-10 q-1 -8 5 -12 z" /><circle cx="12" cy="10" r="2" /><path d="M9 18 l-2 3 M15 18 l2 3 M12 18 v3" /></>}
      {name === 'trophy' && <><path d="M7 4 h10 v5 q0 5 -5 5 q-5 0 -5 -5 z" /><path d="M7 6 h-3 q0 4 3 4 M17 6 h3 q0 4 -3 4 M12 14 v4 M8 20 h8" /></>}
      {name === 'more' && <><circle cx="5" cy="12" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><circle cx="19" cy="12" r="1.6" fill="currentColor" /></>}
      {name === 'stats' && <path d="M4 20 V10 M10 20 V4 M16 20 v-7 M3 20 h18" />}
      {name === 'news' && <><path d="M5 4 h14 v16 h-14 z" /><path d="M8 8 h8 M8 12 h8 M8 16 h5" /></>}
      {name === 'gear' && <><circle cx="12" cy="12" r="3.5" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></>}
      {name === 'sound' && <><path d="M4 9 h4 l5 -4 v14 l-5 -4 h-4 z" /><path d="M17 8 q3 4 0 8 M19.5 5.5 q5 6.5 0 13" /></>}
      {name === 'mute' && <><path d="M4 9 h4 l5 -4 v14 l-5 -4 h-4 z" /><path d="M17 9 l5 6 M22 9 l-5 6" /></>}
    </svg>
  );
}

/** „Mehr“-Menü: seltener gebrauchte Knöpfe, damit die Kopfzeile ruhig bleibt. */
function MoreMenu() {
  const { L } = useL();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); window.removeEventListener('keydown', esc); };
  }, [open]);
  const pick = (fn: () => void) => () => { setOpen(false); fn(); };
  // Öffnet sich ein Fenster (z. B. per Tastenkürzel), schließt das Menü, statt dahinter offen zu bleiben.
  const modalOpen = ui.modal.kind !== 'none';
  useEffect(() => { if (modalOpen && open) setOpen(false); }, [modalOpen]);
  return (
    <div class="more" ref={ref}>
      <button type="button" class="icon-btn" aria-haspopup="menu" aria-expanded={open} aria-label={L.topbar.more} title={L.topbar.more} onClick={() => setOpen(!open)}>
        <TopIcon name="more" />
      </button>
      {open && (
        <div class="more-menu card" role="menu">
          <button type="button" role="menuitem" class="more-sound" onClick={pick(() => { unlockAudio(); settings.muted = !settings.muted; saveSettings(); applyVolumes(); notify(); })}><TopIcon name={settings.muted ? 'mute' : 'sound'} />{settings.muted ? L.ui.soundOn : L.ui.soundOff}</button>
          <button type="button" role="menuitem" class="more-talents" onClick={pick(() => openModal({ kind: 'talents' }))}><TopIcon name="tree" />{L.talente.button}{TALENT_TREES.some((t) => talentFree(game, t) > 0) && <span class="news-tag talent-tag">{TALENT_TREES.reduce((a, t) => a + Math.max(0, talentFree(game, t)), 0)}</span>}</button>
          <button type="button" role="menuitem" onClick={pick(() => openModal({ kind: 'dex' }))}><TopIcon name="book" />{L.dex.shelf}{dexNewsTotal() > 0 ? <span class="news-tag pending-tag">{dexNewsTotal()}</span> : <span class="news-tag">{game.dex.got.length}/{dexAll().length}</span>}</button>
          <button type="button" role="menuitem" onClick={pick(() => openModal({ kind: 'stats' }))}><TopIcon name="stats" />{L.ui.stats}</button>
          <button type="button" role="menuitem" onClick={pick(() => openModal({ kind: 'changelog' }))}><TopIcon name="news" />{L.changelog.button}<span class="news-tag">v{APP_VERSION}</span></button>
          <button type="button" role="menuitem" class="more-keys" onClick={pick(() => openModal({ kind: 'keys' }))}><TopIcon name="news" />{L.komfort.keys.open}<span class="news-tag">?</span></button>
          <button type="button" role="menuitem" onClick={pick(() => openModal({ kind: 'settings' }))}><TopIcon name="gear" />{L.ui.settings}</button>
          <button type="button" role="menuitem" class="more-save" onClick={pick(() => openModal({ kind: cloudAvailable() ? 'cloud' : 'settings' }))}><SaveStatus /></button>
        </div>
      )}
    </div>
  );
}

/** Teeblätter-Zähler, der zwischen den Spielschritten flüssig mitzählt (mit der eingestellten Bildrate). */
function LiveCoins({ title }: { title: string }) {
  const { f, fill, L } = useL();
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef('');
  const draw = () => {
    const el = ref.current;
    if (!el) return;
    const ahead = Math.min(0.25, Math.max(0, (performance.now() - lastTickAt) / 1000)) * debug.speed;
    const text = f(game.coins + tps(game) * ahead);
    if (text !== shown.current) { shown.current = text; el.textContent = text; }
  };
  useLayoutEffect(draw);
  useFrame(draw, true);
  return <span class="coins" title={`${title} · ${fill(L.komfort.exact, { n: exactNumber(game.coins) })}`} ref={ref} />;
}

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
        <Coin width="34" height="34" />
        <div class="money-text">
          <LiveCoins title={L.ui.coins} />
          <span class="money-sub"><span class="coins-label">{L.ui.coins}</span> <span class="rate"><span class="rate-long">{fill(L.topbar.perSecondShort, { n: f(rate) })}</span><span class="rate-tiny">{fill(L.topbar.perSecondTiny, { n: f(rate) })}</span></span></span>
        </div>
        {game.buffs.filter((b) => b.until > game.time).map((b) => (
          <span key={b.id} class="buff">{b.id === 'rush' ? L.ui.buffRush : b.id === 'comet' ? L.sog.buffComet : b.id === 'herbs' ? fill(L.ui.buffHerbs, { pct: `+${pct(b.prodMult - 1)}` }) : b.id === 'seabrew' ? `${L.vorrat.buff} ×${fmtDecimal(b.prodMult, settings.lang)}` : b.id === 'farbrew' ? `${L.expe.buff} ×${fmtDecimal(b.prodMult > 1 ? b.prodMult : b.clickMult, settings.lang)}` : L.ui.buffCeremony} · {b.until - game.time > 99 ? clock(b.until - game.time) : `${Math.ceil(b.until - game.time)} s`}</span>
        ))}
      </div>
      <nav class={`top-actions ${journeyVisible(game) ? 'n3' : 'n2'}`}>
        <button type="button" class="btn pink top-btn" onClick={() => openModal({ kind: 'book' })} title={L.ui.recipeBook}>
          <TopIcon name="book" /><span class="top-label">{L.ui.recipeBook}</span><span class="top-label-short">{L.topbar.recipes}</span><span class="count">{game.discovered.length}/{SIGNATURES.length}</span>
          {newIn('recipes') > 0 && <span class="new-dot" aria-label={L.orient.newTag} />}
        </button>
        {journeyVisible(game) && (
          <button type="button" class={`btn journey-btn top-btn ${journeyAvailable(game) ? 'ready' : ''}`} onClick={() => openModal({ kind: 'journey' })} title={L.journey.button}>
            <TopIcon name="rocket" /><span class="top-label">{L.journey.button}</span><span class="top-label-short">{L.topbar.journey}</span>{journeyMarks(game) > 0 ? <span class="news-tag pending-tag">{fill(L.reise.pendingShort, { n: journeyMarks(game) })}</span> : game.journey.count > 0 && <span class="news-tag">{L.journey.sectors[game.journey.sector].name}</span>}
          </button>
        )}
        <button type="button" class="btn top-btn talent-btn" onClick={() => openModal({ kind: 'talents' })} title={L.talente.button}>
          <TopIcon name="tree" /><span class="top-label">{L.talente.button}</span><span class="top-label-short">{L.talente.button}</span>{TALENT_TREES.some((t) => talentFree(game, t) > 0) && <span class="news-tag pending-tag talent-tag">{TALENT_TREES.reduce((a, t) => a + Math.max(0, talentFree(game, t)), 0)}</span>}
        </button>
        <button type="button" class="btn top-btn" onClick={() => openModal({ kind: 'album' })} title={L.v1.album.button} aria-label={`${L.v1.album.button} · ${L.ach.button} ${game.achievements.length}/${ACHIEVEMENTS.length}`}>
          <TopIcon name="trophy" /><span class="count">{game.achievements.length}/{ACHIEVEMENTS.length}</span>
          {albumNews() > 0 && <span class="new-dot" aria-label={L.orient.newTag} />}
        </button>
        <CompactToggle />
        <button type="button" class="icon-btn sound-btn" aria-label={settings.muted ? L.ui.soundOn : L.ui.soundOff} title={settings.muted ? L.ui.soundOn : L.ui.soundOff}
          onClick={() => { unlockAudio(); settings.muted = !settings.muted; saveSettings(); applyVolumes(); notify(); }}>
          <TopIcon name={settings.muted ? 'mute' : 'sound'} />
        </button>
        <MoreMenu />
      </nav>
    </header>
  );
}

function Goals() {
  const { L, f, ft, fill } = useL();
  const rate = tps(game);
  const goals: { text: string; progress?: number; color: string; placeholder?: boolean; onClick?: () => void }[] = [];

  const next = SPECIES.find((sp) => !hasArrived(game, sp.id) && canArrive(game, sp.id));
  if (next) goals.push({ text: fill(L.ui.goalSpecies, { name: L.species[next.id].name, n: f(next.threshold) }), progress: game.totalEarned / next.threshold, color: '#E9A23B' });
  else if (!game.goalSeen) goals.push({ text: fill(L.ui.goalPrototype, { n: f(PROTOTYPE_GOAL) }), progress: game.totalEarned / PROTOTYPE_GOAL, color: '#E9A23B' });
  else if (festReady(game)) goals.push({ text: L.fest.ready.goal, progress: 1, color: '#E9A23B', onClick: () => openModal({ kind: 'finale' }) });
  else if (!game.journey.finale) {
    const reach = marksForLifetime(lifetimeTotal(game), game);
    goals.push({ text: fill(L.reise.goal, { n: reach, goal: grandGoal(game) }), progress: reach / grandGoal(game), color: '#A99BD6' });
    if (game.grand.opened && invitesDone(game) < INVITES.length) goals.push({ text: fill(L.fest.prep.goal, { n: invitesDone(game), total: INVITES.length }), progress: invitesDone(game) / INVITES.length, color: '#F2B5B0', onClick: () => openModal({ kind: 'festPrep' }) });
  }
  if (kruemelReady(game)) goals.unshift({ text: L.fest.kruemel.readyToast, progress: 1, color: '#E58C6A', onClick: () => openModal({ kind: 'kruemel', chapter: game.grand.kruemel }) });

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
  } else if (goals.length) {
    // Platz freihalten, damit die Ziele darunter nicht hoch- und runterspringen, wenn gerade alles bezahlbar ist.
    goals.push({ text: '', color: '', placeholder: true });
  }

  if (menuSlotCount(game) > 0) {
    const sig = SIGNATURES.find((s) => hasArrived(game, s.species) && !game.discovered.includes(s.id));
    if (sig) goals.push({ text: fill(L.ui.goalRecipe, { hint: sigText(sig.id, L).hint }), color: '#A9D8E0' });
  }

  const [open, setOpen] = useState(false);
  const all = settings.allGoals || open;
  const shown = all ? goals : goals.slice(0, 1);
  return (
    <section class={`goals ${all ? 'all' : 'one'}`} aria-label={L.ui.nextGoals}>
      <h2 class="goals-title">{L.ui.nextGoals}</h2>
      {shown.map((g, i) => (
        <div key={i} class={`goal card ${g.placeholder ? 'placeholder' : ''} ${g.onClick ? 'clickable' : ''}`} aria-hidden={g.placeholder ? 'true' : undefined}
          role={g.onClick ? 'button' : undefined} tabIndex={g.onClick ? 0 : undefined} onClick={g.onClick}
          onKeyDown={g.onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); g.onClick!(); } } : undefined}>
          <span class="goal-text">{g.text}</span>
          {g.progress !== undefined && (
            <span class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, g.progress) * 100)}>
              <span style={{ width: `${Math.min(1, g.progress) * 100}%`, background: g.color }} />
            </span>
          )}
        </div>
      ))}
      {!settings.allGoals && goals.length > 1 && (
        <button type="button" class="goals-more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? L.v1.goals.less : fill(L.v1.goals.more, { n: goals.length - 1 })}
        </button>
      )}
    </section>
  );
}

const FULLSCREEN = new Set(['garden', 'decorate', 'cups', 'weeds', 'fishing', 'bakery', 'pirates']);

function Toasts() {
  // Im Vollbild-Minispiel würden Toasts die Spielfläche verdecken; sie warten bis danach.
  if (FULLSCREEN.has(ui.modal.kind)) return null;
  return (
    <div class="toasts" role="status" aria-live="polite">
      {ui.toasts.map((t) => <div key={t.id} class={`toast ${t.tone ?? ''}`}>{t.tone === 'ach' && <AchStamp />}<span>{t.text}</span></div>)}
    </div>
  );
}

/** Kleine Briefmarke mit Stern für Erfolge auf den Postkarten-Hinweisen. */
function AchStamp() {
  return (
    <svg class="toast-stamp" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M4 6 q2 -2 4 0 q2 -2 4 0 q2 -2 4 0 q2 -2 4 0 q2 -2 4 0 q2 -2 4 0 q2 -2 4 0 q2 -2 4 0 v28 q-2 2 -4 0 q-2 2 -4 0 q-2 2 -4 0 q-2 2 -4 0 q-2 2 -4 0 q-2 2 -4 0 q-2 2 -4 0 q-2 2 -4 0 z" fill="#FBF4E6" stroke="#3B2A2F" stroke-width="2" stroke-linejoin="round" />
      <rect x="9" y="10" width="22" height="20" rx="2" fill="#A99BD6" stroke="#3B2A2F" stroke-width="2" />
      <path d="M20 13 l2.3 4.7 5.2 .8 -3.8 3.6 .9 5.1 -4.6 -2.4 -4.6 2.4 .9 -5.1 -3.8 -3.6 5.2 -.8 z" fill="#FFD447" stroke="#3B2A2F" stroke-width="1.6" stroke-linejoin="round" />
    </svg>
  );
}

function Modals() {
  const m = ui.modal;
  switch (m.kind) {
    case 'brewing': return <Brewing slot={m.slot} serve={m.serve} />;
    case 'book': return <RecipeBook key={m.page ?? 'sigs'} page={m.page} />;
    case 'stats': return <Stats />;
    case 'settings': return <SettingsPanel />;
    case 'story': return <Story species={m.species} chapter={m.chapter} />;
    case 'welcome': return <Welcome seconds={m.seconds} coins={m.coins} away={m.away} capped={m.capped} />;
    case 'goal': return <Goal />;
    case 'finale': return <FestReady />;
    case 'festPrep': return <FestPrep />;
    case 'festival': return <FestivalStage replay={m.replay} />;
    case 'steep': return <SteepModal />;
    case 'kruemel': return <KruemelModal key={m.chapter} chapter={m.chapter} />;
    case 'arrival': return <Arrival species={m.species} />;
    case 'trio': return <TrioModal />;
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
    case 'pantry': return <PantryModal />;
    case 'fishdex': return <FishDexModal id={m.id} />;
    case 'dex': return <AlbumModal tab={m.book ?? 'guests'} id={m.id} />;
    case 'planter': return <PlanterModal />;
    case 'postcard': return <PostcardModal species={m.species} />;
    case 'keys': return <KeysModal />;
    case 'cellar': return <CellarModal />;
    case 'expedition': return <ExpeditionModal planet={m.planet} />;
    case 'tripcard': return <TripcardModal key={`${m.planet}-${m.card}`} planet={m.planet} card={m.card} result={m.result} />;
    case 'atlas': return <AtlasModal />;
    case 'fest': return <FestCalendar />;
    case 'festVisit': return <FestVisit />;
    case 'festHoliday': return <FestHoliday id={m.id} />;
    case 'contest': return <ContestModal key={`${m.round}-${m.view}`} round={m.round} view={m.view} />;
    case 'weeds': return <WeedsGame />;
    case 'inventory': return <Inventory />;
    case 'journey': return <JourneyModal key={m.tab ?? 'go'} tab={m.tab} />;
    case 'activities': return <ActivitiesModal />;
    case 'fishing': return <FishingGame />;
    case 'bakery': return <BakeryGame />;
    case 'pirates': return <PiratesGame />;
    case 'campaign': return <MainChapterModal key={m.chapter} chapter={m.chapter} />;
    case 'quest': return <QuestModal key={m.species} species={m.species} />;
    case 'chat': return <ChatModal key={m.species} species={m.species} />;
    case 'bond': return <BondSceneModal key={`${m.pair}${m.love}${m.step}${m.replay}`} pair={m.pair} love={m.love} step={m.step} replay={m.replay} />;
    case 'birthday': return <BirthdayModal key={m.species} species={m.species} />;
    case 'storybook': return <StoryBook />;
    case 'cloud': return <CloudModal link={m.link} />;
    case 'tasks': return <TasksModal />;
    case 'orders': return <OrdersModal />;
    case 'album': return <AlbumModal tab={m.tab} />;
    case 'talents': return <TalentsModal tree={m.tree} />;
    default: return null;
  }
}

/** Teeladen, Gewächshaus und Teeküche: Orte in derselben Spalte. */
function Places() {
  const { L } = useL();
  const places = (['shop', 'kitchen', 'greenhouse', 'harbor'] as const).filter((p) => p === 'shop' || (p === 'kitchen' ? kitchenUnlocked(game) : p === 'harbor' ? harborUnlocked(game) : greenhouseUnlocked(game)));
  const place = places.includes(ui.place) ? ui.place : 'shop';
  const dot = (p: string) => (p === 'greenhouse' && gardenAvailable(game)) || (p === 'kitchen' && (cupsAvailable(game) || (cellarUnlocked(game) && cellarNews(game, Date.now()) > 0))) || (p === 'harbor' && waitingTrips(game, Date.now()) > 0);
  return (
    <>
      {places.length > 1 && (
        <div class="place-tabs" role="tablist" aria-label={L.places.label}>
          {places.map((p) => (
            <button key={p} type="button" role="tab" aria-selected={place === p} class={`place-tab ${place === p ? 'on' : ''}`}
              onClick={() => { ui.place = p; notify(); }}>
              {p === 'harbor' ? L.expe.place : L.places[p]}
              {place !== p && dot(p) && <span class="dot" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
      <PlaceIntro key={place} id={place} help={false} />
      {place === 'greenhouse' ? <GreenhouseScene /> : place === 'kitchen' ? <KitchenScene /> : place === 'harbor' ? <HarborScene /> : <Scene />}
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
      <SwipeDots current={ui.tab} />
      {tabs.map((t) => (
        <button key={t.id} type="button" class={ui.tab === t.id ? 'on' : ''} aria-pressed={ui.tab === t.id} onClick={() => { if (ui.tab !== t.id) buzz(8); ui.tab = t.id; notify(); }}>{t.label}</button>
      ))}
    </nav>
  );
}

export function App() {
  useTick();
  useShortcuts();
  useHistorySampler();
  useSwipeTabs();
  useAccessClasses();
  const { L, f, fill } = useL();
  setGuestGear(game.journey.sector);

  useEffect(() => {
    initSeen();
    startLoop();
    if (cloudAvailable()) {
      const link = takeSyncLink();
      if (link) openModal({ kind: 'cloud', link });
      startCloud();
    }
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
    // iOS entsperrt Ton erst bei touchend/click, und hält ihn nach einem App-Wechsel wieder an: daher bei jeder Berührung prüfen.
    const unlock = () => wakeAudio();
    for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) window.addEventListener(ev, unlock, { passive: true });
    // Nebenbei: Ruhemodus, solange kein Minispiel offen ist.
    startNebenbei(() => (MINIGAME_MODALS as readonly string[]).includes(ui.modal.kind));
    const offNotify = onGameEvent((e) => { maybeNotifyReady(e); });
    const offEvents = onGameEvent((e) => {
      const Lx = textsNow();
      switch (e.type) {
        case 'arrival': {
          play('arrival');
          // Auf späteren Reisen kennt man die Gäste schon: nur eine kurze Meldung statt der Vorstellung.
          // Sektorgäste melden selbst, ob es die erste Begegnung ist (sie kommen erst spät und nur in ihrem Sektor).
          const known = e.first !== undefined ? !e.first : game.journey.lifetimeEarned >= (SPECIES.find((sp) => sp.id === e.species)?.threshold ?? Infinity);
          if (known) toast(fill(Lx.journey.welcomeBack, { name: Lx.species[e.species].name }), 'good');
          else { openModal({ kind: 'arrival', species: e.species }); celebrate('big'); }
          break;
        }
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
          criticLeaves('happy');
          play('discover');
          toast(Lx.ui.criticSuccess, 'good');
          break;
        case 'criticGone':
          criticLeaves('sad');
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
        case 'fishReady':
        case 'bakeReady':
          break;
        case 'talentPoint':
          toast(fill(Lx.talente.toast, { tree: Lx.talente.trees[e.tree].name }), 'good', `talent-${e.tree}`);
          break;
        case 'piratesReady':
          play('alarm');
          toast(Lx.v1.pirates.readyToast, 'alert', 'pirates-ready');
          break;
        case 'order':
          play('order');
          toast(fill(Lx.v1.orders.newToast, { name: Lx.species[e.species].regular }), 'info', `order-${e.species}`);
          break;
        case 'jarEmpty':
          toast(Lx.v1.bakery.jarEmptyToast, 'info', 'jar-empty');
          break;
        case 'mainReady':
          play('discover');
          toast(fill(Lx.story.ui.chapterReadyToast, { n: e.chapter + 1 }), 'good', 'main-ready');
          break;
        case 'questReady':
          play('discover');
          toast(fill(Lx.story.ui.questReadyToast, { name: Lx.species[e.species].regular }), 'good', `quest-${e.species}`);
          break;
        case 'bond': {
          const p = pairDef(e.pair);
          toast(fill(Lx.bonds.ui.toastPair, { a: Lx.species[p.a].regular, b: Lx.species[p.b].regular }), 'info', 'bond');
          break;
        }
        case 'love':
          if (e.step === 4) play('discover');
          toast(e.step === 4 ? Lx.bonds.ui.toastWedding : Lx.bonds.ui.toastLove, e.step === 4 ? 'good' : 'info', 'bond');
          break;
        case 'chat':
          toast(fill(Lx.story.ui.chatToast, { name: Lx.species[e.species].regular }), 'info', 'chat');
          break;
        case 'autoStar': {
          const r = e.reward;
          const what = r.kind === 'tip' ? fill(Lx.reise.autoWhat.tip, { n: formatNumber(r.amount, settings.numberFormat, settings.lang, Lx) })
            : r.kind === 'showerTip' ? fill(Lx.reise.autoWhat.tip, { n: formatNumber(r.amount, settings.numberFormat, settings.lang, Lx) })
            : Lx.reise.autoWhat[r.kind];
          play('catch');
          toast(fill(Lx.reise.autoStar, { what }), 'good', 'auto-star');
          break;
        }
        case 'autoOrder':
          play('order');
          toast(fill(Lx.reise.autoOrder, { name: Lx.species[e.species].regular, n: formatNumber(e.coins, settings.numberFormat, settings.lang, Lx) }), 'good', 'auto-order');
          break;
        case 'finale':
          // v1.20: Das Fest beginnt erst auf Knopfdruck; Minispiele und Geschichten werden nicht unterbrochen.
          play('discover');
          if (ui.modal.kind === 'none') openModal({ kind: 'finale' });
          else toast(Lx.fest.ready.toast, 'good', 'fest-ready');
          break;
        case 'festInvites':
          play('discover');
          toast(Lx.fest.prep.toast, 'good', 'fest-invites');
          break;
        case 'inviteDone':
          play('order');
          toast(fill(Lx.fest.prep.doneToast, { name: inviteName(Lx, e.id) }), 'good', `invite-${e.id}`);
          break;
        case 'kruemelReady':
          play('page');
          toast(Lx.fest.kruemel.readyToast, 'good', 'kruemel');
          break;
        case 'record':
          play('discover');
          toast(fill(Lx.sog.record, { n: formatNumber(Math.pow(10, e.exp), settings.numberFormat, settings.lang, Lx) }), 'good', 'record');
          break;
        case 'pantry':
          toast(fill(Lx.vorrat.gained, { n: e.n, item: Lx.vorrat.items[e.item].name }), 'info', `pantry-${e.item}`);
          break;
        case 'harbor':
          play('discover');
          toast(Lx.expe.unlockedToast, 'good', 'harbor');
          break;
        case 'expedition':
          play('order');
          toast(fill(Lx.expe.returnedToast, { planet: Lx.expe.planets[e.planet].name }), 'good', `exp-${e.planet}`);
          break;
        case 'fest':
          handleFestEvent(e, Lx);
          break;
        case 'contest':
          play('critic');
          contestToast(e.round, Lx, fill);
          break;
        case 'memento':
          if (e.id.startsWith('trophy:')) break;
          play('discover');
          mementoToast(e.id, Lx, fill);
          break;
        case 'trio':
          play('discover');
          openModal({ kind: 'trio' });
          break;
        case 'master':
          play('discover');
          toast(fill(Lx.ferne.masterToast, { name: Lx.ferne.masters[e.id].name, effect: Lx.ferne.masters[e.id].effect }), 'good');
          break;
        case 'pair':
          play('discover');
          toast(fill(Lx.ferne.pairToast, { name: Lx.ferne.pairs[e.id as keyof typeof Lx.ferne.pairs]?.name ?? e.id }), 'good', `pair-${e.id}`);
          break;
        case 'stamp':
          play('upgrade');
          toast(fill(Lx.ferne.stampToast, { name: Lx.ferne.stamps[e.id as keyof typeof Lx.ferne.stamps] ?? e.id }), 'good', `stamp-${e.id}`);
          break;
        case 'note':
          toast(fill(Lx.ferne.noteToast, { name: Lx.ferne.masters[e.id].name }), 'info', `note-${e.id}`);
          break;
        case 'dex': {
          const entry = dexEntry(e.id);
          if (!entry) break;
          play(e.gold ? 'upgrade' : 'discover');
          toast(fill(e.gold ? Lx.dex.toastGold : Lx.dex.toastNew, { book: Lx.dex.books[entry.book].title, name: entryName(Lx, fill, entry) }), e.gold ? 'ach' : 'good', `dex-${e.id}`);
          break;
        }
        case 'dexMilestone':
          play('upgrade');
          toast(e.pct >= 100 ? fill(Lx.dex.toastComplete, { book: Lx.dex.books[e.book].title, reward: Lx.dex.rewards[e.book] }) : fill(Lx.dex.toastMilestone, { book: Lx.dex.books[e.book].title, pct: e.pct }), 'ach', `dexms-${e.book}`);
          if (allBooksComplete(game) && e.pct >= 100) toast(Lx.dex.allBooks, 'ach', 'dex-all');
          break;
        case 'seeds': {
          const name = Lx.dex.plants.list[e.plant].name;
          const from = e.from as keyof typeof Lx.dex.plants.seedFrom;
          toast(Lx.dex.plants.seedFrom[from] ? fill(Lx.dex.plants.seedFrom[from], { name }) : fill(Lx.dex.plants.seedToast, { n: e.n, name }), 'info', `seeds-${e.plant}`);
          break;
        }
        case 'achievement': {
          const a = (Lx.ach.list as Record<string, { name: string }>)[e.id];
          play('upgrade');
          celebrate('small');
          toast(fill(Lx.ach.unlocked, { name: a?.name ?? e.id }), 'ach');
          break;
        }
      }
    });
    return () => { offEvents(); offOffline(); offNotify(); };
  }, []);

  // PWA: Zahl der bereiten Aktivitäten als Abzeichen auf dem App-Symbol.
  const ready = readyActivities();
  useEffect(() => {
    const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    try { if (ready > 0) void nav.setAppBadge?.(ready).catch(() => {}); else void nav.clearAppBadge?.().catch(() => {}); } catch { /* nicht unterstützt */ }
  }, [ready]);

  useEffect(() => { document.documentElement.lang = settings.lang; }, [settings.lang]);
  // Nebenbei: Fortschritt im Tab-Titel, damit man ihn in der Tableiste sieht.
  const title = tabTitle(L, f, ready);
  useEffect(() => { if (document.title !== title) document.title = title; }, [title]);

  // Papier & Tusche lässt sich abschalten (Klasse am Wurzelelement, damit auch Hintergrund und Dialoge folgen).
  useEffect(() => { document.documentElement.classList.toggle('plain', !!settings.plainArt); });
  return (
    <div class={`app ${settings.compact ? 'compact' : ''} ${settings.reduceMotion ? 'calm' : ''} ${game.undo && game.undo.until > game.time ? 'has-undo' : ''}`} data-tab={ui.tab}>
      {debugEnabled && <DebugBar />}
      <Header />
      {settings.compact && <CompactBar />}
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
      {update.ready && (
        <div class="update-bar" role="status">
          <span>{L.ui.updateReady}</span>
          <button type="button" class="btn small primary" onClick={reloadNow}>{L.ui.updateReload}</button>
        </div>
      )}
      <Toasts />
      <Modals />
      <CloudOverlay />
    </div>
  );
}

/** Texte außerhalb des Render-Zyklus (für Ereignisse). */
function textsNow() {
  return dict(settings.lang);
}
