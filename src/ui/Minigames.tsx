// Optionale Minispiele: Kräutergarten anlegen (einmalig) und neue Signaturrezepte anrichten.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { BaseTea, SIGNATURES } from '../game/data';
import {
  CupDecor, GARDEN_BONUS_MAX, GARDEN_FULL_HARVEST, MAX_TOPPINGS, TOPPINGS, ToppingKind, finishDecor, finishGarden, pourAccuracy,
} from '../game/engine';
import { game, notify } from '../store';
import { play, unlockAudio } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { closeModal, toast } from './uistate';
import { sigText } from './text';

const INK = '#3B2A2F';
const ink = { stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

// ---------- Kräutergarten ----------

interface Bed { stage: number; water: number; growth: number; thirst: number; snail: boolean; herb: number }

const GARDEN_SECONDS = 60;
const STAGE_SECONDS = 3.2;
const WATER_SECONDS = 3;
const WILT_SECONDS = 5;
const BEDS = 6;
const HERB_COLORS = ['#9CC08B', '#B5D99C', '#7FB38A'];
const FLOWER_COLORS = ['#F2B5B0', '#FFE08A', '#A99BD6'];

const emptyBed = (i: number): Bed => ({ stage: 0, water: 0, growth: 0, thirst: 0, snail: false, herb: i % 3 });

export function GardenGame() {
  const { L, fill, pct } = useL();
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>(game.garden.played ? 'done' : 'intro');
  const [beds, setBeds] = useState<Bed[]>(() => Array.from({ length: BEDS }, (_, i) => emptyBed(i)));
  const [left, setLeft] = useState(GARDEN_SECONDS);
  const [harvested, setHarvested] = useState(0);
  const harvestRef = useRef(0);

  useEffect(() => {
    if (phase !== 'play') return;
    let last = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      setLeft((l) => {
        const next = l - dt;
        if (next <= 0) {
          finishGarden(game, harvestRef.current);
          notify();
          play('discover');
          setPhase('done');
          return 0;
        }
        return next;
      });
      setBeds((bs) => bs.map((b) => {
        if (b.stage < 1 || b.stage > 3) return b;
        const n = { ...b };
        if (n.snail) return n;
        if (n.water > 0) {
          n.water = Math.max(0, n.water - dt);
          n.thirst = 0;
          n.growth += dt / STAGE_SECONDS;
          if (n.growth >= 1) {
            n.stage += 1;
            n.growth = 0;
          }
        } else {
          n.thirst += dt;
          if (n.thirst > WILT_SECONDS && n.stage > 1) {
            n.stage -= 1;
            n.thirst = 0;
          }
        }
        if (n.stage >= 2 && n.stage <= 3 && Math.random() < dt * 0.06) n.snail = true;
        return n;
      }));
    }, 150);
    return () => clearInterval(t);
  }, [phase]);

  const tap = (i: number) => {
    unlockAudio();
    setBeds((bs) => bs.map((b, j) => {
      if (j !== i) return b;
      if (b.snail) {
        play('page');
        return { ...b, snail: false };
      }
      if (b.stage === 0) {
        play('page');
        return { ...b, stage: 1, water: 0, growth: 0, thirst: 0 };
      }
      if (b.stage === 4) {
        play('catch');
        harvestRef.current += 1;
        setHarvested(harvestRef.current);
        return emptyBed(i);
      }
      if (b.water <= 0) {
        play('click');
        return { ...b, water: WATER_SECONDS };
      }
      return b;
    }));
  };

  const bedLabel = (b: Bed) => (b.snail ? L.mini.bedSnail : b.stage === 0 ? L.mini.bedEmpty : b.stage === 4 ? L.mini.bedRipe : b.water <= 0 ? L.mini.bedThirsty : L.mini.bedGrowing);
  const bonus = `+${pct(GARDEN_BONUS_MAX * game.garden.score)}`;

  return (
    <Modal title={L.mini.gardenTitle} wide>
      {phase === 'intro' && (
        <div class="mini-intro">
          <GardenArt />
          <div>
            <p>{L.mini.gardenIntro}</p>
            <p class="muted">{fill(L.mini.gardenReward, { n: `+${pct(GARDEN_BONUS_MAX)}` })}</p>
            <div class="row">
              <button type="button" class="btn primary" onClick={() => { unlockAudio(); setPhase('play'); }}>{L.mini.gardenStart}</button>
              <button type="button" class="btn ghost" onClick={closeModal}>{L.mini.gardenLater}</button>
            </div>
          </div>
        </div>
      )}
      {phase === 'play' && (
        <>
          <div class="mini-bar">
            <strong>{fill(L.mini.gardenHarvest, { n: harvested })}</strong>
            <span class="progress mini-progress"><span style={{ width: `${Math.min(1, harvested / GARDEN_FULL_HARVEST) * 100}%`, background: '#9CC08B' }} /></span>
            <strong class={left < 10 ? 'hurry' : ''}>{fill(L.mini.gardenTime, { s: Math.ceil(left) })}</strong>
          </div>
          <div class="beds">
            {beds.map((b, i) => (
              <button key={i} type="button" class={`bed ${b.stage === 4 ? 'ripe' : ''} ${b.stage > 0 && b.stage < 4 && b.water <= 0 ? 'thirsty' : ''}`} aria-label={bedLabel(b)} onClick={() => tap(i)}>
                <BedArt bed={b} />
              </button>
            ))}
          </div>
        </>
      )}
      {phase === 'done' && (
        <div class="mini-intro">
          <GardenArt />
          <div>
            <h3>{L.mini.gardenDone}</h3>
            <p>{fill(L.mini.gardenResult, { n: harvested || Math.round(game.garden.score * GARDEN_FULL_HARVEST), pct: bonus })}</p>
            <button type="button" class="btn primary" onClick={closeModal}>{L.mini.gardenFinish}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function BedArt({ bed }: { bed: Bed }) {
  const green = HERB_COLORS[bed.herb];
  const h = [0, 14, 26, 38, 42][bed.stage];
  return (
    <svg viewBox="0 0 100 90" aria-hidden="true">
      <g {...ink}>
        <path d="M8 66 q42 -14 84 0 v12 q-42 10 -84 0 z" fill="#8A5A3C" />
        <path d="M8 66 q42 -14 84 0" fill="none" />
        {bed.stage >= 1 && <path d={`M50 68 V${68 - h}`} fill="none" stroke-width="4" />}
        {bed.stage >= 1 && <path d={`M50 ${66 - h * 0.4} q-14 -4 -16 -14 q12 0 16 14 z`} fill={green} />}
        {bed.stage >= 2 && <path d={`M50 ${64 - h * 0.6} q14 -6 18 -16 q-14 2 -18 16 z`} fill={green} />}
        {bed.stage >= 3 && <path d={`M50 ${66 - h * 0.85} q-16 -2 -20 -14 q14 -2 20 14 z`} fill={green} />}
        {bed.stage === 4 && (
          <g>
            <circle cx="50" cy={68 - h - 6} r="8" fill={FLOWER_COLORS[bed.herb]} />
            <circle cx="50" cy={68 - h - 6} r="3" fill="#FFF8D6" stroke-width="2" />
          </g>
        )}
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
    </svg>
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

const CUP_COLORS = ['#FFF8D6', '#A9D8E0', '#F2B5B0', '#A99BD6', '#9CC08B'];
const TEA_COLORS: Record<BaseTea, string> = { green: '#B5CF8E', black: '#9A5A34', white: '#F1D9A2' };
const POUR_SPEED = 0.42;

export function DecorateGame({ sig }: { sig: string }) {
  const { L, f, fill } = useL();
  const def = SIGNATURES.find((s) => s.id === sig);
  const existing = game.decor[sig];
  const [phase, setPhase] = useState<'pour' | 'decorate'>('pour');
  const [level, setLevel] = useState(existing?.pour ?? 0);
  const [pouring, setPouring] = useState(false);
  const [done, setDone] = useState(!!existing);
  const [cup, setCup] = useState(existing?.cup ?? 0);
  const [kind, setKind] = useState<ToppingKind>('blossom');
  const [toppings, setToppings] = useState<CupDecor['toppings']>(existing?.toppings ?? []);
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
    const svg = e.currentTarget as SVGSVGElement;
    const r = svg.getBoundingClientRect();
    const vx = ((e.clientX - r.left) / r.width) * 160;
    const vy = ((e.clientY - r.top) / r.height) * 120;
    const x = (vx - 80) / 46;
    const y = (vy - 44) / 15;
    if (x * x + y * y > 1 || toppings.length >= MAX_TOPPINGS) return;
    play('page');
    setToppings((t) => [...t, { kind, x, y }]);
  };

  const serve = () => {
    const tip = finishDecor(game, sig, { cup, pour: Math.min(level, 1.08), toppings });
    play('discover');
    if (tip > 0) toast(fill(L.mini.served, { n: f(tip) }), 'good');
    notify();
    closeModal();
  };

  return (
    <Modal title={fill(L.mini.decorTitle, { name })} wide>
      <p class="muted">{L.mini.decorIntro}</p>
      {phase === 'pour' ? (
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
      ) : (
        <div class="pour">
          <div class="decor-stage">
            <DecorCup decor={{ cup, pour: level, toppings }} base={def.base} onPlace={place} />
          </div>
          <div class="pour-side">
            <p>{fill(L.mini.decorHint, { n: MAX_TOPPINGS })}</p>
            <fieldset>
              <legend>{L.mini.cupColor}</legend>
              <div class="chips">
                {CUP_COLORS.map((c, i) => (
                  <button key={c} type="button" class={`swatch ${cup === i ? 'on' : ''}`} style={{ background: c }} aria-pressed={cup === i} aria-label={`${L.mini.cupColor} ${i + 1}`} onClick={() => setCup(i)} />
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>{L.mini.topping}</legend>
              <div class="chips">
                {TOPPINGS.map((t) => (
                  <button key={t} type="button" class={`chip topping-chip ${kind === t ? 'on' : ''}`} aria-pressed={kind === t} onClick={() => setKind(t)}>
                    <svg viewBox="-12 -12 24 24" width="22" height="22" aria-hidden="true"><Topping kind={t} /></svg>
                    {L.mini.toppings[t]}
                  </button>
                ))}
              </div>
            </fieldset>
            <div class="row">
              <button type="button" class="btn" disabled={toppings.length === 0} onClick={() => setToppings((t) => t.slice(0, -1))}>{L.mini.undoTopping}</button>
              <button type="button" class="btn primary" onClick={serve}>{L.mini.serve}</button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function PourArt({ level, pouring, tea, cupColor }: { level: number; pouring: boolean; tea: string; cupColor: string }) {
  const top = 40;
  const bottom = 128;
  const h = bottom - top;
  const y = bottom - Math.min(level, 1) * h;
  return (
    <svg class="pour-art" viewBox="0 0 200 150" aria-hidden="true">
      <defs>
        <clipPath id="glass"><path d="M46 40 h88 v58 q0 30 -44 30 q-44 0 -44 -30 z" /></clipPath>
      </defs>
      <g class={`pour-pot ${pouring ? 'tilt' : ''}`} {...ink}>
        <path d="M138 14 q-14 2 -20 14" fill="none" stroke-width="6" />
        <ellipse cx="160" cy="26" rx="26" ry="20" fill="#9CC08B" />
        <path d="M144 10 q16 -8 32 0" fill="#E9A23B" />
        <circle cx="160" cy="4" r="4" fill="#F2B5B0" />
        <path d="M186 18 q12 4 8 16 q-4 8 -12 6" fill="none" />
      </g>
      {pouring && <path d={`M116 30 Q100 ${36 + (y - 36) / 2} 92 ${y}`} fill="none" stroke={tea} stroke-width="6" stroke-linecap="round" />}
      <rect x="46" y={y} width="88" height={bottom - y + 4} fill={tea} clip-path="url(#glass)" />
      <path d="M46 40 h88 v58 q0 30 -44 30 q-44 0 -44 -30 z" fill={cupColor} fill-opacity="0.35" {...ink} />
      <path d="M134 56 q20 0 18 18 q-2 14 -18 12" fill="none" {...ink} />
      <path d={`M42 ${bottom - 0.85 * h} h96`} stroke={INK} stroke-width="2.5" stroke-dasharray="6 5" />
      {level > 1 && <path d="M40 40 q-6 20 -2 34 M140 40 q6 16 2 30" fill="none" stroke={tea} stroke-width="6" stroke-linecap="round" />}
      <ellipse cx="90" cy="140" rx="70" ry="7" fill="#E6D5BC" stroke={INK} stroke-width="3" />
    </svg>
  );
}

/** Tasse von schräg oben, wie sie im Rezeptbuch steht. */
export function DecorCup({ decor, base, onPlace, ...props }: { decor?: CupDecor; base: BaseTea; onPlace?: (e: MouseEvent) => void } & JSX.SVGAttributes<SVGSVGElement>) {
  const d = decor ?? { cup: 0, pour: 0.85, toppings: [] };
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true" {...props} onClick={onPlace as unknown as JSX.MouseEventHandler<SVGSVGElement>} class={`decor-cup ${onPlace ? 'placeable' : ''} ${props.class ?? ''}`}>
      <g {...ink}>
        <ellipse cx="80" cy="102" rx="66" ry="13" fill="#FBF4E6" />
        <path d="M128 52 q24 0 22 20 q-2 16 -24 14" fill="none" stroke-width="5" />
        <path d="M30 44 q0 56 50 56 q50 0 50 -56 z" fill={CUP_COLORS[d.cup] ?? CUP_COLORS[0]} />
        <ellipse cx="80" cy="44" rx="50" ry="17" fill={CUP_COLORS[d.cup] ?? CUP_COLORS[0]} />
        <ellipse cx="80" cy="45" rx="44" ry="13" fill={TEA_COLORS[base]} />
      </g>
      {d.toppings.map((t, i) => (
        <g key={i} transform={`translate(${80 + t.x * 40} ${45 + t.y * 11})`}><Topping kind={t.kind} /></g>
      ))}
    </svg>
  );
}

function Topping({ kind }: { kind: ToppingKind }) {
  const s = { stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  switch (kind) {
    case 'leaf': return <path d="M-8 4 q2 -12 14 -10 q0 12 -14 10 z M-8 4 l8 -7" fill="#9CC08B" {...s} />;
    case 'blossom': return (
      <g {...s} fill="#F2B5B0">
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-5" rx="3.6" ry="5" transform={`rotate(${a})`} />)}
        <circle r="2.6" fill="#FFE08A" />
      </g>
    );
    case 'star': return <path d="M0 -8 l2.4 5 5.6 .6 -4.2 3.8 1.2 5.6 -5 -2.9 -5 2.9 1.2 -5.6 -4.2 -3.8 5.6 -.6 z" fill="#FFE08A" {...s} />;
    case 'lemon': return <g {...s}><circle r="7" fill="#FFF3A6" /><path d="M0 -7 v14 M-7 0 h14 M-5 -5 l10 10 M5 -5 l-10 10" fill="none" stroke-width="1.2" /></g>;
    case 'heart': return <path d="M0 6 q-9 -6 -7 -11 q2 -4 7 0 q5 -4 7 0 q2 5 -7 11 z" fill="#FFFDF5" {...s} />;
    case 'ice': return <path d="M0 -7 l6 7 -6 7 -6 -7 z" fill="#E6F7FA" {...s} />;
  }
}
