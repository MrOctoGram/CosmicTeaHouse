// Optionale Minispiele: Kräutergarten anlegen (einmalig) und neue Signaturrezepte anrichten.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren, JSX } from 'preact';
import { SIGNATURES } from '../game/data';
import {
  CARE_TOUCHES, RATING_WEIGHTS, STAR_AT, decorBreakdown, CUP_KINDS, CUP_PATTERNS, CupDecor, CupKind, CupPattern, DecorRating, FOAM_ARTS, FoamArt, INGREDIENT_TOPPING, SIDE_TREATS, SideTreat, decorRating, GARDEN_BONUS_MAX, GARDEN_FULL_POINTS, GardenResult, HERBS, HerbId, MAX_TOPPINGS, MOONLILY_AT, TOPPINGS, ToppingKind,
  addMastery, gardenRules, masteryRewardMult, finishDecor, finishGarden, herbBoostMax, gardenAvailable, gardenBeds, gardenCooldownLeft, harvestPoints, herbUnlocked, pourAccuracy,
} from '../game/engine';
import { game, notify } from '../store';
import { play, unlockAudio } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { closeModal, toast } from './uistate';
import { sigText } from './text';
import { GUESTS } from './art';
import { CUP_COLORS, CupArt, Side, TEA_COLORS, Topping, lookForRecipe, surfacePoint } from './cups';
import { HudIcons, MasteryPanel, MasteryResult, MiniHud } from './Mastery';

const INK = '#3B2A2F';
const ink = { stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

// ---------- Kräutergarten ----------

interface Bed { herb: HerbId; stage: number; water: number; growth: number; thirst: number; snail: boolean; golden: number; ripe: number }
interface Pop { id: number; bed: number; text: string; gold: boolean }

const WILT_SECONDS = 5;
/** So lange glänzt eine goldene Blüte. */
const GOLD_SECONDS = 4;
const COMBO_WINDOW = 1.6;
const herbDef = (id: HerbId) => HERBS.find((h) => h.id === id)!;
const emptyBed = (): Bed => ({ herb: 'chamomile', stage: 0, water: 0, growth: 0, thirst: 0, snail: false, golden: 0, ripe: 0 });

export function clock(seconds: number): string {
  const t = Math.ceil(seconds);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

export function GardenGame() {
  const { L, fill, pct } = useL();
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [beds, setBeds] = useState<Bed[]>(() => Array.from({ length: gardenBeds(game) }, emptyBed));
  const [seed, setSeed] = useState<HerbId>('chamomile');
  const rules = useRef(gardenRules(game));
  const R = rules.current;
  const [left, setLeft] = useState(R.seconds);
  const [mastery, setMastery] = useState<{ xp: number; levels: number[] }>({ xp: 0, levels: [] });
  const [points, setPoints] = useState(0);
  const [combo, setCombo] = useState(0);
  const [pops, setPops] = useState<Pop[]>([]);
  const [result, setResult] = useState<GardenResult | null>(null);
  const pointsRef = useRef(0);
  const comboRef = useRef({ n: 0, at: -99 });
  const clockRef = useRef(0);
  const popId = useRef(0);

  useEffect(() => {
    if (phase !== 'play') return;
    let last = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      clockRef.current += dt;
      if (clockRef.current - comboRef.current.at > COMBO_WINDOW && comboRef.current.n) {
        comboRef.current.n = 0;
        setCombo(0);
      }
      setLeft((l) => {
        const next = l - dt;
        if (next <= 0) {
          setResult(finishGarden(game, pointsRef.current));
          setMastery(addMastery(game, 'garden', pointsRef.current));
          notify();
          play('discover');
          setPhase('done');
          return 0;
        }
        return next;
      });
      setBeds((bs) => bs.map((b) => {
        if (b.stage === 0) return b;
        const n = { ...b };
        if (n.stage === 4) {
          n.golden = Math.max(0, n.golden - dt);
          n.ripe += dt;
          if (n.ripe > R.ripeSeconds) Object.assign(n, { stage: 3, ripe: 0, golden: 0, water: 0, growth: 0.5, thirst: 0 });
          return n;
        }
        if (n.snail) return n;
        const h = herbDef(n.herb);
        if (n.water > 0) {
          n.water = Math.max(0, n.water - dt);
          n.thirst = 0;
          n.growth += dt / h.stageSeconds;
          if (n.growth >= 1) {
            n.stage += 1;
            n.growth = 0;
            if (n.stage === 4) {
              n.ripe = 0;
              n.golden = Math.random() < R.goldChance ? GOLD_SECONDS : 0;
            }
          }
        } else {
          n.thirst += dt;
          if (n.thirst > WILT_SECONDS && n.stage > 1) {
            n.stage -= 1;
            n.thirst = 0;
          }
        }
        if (n.stage >= 2 && n.stage <= 3 && Math.random() < dt * R.snailRate) n.snail = true;
        return n;
      }));
      setPops((ps) => (ps.length ? ps.filter((p) => p.id > popId.current - 6) : ps));
    }, 150);
    return () => clearInterval(t);
  }, [phase]);

  const addPop = (bed: number, text: string, gold: boolean) => {
    popId.current += 1;
    const id = popId.current;
    setPops((ps) => [...ps, { id, bed, text, gold }]);
    window.setTimeout(() => setPops((ps) => ps.filter((p) => p.id !== id)), 900);
  };

  const tap = (i: number) => {
    unlockAudio();
    const b = beds[i];
    if (!b) return;
    let next: Bed = b;
    if (b.snail) {
      play('page');
      next = { ...b, snail: false };
    } else if (b.stage === 0) {
      play('page');
      next = { ...emptyBed(), herb: seed, stage: 1 };
    } else if (b.stage === 4) {
      const c = clockRef.current - comboRef.current.at <= COMBO_WINDOW ? comboRef.current.n + 1 : 1;
      comboRef.current = { n: c, at: clockRef.current };
      setCombo(c);
      const golden = b.golden > 0;
      const gain = harvestPoints(b.herb, golden, c);
      pointsRef.current += gain;
      setPoints(pointsRef.current);
      play(golden ? 'star' : 'catch');
      addPop(i, `+${gain}`, golden);
      next = emptyBed();
    } else if (b.water <= 0) {
      play('click');
      next = { ...b, water: herbDef(b.herb).waterSeconds * R.waterMult };
    }
    if (next !== b) setBeds((bs) => bs.map((x, j) => (j === i ? next : x)));
  };

  const bedLabel = (b: Bed) => (b.snail ? L.mini.bedSnail : b.stage === 0 ? fill(L.mini.bedEmpty, { herb: L.mini.herbs[seed] })
    : b.stage === 4 ? (b.golden > 0 ? L.mini.bedGolden : L.mini.bedRipe) : b.water <= 0 ? L.mini.bedThirsty : L.mini.bedGrowing);
  const g = game.garden;
  const wait = gardenCooldownLeft(game);
  const bonusNow = `+${pct(GARDEN_BONUS_MAX * g.score)}`;
  const start = () => {
    unlockAudio();
    rules.current = gardenRules(game);
    pointsRef.current = 0;
    clockRef.current = 0;
    comboRef.current = { n: 0, at: -99 };
    setPoints(0); setCombo(0);
    setLeft(rules.current.seconds);
    setBeds(Array.from({ length: gardenBeds(game) }, emptyBed));
    if (!herbUnlocked(game, seed)) setSeed('chamomile');
    setPhase('play');
  };

  return (
    <Modal title={L.mini.gardenTitle} wide full>
      {phase === 'intro' && (
        <div class="mini-intro">
          <GardenArt />
          <div>
            <p>{L.mini.gardenIntro}</p>
            <p>{L.mini.gardenTips}</p>
            <p class="muted">{fill(L.mini.gardenReward, { n: `+${pct(GARDEN_BONUS_MAX)}`, boost: `+${pct(herbBoostMax(game) * masteryRewardMult(game, 'garden'))}` })}</p>
            <p class="garden-stats">{g.rounds ? fill(L.mini.gardenStats, { best: g.best, last: g.last, pct: bonusNow }) : L.mini.gardenFirst}</p>
            {wait > 0 && <p class="garden-wait" role="status">{fill(L.mini.gardenReadyIn, { t: clock(wait) })}</p>}
            <div class="row">
              <button type="button" class="btn primary" disabled={!gardenAvailable(game)} onClick={start}>{L.mini.gardenStart}</button>
              <button type="button" class="btn ghost" onClick={closeModal}>{L.mini.gardenLater}</button>
            </div>
            <MasteryPanel g="garden" />
          </div>
        </div>
      )}
      {phase === 'play' && (
        <>
          <MiniHud
            items={[{ icon: HudIcons.leaf, label: L.mastery.hud.score, value: points }]}
            extra={(
              <span class="progress mini-progress" title={fill(L.mini.gardenBestMark, { n: g.best })}>
                <span style={{ width: `${Math.min(1, points / GARDEN_FULL_POINTS) * 100}%`, background: '#9CC08B' }} />
                {g.best > 0 && <i class="best-mark" style={{ left: `${Math.min(1, g.best / GARDEN_FULL_POINTS) * 100}%` }} />}
              </span>
            )}
            left={left} total={R.seconds} timeLabel={fill(L.mini.gardenTime, { s: Math.ceil(left) })} />
          <div class="seed-bar" role="radiogroup" aria-label={L.mini.seedLabel}>
            <span class="seed-label">{L.mini.seedLabel}</span>
            {HERBS.map((h) => {
              const open = herbUnlocked(game, h.id);
              return (
                <button key={h.id} type="button" role="radio" aria-checked={seed === h.id} disabled={!open}
                  class={`chip seed-chip ${seed === h.id ? 'on' : ''} ${open ? '' : 'locked-chip'}`} onClick={() => setSeed(h.id)}
                  title={open ? L.mini.herbInfo[h.id] : fill(L.mini.seedLocked, { n: MOONLILY_AT })}>
                  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><g {...ink} stroke-width="2"><path d="M12 21 V11" fill="none" /><path d="M12 15 q-7 -1 -8 -7 q7 0 8 7 z" fill={h.color} /><circle cx="14" cy="7" r="4" fill={h.flower} /></g></svg>
                  <span>{L.mini.herbs[h.id]}</span>
                  <small>{open ? L.mini.herbInfo[h.id] : fill(L.mini.seedLocked, { n: MOONLILY_AT })}</small>
                </button>
              );
            })}
            {combo >= 2 && <strong class="combo" key={combo}>{fill(L.mini.gardenCombo, { n: combo })}</strong>}
          </div>
          <div class={`beds garden-field beds-${beds.length}`}>
            {beds.map((b, i) => (
              <button key={i} type="button" class={`bed ${b.stage === 4 ? 'ripe' : ''} ${b.golden > 0 ? 'golden' : ''} ${b.stage > 0 && b.stage < 4 && b.water <= 0 ? 'thirsty' : ''}`} aria-label={bedLabel(b)} onClick={() => tap(i)}>
                <BedArt bed={b} ripeSeconds={R.ripeSeconds} />
                {pops.filter((p) => p.bed === i).map((p) => <span key={p.id} class={`pop ${p.gold ? 'gold' : ''}`}>{p.text}</span>)}
              </button>
            ))}
          </div>
        </>
      )}
      {phase === 'done' && result && (
        <div class="mini-intro">
          <GardenArt />
          <div>
            <h3>{L.mini.gardenDone}</h3>
            <p><strong>{fill(L.mini.gardenResult, { n: result.points })}</strong></p>
            <p>{result.newBest
              ? fill(L.mini.gardenNewBest, { pct: `+${pct(GARDEN_BONUS_MAX * result.score)}` })
              : fill(L.mini.gardenKeepBest, { best: result.best, pct: `+${pct(GARDEN_BONUS_MAX * result.score)}` })}</p>
            {result.boost > 0 && <p>{fill(L.mini.gardenBoost, { pct: `+${pct(result.boost)}` })}</p>}
            {result.prevBest < MOONLILY_AT && result.best >= MOONLILY_AT && <p class="garden-unlock">{L.mini.moonlilyUnlocked}</p>}
            <MasteryResult g="garden" xp={mastery.xp} levels={mastery.levels} />
            <p class="muted">{fill(L.mini.gardenAgain, { t: clock(gardenCooldownLeft(game)) })}</p>
            <button type="button" class="btn primary" onClick={closeModal}>{L.mini.gardenFinish}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function BedArt({ bed, ripeSeconds }: { bed: Bed; ripeSeconds: number }) {
  const def = herbDef(bed.herb);
  const green = def.color;
  const h = [0, 14, 26, 38, 42][bed.stage];
  const fy = 68 - h - 6;
  return (
    <svg viewBox="0 0 100 90" aria-hidden="true">
      <g {...ink}>
        <path d="M10 66 q40 -12 80 0 z" fill="#8A5A3C" />
        <path d="M30 62 l3 -1 M58 60 l3 1 M72 63 l2 -1" fill="none" stroke="#5E3B26" stroke-width="2" />
        {bed.stage >= 1 && <path d={`M50 68 V${68 - h}`} fill="none" stroke-width="4" />}
        {bed.stage >= 1 && <path d={`M50 ${66 - h * 0.4} q-14 -4 -16 -14 q12 0 16 14 z`} fill={green} />}
        {bed.stage >= 2 && <path d={`M50 ${64 - h * 0.6} q14 -6 18 -16 q-14 2 -18 16 z`} fill={green} />}
        {bed.stage >= 3 && <path d={`M50 ${66 - h * 0.85} q-16 -2 -20 -14 q14 -2 20 14 z`} fill={green} />}
        {bed.stage === 4 && <Bloom herb={bed.herb} y={fy} golden={bed.golden > 0} />}
        <path d="M6 66 h88 l-5 15 h-78 z" fill={bed.water > 0 && bed.stage > 0 && bed.stage < 4 ? '#B85E36' : '#C8693F'} />
        <path d="M9 73.5 h82" fill="none" stroke-width="2" />
        <path d="M30 66 v15 M70 66 v15" fill="none" stroke="#A4512C" stroke-width="2" />
        {bed.stage > 0 && bed.stage < 4 && bed.water <= 0 && !bed.snail && (
          <path class="drop" d="M78 10 q8 12 0 18 q-8 -6 0 -18 z" fill="#A9D8E0" stroke-width="3" />
        )}
        {bed.snail && (
          <g class="snail">
            <path d="M22 62 h26 q6 0 6 -6" fill="#C9F0E2" stroke-width="3" />
            <circle cx="36" cy="52" r="10" fill="#A99BD6" stroke-width="3" />
            <path d="M36 52 m-4 0 a4 4 0 1 1 4 4" fill="none" stroke-width="2" />
            <path d="M52 56 l2 -8 M55 57 l5 -6" fill="none" stroke-width="2" />
          </g>
        )}
      </g>
      {bed.stage > 0 && bed.stage < 4 && bed.water > 0 && !bed.snail && (
        <rect x="20" y="84" width={60 * bed.growth} height="4" rx="2" fill="#9CC08B" />
      )}
      {bed.stage === 4 && (
        <rect x="20" y="84" width={60 * Math.max(0, 1 - bed.ripe / ripeSeconds)} height="4" rx="2" fill={bed.golden > 0 ? '#E9A23B' : '#F2B5B0'} />
      )}
    </svg>
  );
}

function Bloom({ herb, y, golden }: { herb: HerbId; y: number; golden: boolean }) {
  const petal = golden ? '#FFD34D' : herbDef(herb).flower;
  return (
    <g class={golden ? 'gold-bloom' : ''}>
      {golden && <path d={`M30 ${y - 10} l3 -6 l3 6 l-3 6 z M68 ${y - 4} l2 -5 l2 5 l-2 5 z M74 ${y - 18} l2 -4 l2 4 l-2 4 z`} fill="#FFF3B0" stroke-width="2" />}
      {herb === 'mint' && (
        <g stroke-width="2.5">
          <circle cx="44" cy={y + 2} r="5" fill={petal} /><circle cx="56" cy={y + 2} r="5" fill={petal} /><circle cx="50" cy={y - 5} r="6" fill={petal} />
        </g>
      )}
      {herb === 'chamomile' && (
        <g stroke-width="2.5">
          {[0, 60, 120, 180, 240, 300].map((r) => <ellipse key={r} cx="50" cy={y - 7} rx="4" ry="7" fill={golden ? petal : '#FFFFFF'} transform={`rotate(${r} 50 ${y})`} />)}
          <circle cx="50" cy={y} r="5" fill={golden ? '#E9A23B' : petal} />
        </g>
      )}
      {herb === 'moonlily' && (
        <g stroke-width="2.5">
          <path d={`M50 ${y + 6} q-16 -4 -14 -20 q8 6 14 6 q6 0 14 -6 q2 16 -14 20 z`} fill={petal} />
          <path d={`M50 ${y + 2} q-4 -10 0 -18 q4 8 0 18 z`} fill={golden ? '#FFF3B0' : '#D9D2F2'} />
        </g>
      )}
    </g>
  );
}

function GardenArt() {
  return (
    <svg class="mini-art" viewBox="0 0 120 110" aria-hidden="true">
      <g {...ink}>
        <path d="M14 70 h92 l-8 34 h-76 z" fill="#C8693F" />
        <path d="M60 70 q-22 -20 -10 -46 q18 18 10 46 M60 70 q16 -30 40 -26 q-4 22 -40 26 M60 70 q-26 -2 -32 -24 q22 0 32 24" fill="#9CC08B" />
        <circle cx="48" cy="24" r="7" fill="#F2B5B0" /><circle cx="98" cy="44" r="6" fill="#FFE08A" />
      </g>
    </svg>
  );
}

// ---------- Anrichten ----------

const POUR_SPEED = 0.42;
type DecorTab = 'cup' | 'foam' | 'toppings' | 'side';

export function DecorateGame({ sig }: { sig: string }) {
  const { L, f, fill } = useL();
  const def = SIGNATURES.find((s) => s.id === sig);
  const existing = game.decor[sig];
  const [phase, setPhase] = useState<'pour' | 'decorate' | 'served'>('pour');
  const [level, setLevel] = useState(existing?.pour ?? 0);
  const [pouring, setPouring] = useState(false);
  const [done, setDone] = useState(!!existing);
  const [cup, setCup] = useState(existing?.cup ?? 0);
  const [cupKind, setCupKind] = useState<CupKind>(existing?.kind ?? 'cup');
  const [pattern, setPattern] = useState<CupPattern>(existing?.pattern ?? 'plain');
  const [art, setArt] = useState<FoamArt>(existing?.art ?? 'none');
  const [side, setSide] = useState<SideTreat>(existing?.side ?? 'none');
  const [tab, setTab] = useState<DecorTab>('cup');
  const [kind, setKind] = useState<ToppingKind>(() => (def ? INGREDIENT_TOPPING[def.ingredients[0]] ?? 'blossom' : 'blossom'));
  const [toppings, setToppings] = useState<CupDecor['toppings']>(existing?.toppings ?? []);
  const [outcome, setOutcome] = useState<{ rating: DecorRating; tip: number; prevStars: number } | null>(null);
  const levelRef = useRef(level);

  useEffect(() => {
    if (!pouring) return;
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      levelRef.current += ((now - last) / 1000) * POUR_SPEED;
      last = now;
      setLevel(levelRef.current);
      if (levelRef.current > 1.08) {
        setPouring(false);
        setDone(true);
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [pouring]);

  if (!def) return null;
  const name = sigText(sig, L).name;
  const acc = pourAccuracy(level);
  const verdict = level > 1 ? L.mini.pourSpill : acc > 0.85 ? L.mini.pourPerfect : acc > 0.55 ? L.mini.pourGood : L.mini.pourMeh;
  const fits = new Set(def.ingredients.map((i) => INGREDIENT_TOPPING[i]));
  const decor: CupDecor = { cup, pour: Math.min(level, 1.08), toppings, kind: cupKind, pattern, art, side };
  const look = { kind: cupKind, color: CUP_COLORS[cup], tea: TEA_COLORS[def.base], temp: def.temp, decor };

  const startPour = (e: Event) => {
    e.preventDefault();
    if (done) return;
    unlockAudio();
    play('page');
    setPouring(true);
  };
  const stopPour = () => {
    if (!pouring) return;
    setPouring(false);
    setDone(true);
    play(levelRef.current <= 1 && pourAccuracy(levelRef.current) > 0.85 ? 'discover' : 'click');
  };
  const reset = () => {
    levelRef.current = 0;
    setLevel(0);
    setDone(false);
  };

  const place = (e: MouseEvent) => {
    if (toppings.length >= MAX_TOPPINGS) return;
    const svg = e.currentTarget as SVGSVGElement;
    const r = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    const pt = surfacePoint(cupKind, vb.x + ((e.clientX - r.left) / r.width) * vb.width, vb.y + ((e.clientY - r.top) / r.height) * vb.height);
    if (!pt) return;
    play('page');
    setToppings((t) => [...t, { kind, ...pt }]);
    if (tab !== 'toppings') setTab('toppings');
  };

  const serve = () => {
    const prevStars = game.decor[sig]?.stars ?? 0;
    const rating = decorRating(sig, decor);
    const tip = finishDecor(game, sig, decor);
    play('discover');
    if (tip > 0) toast(fill(L.mini.served, { n: f(tip) }), 'good');
    notify();
    setOutcome({ rating, tip, prevStars });
    setPhase('served');
  };

  const Guest = GUESTS[def.species];
  const tabs: DecorTab[] = ['cup', 'foam', 'toppings', 'side'];

  return (
    <Modal title={fill(L.mini.decorTitle, { name })} wide full>
      {phase !== 'served' && <p class="muted">{L.mini.decorIntro}</p>}
      {phase === 'pour' && (
        <div class="pour">
          <PourArt level={level} pouring={pouring} tea={TEA_COLORS[def.base]} cupColor={CUP_COLORS[cup]} />
          <div class="pour-side">
            <p>{L.mini.pourHint}</p>
            <button type="button" class={`btn primary pour-btn ${pouring ? 'active' : ''}`} disabled={done}
              onPointerDown={startPour as unknown as (e: Event) => void} onPointerUp={stopPour} onPointerLeave={stopPour} onPointerCancel={stopPour}
              onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startPour(e); }} onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') stopPour(); }}
              onContextMenu={(e) => e.preventDefault()}>
              {L.mini.pourButton}
            </button>
            {done && <p role="status"><strong>{verdict}</strong></p>}
            <div class="row">
              {done && <button type="button" class="btn" onClick={reset}>{L.mini.pourAgain}</button>}
              {done && level <= 1 && <button type="button" class="btn primary" onClick={() => setPhase('decorate')}>{L.mini.toDecorate}</button>}
              <button type="button" class="btn ghost" onClick={closeModal}>{L.mini.skip}</button>
            </div>
          </div>
        </div>
      )}
      {phase === 'decorate' && (
        <div class="pour decor-layout">
          <div class="decor-stage">
            <CupArt look={look} large showSide class={`decor-cup ${toppings.length < MAX_TOPPINGS ? 'placeable' : ''}`}
              onClick={place as unknown as JSX.MouseEventHandler<SVGSVGElement>} />
            <p class="small-text muted center">{fill(L.mini.toppingCount, { n: toppings.length, max: MAX_TOPPINGS })}</p>
          </div>
          <div class="pour-side">
            <div class="decor-tabs" role="tablist">
              {tabs.map((t) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} class={`chip ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>{L.mini.decorTabs[t]}</button>
              ))}
            </div>
            {tab === 'cup' && (
              <>
                <fieldset>
                  <legend>{L.mini.cupShape}</legend>
                  <div class="chips">
                    {CUP_KINDS.map((k) => (
                      <button key={k} type="button" class={`chip shape-chip ${cupKind === k ? 'on' : ''}`} aria-pressed={cupKind === k} onClick={() => { setCupKind(k); play('page'); }}>
                        <CupArt look={{ kind: k, color: CUP_COLORS[cup], tea: TEA_COLORS[def.base], temp: 'warm' }} width="26" height="26" />
                        {L.mini.cupKinds[k]}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>{L.mini.cupColor}</legend>
                  <div class="chips">
                    {CUP_COLORS.map((c, i) => (
                      <button key={c} type="button" class={`swatch ${cup === i ? 'on' : ''}`} style={{ background: c }} aria-pressed={cup === i} aria-label={`${L.mini.cupColor} ${i + 1}`} onClick={() => setCup(i)} />
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>{L.mini.cupPattern}</legend>
                  <div class="chips">
                    {CUP_PATTERNS.map((p) => (
                      <button key={p} type="button" class={`chip ${pattern === p ? 'on' : ''}`} aria-pressed={pattern === p} onClick={() => setPattern(p)}>{L.mini.cupPatterns[p]}</button>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
            {tab === 'foam' && (
              <fieldset>
                <legend>{L.mini.foam}</legend>
                <p class="small-text muted">{L.mini.foamHint}</p>
                <div class="chips">
                  {FOAM_ARTS.map((a) => (
                    <button key={a} type="button" class={`chip ${art === a ? 'on' : ''}`} aria-pressed={art === a} onClick={() => { setArt(a); play('page'); }}>{L.mini.foams[a]}</button>
                  ))}
                </div>
              </fieldset>
            )}
            {tab === 'toppings' && (
              <fieldset>
                <legend>{L.mini.topping}</legend>
                <p class="small-text muted">{fill(L.mini.decorHint, { n: MAX_TOPPINGS })} {L.mini.fitsHint}</p>
                <div class="chips">
                  {TOPPINGS.map((t) => (
                    <button key={t} type="button" class={`chip topping-chip ${kind === t ? 'on' : ''} ${fits.has(t) ? 'fits' : ''}`} aria-pressed={kind === t} onClick={() => setKind(t)}>
                      <svg viewBox="-12 -12 24 24" width="22" height="22" aria-hidden="true"><Topping kind={t} /></svg>
                      {L.mini.toppings[t]}{fits.has(t) && <span class="fits-star" aria-label={L.mini.fitsLabel}>★</span>}
                    </button>
                  ))}
                </div>
                <div class="row">
                  <button type="button" class="btn small" disabled={toppings.length === 0} onClick={() => setToppings((t) => t.slice(0, -1))}>{L.mini.undoTopping}</button>
                  <button type="button" class="btn small ghost" disabled={toppings.length === 0} onClick={() => setToppings([])}>{L.mini.clearToppings}</button>
                </div>
              </fieldset>
            )}
            {tab === 'side' && (
              <fieldset>
                <legend>{L.mini.side}</legend>
                <div class="chips">
                  {SIDE_TREATS.map((t) => (
                    <button key={t} type="button" class={`chip topping-chip ${side === t ? 'on' : ''}`} aria-pressed={side === t} onClick={() => { setSide(t); play('page'); }}>
                      {t !== 'none' && <svg viewBox="-12 -12 24 24" width="22" height="22" aria-hidden="true"><Side treat={t} /></svg>}
                      {L.mini.sides[t]}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <RatingGuide sig={sig} decor={decor} />
            <div class="row">
              <button type="button" class="btn" onClick={() => setPhase('pour')}>{L.mini.backToPour}</button>
              <button type="button" class="btn primary" onClick={serve}>{L.mini.serve}</button>
            </div>
          </div>
        </div>
      )}
      {phase === 'served' && outcome && (
        <div class="served">
          <div class="served-scene">
            <Guest class="served-guest" />
            <CupArt look={look} large showSide class="served-cup" />
          </div>
          <div class="pour-side">
            <div class="stars-big" aria-label={fill(L.mini.starsLabel, { n: outcome.rating.stars })}>
              {[1, 2, 3].map((n) => <span key={n} class={n <= outcome.rating.stars ? 'on' : ''}>★</span>)}
            </div>
            <h3>{L.mini.verdicts[outcome.rating.stars - 1]}</h3>
            <RatingGuide sig={sig} decor={decor} done />
            <p>{outcome.tip > 0 ? fill(L.mini.served, { n: f(outcome.tip) }) : outcome.prevStars >= outcome.rating.stars && outcome.prevStars > 0 ? fill(L.mini.noTipAgain, { n: outcome.prevStars }) : ''}</p>
            {outcome.rating.stars < 3 && <p class="small-text muted">{L.mini.betterHint}</p>}
            <div class="row">
              <button type="button" class="btn" onClick={() => { reset(); setPhase('pour'); }}>{L.mini.again}</button>
              <button type="button" class="btn primary" onClick={closeModal}>{L.mini.gardenFinish}</button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function RateRow({ label, weight, value, v, children }: { label: string; weight: string; value: string; v: number; children?: ComponentChildren }) {
  return (
    <li class="rate-row">
      <div class="rate-head"><strong>{label}</strong><small class="muted">{weight}</small><b>{value}</b></div>
      <span class="progress rate-bar"><span style={{ width: `${v * 100}%` }} /></span>
      {children && <div class="rate-more small-text">{children}</div>}
    </li>
  );
}

/** Erklärt die Gäste-Wertung live: drei Teile mit Gewicht, was fehlt und wie weit der nächste Stern ist. */
function RatingGuide({ sig, decor, done }: { sig: string; decor: CupDecor; done?: boolean }) {
  const { L, fill, pct } = useL();
  const b = decorBreakdown(sig, decor);
  const pts = Math.round(b.score * 100);
  const next = b.stars < 3 ? Math.ceil(STAR_AT[b.stars] * 100 - pts) : 0;
  const wt = (w: number) => fill(L.deko.weight, { pct: pct(w) });
  const check = (ok: boolean, text: string) => <span class={`rate-check ${ok ? 'ok' : ''}`}>{ok ? '✓' : '○'} {text}</span>;
  return (
    <details class="rate-guide" open>
      <summary>
        <strong>{L.deko.rateTitle}</strong>
        <span class="rate-stars" aria-label={fill(L.mini.starsLabel, { n: b.stars })}>{done ? '' : `${L.deko.preview} `}{[1, 2, 3].map((n) => <span key={n} class={n <= b.stars ? 'on' : ''}>★</span>)}</span>
      </summary>
      <p class="small-text muted">{fill(L.deko.rateIntro, { two: Math.round(STAR_AT[1] * 100), three: Math.round(STAR_AT[2] * 100) })}</p>
      <ul class="rate-list">
        <RateRow label={L.mini.ratePour} weight={wt(RATING_WEIGHTS.pour)} value={pct(b.pour)} v={b.pour}>{L.deko.pourLine}</RateRow>
        <RateRow label={L.mini.rateMatch} weight={wt(RATING_WEIGHTS.match)} value={pct(b.match)} v={b.match}>
          {b.want.length ? (<>
            <span>{L.deko.matchLine} </span>
            {b.want.map((k) => (
              <span key={k} class={`rate-check ${b.wantHave.includes(k) ? 'ok' : ''}`}>
                <svg viewBox="-12 -12 24 24" width="16" height="16" aria-hidden="true"><Topping kind={k} /></svg>{b.wantHave.includes(k) ? '✓' : '○'} {L.mini.toppings[k]}
              </span>
            ))}
          </>) : <span>{L.deko.matchNone}</span>}
        </RateRow>
        <RateRow label={L.mini.rateCare} weight={wt(RATING_WEIGHTS.care)} value={pct(b.care)} v={b.care}>
          <span>{fill(L.deko.careLine, { n: CARE_TOUCHES })} </span>
          {check(b.touches.toppings > 0, fill(L.deko.careToppings, { n: b.touches.toppings }))}
          {check(b.touches.art, L.deko.careArt)}
          {check(b.touches.side, L.deko.careSide)}
          {check(b.touches.pattern, L.deko.carePattern)}
        </RateRow>
      </ul>
      <p class="rate-total"><strong>{fill(L.deko.score, { n: pts })}</strong> · {next > 0 ? fill(L.deko.nextStar, { n: next }) : L.deko.maxStars}</p>
    </details>
  );
}

export function PourArt({ level, pouring, tea, cupColor }: { level: number; pouring: boolean; tea: string; cupColor: string }) {
  const top = 40;
  const bottom = 128;
  const h = bottom - top;
  const y = bottom - Math.min(level, 1) * h;
  return (
    <svg class="pour-art" viewBox="0 -26 214 176" aria-hidden="true">
      <defs>
        <clipPath id="glass"><path d="M46 40 h88 v58 q0 30 -44 30 q-44 0 -44 -30 z" /></clipPath>
      </defs>
      {/* Kanne um ihren Bauch (170|18) drehen; der Strahl beginnt genau an der gekippten Tülle (119|29). */}
      <g transform="translate(170 18) scale(1.2)">
        <g class={`pour-pot ${pouring ? 'tilt' : ''}`} {...ink}>
          <path d="M-28 4 q-12 -2 -17 -15 l6 -3 q4 9 13 10" fill="#9CC08B" />
          <path d="M14 -6 q14 1 13 15 q-1 11 -14 9" fill="none" stroke-width="4" />
          <path d="M-24 2 q0 -22 24 -22 q24 0 24 22 q0 19 -24 19 q-24 0 -24 -19 z" fill="#9CC08B" />
          <path d="M-20 8 q20 8 40 0" fill="none" stroke="#E9A23B" stroke-width="3" />
          <path d="M-13 -19 q13 -11 26 0 z" fill="#E9A23B" />
          <circle cx="0" cy="-26" r="4" fill="#F2B5B0" />
          <circle cx="-7" cy="1" r="2.2" fill={INK} stroke="none" /><circle cx="7" cy="1" r="2.2" fill={INK} stroke="none" />
          <path d="M-3 5 q3 3 6 0" fill="none" stroke-width="2" />
          <circle cx="-12" cy="5" r="2.6" fill="#F2B5B0" stroke="none" /><circle cx="12" cy="5" r="2.6" fill="#F2B5B0" stroke="none" />
          <path d="M-16 -6 q2 -6 8 -8" fill="none" stroke="#FFFFFF" stroke-width="2.4" />
        </g>
      </g>
      {pouring && <path class="pour-stream" d={`M119 29 Q116 ${29 + (y - 29) / 2} 115 ${y}`} fill="none" stroke={tea} stroke-width="5" stroke-linecap="round" />}
      <rect x="46" y={y} width="88" height={bottom - y + 4} fill={tea} clip-path="url(#glass)" />
      <path d="M46 40 h88 v58 q0 30 -44 30 q-44 0 -44 -30 z" fill={cupColor} fill-opacity="0.35" {...ink} />
      <path d="M134 56 q20 0 18 18 q-2 14 -18 12" fill="none" {...ink} />
      <path d={`M42 ${bottom - 0.85 * h} h96`} stroke={INK} stroke-width="2.5" stroke-dasharray="6 5" />
      {level > 1 && <path d="M40 40 q-6 20 -2 34 M140 40 q6 16 2 30" fill="none" stroke={tea} stroke-width="6" stroke-linecap="round" />}
      <ellipse cx="90" cy="140" rx="70" ry="7" fill="#E6D5BC" stroke={INK} stroke-width="3" />
    </svg>
  );
}

/** Angerichtete Signatur-Tasse fürs Rezeptbuch. */
export function DecorCup({ sigId, ...props }: { sigId: string } & JSX.SVGAttributes<SVGSVGElement>) {
  const def = SIGNATURES.find((x) => x.id === sigId);
  if (!def) return null;
  const d = game.decor[sigId];
  const look = lookForRecipe(def, { kind: 'cup', color: CUP_COLORS[0] }, () => d);
  return <CupArt look={look} large showSide={!!d?.side && d.side !== 'none'} {...props} />;
}
