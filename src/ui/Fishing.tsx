// Minispiel „Sternenangeln“: am Steg hinter dem Laden in der Milchstraße angeln.
// Auswerfen (Kraft im richtigen Moment loslassen), Biss abwarten, dann die Schnur auf Spannung halten.
import { useEffect, useRef, useState } from 'preact/hooks';
import { FISH, FISH_CASTS, FishId, fishDef, fishingAvailable, fishingCooldownLeft, finishFishing, pickFish } from '../game/engine';
import { game, notify, rng } from '../store';
import { buzz, play, setMood, setMoodLevel, unlockAudio } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { clock } from './Minigames';
import { closeModal, openModal } from './uistate';
import { Teapot } from './art';
import { frameGap } from './frames';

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

export function FishArt({ id, class: cls, unknown, silhouette }: { id: FishId; class?: string; unknown?: boolean; silhouette?: boolean }) {
  return (
    <svg class={cls} viewBox="-34 -28 72 56" aria-hidden="true">
      {unknown ? <path d="M-26 0 q14 -18 40 -6 l12 -8 v28 l-12 -8 q-26 12 -40 -6 z" fill={INK} opacity="0.22" />
        : silhouette ? <g class="fish-sil"><FishShape id={id} /></g> : <FishShape id={id} />}
    </svg>
  );
}

type Step = 'aim' | 'fly' | 'wait' | 'bite' | 'reel' | 'show';
interface Catch { id: FishId; size: number }
interface Drop { x: number; y: number; vx: number; vy: number; t: number }
interface Ring { x: number; y: number; t: number; k: number }

/** Szene in zwei Zuschnitten: Querformat und Hochformat (Handy). Kein Beschnitt, alles ist immer sichtbar. */
interface Layout {
  W: number; H: number; horizon: number;
  near: [number, number]; far: [number, number];
  rodBase: [number, number]; rodTip: [number, number];
  dockY: number; dockX: number; angler: [number, number, number];
  moon: [number, number]; planet: [number, number];
}
const LAND: Layout = {
  W: 480, H: 320, horizon: 150, near: [250, 282], far: [440, 168],
  rodBase: [104, 222], rodTip: [196, 112], dockY: 252, dockX: 170, angler: [11, 171, 96],
  moon: [400, 58], planet: [70, 48],
};
const PORT: Layout = {
  W: 320, H: 480, horizon: 186, near: [200, 410], far: [262, 206],
  rodBase: [96, 352], rodTip: [176, 240], dockY: 392, dockX: 150, angler: [-1, 303, 100],
  moon: [248, 62], planet: [62, 112],
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => 1 - Math.pow(1 - t, 2);

/** Sternenhimmel mit Milchstraßenband, Mond, Planet und Sternschnuppe. */
function Sky({ G, t }: { G: Layout; t: number }) {
  const stars = Array.from({ length: 46 }, (_, i) => [(i * 97.3) % G.W, (i * 53.7 + (i % 5) * 11) % (G.horizon - 8), i] as const);
  const shoot = (t % 9) / 9;
  return (
    <g>
      <rect width={G.W} height={G.horizon + 4} fill="url(#fs-sky)" />
      <path d={`M${-20} ${G.horizon * 0.9} Q${G.W * 0.45} ${G.horizon * 0.15} ${G.W + 20} ${-10} L${G.W + 20} ${40} Q${G.W * 0.5} ${G.horizon * 0.5} ${-20} ${G.horizon + 10} Z`} fill="url(#fs-band)" />
      {stars.map(([x, y, i]) => (
        <circle key={i} cx={x} cy={y} r={i % 7 === 0 ? 1.8 : i % 3 ? 0.9 : 1.3} fill="#FFF8E0" opacity={i % 4 === 0 ? 0.35 + 0.6 * Math.abs(Math.sin(t * 1.3 + i)) : 0.8} />
      ))}
      {shoot < 0.12 && (
        <path d={`M${G.W * 0.25 + shoot * 900} ${20 + shoot * 300} l-30 -10`} stroke="#FFF8E0" stroke-width="2" stroke-linecap="round" opacity={1 - shoot / 0.12} />
      )}
      <g transform={`translate(${G.planet[0]} ${G.planet[1]})`} stroke={INK} stroke-width="2.5">
        <circle r="15" fill="#E9A2B8" />
        <path d="M-12 -4 q12 -5 24 2" fill="none" stroke="#D88AA2" stroke-width="3" />
        <ellipse rx="26" ry="6" fill="none" stroke="#FFE0A8" transform="rotate(-18)" />
      </g>
      <circle cx={G.moon[0]} cy={G.moon[1]} r="34" fill="url(#fs-glow)" />
      <g transform={`translate(${G.moon[0]} ${G.moon[1]})`}>
        <circle r="20" fill="#FFF3B8" stroke={INK} stroke-width="3" />
        <circle cx="-6" cy="-4" r="4" fill="#F2E19A" /><circle cx="6" cy="6" r="2.5" fill="#F2E19A" />
      </g>
    </g>
  );
}

/** Die Milchstraße als Fluss: Wellenlinien, Sternenfunkeln, Mondspiegelung, Fischschatten. */
function River({ G, t, hideShadows }: { G: Layout; t: number; hideShadows: boolean }) {
  const waves = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const y = G.horizon + 8 + Math.pow(i / 6, 1.6) * (G.H - G.horizon - 14);
    const amp = 1 + i * 0.7;
    const len = 30 + i * 12;
    let d = `M-10 ${y}`;
    for (let x = -10; x <= G.W + 10; x += len / 2) d += ` Q${x + len / 4} ${y + Math.sin(t * 1.4 + i + x * 0.02) * amp * 2} ${x + len / 2} ${y}`;
    return <path key={i} d={d} fill="none" stroke="#E6E9FF" stroke-opacity={0.12 + i * 0.03} stroke-width={1 + i * 0.35} stroke-linecap="round" />;
  });
  return (
    <g>
      <rect y={G.horizon} width={G.W} height={G.H - G.horizon} fill="url(#fs-water)" />
      <path d={`M0 ${G.horizon} H${G.W}`} stroke="#9FB4FF" stroke-opacity="0.5" stroke-width="2" />
      {/* Mondspiegelung */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <ellipse key={i} cx={G.moon[0] + Math.sin(t * 2 + i) * (2 + i)} cy={G.horizon + 8 + i * 9} rx={14 - i * 0.6 + Math.sin(t * 3 + i * 2) * 3} ry="1.6" fill="#FFF3B8" opacity={0.55 - i * 0.05} />
      ))}
      {waves}
      {/* Funkeln: Sterne treiben im Fluss */}
      {Array.from({ length: 22 }, (_, i) => {
        const y = G.horizon + 10 + ((i * 37) % (G.H - G.horizon - 20));
        const x = ((i * 71 + t * (8 + (i % 5) * 3)) % (G.W + 20)) - 10;
        const tw = Math.abs(Math.sin(t * 2.2 + i * 1.7));
        return <path key={i} d={`M${x} ${y - 3 * tw} L${x + 1} ${y} L${x} ${y + 3 * tw} L${x - 1} ${y} Z M${x - 3 * tw} ${y} L${x} ${y - 1} L${x + 3 * tw} ${y} L${x} ${y + 1} Z`} fill="#FFFBE6" opacity={0.3 + 0.6 * tw} />;
      })}
      {!hideShadows && [0, 1, 2].map((i) => {
        const y = G.horizon + 40 + i * ((G.H - G.horizon) / 4);
        const x = ((i * 170 + t * (14 + i * 6)) % (G.W + 80)) - 40;
        const k = 0.45 + i * 0.12;
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${k})`} opacity="0.22">
            <path d={`M-26 0 q14 -14 40 -4 l12 ${-8 + Math.sin(t * 8 + i) * 3} v24 l-12 -8 q-26 10 -40 -4 z`} fill="#0E1030" />
          </g>
        );
      })}
    </g>
  );
}

/** Steg mit Laterne, Eimer und Teetasse; dahinter sitzt Ada mit der Rute. */
function Dock({ G, t, caught }: { G: Layout; t: number; caught: number }) {
  const y = G.dockY;
  const planks = Array.from({ length: 6 }, (_, i) => i);
  return (
    <g stroke={INK} stroke-width="3" stroke-linejoin="round">
      {/* Pfosten im Wasser mit Spiegelung */}
      {[G.dockX - 18, G.dockX - 70, 18].map((x, i) => (
        <g key={i}>
          <rect x={x - 6} y={y + 6} width="12" height={G.H - y} fill="#6B4430" />
          <ellipse cx={x} cy={y + 30 + Math.sin(t * 2 + i) * 1.5} rx="12" ry="3" fill="none" stroke="#E6E9FF" stroke-opacity="0.35" stroke-width="1.5" />
        </g>
      ))}
      <path d={`M-10 ${y - 6} H${G.dockX} l8 10 H-10 Z`} fill="#B5643C" />
      <path d={`M-10 ${y + 4} H${G.dockX + 8} v8 H-10 Z`} fill="#8A5A3C" />
      {planks.map((i) => <path key={i} d={`M${(i * G.dockX) / 6} ${y - 6} v10`} stroke="#8A5A3C" stroke-width="2" />)}
      {/* Laterne mit Schein */}
      <circle cx={18} cy={y - 62} r={34 + Math.sin(t * 3) * 1.5} fill="url(#fs-lamp)" stroke="none" />
      <path d={`M18 ${y - 6} V${y - 46}`} stroke-width="4" />
      <path d={`M10 ${y - 74} h16 l-3 22 h-10 z`} fill="#FFD27A" />
      <path d={`M8 ${y - 78} h20 l-4 -6 h-12 z`} fill="#3B2A2F" />
      <path d={`M18 ${y - 70} q3 6 0 12 q-3 -6 0 -12 z`} fill="#FF9E3D" stroke="none" opacity={0.75 + Math.sin(t * 9) * 0.2} />
      {/* Eimer mit Fischschwänzen je Fang */}
      <g transform={`translate(${G.dockX - 34} ${y - 22})`}>
        {Array.from({ length: Math.min(4, caught) }, (_, i) => <path key={i} d={`M${-8 + i * 6} -2 l-4 -10 l8 3 z`} fill={['#E9A23B', '#C9D6E3', '#7FA66A', '#E85D4A'][i]} stroke-width="2" />)}
        <path d="M-12 -2 h24 l-3 20 h-18 z" fill="#5B7DB8" />
        <path d="M-12 4 h24" stroke="#A9D8E0" stroke-width="2" />
      </g>
      {/* Teetasse mit Dampf */}
      <g transform={`translate(${G.dockX - 8} ${y - 12})`}>
        <path d="M-7 -6 h14 v8 q0 6 -7 6 q-7 0 -7 -6 z" fill="#F6E3C4" stroke-width="2.5" />
        <path d="M7 -3 q5 0 4 4 q-1 3 -4 2" fill="none" stroke-width="2" />
        <path d={`M-2 -10 q${3 + Math.sin(t * 2) * 2} -5 0 -10`} fill="none" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="2" />
      </g>
    </g>
  );
}

export function FishingGame() {
  const { L, f, fill } = useL();
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [, force] = useState(0);
  const [result, setResult] = useState<{ coins: number; fresh: FishId[] } | null>(null);
  const [portrait] = useState(() => typeof window !== 'undefined' && window.innerHeight > window.innerWidth * 1.05);
  const G = portrait ? PORT : LAND;
  const st = useRef({
    step: 'aim' as Step, baits: FISH_CASTS, holding: false, power: 0, dir: 1, dist: 0.5, t: 0, timer: 0,
    tension: 0.3, progress: 0.25, burst: 0, burstT: 0, low: 0, fish: null as Catch | null, msg: '', msgTone: '' as '' | 'good' | 'bad',
    catches: [] as Catch[], nibble: 0, drops: [] as Drop[], rings: [] as Ring[], landed: false,
  });
  const s = st.current;

  useEffect(() => { setMood('fishing'); return () => { setMoodLevel(0); setMood(null); }; }, []);

  /** Wo der Schwimmer bei Wurfweite d (0..1) landet, und wie groß er dort wirkt. */
  const spot = (d: number): [number, number, number] => [lerp(G.near[0], G.far[0], d), lerp(G.near[1], G.far[1], d), lerp(1.15, 0.6, d)];

  const splash = (x: number, y: number, k: number, n = 8) => {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.2;
      s.drops.push({ x, y, vx: Math.cos(a) * (40 + Math.random() * 30) * k, vy: Math.sin(a) * (70 + Math.random() * 40) * k, t: 0 });
    }
    s.rings.push({ x, y, t: 0, k }, { x, y, t: -0.15, k });
  };

  const next = () => {
    if (s.baits <= 0) {
      const r = finishFishing(game, s.catches);
      setResult(r);
      setPhase('done');
      play(r.coins > 0 ? 'discover' : 'page');
      notify();
      return;
    }
    s.step = 'aim'; s.power = 0; s.dir = 1; s.holding = false; s.fish = null; s.landed = false;
  };

  useEffect(() => {
    if (phase !== 'play') return;
    let last = performance.now();
    let raf = 0;
    let due = last;
    const loop = (now: number) => {
      const gap = frameGap();
      if (gap && now < due - 1.5) { raf = requestAnimationFrame(loop); return; }
      due = gap ? Math.max(due + gap, now - gap) : now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      s.t += dt;
      const [bx, by, bk] = spot(s.dist);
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
          if (s.timer <= 0) { s.step = 'wait'; s.timer = 1.4 + Math.random() * 3; s.nibble = 0; play('splash'); splash(bx, by, bk); }
          break;
        case 'wait':
          s.timer -= dt;
          if (Math.random() < dt * 0.6) { s.nibble = 0.35; s.rings.push({ x: bx, y: by, t: 0, k: bk * 0.6 }); }
          s.nibble = Math.max(0, s.nibble - dt);
          if (s.timer <= 0) { s.step = 'bite'; s.timer = 0.95; play('bite'); buzz([30, 30, 30]); splash(bx, by, bk * 0.7, 6); }
          break;
        case 'bite':
          s.timer -= dt;
          if (s.timer <= 0) { s.msg = L.v1.fishing.tooSlow; s.msgTone = 'bad'; s.step = 'show'; s.timer = 1.4; s.baits--; }
          break;
        case 'reel': {
          const def = fishDef(s.fish!.id);
          s.burstT -= dt;
          if (s.burstT <= 0) {
            s.burst = Math.random() < 0.55 ? Math.random() : 0; s.burstT = 0.5 + Math.random() * 0.9;
            if (s.burst > 0.5) { const p = 1 - s.progress * 0.85; const [fx, fy, fk] = spot(s.dist * p); splash(fx, fy, fk * 0.8, 6); }
          }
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
            s.landed = true;
            const fresh = !game.fishing.caught[s.fish!.id] && s.catches.filter((c) => c.id === s.fish!.id).length === 1;
            s.msg = fill(L.v1.fishing.caught, { name: L.v1.fishing.fish[s.fish!.id].name, size: s.fish!.size }) + (fresh ? ` · ${L.v1.fishing.newFish}` : '');
            s.msgTone = 'good'; s.step = 'show'; s.timer = 2.2; s.baits--; play('catch'); buzz([20, 40, 60]);
            const [fx, fy, fk] = spot(s.dist * 0.15);
            splash(fx, fy, fk, 10);
          }
          break;
        }
        case 'show':
          s.timer -= dt;
          if (s.timer <= 0) next();
          break;
      }
      // Spritzer und Wellenringe
      for (const d of s.drops) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 260 * dt; }
      s.drops = s.drops.filter((d) => d.t < 0.7);
      for (const r of s.rings) r.t += dt;
      s.rings = s.rings.filter((r) => r.t < 1.2);
      force((n) => n + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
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
      s.step = 'fly'; s.timer = 0.75;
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
    st.current = { ...st.current, step: 'aim', baits: FISH_CASTS, holding: false, power: 0, dir: 1, catches: [], fish: null, msg: '', t: 0, drops: [], rings: [], landed: false };
    setPhase('play');
  };

  const wait = fishingCooldownLeft(game);
  const known = Object.keys(game.fishing.caught).length;
  const sectorFish = FISH.find((x) => x.sector && x.sector === game.journey.sector);

  setMoodLevel(s.step === 'reel' ? 1 : s.step === 'wait' || s.step === 'bite' ? 0.1 : 0.4);

  // Rute: biegt sich beim Ausholen nach hinten und beim Drillen nach vorn.
  const back = s.step === 'aim' && s.holding ? s.power : 0;
  const pullK = s.step === 'reel' ? Math.min(1, s.tension) : s.step === 'bite' ? 0.3 : 0;
  const [rbx, rby] = G.rodBase;
  const tipX = G.rodTip[0] - back * 50 + pullK * 26;
  const tipY = G.rodTip[1] - back * 6 + pullK * 34;
  const ctrlX = lerp(rbx, tipX, 0.55) - pullK * 6 - back * 10, ctrlY = lerp(rby, tipY, 0.55) - 10 - back * 8 + pullK * 6;

  // Schwimmer bzw. Fisch
  const [sx, sy, sk] = spot(s.dist);
  let bobX = tipX + 6, bobY = tipY + 34, bobK = 1, inAir = true;
  if (s.step === 'fly') {
    const k = ease(1 - s.timer / 0.75);
    bobX = lerp(tipX, sx, k); bobY = lerp(tipY, sy, k) - Math.sin(k * Math.PI) * 70; bobK = lerp(1, sk, k);
  } else if (s.step === 'wait' || s.step === 'bite' || (s.step === 'show' && !s.landed && s.fish === null)) {
    inAir = false;
    bobX = sx; bobK = sk;
    bobY = sy + (s.step === 'bite' ? 5 * sk + Math.sin(s.t * 38) * 3 : s.nibble > 0 ? Math.sin(s.t * 30) * 2.5 : Math.sin(s.t * 2.6) * 1.2);
  } else if (s.step === 'reel' || (s.step === 'show' && s.fish)) {
    inAir = false;
    const p = s.step === 'reel' ? 1 - s.progress * 0.85 : 0.15;
    [bobX, bobY, bobK] = spot(s.dist * p);
  }
  const sag = s.step === 'reel' ? 6 * (1 - Math.min(1, s.tension)) : inAir ? 4 : 22;
  const lineD = `M${tipX} ${tipY} Q${(tipX + bobX) / 2} ${Math.max(tipY, bobY) - (s.step === 'reel' ? 4 : 0) + sag} ${bobX} ${bobY}`;
  const def = s.fish ? fishDef(s.fish.id) : null;
  const zoneLo = def ? 0.32 + def.pull * 0.08 : 0.35, zoneHi = def ? 0.82 - def.pull * 0.08 : 0.8;
  const caughtNow = s.step === 'show' && s.landed && s.fish;
  const jump = caughtNow ? Math.min(1, (2.2 - s.timer) / 0.6) : 0;
  const label = s.step === 'aim' ? (s.holding ? L.v1.fishing.release : L.v1.fishing.hold)
    : s.step === 'wait' || s.step === 'fly' ? L.v1.fishing.waiting
    : s.step === 'bite' ? L.v1.fishing.bite
    : s.step === 'reel' ? L.v1.fishing.reel : s.msg;
  const [ax, ay, aw] = G.angler;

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
            <p class="pt-status">{game.pantry.items.bait > 0 ? fill(game.pantry.baitOn ? L.vorrat.baitStatus : L.vorrat.baitOff, { n: game.pantry.items.bait }) : L.vorrat.baitNone}</p>
            <p class="garden-stats">{game.fishing.rounds ? fill(L.v1.fishing.stats, { n: known, total: FISH.length, rounds: game.fishing.rounds }) : L.v1.fishing.first}</p>
            {wait > 0 && <p class="garden-wait" role="status">{fill(L.v1.fishing.readyIn, { t: clock(wait) })}</p>}
            <div class="row">
              <button type="button" class="btn primary" disabled={!fishingAvailable(game)} onClick={start}>{L.v1.fishing.start}</button>
              <button type="button" class="btn ghost" onClick={closeModal}>{L.v1.fishing.later}</button>
              <button type="button" class="btn ghost" onClick={() => openModal({ kind: 'fishdex' })}>{L.vorrat.lexicon.open}</button>
            </div>
          </div>
        </div>
      )}
      {phase === 'play' && (
        <>
          <div class="mini-bar fish-bar">
            <span class="fish-baits" aria-label={fill(L.v1.fishing.baits, { n: s.baits })}>
              {Array.from({ length: FISH_CASTS }, (_, i) => <i key={i} class={i < s.baits ? 'on' : ''} aria-hidden="true" />)}
              <strong>{fill(L.v1.fishing.baits, { n: s.baits })}</strong>
            </span>
            <span class="fish-caught">{s.catches.map((c, i) => <FishArt key={i} id={c.id} class="fish-mini" />)}</span>
          </div>
          <div class={`fish-stage step-${s.step} ${portrait ? 'portrait' : ''}`}
            onPointerDown={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); down(); }}
            onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}>
            <svg viewBox={`0 0 ${G.W} ${G.H}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
              <defs>
                <linearGradient id="fs-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#141638" /><stop offset="0.65" stop-color="#2E2A66" /><stop offset="1" stop-color="#5A4A8E" /></linearGradient>
                <linearGradient id="fs-band" x1="0" x2="1" y1="1" y2="0"><stop offset="0" stop-color="#B9A6FF" stop-opacity="0" /><stop offset="0.5" stop-color="#E6D9FF" stop-opacity="0.22" /><stop offset="1" stop-color="#B9A6FF" stop-opacity="0" /></linearGradient>
                <linearGradient id="fs-water" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6E6AB8" /><stop offset="0.35" stop-color="#4C5AA8" /><stop offset="1" stop-color="#22265E" /></linearGradient>
                <radialGradient id="fs-glow"><stop offset="0" stop-color="#FFF3B8" stop-opacity="0.5" /><stop offset="1" stop-color="#FFF3B8" stop-opacity="0" /></radialGradient>
                <radialGradient id="fs-lamp"><stop offset="0" stop-color="#FFC861" stop-opacity="0.55" /><stop offset="1" stop-color="#FFC861" stop-opacity="0" /></radialGradient>
                <radialGradient id="fs-spark"><stop offset="0" stop-color="#FFF8D6" /><stop offset="1" stop-color="#FFE08A" stop-opacity="0" /></radialGradient>
              </defs>
              <Sky G={G} t={s.t} />
              <River G={G} t={s.t} hideShadows={s.step === 'reel'} />
              {/* Wellenringe */}
              {s.rings.filter((r) => r.t > 0).map((r, i) => (
                <ellipse key={i} cx={r.x} cy={r.y + 2} rx={(8 + r.t * 36) * r.k} ry={(2.5 + r.t * 10) * r.k} fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity={Math.max(0, 0.7 - r.t * 0.6)} />
              ))}
              {/* Gehakter Fisch unter Wasser */}
              {s.step === 'reel' && def && (
                <g transform={`translate(${bobX + 6 * bobK} ${bobY + 10 * bobK}) rotate(${-12 + Math.sin(s.t * 14) * 14 * (0.4 + s.burst)}) scale(${0.75 * bobK})`} opacity="0.85">
                  <FishShape id={def.id} />
                </g>
              )}
              {s.step === 'reel' && <ellipse cx={bobX} cy={bobY + 2} rx={12 * bobK} ry={3 * bobK} fill="none" stroke="#FFFFFF" stroke-width="1.5" opacity={0.4 + s.burst * 0.5} />}
              <Dock G={G} t={s.t} caught={s.catches.length} />
              {/* Du bist die Kanne: Sie sitzt am Ende des Stegs, die Angel steckt in der Tülle.
                  Gespiegelt, damit die Tülle zum Wasser zeigt. Äußere Gruppe positioniert, innere wird per CSS animiert. */}
              <g transform={`translate(${ax + aw} ${ay}) scale(-1 1)`}>
                <g class={`pot-angler ${s.step === 'bite' ? 'bite' : ''} ${caughtNow ? 'cheer' : ''} ${s.step === 'reel' ? 'reel' : ''}`}>
                  <ellipse cx={aw * 0.5} cy={aw * 0.86} rx={aw * 0.42} ry={aw * 0.07} fill="#0E1030" opacity="0.35" />
                  <Teapot look={game.teapot} x={0} y={0} width={aw} height={aw * 0.875} class="fish-angler" />
                </g>
              </g>
              {s.step === 'bite' && (
                <g class="pot-alert" transform={`translate(${ax + aw * 0.42} ${ay - 6})`}>
                  <path d="M-9 -26 h18 l-3 18 h-12 z" fill="#FFE08A" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
                  <text x="0" y="-11" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="15" fill={INK}>!</text>
                </g>
              )}
              <g stroke={INK} stroke-linecap="round" stroke-linejoin="round">
                {/* Rute mit Rolle */}
                <path d={`M${rbx} ${rby} Q${ctrlX} ${ctrlY} ${tipX} ${tipY}`} fill="none" stroke-width="6" />
                <path d={`M${rbx} ${rby} Q${ctrlX} ${ctrlY} ${tipX} ${tipY}`} fill="none" stroke="#C8693F" stroke-width="3" />
                <path d={`M${rbx - 4} ${rby + 6} L${rbx + 10} ${rby - 8}`} stroke-width="7" />
                <path d={`M${rbx - 4} ${rby + 6} L${rbx + 10} ${rby - 8}`} stroke="#3B2A2F" stroke-width="4" />
                <circle cx={rbx + 12} cy={rby + 2} r="6" fill="#A9D8E0" stroke-width="2.5" />
                <path d={`M${rbx + 12} ${rby + 2} l${Math.cos(s.t * (s.step === 'reel' && s.holding ? 16 : 0)) * 7} ${Math.sin(s.t * (s.step === 'reel' && s.holding ? 16 : 0)) * 7}`} stroke-width="2.5" />
              </g>
              <path d={lineD} fill="none" stroke="#FFF8EC" stroke-width={s.step === 'reel' ? 1.8 : 1.3} opacity="0.9" />
              {/* Schwimmer */}
              {!(s.step === 'reel' || caughtNow) && (
                <g transform={`translate(${bobX} ${bobY}) scale(${bobK})`} stroke={INK} stroke-width="2.2">
                  {!inAir && <ellipse cy="3" rx="9" ry="2.5" fill="#0E1030" fill-opacity="0.35" stroke="none" />}
                  <path d="M0 -14 v-6" stroke-width="2" />
                  <path d="M-7 0 a7 7 0 0 1 14 0 z" fill="#E85D4A" />
                  <path d="M-7 0 a7 7 0 0 0 14 0 z" fill="#FFFFFF" />
                  <circle cx="-2.5" cy="-3" r="1.6" fill="#FFFFFF" stroke="none" opacity="0.8" />
                  {s.step === 'bite' && (
                    <g transform="translate(0 -30)">
                      <circle r="11" fill="#FFD447" stroke-width="2.5" />
                      <path d="M0 -6 v6" stroke-width="3" /><circle cy="5" r="1.4" fill={INK} stroke="none" />
                    </g>
                  )}
                </g>
              )}
              {/* Gefangen: Fisch springt aus dem Wasser in den Eimer */}
              {caughtNow && def && (() => {
                const [fx, fy] = spot(s.dist * 0.15);
                const ex = G.dockX - 34, ey = G.dockY - 40;
                const k = ease(jump);
                const x = lerp(fx, ex, k), y = lerp(fy, ey, k) - Math.sin(k * Math.PI) * 60;
                return (
                  <g>
                    <circle cx={x} cy={y} r={30} fill="url(#fs-spark)" opacity={0.7 * (1 - k * 0.5)} />
                    <g transform={`translate(${x} ${y}) rotate(${-30 + k * 50}) scale(${1.1 - k * 0.4})`}><FishShape id={def.id} /></g>
                  </g>
                );
              })()}
              {/* Spritzer */}
              {s.drops.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={2.2} fill="#E6F0FF" opacity={1 - d.t / 0.7} />)}
            </svg>
            {s.step === 'aim' && (
              <div class="fish-power" aria-hidden="true">
                <span class="lbl">{L.v1.fishing.distance}</span>
                <span class="bar"><span style={{ width: `${s.power * 100}%` }} /><i style={{ left: '33%' }} /><i style={{ left: '66%' }} /></span>
              </div>
            )}
            {s.step === 'reel' && (
              <div class="fish-gauges" aria-hidden="true">
                <span class="gauge-row">
                  <span class="lbl">{L.v1.fishing.tension}</span>
                  <span class="meter">
                    <span class="zone" style={{ left: `${zoneLo * 100}%`, width: `${(zoneHi - zoneLo) * 100}%` }} />
                    <span class="needle" style={{ left: `${Math.min(1, s.tension) * 100}%` }} />
                  </span>
                </span>
                <span class="gauge-row">
                  <span class="lbl">{L.v1.fishing.progressLbl}</span>
                  <span class="prog"><span style={{ width: `${Math.max(0, s.progress) * 100}%` }} /></span>
                </span>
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
            <div class="row">
              <button type="button" class="btn primary" onClick={closeModal}>{L.v1.fishing.finish}</button>
              <button type="button" class="btn ghost" onClick={() => openModal({ kind: 'fishdex' })}>{L.vorrat.lexicon.open}</button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
