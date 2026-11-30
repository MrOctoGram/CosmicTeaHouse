// Minispiel „Sternenangeln“: am Steg hinter dem Laden in der Milchstraße angeln.
// Auswerfen (Kraft im richtigen Moment loslassen), Biss abwarten, dann die Schnur auf Spannung halten.
import { useEffect, useRef, useState } from 'preact/hooks';
import { FISH, FISH_CASTS, FishId, fishDef, fishingAvailable, fishingCooldownLeft, finishFishing, pickFish } from '../game/engine';
import { game, notify, rng } from '../store';
import { buzz, play, setMood, unlockAudio } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { clock } from './Minigames';
import { closeModal } from './uistate';

const INK = '#3B2A2F';

/** Die acht Fischarten im Tusche-Look. */
export function FishShape({ id }: { id: FishId }) {
  const s = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  const eye = (x: number, y: number, r = 2.6) => <><circle cx={x} cy={y} r={r + 1.6} fill="#FFFFFF" stroke={INK} stroke-width="2" /><circle cx={x + 0.6} cy={y} r={r * 0.6} fill={INK} /></>;
  switch (id) {
    case 'teabag':
      return (
        <g {...s}>
          <path d="M-22 -14 h30 l8 14 l-8 14 h-30 z" fill="#E8D7B0" />
          <path d="M8 0 l16 -10 v20 z" fill="#C9A36A" />
          <path d="M-14 -8 h14 M-14 0 h16 M-14 8 h12" stroke="#B08D5A" stroke-width="2" />
          {eye(-14, -4)}
          <path d="M24 0 q8 8 2 16" fill="none" stroke-width="1.6" /><rect x="22" y="15" width="8" height="7" rx="1.5" fill="#F2B5B0" stroke-width="1.6" />
        </g>
      );
    case 'herring':
      return (
        <g {...s}>
          <path d="M-26 0 q16 -12 38 -4 l12 -8 v24 l-12 -8 q-22 8 -38 -4 z" fill="#C9D6E3" />
          <path d="M-14 -2 q10 4 22 0" fill="none" stroke="#8FA3BA" stroke-width="2" />
          {eye(-17, -2, 2.2)}
        </g>
      );
    case 'puffer':
      return (
        <g {...s}>
          <rect x="-16" y="-16" width="32" height="32" rx="6" fill="#FFFFFF" />
          <path d="M-16 -6 l-6 -3 M-16 6 l-6 3 M16 -6 l6 -3 M16 6 l6 3 M-6 -16 l-3 -6 M6 -16 l3 -6 M-6 16 l-3 6 M6 16 l3 6" />
          <circle cx="-4" cy="4" r="1.2" fill="#DCD3C4" stroke="none" /><circle cx="6" cy="8" r="1.2" fill="#DCD3C4" stroke="none" />
          {eye(-6, -4, 2.2)}{eye(6, -4, 2.2)}
          <path d="M-3 6 q3 3 6 0" fill="none" stroke-width="2" />
        </g>
      );
    case 'carp':
      return (
        <g {...s}>
          <path d="M14 -4 q20 -10 34 -4 q-12 4 -30 8 z" fill="#FFE08A" stroke-width="2" />
          <path d="M16 4 q18 6 30 10 q-14 2 -32 -6 z" fill="#FFF3B0" stroke-width="2" />
          <path d="M-26 0 q14 -18 40 -6 v12 q-26 12 -40 -6 z" fill="#E9A23B" />
          <path d="M-6 -12 q6 -8 14 -2" fill="#C8693F" />
          {eye(-16, -3)}
          <path d="M-24 4 q4 2 6 0" fill="none" stroke-width="2" />
        </g>
      );
    case 'jelly':
      return (
        <g {...s}>
          <path d="M-12 6 q-2 12 -6 18 M-4 6 q2 12 -2 20 M4 6 q-2 12 4 20 M12 6 q4 10 0 18" fill="none" stroke="#A99BD6" stroke-width="2.5" />
          <path d="M-20 6 q0 -26 20 -26 q20 0 20 26 q-10 -4 -20 0 q-10 -4 -20 0 z" fill="#D7CFF0" fill-opacity="0.9" />
          {eye(-7, -4, 2)}{eye(7, -4, 2)}
          <path d="M-3 3 q3 2 6 0" fill="none" stroke-width="2" />
          <circle cx="10" cy="-14" r="2.5" fill="#FFFFFF" stroke="none" opacity="0.8" />
        </g>
      );
    case 'cinnamon': {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 10 : 22;
        return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
      }).join(' ');
      return (
        <g {...s}>
          <polygon points={pts} fill="#C8693F" />
          <polygon points={pts} fill="none" stroke="#FFF3E0" stroke-width="2" transform="scale(0.62)" />
          {eye(-5, -2, 2)}{eye(5, -2, 2)}
          <path d="M-3 5 q3 2 6 0" fill="none" stroke-width="2" />
        </g>
      );
    }
    case 'eel':
      return (
        <g {...s}>
          <path d="M-30 0 q8 -14 18 -4 t18 0 t18 0 q4 4 0 8 q-6 8 -18 0 t-18 0 t-18 4 q-4 -2 0 -8 z" fill="#7FA66A" />
          <path d="M-12 -2 q9 6 18 0 t18 0" fill="none" stroke="#5E8A45" stroke-width="2" />
          {eye(-24, -2, 2)}
          <path d="M34 4 q8 -10 2 -14" fill="none" stroke="#5E8A45" stroke-width="2.5" />
        </g>
      );
    case 'koi':
    default:
      return (
        <g {...s}>
          <path d="M16 -2 l14 -12 q2 12 -4 14 q6 2 4 14 z" fill="#FFE08A" />
          <path d="M-26 0 q14 -18 42 -6 v12 q-28 12 -42 -6 z" fill="#FFFFFF" />
          <circle cx="-2" cy="-4" r="6" fill="#E85D4A" stroke="none" /><circle cx="10" cy="3" r="4" fill="#E85D4A" stroke="none" />
          <path d="M-8 -14 q4 -8 12 -2" fill="#FFE08A" />
          <path d="M-14 6 a5 5 0 1 0 6 -6 a4 4 0 1 1 -6 6 z" fill="#FFE08A" stroke-width="1.5" />
          {eye(-17, -3)}
        </g>
      );
  }
}

export function FishArt({ id, class: cls, unknown }: { id: FishId; class?: string; unknown?: boolean }) {
  return (
    <svg class={cls} viewBox="-34 -28 72 56" aria-hidden="true">
      {unknown ? <path d="M-26 0 q14 -18 40 -6 l12 -8 v28 l-12 -8 q-26 12 -40 -6 z" fill={INK} opacity="0.22" /> : <FishShape id={id} />}
    </svg>
  );
}

type Step = 'aim' | 'fly' | 'wait' | 'bite' | 'reel' | 'show';
interface Catch { id: FishId; size: number }

const W = 400, H = 300;
const ROD_TIP = { x: 124, y: 96 };
const WATER_Y = 196;

export function FishingGame() {
  const { L, f, fill } = useL();
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [, force] = useState(0);
  const [result, setResult] = useState<{ coins: number; fresh: FishId[] } | null>(null);
  const st = useRef({
    step: 'aim' as Step, baits: FISH_CASTS, holding: false, power: 0, dir: 1, dist: 0.5, t: 0, timer: 0,
    tension: 0.3, progress: 0.25, burst: 0, burstT: 0, low: 0, fish: null as Catch | null, msg: '', msgTone: '' as '' | 'good' | 'bad',
    catches: [] as Catch[], nibble: 0, bobX: 0,
  });
  const s = st.current;

  useEffect(() => { setMood('fishing'); return () => setMood(null); }, []);

  const next = () => {
    if (s.baits <= 0) {
      const r = finishFishing(game, s.catches);
      setResult(r);
      setPhase('done');
      play(r.coins > 0 ? 'discover' : 'page');
      notify();
      return;
    }
    s.step = 'aim'; s.power = 0; s.dir = 1; s.holding = false; s.fish = null;
  };

  useEffect(() => {
    if (phase !== 'play') return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      s.t += dt;
      switch (s.step) {
        case 'aim':
          if (s.holding) {
            s.power += s.dir * dt * 0.9;
            if (s.power >= 1) { s.power = 1; s.dir = -1; }
            if (s.power <= 0) { s.power = 0; s.dir = 1; }
          }
          break;
        case 'fly':
          s.timer -= dt;
          if (s.timer <= 0) { s.step = 'wait'; s.timer = 1.4 + Math.random() * 3; s.nibble = 0; play('splash'); }
          break;
        case 'wait':
          s.timer -= dt;
          if (Math.random() < dt * 0.6) s.nibble = 0.35;
          s.nibble = Math.max(0, s.nibble - dt);
          if (s.timer <= 0) { s.step = 'bite'; s.timer = 0.95; play('bite'); buzz([30, 30, 30]); }
          break;
        case 'bite':
          s.timer -= dt;
          if (s.timer <= 0) { s.msg = L.v1.fishing.tooSlow; s.msgTone = 'bad'; s.step = 'show'; s.timer = 1.4; s.baits--; }
          break;
        case 'reel': {
          const def = fishDef(s.fish!.id);
          s.burstT -= dt;
          if (s.burstT <= 0) { s.burst = Math.random() < 0.55 ? Math.random() : 0; s.burstT = 0.5 + Math.random() * 0.9; }
          const lo = 0.32 + def.pull * 0.08, hi = 0.82 - def.pull * 0.08;
          s.tension += (s.holding ? 0.5 + def.pull * 0.25 : -0.6) * dt + s.burst * def.pull * 0.9 * dt;
          s.tension = Math.max(0, s.tension);
          const inZone = s.tension >= lo && s.tension <= hi;
          s.progress += (inZone ? (s.holding ? 0.2 : 0.07) : -0.07) * dt * (1.25 - def.pull * 0.5);
          s.low = s.tension < 0.1 ? s.low + dt : 0;
          if (s.holding && Math.random() < dt * 8) play('reel');
          if (s.tension >= 1) { s.msg = L.v1.fishing.snapped; s.msgTone = 'bad'; s.step = 'show'; s.timer = 1.4; s.baits--; play('snap'); buzz(80); }
          else if (s.progress <= 0 || s.low > 2.2) { s.msg = L.v1.fishing.escaped; s.msgTone = 'bad'; s.step = 'show'; s.timer = 1.4; s.baits--; play('splash'); }
          else if (s.progress >= 1) {
            s.catches = [...s.catches, s.fish!];
            const fresh = !game.fishing.caught[s.fish!.id] && s.catches.filter((c) => c.id === s.fish!.id).length === 1;
            s.msg = fill(L.v1.fishing.caught, { name: L.v1.fishing.fish[s.fish!.id].name, size: s.fish!.size }) + (fresh ? ` · ${L.v1.fishing.newFish}` : '');
            s.msgTone = 'good'; s.step = 'show'; s.timer = 2; s.baits--; play('catch'); buzz([20, 40, 60]);
          }
          break;
        }
        case 'show':
          s.timer -= dt;
          if (s.timer <= 0) next();
          break;
      }
      force((n) => n + 1);
    }, 40);
    return () => clearInterval(timer);
  }, [phase]);

  const down = () => {
    unlockAudio();
    if (s.step === 'aim') { s.holding = true; }
    else if (s.step === 'bite') {
      s.fish = pickFish(game, s.dist, rng);
      s.step = 'reel'; s.tension = 0.45; s.progress = 0.25; s.burst = 0; s.burstT = 0.4; s.low = 0; s.holding = true;
      play('click');
    } else if (s.step === 'reel') s.holding = true;
    else if (s.step === 'wait') { s.nibble = 0.2; }
  };
  const up = () => {
    if (s.step === 'aim' && s.holding) {
      s.holding = false;
      s.dist = Math.max(0.05, s.power);
      s.bobX = 130 + s.dist * 240;
      s.step = 'fly'; s.timer = 0.6;
      play('page');
    } else if (s.step === 'reel') s.holding = false;
  };

  useEffect(() => {
    if (phase !== 'play') return;
    const kd = (e: KeyboardEvent) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); down(); } };
    const ku = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); up(); } };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [phase]);

  const start = () => {
    unlockAudio();
    st.current = { ...st.current, step: 'aim', baits: FISH_CASTS, holding: false, power: 0, dir: 1, catches: [], fish: null, msg: '', t: 0 };
    setPhase('play');
  };

  const wait = fishingCooldownLeft(game);
  const known = Object.keys(game.fishing.caught).length;
  const sectorFish = FISH.find((x) => x.sector && x.sector === game.journey.sector);

  // Position des Schwimmers / Fischs
  const flyT = s.step === 'fly' ? 1 - s.timer / 0.6 : 1;
  const bobX = s.step === 'aim' ? ROD_TIP.x + 20 : ROD_TIP.x + (s.bobX - ROD_TIP.x) * (s.step === 'reel' ? 1 - s.progress * 0.85 : flyT);
  const bobY = s.step === 'aim' ? ROD_TIP.y + 30 : s.step === 'fly' ? WATER_Y - Math.sin(flyT * Math.PI) * 80 : WATER_Y + (s.step === 'bite' ? 6 + Math.sin(s.t * 40) * 4 : s.nibble > 0 ? Math.sin(s.t * 30) * 3 : Math.sin(s.t * 3) * 1.5);
  const rodBend = s.step === 'reel' ? s.tension * 18 : s.step === 'aim' && s.holding ? -s.power * 20 : 0;
  const tip = { x: ROD_TIP.x + rodBend * 0.6, y: ROD_TIP.y + rodBend * 0.5 };
  const def = s.fish ? fishDef(s.fish.id) : null;
  const zoneLo = def ? 0.32 + def.pull * 0.08 : 0.35, zoneHi = def ? 0.82 - def.pull * 0.08 : 0.8;
  const label = s.step === 'aim' ? (s.holding ? L.v1.fishing.release : L.v1.fishing.hold)
    : s.step === 'wait' || s.step === 'fly' ? L.v1.fishing.waiting
    : s.step === 'bite' ? L.v1.fishing.bite
    : s.step === 'reel' ? L.v1.fishing.reel : s.msg;

  return (
    <Modal title={L.v1.fishing.title} wide full>
      {phase === 'intro' && (
        <div class="mini-intro">
          <div class="cups-hero fish-hero" aria-hidden="true"><FishArt id="carp" /><FishArt id="jelly" /><FishArt id="teabag" /></div>
          <div>
            <p>{fill(L.v1.fishing.intro, { n: FISH_CASTS })}</p>
            <p>{L.v1.fishing.how1}</p>
            <p>{L.v1.fishing.how2}</p>
            <p>{L.v1.fishing.how3}</p>
            {sectorFish && <p class="good">{fill(L.v1.fishing.sectorHint, { name: L.v1.fishing.fish[sectorFish.id].name })}</p>}
            <p class="garden-stats">{game.fishing.rounds ? fill(L.v1.fishing.stats, { n: known, total: FISH.length, rounds: game.fishing.rounds }) : L.v1.fishing.first}</p>
            {wait > 0 && <p class="garden-wait" role="status">{fill(L.v1.fishing.readyIn, { t: clock(wait) })}</p>}
            <div class="row">
              <button type="button" class="btn primary" disabled={!fishingAvailable(game)} onClick={start}>{L.v1.fishing.start}</button>
              <button type="button" class="btn ghost" onClick={closeModal}>{L.v1.fishing.later}</button>
            </div>
          </div>
        </div>
      )}
      {phase === 'play' && (
        <>
          <div class="mini-bar">
            <strong>{fill(L.v1.fishing.baits, { n: s.baits })}</strong>
            <span class="fish-caught">{s.catches.map((c, i) => <FishArt key={i} id={c.id} class="fish-mini" />)}</span>
          </div>
          <div class={`fish-stage step-${s.step}`}
            onPointerDown={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); down(); }}
            onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <defs>
                <linearGradient id="fish-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1E2147" /><stop offset="1" stop-color="#3B3F7A" /></linearGradient>
                <linearGradient id="fish-river" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#5B7DB8" /><stop offset="0.5" stop-color="#A99BD6" /><stop offset="1" stop-color="#5B7DB8" /></linearGradient>
              </defs>
              <rect width={W} height={H} fill="url(#fish-sky)" />
              {[[30, 30], [90, 60], [160, 22], [230, 50], [300, 28], [370, 64], [340, 110], [200, 96], [60, 110]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.4} fill="#FFF8D6" />)}
              <circle cx="330" cy="70" r="26" fill="#FFF3B0" stroke={INK} stroke-width="3" /><circle cx="320" cy="64" r="5" fill="#F0E2A0" />
              {/* Milchstraße als Fluss */}
              <path d={`M0 ${WATER_Y - 14} Q100 ${WATER_Y - 24} 200 ${WATER_Y - 12} T400 ${WATER_Y - 16} V${H} H0 Z`} fill="url(#fish-river)" stroke={INK} stroke-width="3" />
              <g fill="#FFFFFF" opacity="0.7">
                {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={(i * 53 + s.t * 18) % 420 - 10} cy={WATER_Y + 10 + (i % 4) * 22} r={i % 2 ? 1.5 : 2.5} />)}
              </g>
              <path d={`M${(s.t * 25) % 80 + 120} ${WATER_Y + 30} q10 -4 20 0 M${(s.t * 18) % 120 + 230} ${WATER_Y + 62} q12 -4 24 0`} fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.6" />
              {/* Fischschatten */}
              {s.step !== 'reel' && [0, 1, 2].map((i) => (
                <g key={i} transform={`translate(${(i * 140 + s.t * (12 + i * 5)) % 440 - 20} ${WATER_Y + 34 + i * 24}) scale(${0.5 - i * 0.05})`} opacity="0.3">
                  <path d="M-26 0 q14 -14 40 -4 l12 -8 v24 l-12 -8 q-26 10 -40 -4 z" fill={INK} />
                </g>
              ))}
              {/* Steg */}
              <path d={`M0 ${WATER_Y - 30} H120 V${WATER_Y - 18} H0 Z`} fill="#C8693F" stroke={INK} stroke-width="3" />
              {[20, 60, 100].map((x) => <rect key={x} x={x} y={WATER_Y - 18} width="9" height="70" fill="#8A5A3C" stroke={INK} stroke-width="3" />)}
              <path d={`M0 ${WATER_Y - 24} H120`} stroke="#8A5A3C" stroke-width="2" />
              {/* Anglerin: Kapitänin Ada auf dem Steg */}
              <g transform={`translate(52 ${WATER_Y - 58})`} stroke={INK} stroke-width="3" stroke-linejoin="round">
                <path d="M-14 28 q0 -24 14 -24 q14 0 14 24 z" fill="#5B7DB8" />
                <circle cx="0" cy="-8" r="13" fill="#8A5A3C" />
                <path d="M-13 -12 q13 -14 26 0 q-6 -4 -13 -4 q-7 0 -13 4 z" fill="#3B2A2F" />
                <circle cx="5" cy="-8" r="1.8" fill={INK} stroke="none" />
                <path d="M2 -2 q4 2 7 0" fill="none" stroke-width="2" />
                <path d="M6 10 q10 2 18 -6" fill="none" stroke="#8A5A3C" stroke-width="5" stroke-linecap="round" />
                <circle cx="25" cy="3" r="4" fill="#8A5A3C" stroke-width="2" />
              </g>
              {/* Rute und Schnur */}
              <path d={`M70 ${WATER_Y - 50} Q${(70 + tip.x) / 2} ${(WATER_Y - 50 + tip.y) / 2 - 8} ${tip.x} ${tip.y}`} fill="none" stroke="#3B2A2F" stroke-width="5" stroke-linecap="round" />
              <path d={`M70 ${WATER_Y - 50} Q${(70 + tip.x) / 2} ${(WATER_Y - 50 + tip.y) / 2 - 8} ${tip.x} ${tip.y}`} fill="none" stroke="#C8693F" stroke-width="2.5" stroke-linecap="round" />
              <path d={`M${tip.x} ${tip.y} Q${(tip.x + bobX) / 2} ${s.step === 'reel' ? (tip.y + bobY) / 2 : Math.max(tip.y, bobY) + 10} ${bobX} ${bobY}`} fill="none" stroke="#FBF4E6" stroke-width="1.6" />
              {s.step === 'reel' && def ? (
                <g transform={`translate(${bobX} ${bobY + 6}) rotate(${-10 + Math.sin(s.t * 12) * 12 * (0.5 + s.burst)}) scale(0.9)`}><FishShape id={def.id} /></g>
              ) : (
                <g transform={`translate(${bobX} ${bobY})`} stroke={INK} stroke-width="2.5">
                  <path d="M-6 0 a6 6 0 0 1 12 0 z" fill="#E85D4A" /><path d="M-6 0 a6 6 0 0 0 12 0 z" fill="#FFFFFF" />
                  {s.step === 'bite' && <text x="0" y="-14" text-anchor="middle" font-size="22" font-weight="900" fill="#FFE08A" stroke={INK} stroke-width="1.5">!</text>}
                </g>
              )}
              {s.step !== 'aim' && s.step !== 'reel' && s.step !== 'show' && <circle cx={bobX} cy={WATER_Y + 2} r={8 + (s.t * 10) % 10} fill="none" stroke="#FFFFFF" stroke-width="1.5" opacity={0.6 - ((s.t * 10) % 10) / 20} />}
            </svg>
            {s.step === 'aim' && (
              <div class="fish-power" aria-hidden="true"><span class="lbl">{L.v1.fishing.distance}</span><span class="bar"><span style={{ width: `${s.power * 100}%` }} /></span></div>
            )}
            {s.step === 'reel' && (
              <div class="fish-tension" aria-hidden="true">
                <span class="lbl">{L.v1.fishing.tension}</span>
                <span class="meter">
                  <span class="zone" style={{ bottom: `${zoneLo * 100}%`, height: `${(zoneHi - zoneLo) * 100}%` }} />
                  <span class="needle" style={{ bottom: `${Math.min(1, s.tension) * 100}%` }} />
                </span>
                <span class="prog"><span style={{ height: `${Math.max(0, s.progress) * 100}%` }} /></span>
              </div>
            )}
            <div class={`fish-label ${s.step} ${s.step === 'show' ? s.msgTone : ''}`} role="status">{label}</div>
          </div>
        </>
      )}
      {phase === 'done' && result && (
        <div class="mini-intro">
          <div class="cups-hero fish-hero" aria-hidden="true">{(s.catches.length ? s.catches : [{ id: 'teabag' as FishId, size: 0 }]).slice(0, 5).map((c, i) => <FishArt key={i} id={c.id} />)}</div>
          <div>
            <h3>{L.v1.fishing.done}</h3>
            <p><strong>{fill(L.v1.fishing.result, { n: s.catches.length })}</strong></p>
            <ul class="fish-results">
              {s.catches.map((c, i) => <li key={i}><FishArt id={c.id} class="fish-mini" /> {fill(L.v1.fishing.caught, { name: L.v1.fishing.fish[c.id].name, size: c.size })}{result.fresh.includes(c.id) && s.catches.findIndex((x) => x.id === c.id) === i ? <strong class="good"> · {L.v1.fishing.newFish}</strong> : null}</li>)}
            </ul>
            <p>{result.coins > 0 ? fill(L.v1.fishing.reward, { n: f(result.coins) }) : L.v1.fishing.noReward}</p>
            <p class="muted">{fill(L.v1.fishing.again, { t: clock(fishingCooldownLeft(game)) })}</p>
            <button type="button" class="btn primary" onClick={closeModal}>{L.v1.fishing.finish}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
