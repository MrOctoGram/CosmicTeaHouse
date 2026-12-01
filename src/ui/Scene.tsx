import { HouseFrame } from './HouseWorld';
import { ShopEggs } from './Eggs';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { BuildingId, Recipe, SPECIES, SpeciesId, isFarSpecies } from '../game/data';
import { AnyDecor, CupKind, SectorId, buildingStage, buffDuration, catchStar, piratesAlarm, guestRecipe, click, hasArrived, visibleDecor, decorVariant, unreadChapter, regularPresent, speciesShares, hasPerk, clickValue, effectiveLight } from '../game/engine';
import { game, notify, rng, settings } from '../store';
import { SHINY_CHANCE, sketchShiny } from '../game/dex';
import { buzz, play, unlockAudio } from '../audio';
import { Critic as CriticArt, GUESTS, Jar, MiniDrone, ShootingStar, StageStars, Teapot } from './art';
import { CupArt, lookForRecipe } from './cups';
import { StagedBuilding, StagedLantern, starPath } from './stageArt';
import { CounterDecor, CounterRunner, Curtains, WallDecor, WallDefs, WallFill, WindowObservatory, WindowPlanet, WindowPortal, WindowSky, counterStyle } from './shopArt';
import { useL } from './hooks';
import { ActivitiesButton, DesignMenu } from './Activities';
import { CueBubble, guestCue } from './Campaign';
import { TasksButton } from './Tasks';
import { OrderBubble } from './Orders';
import { CookieArt, CookieJarArt } from './Bakery';
import { criticExit, openModal, toast } from './uistate';
import { MementoLedges } from './Mementos';
import { FestBackdrop, FestFront, FestWindow } from './Festivals';
import { CounterTraces, CounterWear, SpeechBubble, WindowMeteors, WindowRain, pickMemory } from './Life';
import { crowdFactor } from '../life';
import { setAmbienceGuests } from '../audio';
import { birthdayDone, birthdayToday, bondCue, pairDef, coupleVisible, seatNeighbours, seatOrder } from '../game/bonds';
import { BirthdayBubble, BondHeart, BondsCounter, GuestPartyHat, WeddingDecor, WindowCouple, gossipLine, useClink } from './Bonds';
import { PotThought, pot, potClicked, potMoodNow, potOutfitNow, potReact, usePotMind } from './PotMind';

interface Pop {
  id: number;
  text: string;
  x: number;
  y: number;
  ghost?: boolean;
}

// Plätze der Stammgäste: bis zu vier breit, ab fünf etwas schmaler, damit alle sechs Platz haben.
const POS_WIDE = [4, 21, 64, 80];
const POS_NARROW = [1, 12, 23, 64, 75, 86];

/** Alle angekommenen Stammgäste stehen an der Theke (auf dem Handy ist der Laden zum Wischen breit genug). */
function shownRegulars(): SpeciesId[] {
  return SPECIES.filter((sp) => hasArrived(game, sp.id)).map((sp) => sp.id);
}

let popId = 1;
const PAIRS_BY_ID = (id: import('../game/bonds').PairId) => pairDef(id);

export function Scene() {
  const { L, f, fill } = useL();
  const [pops, setPops] = useState<Pop[]>([]);
  const holdTimer = useRef<number | undefined>();
  const holdCount = useRef(0);
  const showerSum = useRef(0);
  usePotMind();

  const doClick = (x = 50, y = 40) => {
    unlockAudio();
    const v = click(game);
    play('click');
    potClicked();
    if (settings.reduceMotion && pops.length > 3) return;
    const id = popId++;
    setPops((p) => [...p.slice(-12), { id, text: `+${f(v)}`, x: x + (Math.random() - 0.5) * 16, y }]);
    setTimeout(() => setPops((p) => p.filter((q) => q.id !== id)), 1000);
  };

  const stopHold = () => {
    if (holdTimer.current !== undefined) clearInterval(holdTimer.current);
    holdTimer.current = undefined;
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    holdCount.current = 0;
    doClick();
    stopHold();
    holdTimer.current = window.setInterval(() => {
      holdCount.current++;
      doClick();
    }, 100);
  };

  const onStar = () => {
    unlockAudio();
    const r = catchStar(game, rng);
    play('catch');
    buzz([12, 30, 18]);
    potReact(r.kind === 'comet' || r.kind === 'shower' ? 'comet' : 'star');
    const secs = (base: number) => Math.round(base * buffDuration(game));
    if (r.kind === 'tip') toast(fill(L.ui.starTip, { n: f(r.amount) }), 'good');
    else if (r.kind === 'rush') toast(fill(L.ui.starRush, { s: secs(77) }), 'good');
    else if (r.kind === 'ceremony') toast(fill(L.ui.starCeremony, { s: secs(12) }), 'good');
    else if (r.kind === 'comet') { play('discover'); toast(fill(L.sog.starComet, { s: secs(10) }), 'good', 'comet'); }
    else if (r.kind === 'shower') { showerSum.current = 0; toast(fill(L.sog.starShower, { n: r.count }), 'good', 'shower'); }
    else {
      showerSum.current += r.amount;
      const id = popId++;
      setPops((p) => [...p.slice(-12), { id, text: `+${f(r.amount)}`, x: (game.star?.x ?? 0.5) * 100, y: 30 }]);
      setTimeout(() => setPops((p) => p.filter((q) => q.id !== id)), 1000);
      if (r.left === 0) toast(fill(L.sog.starShowerEnd, { n: f(showerSum.current) }), 'good', 'shower');
    }
  };

  // Kannengeist: tippt sichtbar jede Sekunde auf die Kanne (der Ertrag kommt aus dem Spieltakt).
  const spirit = hasPerk(game, 'spirit');
  useEffect(() => {
    if (!spirit) return;
    const t = window.setInterval(() => {
      if (document.hidden || settings.reduceMotion) return;
      const id = popId++;
      setPops((p) => [...p.slice(-12), { id, text: `+${f(clickValue(game))}`, x: 36 + (Math.random() - 0.5) * 6, y: 52, ghost: true }]);
      setTimeout(() => setPops((p) => p.filter((q) => q.id !== id)), 1000);
    }, 1000);
    return () => clearInterval(t);
  }, [spirit]);

  // Stammgäste sprechen dich ab und zu an, mit dem, woran sie sich erinnern. Antippen geht auch.
  const [talk, setTalk] = useState<{ sp: SpeciesId; text: string } | null>(null);
  const talkSalt = useRef(Math.floor(Math.random() * 1000));
  const say = (sp: SpeciesId) => {
    talkSalt.current++;
    const name = game.teapot.name?.trim();
    // Hat die Kanne einen Namen, sprechen Stammgäste sie ab und zu damit an.
    // v1.20: Freunde erzählen ab und zu voneinander.
    const gossip = Math.random() < 0.35 ? gossipLine(sp, L, talkSalt.current) : null;
    const text = gossip ?? (name && Math.random() < 0.2
      ? fill(L.meins.greet[talkSalt.current % L.meins.greet.length], { name })
      : pickMemory(sp, L, fill, f, REGULAR_CUPS[sp].kind, talkSalt.current));
    setTalk({ sp, text });
  };
  useEffect(() => {
    if (!talk) return;
    const t = window.setTimeout(() => setTalk(null), 6500);
    return () => clearTimeout(t);
  }, [talk]);
  useEffect(() => {
    const t = window.setInterval(() => {
      if (document.hidden) return;
      const quiet = shownRegulars().filter((sp) => regularPresent(game, sp) && !game.orders.list.some((o) => o.species === sp) && !unreadChapter(game, sp));
      if (quiet.length && Math.random() < 0.5) say(quiet[Math.floor(Math.random() * quiet.length)]);
    }, 40000);
    return () => clearInterval(t);
  }, [settings.lang]);

  const drones = Math.min(5, game.buildings.drone);
  const decor = visibleDecor(game);
  const dv = (id: AnyDecor) => decorVariant(game, id);
  // v1.20: Freunde stehen nebeneinander; wartet eine Szene, rücken die beiden schon zusammen.
  const now = new Date();
  const cue = bondCue(game, now);
  const regulars = seatOrder(game, shownRegulars(), cue);
  const pos = regulars.length <= 4 ? POS_WIDE : POS_NARROW;
  const guestW = regulars.length > 4 ? 13 : 16;
  const clinkLeft = useClink(regulars, seatNeighbours(regulars.length), !!settings.reduceMotion);
  const clinkRight = clinkLeft === null ? null : seatNeighbours(regulars.length).find(([a]) => a === clinkLeft)?.[1] ?? null;
  const bday = birthdayToday(game, now);
  const pairIdx = cue?.kind === 'pair' ? (() => { const p = PAIRS_BY_ID(cue.pair); return [regulars.indexOf(p.a), regulars.indexOf(p.b)]; })()
    : cue?.kind === 'love' ? [regulars.indexOf('pebbles'), regulars.indexOf('lumids')] : null;
  useEffect(() => {
    const b = birthdayToday(game, new Date());
    if (b && !birthdayDone(game, b, new Date())) toast(fill(L.bonds.birthday.toast, { name: L.species[b].regular }), 'good', 'birthday');
  }, []);
  const scroller = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  // Auf dem Handy ist der Laden breiter als der Bildschirm: zu Beginn auf die Theke (Mitte) schauen.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);
  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const p = max > 0 ? Math.round((el.scrollLeft / max) * 2) : 1;
    if (p !== page) setPage(p);
  };
  const goPage = (p: number) => {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    el.scrollTo({ left: (max * p) / 2, behavior: settings.reduceMotion ? 'auto' : 'smooth' });
  };
  return (
    <section class={`scene-wrap card ${settings.reduceMotion ? 'calm' : ''}`} aria-label={L.ui.tabShop}>
    <div class="scene-scroll" ref={scroller} onScroll={onScroll}>
    <div class={`scene light-${effectiveLight(game.shop.light)} sector-${game.journey.sector} ${regulars.length > 4 ? 'many' : ''} ${piratesAlarm(game) ? 'alarm' : ''}`}>
      <span class="scene-snap s0" /><span class="scene-snap s1" /><span class="scene-snap s2" />
      <HouseFrame place="shop" stage={game.house ?? 1}>
      <svg class="scene-bg" viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <WallDefs shop={game.shop} />
          <clipPath id="hole"><circle cx="400" cy="150" r="104" /></clipPath>
        </defs>
        <WallFill shop={game.shop} />
        <circle cx="400" cy="150" r="126" fill="#C8693F" stroke="#3B2A2F" stroke-width="5" />
        <WindowSky view={game.shop.view} />
        <g clip-path="url(#hole)">
          <g fill="#FFF8D6">
            <circle cx="330" cy="90" r="2.5" /><circle cx="460" cy="80" r="2" /><circle cx="480" cy="170" r="2" /><circle cx="350" cy="200" r="2" /><circle cx="420" cy="110" r="1.6" /><circle cx="310" cy="150" r="1.8" />
          </g>
          <WindowPlanet view={game.shop.view} />
          <SectorWindow sector={game.journey.sector} />
          <WindowRain />
          <WindowMeteors />
          <FestWindow />
          {ASTEROIDS.slice(0, Math.min(ASTEROIDS.length, game.buildings.asteroid)).map((a, i) => (
            <g key={i} class="space-item" stroke="#3B2A2F" stroke-width="4" stroke-linejoin="round" transform={`translate(${a.x} ${a.y}) scale(${a.s})`}>
              <path d="M-40 10 q0 -30 36 -34 q40 -2 48 26 q4 24 -26 32 q-38 8 -58 -24 z" fill="#9AA3B5" />
              <circle cx="-12" cy="-16" r="9" fill="#9CC08B" /><circle cx="6" cy="-20" r="10" fill="#9CC08B" />
              {buildingStage(game.buildings.asteroid) >= 3 && <path d="M-30 -8 q26 -40 60 -4" fill="none" stroke="#E6F7FA" stroke-width="3" />}
            </g>
          ))}
          <WindowObservatory count={game.buildings.observatory} />
          <WindowPortal count={game.buildings.portal} />
          {SHIPS.slice(0, Math.min(SHIPS.length, game.buildings.caravan)).map((sh, i) => (
            <g key={i} class={`ship ship${i}`} stroke="#3B2A2F" stroke-width="3.5" stroke-linejoin="round" transform={`translate(0 ${sh})`}>
              <path d="M440 0 q4 -12 20 -12 h10 l8 8 l-8 8 h-10 q-16 0 -20 -4 z" fill={i === 0 ? '#A99BD6' : i === 1 ? '#F2B5B0' : '#A9D8E0'} />
            </g>
          ))}
        </g>
        <Curtains kind={game.shop.curtain ?? 'none'} />
        <WallDecor has={(id) => decor.has(id)} v={dv} label={game.shop.neonText?.trim() || L.shop.neonText} />
        <FestBackdrop />
      </svg>

      <Shelves />
      <MementoLedges />
      <WeddingDecor />

      {drones > 0 && (
        <div class={`drones st${buildingStage(game.buildings.drone)}`} aria-hidden="true">
          {Array.from({ length: drones }, (_, i) => <MiniDrone key={i} class={`drone d${i}`} stage={buildingStage(game.buildings.drone)} />)}
        </div>
      )}

      <Crowd />
      <WindowCouple />

      <div class="guests">
        {regulars.map((id, i) => {
          const sp = { id };
          const G = GUESTS[id];
          const name = L.species[id].regular;
          return (
            <div key={id} class={`guest has-cup sp-${id} ${clinkLeft === i ? 'clink-l' : clinkRight === i ? 'clink-r' : ''}`} style={{ left: `${pos[i]}%`, ...sipVars(pos[i] + i * 3) }}>
              {game.orders.list.some((o) => o.species === id) && <OrderBubble species={id} />}
              {regularPresent(game, sp.id) && unreadChapter(game, sp.id) && (
                <button type="button" class="bubble" onClick={() => openModal({ kind: 'story', species: sp.id, chapter: game.readChapters[sp.id] })}
                  aria-label={fill(L.ui.chapterReady, { name })} title={fill(L.ui.chapterReady, { name })}>
                  <svg viewBox="0 0 40 30" width="40" height="30" aria-hidden="true"><path d="M4 4 h32 v16 h-20 l-8 7 v-7 h-4 z" fill="#FFFFFF" stroke="#3B2A2F" stroke-width="3" stroke-linejoin="round" /><circle cx="13" cy="12" r="2" fill="#3B2A2F" /><circle cx="20" cy="12" r="2" fill="#3B2A2F" /><circle cx="27" cy="12" r="2" fill="#3B2A2F" /></svg>
                </button>
              )}
              {!(regularPresent(game, sp.id) && unreadChapter(game, sp.id)) && (() => { const c = guestCue(id, L, fill); return c ? <CueBubble cue={c} /> : bday === id && <BirthdayBubble species={id} />; })()}
              {talk?.sp === id && <SpeechBubble text={talk.text} edge={pos[i] < 20 ? 'l' : pos[i] > 70 ? 'r' : undefined} />}
              <G class="guest-art" />
              {bday === id && <GuestPartyHat species={id} />}
              <HeldCup cup={REGULAR_CUPS[sp.id]} recipe={guestRecipe(game, sp.id)} />
              {clinkLeft === i && <span class="clink-spark" style={{ left: `${50 + ((pos[clinkRight ?? i] - pos[i]) / guestW) * 50}%` }} aria-hidden="true" />}
              {regularPresent(game, id) && <button type="button" class="guest-talk" aria-label={name} title={name} onClick={() => { unlockAudio(); say(id); }} />}
            </div>
          );
        })}
        {cue && pairIdx && pairIdx[0] >= 0 && pairIdx[1] >= 0 && <BondHeart cue={cue} mid={(pos[pairIdx[0]] + pos[pairIdx[1]]) / 2} />}
      </div>

      <CriticVisitor />

      <div class={`counter ${decor.has('mosaic') ? `mosaic mv${dv('mosaic')}` : ''}`} style={counterStyle(game.shop)} aria-hidden="true">
      </div>
      <CounterRunner shop={game.shop} />
      <CounterWear />
      <CounterDecor has={(id) => decor.has(id)} v={dv} />
      <FestFront />
      <CounterTraces />
      <BondsCounter />
      <ShopEggs />
      {game.bakery.jars.map((j, i) => <CookieJarArt key={j.dough} n={j.n} dough={j.dough} slot={i} />)}
      {piratesAlarm(game) && <span class="alarm-light" aria-hidden="true" />}
      <div class="light-overlay" aria-hidden="true" />
      {game.journey.sector !== 'home' && <SectorFx sector={game.journey.sector} />}

      <button type="button" class="teapot" aria-label={game.teapot.name ? `${L.ui.teapotLabel} (${game.teapot.name})` : L.ui.teapotLabel}
        onPointerDown={onDown as unknown as (e: Event) => void}
        onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}
        onClick={(e) => { if ((e as MouseEvent).detail === 0) doClick(); }}
        onContextMenu={(e) => e.preventDefault()}>
        <span key={pot.hopId} class={`pot-react ${pot.hop}`}>
          <Teapot class="teapot-art" look={game.teapot} mood={potMoodNow()} outfit={potOutfitNow()} />
        </span>
      </button>
      <div class="pot-mind" aria-live="polite"><PotThought /></div>
      {game.teapot.name && <span class="pot-name" aria-hidden="true">{game.teapot.name}</span>}
      {spirit && <SpiritGhost />}

      {pops.map((p) => <span key={p.id} class={`pop ${p.ghost ? 'ghost-pop' : ''}`} style={{ left: `${p.x}%`, top: `calc(${p.y}% + var(--pop-dy, 0%))` }} aria-hidden="true">{p.text}</span>)}
      </HouseFrame>
    </div>
    </div>

      {game.star && (
        <button key={`${game.star.x}-${game.star.y}`} type="button" class={`star ${game.star.mini ? 'mini' : ''}`} style={{ left: `${game.star.x * 100}%`, top: `${game.star.y * 100}%` }} onClick={onStar} aria-label={L.ui.starLabel} title={L.ui.starLabel}>
          <ShootingStar width={game.star.mini ? 64 : 96} height={game.star.mini ? 42 : 64} />
        </button>
      )}

      {game.clicks < 60 && <p class="hint">{L.ui.clickHint}</p>}
      <div class="scene-bar">
      <div class="scene-pages" role="tablist" aria-label={L.pages.label}>
        {([L.pages.left, L.pages.center, L.pages.right]).map((name, i) => (
          <button key={i} type="button" role="tab" aria-selected={page === i} class={page === i ? 'on' : ''} onClick={() => goPage(i)}>{name}</button>
        ))}
      </div>
      <div class="scene-actions">
        <TasksButton />
        <ActivitiesButton />
        <DesignMenu />
      </div>
      </div>
    </section>
  );
}

/** v1.13: Monsieur Infusé spaziert herein, wartet mit Notizblock und geht wieder (glücklich oder enttäuscht). */
function CriticVisitor() {
  const { L, fill } = useL();
  const c = game.critic;
  const leaving = !c && criticExit.mood && Date.now() < criticExit.until ? criticExit.mood : null;
  if (!c && !leaving) return null;
  const label = c ? `${L.kritik.criticBubble}: ${fill(L.kritik.criticWish, { temp: L.temps[c.temp], aroma: L.aromas[c.aroma] })}` : '';
  return (
    <div class={`critic-visitor ${leaving ? `leaving ${leaving}` : 'arriving'}`}>
      {c && (
        <button type="button" class="bubble critic-bubble" aria-label={label} title={label}
          onClick={() => { unlockAudio(); openModal({ kind: 'brewing', serve: { kind: 'critic' } }); }}>
          <span class="critic-wish">{fill(L.kritik.criticWish, { temp: L.temps[c.temp], aroma: L.aromas[c.aroma] })}</span>
        </button>
      )}
      {leaving && <span class="critic-say">{leaving === 'happy' ? L.kritik.criticHappy : L.kritik.criticSad}</span>}
      <span class="critic-walk"><CriticArt class="critic-art" mood={leaving ?? 'neutral'} /></span>
    </div>
  );
}

/** Was man im Fenster vom aktuellen Sektor sieht (liegt über dem gewählten Fensterblick). */
function SectorWindow({ sector }: { sector: SectorId }) {
  if (sector === 'nebula') return (
    <g opacity="0.75">
      <ellipse cx="350" cy="190" rx="90" ry="26" fill="#9CC08B" opacity="0.45" />
      <ellipse cx="460" cy="120" rx="70" ry="20" fill="#C9E8D2" opacity="0.5" />
      <ellipse cx="400" cy="70" rx="80" ry="16" fill="#3E8E8A" opacity="0.4" />
    </g>
  );
  if (sector === 'frost') return (
    <g stroke="#3B2A2F" stroke-width="2.5" stroke-linejoin="round">
      <path d="M300 180 l14 -30 l14 30 z" fill="#E6F7FA" /><path d="M484 70 l10 -20 l10 20 z" fill="#E6F7FA" />
      <path d="M296 150 h208" stroke="#E6F7FA" stroke-width="3" stroke-dasharray="2 14" fill="none" />
    </g>
  );
  if (sector === 'ember') return (
    <g>
      <circle cx="470" cy="80" r="26" fill="#FFB45A" stroke="#3B2A2F" stroke-width="3" />
      <circle cx="470" cy="80" r="38" fill="none" stroke="#E86A3A" stroke-width="4" opacity="0.6" />
    </g>
  );
  if (sector === 'quiet') return (
    <g fill="#FFF8D6">
      {[[312, 70], [340, 180], [436, 60], [470, 150], [500, 110], [380, 200], [450, 210], [330, 120]].map(([x, y], i) => <circle key={i} class="tw" cx={x} cy={y} r={i % 3 ? 1.6 : 2.6} />)}
    </g>
  );
  return null;
}

/** Stimmung des Sektors über dem ganzen Laden: Nebelschwaden, Schnee, Glut oder Glühwürmchen. */
function SectorFx({ sector }: { sector: SectorId }) {
  const n = sector === 'nebula' ? 4 : 14;
  return (
    <div class={`sector-fx fx-${sector}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <span key={i} class="fx" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i * 1.7) % 9}s`, '--s': `${0.6 + ((i * 7) % 5) / 5}` } as Record<string, string>} />)}
    </div>
  );
}

/** Kannengeist aus dem Reisetagebuch: ein kleines Dampfgespenst, das neben der Kanne schwebt und antippt. */
function SpiritGhost() {
  return (
    <div class="spirit-ghost" aria-hidden="true">
      <svg viewBox="0 0 60 70">
        <g stroke="#3B2A2F" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
          <path d="M10 60 v-28 q0 -24 20 -24 q20 0 20 24 v28 l-6 -6 l-7 6 l-7 -6 l-7 6 l-7 -6 z" fill="#F4F0FF" />
          <circle cx="23" cy="32" r="3" fill="#3B2A2F" stroke="none" /><circle cx="37" cy="32" r="3" fill="#3B2A2F" stroke="none" />
          <path d="M26 40 q4 4 8 0" fill="none" stroke-width="2.4" />
          <circle cx="18" cy="38" r="3" fill="#F2B5B0" stroke="none" /><circle cx="42" cy="38" r="3" fill="#F2B5B0" stroke="none" />
          <path class="spirit-arm" d="M48 40 q8 2 10 10" fill="none" />
        </g>
      </svg>
    </div>
  );
}

const ASTEROIDS = [{ x: 462, y: 82, s: 0.42 }, { x: 314, y: 120, s: 0.34 }, { x: 488, y: 112, s: 0.3 }];
const SHIPS = [120, 92, 160];
const JARS = ['#A9D8E0', '#5B7DB8', '#9CC08B', '#F2B5B0', '#A99BD6', '#E9A23B'];
const LANTERNS = ['#E9A23B', '#F2B5B0', '#A9D8E0', '#9CC08B', '#A99BD6', '#FFE08A', '#C8693F'];

interface ShelfZone { id: BuildingId; cap: number }

/** Ein Regalbrett: gekaufte Gebäude verdrängen nach und nach die Deko-Gläser. */
function Shelf({ side, zones, size }: { side: 'left' | 'right'; zones: ShelfZone[]; size: number }) {
  const items: preact.JSX.Element[] = [];
  const extras: preact.JSX.Element[] = [];
  for (const z of zones) {
    const n = game.buildings[z.id];
    const stage = buildingStage(n);
    for (let i = 0; i < Math.min(n, z.cap); i++) {
      items.push(<span key={`${z.id}${i}`} class={`shelf-item st${stage}`}><StagedBuilding id={z.id} stage={stage} /></span>);
    }
    if (n > 0) {
      extras.push(
        <span key={`${z.id}-tag`} class="shelf-tag">
          <StagedBuilding id={z.id} stage={stage} class="tag-icon" />
          <span key={n} class="tag-count">{n}</span>
          <StageStars stage={stage} class="tag-stars" />
        </span>,
      );
    }
  }
  for (let i = items.length; i < size; i++) items.push(<span key={`jar${i}`} class="shelf-item jar"><Jar color={JARS[(i + (side === 'right' ? 3 : 0)) % JARS.length]} /></span>);
  return (
    <div class={`shelf ${side}`} aria-hidden="true">
      <div class="shelf-items">{items}</div>
      <div class="shelf-board" />
      <div class="shelf-tags">{extras}</div>
    </div>
  );
}

function Shelves() {
  const lounges = Math.min(LANTERNS.length, game.buildings.lounge);
  const prev = useRef<Record<string, number> | null>(null);
  const [bursts, setBursts] = useState<{ id: number; zone: string; text: string; big: boolean }[]>([]);

  // Kauf erkennen: kleine „+N“-Wolke und bei neuer Stufe ein großes Funkeln.
  useEffect(() => {
    const now: Record<string, number> = { ...game.buildings };
    const before = prev.current;
    prev.current = now;
    if (!before) return;
    const fresh: typeof bursts = [];
    for (const id of Object.keys(now) as BuildingId[]) {
      const d = now[id] - (before[id] ?? 0);
      if (d > 0) fresh.push({ id: burstId++, zone: ZONE_OF[id], text: `+${d}`, big: buildingStage(now[id]) > buildingStage(before[id] ?? 0) });
    }
    if (!fresh.length) return;
    setBursts((b) => [...b.slice(-6), ...fresh]);
    const ids = fresh.map((f) => f.id);
    setTimeout(() => setBursts((b) => b.filter((x) => !ids.includes(x.id))), 1400);
  });

  return (
    <>
      {lounges > 0 && (
        <div class={`garland st${buildingStage(game.buildings.lounge)}`} aria-hidden="true">
          <svg class="garland-line" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 1 Q50 12 100 1" fill="none" stroke="#3B2A2F" stroke-width="0.6" /></svg>
          {Array.from({ length: lounges }, (_, i) => (
            <span key={i} class="lantern" style={{ left: `${10 + i * 12.5}%`, top: `${Math.sin(((10 + i * 12.5) / 100) * Math.PI) * 9}%` }}>
              <StagedLantern color={LANTERNS[i]} stage={buildingStage(game.buildings.lounge)} />
            </span>
          ))}
        </div>
      )}
      <Shelf side="left" size={6} zones={[{ id: 'kettle', cap: 6 }]} />
      <Shelf side="right" size={6} zones={[{ id: 'garden', cap: 4 }, { id: 'icewell', cap: 2 }]} />
      {bursts.map((b) => <span key={b.id} class={`buy-burst z-${b.zone} ${b.big ? 'big' : ''}`} aria-hidden="true">{b.text}</span>)}
    </>
  );
}

let burstId = 1;
const ZONE_OF: Record<BuildingId, string> = {
  kettle: 'left', garden: 'right', icewell: 'right', drone: 'air', lounge: 'top', asteroid: 'window', caravan: 'window', observatory: 'window', portal: 'window',
};

// ---------- Laufkundschaft ----------

interface Visitor { id: number; species: SpeciesId; v: number; cup: CupStyle; slot: number; pick: number; from: number; placed: boolean; leaving: boolean; until: number; shiny?: boolean; sketched?: boolean }

// Plätze links und rechts der Teekanne, damit niemand ganz verdeckt wird.
const SLOTS = [7, 15, 25, 33, 67, 75, 85, 93];
const COUPLE_SLOTS = [6, 7];
let visitorId = 1;

function pickSpecies(): SpeciesId {
  const shares = speciesShares(game);
  const arrived = SPECIES.filter((sp) => hasArrived(game, sp.id));
  let r = Math.random() * arrived.reduce((a, sp) => a + Math.max(0.05, shares[sp.id]), 0);
  for (const sp of arrived) {
    r -= Math.max(0.05, shares[sp.id]);
    if (r <= 0) return sp.id;
  }
  return arrived[0]?.id ?? 'crew';
}

function visitorCap(): number {
  const arrived = SPECIES.filter((sp) => hasArrived(game, sp.id)).length;
  const lounge = Math.min(2, game.buildings.lounge > 0 ? 1 + Math.floor(game.buildings.lounge / 25) : 0);
  const base = Math.min(7, 1 + arrived + lounge + (game.totalEarned > 300 ? 1 : 0));
  // Tagesablauf: morgens ruhig, abends voll, nachts fast leer.
  return Math.max(1, Math.min(8, Math.round(base * crowdFactor(new Date()))));
}

/** Chance je neuem Gast auf einen Sternstaub-Gast (mit ?debug&shiny sehr oft, zum Testen). */
function shinyChance(): number {
  return typeof location !== 'undefined' && /[?&]debug/.test(location.search) && /[?&]shiny/.test(location.search) ? 0.35 : SHINY_CHANCE;
}

/** Goldener Schein hinter einem Sternstaub-Gast (Verlauf statt CSS-Filter, wegen Safari). */
function ShinyGlow() {
  return (
    <svg class="shiny-glow" viewBox="0 0 100 100" aria-hidden="true">
      <defs><radialGradient id="shiny-g"><stop offset="0" stop-color="#FFE08A" stop-opacity="0.9" /><stop offset="1" stop-color="#FFE08A" stop-opacity="0" /></radialGradient></defs>
      <circle cx="50" cy="50" r="50" fill="url(#shiny-g)" />
      <g class="shiny-sparks" fill="#FFF3B0" stroke="#3B2A2F" stroke-width="1.6" stroke-linejoin="round">
        <path d={starPath(18, 24, 7)} /><path d={starPath(84, 30, 6)} /><path d={starPath(74, 10, 4)} /><path d={starPath(24, 76, 4.5)} />
      </g>
    </svg>
  );
}

/** Gäste, die hereinkommen, eine Weile bleiben und wieder gehen. */
function Crowd() {
  const { L, f, fill } = useL();
  const [list, setList] = useState<Visitor[]>([]);
  const listRef = useRef(list);
  listRef.current = list;
  const sketch = (x: Visitor) => {
    const coins = sketchShiny(game, x.species);
    play('star');
    buzz([10, 30, 10]);
    toast(fill(L.dex.guests.shinyToast, { n: f(coins) }), 'good', 'shiny');
    setList((l) => l.map((v) => (v.id === x.id ? { ...v, shiny: false, sketched: true } : v)));
    notify();
  };

  useEffect(() => {
    const spawn = (seated: boolean): Visitor | null => {
      const used = new Set(listRef.current.filter((x) => !x.leaving).map((x) => x.slot));
      // v1.20: Am Fensterplatz sitzen Quarz und Funkel, dort setzt sich niemand hin.
      if (coupleVisible(game, new Date())) COUPLE_SLOTS.forEach((i) => used.add(i));
      const free = SLOTS.map((_, i) => i).filter((i) => !used.has(i));
      if (!free.length) return null;
      const slot = free[Math.floor(Math.random() * free.length)];
      // v1.20: ganz selten ein Sternstaub-Gast (bleibt länger, damit man ihn nicht verpasst).
      const sp = pickSpecies();
      // Sternstaub-Varianten gibt es nur von den Stammgästen der Station (v1.22: Sektorgäste nicht).
      const shiny = !isFarSpecies(sp) && Math.random() < shinyChance();
      return {
        shiny,
        species: sp, cup: randomCup(sp),
        id: visitorId++, v: 1 + Math.floor(Math.random() * 3), slot, pick: Math.floor(Math.random() * 12),
        from: SLOTS[slot] < 50 ? -14 : 114, placed: seated, leaving: false,
        until: Date.now() + (shiny ? 150 : 25 + Math.random() * 50) * 1000,
      };
    };
    // Beim Öffnen sitzen schon ein paar Gäste da.
    const initial: Visitor[] = [];
    const startCount = Math.max(1, visitorCap() - 2);
    for (let i = 0; i < startCount; i++) {
      listRef.current = initial;
      const v = spawn(true);
      if (v) initial.push(v);
    }
    setList(initial);

    const timer = window.setInterval(() => {
      const now = Date.now();
      let cur = listRef.current;
      let changed = false;
      cur = cur.map((x) => {
        if (!x.leaving && now > x.until) {
          changed = true;
          return { ...x, leaving: true, until: now + 6000 };
        }
        return x;
      }).filter((x) => {
        const keep = !(x.leaving && now > x.until);
        if (!keep) changed = true;
        return keep;
      });
      const active = cur.filter((x) => !x.leaving).length;
      if (active < visitorCap() && Math.random() < 0.3) {
        listRef.current = cur;
        const v = spawn(false);
        if (v) {
          cur = [...cur, v];
          changed = true;
          const id = v.id;
          setTimeout(() => setList((l) => l.map((x) => (x.id === id ? { ...x, placed: true } : x))), 60);
        }
      }
      if (changed) setList(cur);
      setAmbienceGuests(cur.filter((x) => !x.leaving).length);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div class="crowd" aria-hidden="true">
      {list.map((x) => {
        const G = GUESTS[x.species];
        const left = x.placed && !x.leaving ? SLOTS[x.slot] : x.from;
        return (
          <div key={x.id} class={`visitor sp-${x.species} ${x.placed && !x.leaving ? 'here has-cup' : 'walking'} ${x.shiny ? 'shiny' : ''}`} style={{ left: `${left}%`, ...sipVars(x.id * 7) }}>
            {x.shiny && <ShinyGlow />}
            <G class="guest-art" v={x.v} />
            {x.shiny && !x.leaving && <button type="button" class="shiny-tap" aria-label={L.dex.guests.shinyLabel} onClick={() => sketch(x)} />}
            {x.sketched && <span class="shiny-pop" aria-hidden="true">✎</span>}
            {x.placed && !x.leaving && <HeldCup cup={x.cup} recipe={guestRecipe(game, x.species, x.pick)} />}
          </div>
        );
      })}
    </div>
  );
}

// ---------- Tassen ----------

interface CupStyle { kind: CupKind; color: string }

const REGULAR_CUPS: Record<SpeciesId, CupStyle> = {
  crew: { kind: 'mug', color: '#E9A23B' },
  glorbs: { kind: 'glass', color: '#F2B5B0' },
  vexari: { kind: 'bowl', color: '#C8693F' },
  lumids: { kind: 'goblet', color: '#A99BD6' },
  pebbles: { kind: 'bowl', color: '#9CC08B' },
  squids: { kind: 'glass', color: '#5B7DB8' },
  moths: { kind: 'saucer', color: '#FFF8D6' },
  tardis: { kind: 'mug', color: '#A9D8E0' },
  newts: { kind: 'glass', color: '#E9A23B' },
  whales: { kind: 'bowl', color: '#A9D8E0' },
};
const CUP_POOL: Record<SpeciesId, CupKind[]> = {
  crew: ['cup', 'mug', 'saucer'],
  glorbs: ['glass', 'cup', 'saucer'],
  vexari: ['bowl', 'mug'],
  lumids: ['goblet', 'saucer', 'cup'],
  pebbles: ['bowl', 'mug', 'cup'],
  squids: ['glass', 'goblet', 'saucer'],
  moths: ['saucer', 'cup'],
  tardis: ['mug', 'bowl'],
  newts: ['glass', 'goblet'],
  whales: ['bowl', 'mug'],
};
const CUP_COLORS = ['#FFF8D6', '#A9D8E0', '#F2B5B0', '#A99BD6', '#9CC08B', '#E9A23B', '#5B7DB8', '#FFFFFF'];

function randomCup(sp: SpeciesId): CupStyle {
  const pool = CUP_POOL[sp];
  return { kind: pool[Math.floor(Math.random() * pool.length)], color: CUP_COLORS[Math.floor(Math.random() * CUP_COLORS.length)] };
}

/** Takt für Schluck und Trink-Gesicht, pro Gast versetzt. */
function sipVars(seed: number): Record<string, string> {
  const duration = 9 + (seed % 7);
  const delay = -((seed * 1.7) % duration);
  return { '--sip-dur': `${duration}s`, '--sip-delay': `${delay.toFixed(2)}s` };
}

/** Tasse vor dem Gast; ab und zu wird sie zum Schluck angehoben. */
function HeldCup({ cup, recipe }: { cup: CupStyle; recipe: Recipe | null }) {
  const look = lookForRecipe(recipe, cup, (id) => game.decor[id]);
  // Keks zum Tee: liegt neben der Tasse, solange die passende Dose nicht leer ist.
  const slot = recipe ? game.menu.indexOf(recipe) : -1;
  const d = slot >= 0 ? game.menuCookies?.[slot] : null;
  const jar = d ? game.bakery.jars.find((j) => j.dough === d && j.n > 0) : undefined;
  return (
    <span class={`held-cup kind-${look.kind}`}>
      <CupArt look={look} />
      {jar && <span class="held-cookie"><CookieArt dough={jar.dough} shape={jar.shape} /></span>}
    </span>
  );
}
