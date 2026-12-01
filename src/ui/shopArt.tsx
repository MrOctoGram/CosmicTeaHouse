// Ladengestaltung und Einrichtung: Wand, Fensterblick, sichtbare Einrichtungs-Upgrades
// und die Außenansicht. Alles im Stil „Tusche & Tee“.
import { worldBox } from './houseZoom';
import type { JSX } from 'preact';
import { FestOutside } from './Festivals';
import type { BuildingId, SpeciesId } from '../game/data';
import { AWNING_COLORS, AnyDecor, COUNTER_COLORS, CurtainStyle, FACADE_COLORS, RunnerStyle, ShopStyle, WALL_COLORS, WindowView, buildingStage, effectiveLight } from '../game/engine';
import { GUESTS } from './art';
import { Spark, starPath } from './stageArt';
import { bookComplete } from '../game/dex';
import { game } from '../store';

/** v1.20: Belohnung fürs volle Angel-Lexikon. */
const goldKoi = () => !!game.dex && bookComplete(game, 'fish');

const INK = '#3B2A2F';
const ink = { stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
const thin = { stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

/** Etwas dunklerer Ton derselben Farbe für Muster auf der Wand. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amount * 255)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

export function isDark(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 110;
}

// ---------- Wand ----------

/** Muster-Definitionen für die Tapete (in <defs> einsetzen). */
export function WallDefs({ shop, prefix = 'w' }: { shop: ShopStyle; prefix?: string }) {
  const base = WALL_COLORS[shop.wall] ?? WALL_COLORS[0];
  const mark = isDark(base) ? shade(base, 0.12) : shade(base, -0.08);
  return (
    <>
      <pattern id={`${prefix}-dots`} width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="3" fill={mark} /></pattern>
      <pattern id={`${prefix}-stripes`} width="46" height="46" patternUnits="userSpaceOnUse"><rect width="20" height="46" fill={mark} /></pattern>
      <pattern id={`${prefix}-stars`} width="70" height="60" patternUnits="userSpaceOnUse">
        <path d={starPath(18, 16, 6)} fill={mark} /><path d={starPath(52, 44, 4)} fill={mark} /><circle cx="56" cy="12" r="1.8" fill={mark} />
      </pattern>
      <pattern id={`${prefix}-tiles`} width="36" height="36" patternUnits="userSpaceOnUse">
        <rect x="2" y="2" width="32" height="32" rx="6" fill="none" stroke={mark} stroke-width="3" />
        <path d="M18 10 l8 8 l-8 8 l-8 -8 z" fill={mark} />
      </pattern>
    </>
  );
}

export function WallFill({ shop, prefix = 'w', w = 800, h = 420 }: { shop: ShopStyle; prefix?: string; w?: number; h?: number }) {
  const base = WALL_COLORS[shop.wall] ?? WALL_COLORS[0];
  return (
    <>
      <rect width={w} height={h} fill={base} />
      {shop.pattern !== 'plain' && <rect width={w} height={h} fill={`url(#${prefix}-${shop.pattern})`} />}
    </>
  );
}

// ---------- Fensterblick ----------

const SKY: Record<WindowView, string> = { ringed: '#2E2F5B', moon: '#232650', blue: '#1F2B55', nebula: '#2B2150', twins: '#3A2A55' };

/** Der Blick durch das runde Fenster (Mittelpunkt 400/150, Radius 104). */
export function WindowSky({ view }: { view: WindowView }) {
  return <circle cx="400" cy="150" r="104" fill={SKY[view]} stroke={INK} stroke-width="5" />;
}

export function WindowPlanet({ view }: { view: WindowView }) {
  switch (view) {
    case 'moon':
      return (
        <g {...ink}>
          <circle cx="368" cy="118" r="34" fill="#FFE08A" />
          <circle cx="384" cy="108" r="30" fill={SKY.moon} stroke="none" />
          <circle cx="352" cy="128" r="4" fill="#E9C46A" stroke="none" /><circle cx="360" cy="142" r="3" fill="#E9C46A" stroke="none" />
          <path d={starPath(450, 92, 7)} fill="#FFF8D6" stroke-width="2" />
        </g>
      );
    case 'blue':
      return (
        <g {...ink}>
          <circle cx="362" cy="122" r="36" fill="#5B7DB8" />
          <path d="M338 108 q10 -10 22 -4 q6 10 -6 14 q-12 2 -16 -10 z M368 132 q12 -6 22 2 q-2 12 -16 12 q-8 -4 -6 -14 z" fill="#9CC08B" stroke-width="3" />
          <path d="M332 128 q30 14 62 -6" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.7" />
          <circle cx="430" cy="96" r="8" fill="#C9CED6" stroke-width="3" />
        </g>
      );
    case 'nebula':
      return (
        <g>
          <ellipse cx="370" cy="120" rx="70" ry="34" fill="#F2B5B0" opacity="0.45" transform="rotate(-18 370 120)" />
          <ellipse cx="420" cy="150" rx="60" ry="26" fill="#A9D8E0" opacity="0.4" transform="rotate(12 420 150)" />
          <ellipse cx="390" cy="130" rx="30" ry="14" fill="#FFF3B0" opacity="0.5" transform="rotate(-10 390 130)" />
          <path d={starPath(382, 128, 9)} fill="#FFF8D6" stroke={INK} stroke-width="2" />
        </g>
      );
    case 'twins':
      return (
        <g {...ink}>
          <circle cx="352" cy="112" r="34" fill="#F4C542" opacity="0.35" stroke="none" />
          <circle cx="352" cy="112" r="22" fill="#F4C542" />
          <circle cx="420" cy="100" r="22" fill="#E07B54" opacity="0.35" stroke="none" />
          <circle cx="420" cy="100" r="13" fill="#E07B54" />
          <path d="M310 200 q90 -40 190 0 v40 h-190 z" fill="#8A5A3C" stroke-width="3" />
        </g>
      );
    default:
      return (
        <>
          <circle cx="360" cy="120" r="28" fill="#A99BD6" stroke={INK} stroke-width="4" />
          <ellipse cx="360" cy="124" rx="48" ry="10" fill="none" stroke="#F2B5B0" stroke-width="5" transform="rotate(-14 360 124)" />
        </>
      );
  }
}

/** Sternwarte: eine kleine Kuppel auf einem Felsen im Fensterblick, wächst mit der Stufe. */
export function WindowObservatory({ count }: { count: number }) {
  if (count <= 0) return null;
  const st = buildingStage(count);
  const dome = st >= 5 ? '#A99BD6' : st >= 3 ? '#A9D8E0' : '#C9CED6';
  return (
    <g class="window-observatory" {...thin} transform="translate(330 178) scale(0.8)">
      <path d="M-34 30 q4 -22 34 -24 q32 2 36 24 z" fill="#8A7F99" />
      <rect x="-16" y="-6" width="32" height="16" fill="#FBF4E6" />
      <path d="M-18 -6 q0 -22 18 -22 q18 0 18 22 z" fill={dome} />
      {st >= 2 && <path d="M2 -24 l16 -14" stroke-width="5" />}
      {st >= 2 && <path d="M2 -24 l16 -14" stroke="#E9A23B" stroke-width="2" />}
      {st >= 3 && <rect x="-5" y="0" width="10" height="10" fill="#FFE08A" />}
      {st >= 4 && <circle cx="-22" cy="-20" r="3" fill="#FFE08A" />}
      {st >= 6 && <path d={starPath(24, -42, 7)} fill="#FFE08A" />}
    </g>
  );
}

/** Teeportal: ein wirbelnder Ring im Fensterblick. */
export function WindowPortal({ count }: { count: number }) {
  if (count <= 0) return null;
  const st = buildingStage(count);
  const c1 = st >= 5 ? '#F2B5B0' : '#A99BD6';
  const c2 = st >= 4 ? '#FFE08A' : '#A9D8E0';
  return (
    <g transform="translate(466 146) scale(0.8)">
      <g class="portal-spin">
        <circle r="26" fill={SKY.ringed} stroke={c1} stroke-width="7" />
        <path d="M0 -18 a18 18 0 0 1 18 18 M0 18 a18 18 0 0 1 -18 -18" fill="none" stroke={c2} stroke-width="4" stroke-linecap="round" />
        {st >= 3 && <path d="M-10 -6 a10 10 0 0 1 16 -2" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" />}
      </g>
      <circle r="30" fill="none" stroke={INK} stroke-width="3" />
      {st >= 6 && <Spark x={28} y={-28} r={6} />}
    </g>
  );
}

/** Zeiger der Wanduhr: zeigen die echte Uhrzeit des Geräts (die Szene zeichnet sich ohnehin laufend neu). */
function ClockHands() {
  const now = new Date();
  const m = now.getMinutes() + now.getSeconds() / 60;
  const h = (now.getHours() % 12) + m / 60;
  return (
    <>
      <path d="M0 0 v-8" fill="none" stroke-width="3" transform={`rotate(${h * 30})`} />
      <path d="M0 0 v-12" fill="none" stroke-width="2" transform={`rotate(${m * 6})`} />
    </>
  );
}

// ---------- Einrichtung an der Wand (im Szenen-SVG) ----------

/** Varianten der Einrichtung (rein kosmetisch, im Inventar wählbar). */
const BULB_SETS = [['#FFE08A', '#F2B5B0', '#A9D8E0', '#9CC08B', '#A99BD6'], ['#FFF3B0', '#FFE08A', '#FFF8EC'], ['#A9D8E0', '#A99BD6', '#5BE1E6', '#C9D7F2']];
const BUNTING_SETS = [['#F2B5B0', '#A9D8E0', '#FFE08A', '#9CC08B', '#A99BD6'], ['#C8693F', '#E9A23B', '#FFE08A', '#F4A15D'], ['#2E2F5B', '#F4C542', '#5B7DB8', '#FFE08A']];
const POT_SETS = [{ pot: '#C8693F', leaf: '#6B8F4E', berry: '#9CC08B' }, { pot: '#5B7DB8', leaf: '#6B8F4E', berry: '#F2B5B0' }, { pot: '#A99BD6', leaf: '#3E8E8A', berry: '#5BE1E6' }];
const CLOCK_SETS = ['#FBF4E6', '#C9E8D2', '#F9D6D2'];
const MAP_SETS = [{ bg: '#2E2F5B', line: '#E9A23B' }, { bg: '#4A3B6E', line: '#F2B5B0' }, { bg: '#3F4A44', line: '#9CC08B' }];
const NEON_SETS = [{ fill: '#FFD1E8', glow: '#FF6FB5' }, { fill: '#D4FBFF', glow: '#3FD3E0' }, { fill: '#FFF3B0', glow: '#F4C542' }];
const CHANDELIER_SETS = [{ metal: '#E9A23B', light: '#FFF3B0' }, { metal: '#C9CED6', light: '#E6F7FA' }, { metal: '#E8A0A0', light: '#FFE3EC' }];

export function WallDecor({ has, label, v = () => 0 }: { has: (id: AnyDecor) => boolean; label: string; v?: (id: AnyDecor) => number }) {
  const pots = POT_SETS[v('plants')];
  const bulbs = BULB_SETS[v('fairy')];
  const map = MAP_SETS[v('starmap')];
  const neon = NEON_SETS[v('neon')];
  const ch = CHANDELIER_SETS[v('chandelier')];
  return (
    <g class="wall-decor">
      {has('plants') && (
        <g {...thin}>
          {[18, 782].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 0 v54`} fill="none" stroke-width="2" />
              <path d={`M${x - 16} 54 h32 l-5 22 h-22 z`} fill={pots.pot} />
              <path d={`M${x - 8} 58 q-14 22 -6 42 M${x + 6} 58 q16 26 4 48 M${x} 58 q-2 20 4 30`} fill="none" stroke={pots.leaf} stroke-width="4" />
              <circle cx={x - 13} cy={88} r="5" fill={pots.berry} stroke-width="2" /><circle cx={x + 13} cy={96 + i * 4} r="5" fill={pots.berry} stroke-width="2" />
            </g>
          ))}
        </g>
      )}
      {has('fairy') && (
        <g class="fairy">
          <circle cx="400" cy="150" r="134" fill="none" stroke={INK} stroke-width="2" stroke-dasharray="1 0" />
          {Array.from({ length: 22 }, (_, i) => {
            const a = Math.PI + (i / 21) * Math.PI;
            return <circle key={i} class={`bulb b${i % 3}`} cx={400 + Math.cos(a) * 134} cy={150 + Math.sin(a) * 134} r="5" fill={bulbs[i % bulbs.length]} stroke={INK} stroke-width="1.8" />;
          })}
        </g>
      )}
      {has('clock') && (
        <g {...thin} transform="translate(256 54)">
          <path d="M0 -17 v-6" fill="none" stroke-width="2" />
          <circle r="17" fill={CLOCK_SETS[v('clock')]} />
          {[0, 90, 180, 270].map((a) => <path key={a} d="M0 -14 v3" fill="none" stroke-width="2" transform={`rotate(${a})`} />)}
          <ClockHands />
          <circle r="2" fill={INK} />
        </g>
      )}
      {has('starmap') && (
        <g {...thin} transform="translate(30 150) scale(0.85)">
          <rect width="92" height="62" rx="4" fill={map.bg} />
          <rect x="5" y="5" width="82" height="52" rx="2" fill="none" stroke={map.line} />
          <path d="M18 44 L34 22 L52 32 L72 14" fill="none" stroke="#FFF8D6" stroke-width="1.5" stroke-dasharray="3 3" />
          {[[18, 44], [34, 22], [52, 32], [72, 14]].map(([x, y]) => <path key={x} d={starPath(x, y, 4.5)} fill="#FFE08A" stroke-width="1.2" />)}
        </g>
      )}
      {has('neon') && (
        <g class="neon" transform="translate(606 180) scale(0.9)">
          <rect x="-8" y="-30" width="160" height="44" rx="12" fill="#2E2F5B" stroke={INK} stroke-width="3" />
          <text x="72" y="2" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size={Math.min(26, 230 / Math.max(1, label.length))} fill={neon.fill} stroke={neon.glow} stroke-width="1.2">{label}</text>
        </g>
      )}
      {has('chandelier') && (
        <g class="chandelier" {...thin} transform="translate(400 22) scale(1.25)">
          <path d="M0 -18 v32" fill="none" />
          <path d="M-38 22 q38 18 76 0" fill="none" stroke={ch.metal} stroke-width="4" />
          <path d="M-20 16 h40 l-6 10 h-28 z" fill={ch.metal} />
          {[-38, -14, 14, 38].map((x) => <g key={x}><path d={`M${x} ${x === -38 || x === 38 ? 22 : 30} v6`} fill="none" /><path d={starPath(x, x === -38 || x === 38 ? 34 : 42, 6)} fill={ch.light} stroke-width="1.6" /></g>)}
        </g>
      )}
      {has('bunting') && (
        <g {...thin}>
          <path d="M0 6 Q200 40 400 6 Q600 40 800 6" fill="none" stroke-width="2" />
          {Array.from({ length: 18 }, (_, i) => {
            const x = 22 + i * 44.5;
            const t = (x % 400) / 400;
            const y = 6 + Math.sin(t * Math.PI) * 17;
            return <path key={i} d={`M${x - 11} ${y} h22 l-11 18 z`} fill={BUNTING_SETS[v('bunting')][i % BUNTING_SETS[v('bunting')].length]} stroke-width="2" />;
          })}
        </g>
      )}
    </g>
  );
}

// ---------- Einrichtung auf der Theke (HTML-Ebene) ----------

type V = { v: number };
const LID_SETS = ['#C8693F', '#5B7DB8', '#9CC08B'];
const CAKE_SETS = [['#F2B5B0', '#FFE08A', '#A99BD6', '#9CC08B'], ['#9A5A34', '#F1D9A2', '#C8693F', '#FFF8EC'], ['#A9D8E0', '#FFFFFF', '#5BE1E6', '#C9D7F2']];
const JUKE_SETS = [{ body: '#C8693F', glass: '#FFE08A' }, { body: '#5B7DB8', glass: '#A9D8E0' }, { body: '#3B3F5C', glass: '#F2B5B0' }];
const WATER_SETS = [{ water: '#A9D8E0', fish: '#F4A15D' }, { water: '#9CC08B', fish: '#FFE08A' }, { water: '#2E2F5B', fish: '#5BE1E6' }];
const CAT_SETS = [{ body: '#C9CED6', eye: '#5BE1E6' }, { body: '#E9A23B', eye: '#9CC08B' }, { body: '#3B3F5C', eye: '#FFE08A' }];

function TipJar({ v }: V) {
  return (
    <svg viewBox="0 0 40 50" aria-hidden="true">
      <g {...thin}>
        <rect x="7" y="12" width="26" height="34" rx="7" fill="#E6F7FA" opacity="0.9" />
        <circle cx="16" cy="38" r="5" fill="#F4C542" /><circle cx="25" cy="34" r="5" fill="#F4C542" /><circle cx="20" cy="28" r="5" fill="#F4C542" />
        <rect x="9" y="6" width="22" height="7" rx="3" fill={LID_SETS[v]} />
        <path d="M13 20 h14" fill="none" stroke-width="1.5" />
      </g>
    </svg>
  );
}

function CakeStand({ v }: V) {
  const c = CAKE_SETS[v];
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <g {...thin}>
        <path d="M30 6 v48" fill="none" />
        <ellipse cx="30" cy="52" rx="24" ry="5" fill="#FBF4E6" />
        <ellipse cx="30" cy="30" rx="18" ry="4" fill="#FBF4E6" />
        <rect x="14" y="40" width="12" height="9" rx="3" fill={c[0]} /><rect x="32" y="40" width="12" height="9" rx="3" fill={c[1]} />
        <circle cx="24" cy="23" r="6" fill={c[2]} /><circle cx="37" cy="23" r="6" fill={c[3]} />
        <circle cx="30" cy="5" r="3" fill="#E9A23B" />
      </g>
    </svg>
  );
}

function Jukebox({ v }: V) {
  const j = JUKE_SETS[v];
  return (
    <svg viewBox="0 0 60 80" aria-hidden="true">
      <g {...thin}>
        <path d="M6 76 v-46 q0 -26 24 -26 q24 0 24 26 v46 z" fill={j.body} />
        <path d="M14 70 v-38 q0 -18 16 -18 q16 0 16 18 v38 z" fill={j.glass} />
        <path d="M20 40 h20 M20 48 h20 M20 56 h20" fill="none" stroke-width="2" />
        <circle cx="30" cy="28" r="6" fill="#F2B5B0" />
        <path class="note" d="M50 10 v-8 l6 -2 v8" fill="none" stroke-width="2" />
      </g>
    </svg>
  );
}

function Aquarium({ v }: V) {
  const w = WATER_SETS[v];
  return (
    <svg viewBox="0 0 80 56" aria-hidden="true">
      <g {...thin}>
        <rect x="4" y="8" width="72" height="44" rx="6" fill={w.water} />
        <path d="M4 44 q36 -6 72 0 v4 q0 4 -6 4 h-60 q-6 0 -6 -4 z" fill="#E9C46A" />
        <path d="M18 46 q-4 -14 2 -24 M22 46 q6 -10 2 -18" fill="none" stroke="#6B8F4E" stroke-width="3" />
        <g class="fish"><path d="M44 26 q8 -8 16 0 q-8 8 -16 0 z l-6 -5 v10 z" fill={w.fish} stroke-width="2" /></g>
        {goldKoi() && <g class="fish gold-koi"><path d="M26 34 q6 -6 12 0 q-6 6 -12 0 z l-5 -4 v8 z" fill="#FFD34D" stroke-width="2" /><circle cx="34" cy="33" r="1.2" fill="#3B2A2F" stroke="none" /></g>}
        <circle cx="58" cy="18" r="2.5" fill="#FFFFFF" stroke-width="1.5" /><circle cx="62" cy="12" r="1.8" fill="#FFFFFF" stroke-width="1.5" />
        <rect x="2" y="4" width="76" height="6" rx="3" fill="#5B7DB8" />
      </g>
    </svg>
  );
}

function RoboCat({ v }: V) {
  const c = CAT_SETS[v];
  return (
    <svg viewBox="0 0 60 50" aria-hidden="true">
      <g {...thin}>
        <path class="robo-tail" d="M48 38 q12 -4 8 -20" fill="none" stroke-width="3" />
        <rect x="12" y="24" width="38" height="20" rx="8" fill={c.body} />
        <path d="M8 26 v-14 l6 6 h14 l6 -6 v14 q0 10 -13 10 q-13 0 -13 -10 z" fill={c.body} />
        <circle cx="16" cy="24" r="2.5" fill={c.eye} /><circle cx="26" cy="24" r="2.5" fill={c.eye} />
        <path d="M21 4 v6" fill="none" /><circle cx="21" cy="3" r="2" fill="#F2B5B0" />
        <path d="M18 44 v4 M42 44 v4" fill="none" />
      </g>
    </svg>
  );
}

const TOWER_SETS = [['#F2B5B0', '#A9D8E0', '#FFE08A', '#9CC08B'], ['#FFFFFF', '#FFF8D6', '#FFFFFF', '#FFF8D6'], ['#5B7DB8', '#A99BD6', '#5B7DB8', '#A99BD6']];
function CupTower({ v }: V) {
  const c = TOWER_SETS[v];
  return (
    <svg viewBox="0 0 40 70" aria-hidden="true">
      <g {...thin} stroke-width="2.5">
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M${8 + (i % 2) * 2} ${62 - i * 14} h${22 - (i % 2) * 4} v-8 q0 -6 -11 -6 q-11 0 -11 6 z`} fill={c[i]} transform={i % 2 ? '' : 'translate(0 0)'} />)}
        <ellipse cx="20" cy="64" rx="17" ry="4" fill="#FBF4E6" />
      </g>
    </svg>
  );
}

const LAMP_SETS = [{ moon: '#FFF0B3', base: '#B07A4A' }, { moon: '#E6F7FA', base: '#5B7DB8' }, { moon: '#FFD1E8', base: '#A99BD6' }];
function MoonLamp({ v }: V) {
  const c = LAMP_SETS[v];
  return (
    <svg viewBox="0 0 50 70" aria-hidden="true">
      <circle class="moon-glow" cx="25" cy="24" r="24" fill={c.moon} fill-opacity="0.35" />
      <g {...thin} stroke-width="2.5">
        <circle cx="25" cy="24" r="16" fill={c.moon} />
        <circle cx="19" cy="20" r="3.5" fill="none" stroke-width="1.6" /><circle cx="30" cy="30" r="2.5" fill="none" stroke-width="1.6" />
        <path d="M25 40 v18" fill="none" />
        <path d="M12 66 h26 l-4 -8 h-18 z" fill={c.base} />
      </g>
    </svg>
  );
}

const GLOBE_SETS = [{ sea: '#5B7DB8', land: '#9CC08B' }, { sea: '#A99BD6', land: '#F2B5B0' }, { sea: '#2E2F5B', land: '#F4C542' }];
function Globe({ v }: V) {
  const c = GLOBE_SETS[v];
  return (
    <svg viewBox="0 0 50 66" aria-hidden="true">
      <g {...thin} stroke-width="2.5">
        <circle cx="25" cy="26" r="18" fill={c.sea} />
        <path d="M12 20 q6 -6 12 -2 q2 6 -4 8 q-6 2 -8 -6 z M28 30 q6 -4 10 2 q-2 6 -8 6 q-4 -2 -2 -8 z" fill={c.land} stroke-width="1.8" />
        <path d="M7 26 a18 18 0 0 0 36 0" fill="none" stroke="#E9A23B" stroke-width="3" />
        <path d="M25 44 v10 M14 62 h22 l-3 -8 h-16 z" fill="#B07A4A" />
      </g>
    </svg>
  );
}

// ---------- Souvenirs der Sternenreise ----------
const NEB_SETS = [['#A99BD6', '#F2B5B0'], ['#5B7DB8', '#A9D8E0'], ['#3E8E8A', '#FFE08A']];
function NebulaJar({ v }: V) {
  const [a, b] = NEB_SETS[v];
  return (
    <svg viewBox="0 0 40 56" aria-hidden="true">
      <g {...thin} stroke-width="2.5">
        <rect x="6" y="12" width="28" height="40" rx="9" fill="#E6F7FA" />
        <path d="M9 34 q6 -10 12 -2 q6 8 12 -4 v14 q0 7 -8 7 h-8 q-8 0 -8 -7 z" fill={a} stroke-width="1.5" />
        <circle cx="16" cy="26" r="4" fill={b} stroke-width="1.5" />
        <path d={starPath(26, 22, 3)} fill="#FFF3B0" stroke-width="1" />
        <rect x="9" y="5" width="22" height="8" rx="3" fill="#B07A4A" />
      </g>
    </svg>
  );
}
const FROST_SETS = ['#A9D8E0', '#C9D7F2', '#E6F7FA'];
function FrostCrystal({ v }: V) {
  return (
    <svg viewBox="0 0 40 60" aria-hidden="true">
      <g {...thin} stroke-width="2.5">
        <path d="M20 4 l10 22 l-10 26 l-10 -26 z" fill={FROST_SETS[v]} />
        <path d="M8 30 l6 -8 l4 18 z M32 30 l-6 -8 l-4 18 z" fill="#FFFFFF" stroke-width="2" />
        <path d="M20 4 v48" stroke-width="1.2" opacity="0.5" />
        <path d="M6 56 h28 l-3 -6 h-22 z" fill="#5B7DB8" />
      </g>
    </svg>
  );
}
const EMBER_SETS = [{ shell: '#C8693F', glow: '#FFD34D' }, { shell: '#8A3B3B', glow: '#FF9C5A' }, { shell: '#E9A23B', glow: '#FFF3B0' }];
function EmberLantern({ v }: V) {
  const c = EMBER_SETS[v];
  return (
    <svg viewBox="0 0 40 60" aria-hidden="true">
      <circle class="moon-glow" cx="20" cy="32" r="18" fill={c.glow} fill-opacity="0.35" />
      <g {...thin} stroke-width="2.5">
        <path d="M14 10 q6 -8 12 0" fill="none" />
        <rect x="10" y="12" width="20" height="6" rx="2" fill={c.shell} />
        <path d="M11 18 h18 l2 26 h-22 z" fill={c.glow} />
        <path d="M20 38 q-5 -6 0 -14 q5 8 0 14 z" fill="#E86A3A" stroke-width="1.5" />
        <rect x="8" y="44" width="24" height="7" rx="2" fill={c.shell} />
      </g>
    </svg>
  );
}
const BELL_SETS = ['#F4C542', '#C9CED6', '#E8A0A0'];
function QuietBell({ v }: V) {
  return (
    <svg viewBox="0 0 40 60" aria-hidden="true">
      <g {...thin} stroke-width="2.5">
        <path d="M6 10 h28 M20 10 v6" fill="none" />
        <path d="M10 40 q0 -24 10 -24 q10 0 10 24 z" fill={BELL_SETS[v]} />
        <path d="M7 40 h26" stroke-width="3" />
        <circle cx="20" cy="45" r="3.5" fill="#B07A4A" />
        <path d="M32 22 q4 4 0 8 M35 18 q7 8 0 16" fill="none" stroke-width="1.6" opacity="0.6" />
        <path d="M10 56 h20 l-2 -6 h-16 z" fill="#B07A4A" />
      </g>
    </svg>
  );
}

const COUNTER_ITEMS: { id: AnyDecor; el: (p: V) => JSX.Element }[] = [
  { id: 'nebulaJar', el: NebulaJar },
  { id: 'frostCrystal', el: FrostCrystal },
  { id: 'emberLantern', el: EmberLantern },
  { id: 'quietBell', el: QuietBell },
  { id: 'globe', el: Globe },
  { id: 'cupTower', el: CupTower },
  { id: 'moonLamp', el: MoonLamp },
  { id: 'aquarium', el: Aquarium },
  { id: 'tipjar', el: TipJar },
  { id: 'cakestand', el: CakeStand },
  { id: 'robocat', el: RoboCat },
  { id: 'jukebox', el: Jukebox },
];

export function CounterDecor({ has, v = () => 0 }: { has: (id: AnyDecor) => boolean; v?: (id: AnyDecor) => number }) {
  return (
    <div class="counter-decor" aria-hidden="true">
      {COUNTER_ITEMS.filter((c) => has(c.id)).map((c) => <span key={c.id} class={`cdecor cd-${c.id}`}><c.el v={v(c.id)} /></span>)}
    </div>
  );
}

export function counterStyle(shop: ShopStyle): Record<string, string> {
  const c = COUNTER_COLORS[shop.counter] ?? COUNTER_COLORS[0];
  return { '--counter': c, '--counter-top': shade(c, 0.14) };
}

// ---------- Außenansicht ----------

const SIGN: Record<ShopStyle['sign'], { board: string; text: string; glow?: string }> = {
  wood: { board: '#B07A4A', text: '#FBF4E6' },
  chalk: { board: '#3F4A44', text: '#FFFFFF' },
  neon: { board: '#2E2F5B', text: '#FFD1E8', glow: '#FF6FB5' },
  stars: { board: '#2E2F5B', text: '#FFE08A', glow: '#F4C542' },
};

export interface OutsideProps {
  /** v1.33 Ausbaustufe des Teehauses (1–10). */
  house?: number;
  shop: ShopStyle;
  name: string;
  guests: SpeciesId[];
  buildings: Record<BuildingId, number>;
  teapot?: JSX.Element;
  calm?: boolean;
  /** Unkraut im Vorgarten (Minispiel bereit). */
  weeds?: boolean;
}

/** Der Laden von außen: Fassade, Markise, Schild, Vorplatz und ein paar Gäste. */
/** Stationsring hinter dem Teehaus (7), mit Bahn (8). */
function OutsideRing({ house, ob }: { house: number; ob: { x: number; y: number; w: number; h: number } }) {
  return (
    <g stroke={INK} stroke-linejoin="round">
      <ellipse cx="400" cy="250" rx={ob.w / 2 - 20} ry="150" fill="none" stroke="#9AA3B5" stroke-width="26" />
      <ellipse cx="400" cy="250" rx={ob.w / 2 - 20} ry="150" fill="none" stroke-width="3" opacity="0.5" />
      {house >= 8 && [[20, 130, 110], [670, 110, 120]].map(([x, top, w], i) => (
        <g key={i}>
          <rect x={x} y={top} width={w} height={400 - top} rx="18" fill={i ? '#7F8AA3' : '#8C96AD'} stroke-width="4" />
          {Array.from({ length: 12 }, (_, k) => <rect key={k} x={x + 16 + (k % 3) * ((w - 32) / 3)} y={top + 24 + Math.floor(k / 3) * 46} width="18" height="22" rx="5" fill={(k * 7 + i) % 4 ? '#FFF3B0' : '#5B6680'} stroke-width="2" />)}
        </g>
      ))}
      {house >= 10 && (
        <g>
          <path d="M370 140 V-120 q30 -50 60 0 V140 Z" fill="#8C96AD" stroke-width="4" />
          {[-80, -30, 20, 70].map((y) => <circle key={y} cx="400" cy={y} r="9" fill="#FFF3B0" stroke-width="2" />)}
          <path d="M400 -140 v-40" stroke-width="3" /><circle class="ov-beacon" cx="400" cy="-184" r="7" fill="#F2B5B0" stroke-width="2" />
        </g>
      )}
      {house >= 8 && (
        <g class="ov-train">
          {[0, 1, 2].map((i) => <rect key={i} x={ob.x + 40 + i * 46} y="88" width="42" height="24" rx="8" fill={['#F2B5B0', '#A9D8E0', '#FFE08A'][i]} stroke-width="3" />)}
        </g>
      )}
    </g>
  );
}

export function OutsideView({ shop, name, guests, buildings, teapot, weeds, house = 1 }: OutsideProps) {
  const facade = FACADE_COLORS[shop.facade] ?? FACADE_COLORS[0];
  const awning = AWNING_COLORS[shop.awning] ?? AWNING_COLORS[0];
  const sign = SIGN[shop.sign];
  const has = (d: string) => shop.outside.includes(d as never);
  const wall = WALL_COLORS[shop.wall] ?? WALL_COLORS[0];
  const drones = Math.min(3, buildings.drone);
  const shown = guests.slice(-4);
  // v1.34 Ab Stufe 2 zoomt auch die Außenansicht etwas heraus (weniger als drinnen).
  const ob = worldBox(house, 800, 480, 0.55);
  return (
    <svg class="outside-view" viewBox={`${ob.x} ${ob.y} ${ob.w} ${ob.h}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <clipPath id="ov-win"><circle cx="300" cy="262" r="62" /></clipPath>
        <clipPath id="ov-door"><path d="M470 360 v-90 q0 -34 40 -34 q40 0 40 34 v90 z" /></clipPath>
      </defs>
      {/* Weltraum */}
      <rect x={ob.x} y={ob.y} width={ob.w} height={ob.h} fill="#232650" />
      {house >= 2 && <g fill="#FFF8D6">{[[-60, 60], [-140, 180], [880, 40], [930, 200], [200, -40], [600, -70], [-200, -60], [1000, -30], [400, -150]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 2 : 3} />)}</g>}
      {house >= 7 && <OutsideRing house={house} ob={ob} />}
      <g fill="#FFF8D6">
        {[[40, 40], [120, 90], [210, 30], [660, 60], [740, 120], [590, 26], [90, 200], [720, 220], [380, 30], [480, 70]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 2 : 3} />)}
      </g>
      <circle cx="690" cy="110" r="40" fill="#A99BD6" stroke={INK} stroke-width="4" />
      <ellipse cx="690" cy="114" rx="66" ry="13" fill="none" stroke="#F2B5B0" stroke-width="5" transform="rotate(-14 690 114)" />
      {buildings.caravan > 0 && (
        <g class="ov-ship" {...thin}>
          <path d="M60 140 q6 -16 30 -16 h14 l12 12 l-12 12 h-14 q-24 0 -30 -8 z" fill="#A9D8E0" />
          <circle cx="92" cy="136" r="4" fill="#FFF8D6" />
        </g>
      )}
      {/* Stationsring als Boden */}
      <path d={`M${ob.x - 20} 400 Q400 340 ${ob.x + ob.w + 20} 400 V480 H${ob.x - 20} Z`} fill="#9AA3B5" stroke={INK} stroke-width="5" />
      <path d={`M${ob.x - 20} 430 Q400 375 ${ob.x + ob.w + 20} 430`} fill="none" stroke={INK} stroke-width="2" opacity="0.4" />
      {/* Gebäude */}
      <g {...ink}>
        {buildings.kettle > 0 && (<>
          <rect x="540" y="96" width="30" height="50" fill="#C8693F" />
          <path class="ov-steam" d="M555 88 q-10 -12 0 -24 q10 -12 0 -24" fill="none" stroke="#FFFFFF" stroke-width="5" opacity="0.8" />
        </>)}
        {/* v1.33 Ausbau: Glaskuppel (4), Obergeschoss (3), Seitenflügel (2) */}
        {house >= 4 && (<>
          <path d="M340 64 a60 60 0 0 1 120 0 z" fill="#A9D8E0" fill-opacity="0.55" />
          <path d="M400 6 v58 M358 36 q42 -26 84 0" fill="none" stroke-width="3" />
          <circle cx="424" cy="30" r="4" fill="#FFF8D6" stroke="none" />
        </>)}
        {house >= 3 && (<>
          <rect x="250" y="62" width="300" height="110" rx="20" fill={shade(facade, -0.12)} />
          {[320, 400, 480].map((x) => <circle key={x} cx={x} cy="98" r="15" fill="#FFF3B0" />)}
          <path d="M262 62 h276" stroke-width="5" />
        </>)}
        {house >= 2 && (<>
          <path d="M80 384 V252 q0 -20 20 -20 h74 V384 Z" fill={shade(facade, -0.08)} />
          <path d="M720 384 V252 q0 -20 -20 -20 h-74 V384 Z" fill={shade(facade, -0.08)} />
          <circle cx="126" cy="292" r="20" fill="#FFF3B0" /><circle cx="674" cy="292" r="20" fill="#FFF3B0" />
          <path d="M96 340 h60 M644 340 h60" stroke-width="3" />
        </>)}
        {house >= 5 && (<>
          <path d="M92 232 V196 q0 -14 14 -14 h56 q14 0 14 14 v36 Z" fill={shade(facade, -0.16)} />
          <path d="M708 232 V196 q0 -14 -14 -14 h-56 q-14 0 -14 14 v36 Z" fill={shade(facade, -0.16)} />
          <circle cx="134" cy="208" r="10" fill="#FFF3B0" /><circle cx="666" cy="208" r="10" fill="#FFF3B0" />
        </>)}
        {house >= 6 && (<>
          <path d={`M${Math.max(ob.x + 10, -130)} 384 V300 l40 -30 l40 30 V384 Z`} fill="#A9D8E0" />
          <rect x={Math.max(ob.x + 10, -130) + 26} y="330" width="28" height="54" rx="4" fill="#8A5A3C" />
          <path d={`M${Math.min(ob.x + ob.w - 90, 850)} 384 V296 h80 V384 Z`} fill="#FFE08A" />
          <path d={`M${Math.min(ob.x + ob.w - 90, 850) - 6} 296 h92 l-8 -20 h-76 z`} fill="#F2B5B0" />
          <circle cx={Math.min(ob.x + ob.w - 90, 850) + 40} cy="330" r="14" fill="#FFF3B0" />
        </>)}
        {house >= 4 && (<>
          <path d="M110 232 v-46" stroke-width="3" /><circle class="ov-beacon" cx="110" cy="182" r="6" fill="#F2B5B0" />
          <ellipse cx="676" cy="228" rx="42" ry="8" fill="#9AA3B5" />
          <path d="M650 214 q4 -14 22 -14 h10 l10 10 l-10 10 h-10 q-18 0 -22 -6 z" fill="#A99BD6" stroke-width="3" />
        </>)}
        {house >= 9 && (<>
          <circle cx={ob.x + 90} cy={ob.y + 90} r="44" fill="#E9E4D0" />
          <circle cx={ob.x + 74} cy={ob.y + 80} r="8" fill="#D2CBB0" stroke-width="2" />
          <path d={`M${ob.x + ob.w - 200} ${ob.y + 140} q8 -40 60 -40 h30 l30 24 l-30 24 h-30 q-52 0 -60 -8 z`} fill="#F2B5B0" />
          <path d={`M${ob.x + ob.w - 120} ${ob.y + 150} L700 228`} stroke-width="3" stroke-dasharray="8 8" />
        </>)}
        {house >= 10 && (<>
          <g transform="translate(400 -18) scale(0.55)">
            <circle r="40" fill="#FFD447" />
            <path d="M-36 -6 q-30 -4 -32 22 q14 -4 32 -2" fill="#FFD447" />
            <path d="M36 -2 q22 0 26 -20" fill="none" stroke-width="8" />
            <circle cx="-13" cy="0" r="4" fill={INK} /><circle cx="13" cy="0" r="4" fill={INK} />
          </g>
          {[[ob.x + 160, ob.y + 70, '#F2B5B0'], [ob.x + ob.w - 160, ob.y + 60, '#A9D8E0'], [200, ob.y + 40, '#FFE08A']].map(([x, y, c], i) => (
            <g key={i} class="hw-firework" style={{ animationDelay: `${i * 0.8}s` }} stroke={c as string} stroke-width="4" stroke-linecap="round">
              {Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2; return <path key={k} d={`M${(x as number) + Math.cos(a) * 8} ${(y as number) + Math.sin(a) * 8} L${(x as number) + Math.cos(a) * 26} ${(y as number) + Math.sin(a) * 26}`} />; })}
            </g>
          ))}
        </>)}
        <path d="M170 380 V170 Q400 120 630 170 V380 Z" fill={facade} />
        <path d="M170 170 Q400 120 630 170" fill="none" stroke-width="5" />
        {/* Schild */}
        <rect x="260" y="128" width="280" height="54" rx="12" fill={sign.board} />
        {shop.sign === 'wood' && <path d="M270 146 h260 M270 164 h260" fill="none" stroke="#8A5A3C" stroke-width="2" />}
        <text x="400" y="164" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size={Math.min(30, 440 / Math.max(1, name.length))} fill={sign.text}
          stroke={sign.glow ?? 'none'} stroke-width={sign.glow ? 1.2 : 0}>{name}</text>
        {shop.sign === 'stars' && (<><path d={starPath(276, 140, 8)} fill="#FFE08A" stroke-width="2" /><path d={starPath(524, 170, 7)} fill="#FFE08A" stroke-width="2" /></>)}
        {/* Markise */}
        <path d="M190 210 H610 L630 250 H170 Z" fill={awning} />
        {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${218 + i * 70} 210 h35 l5 40 h-45 z`} fill="#FBF4E6" stroke="none" opacity="0.85" />)}
        <path d="M190 210 H610 L630 250 H170 Z" fill="none" />
        <path d={Array.from({ length: 12 }, (_, i) => `M${170 + i * 38.3} 250 q19 18 38.3 0`).join(' ')} fill={awning} />
        {/* Rundes Fenster mit Blick ins Innere */}
        <circle cx="300" cy="262" r="62" fill={wall} />
        <g clip-path="url(#ov-win)">
          <rect x="230" y="296" width="140" height="40" fill={COUNTER_COLORS[shop.counter] ?? COUNTER_COLORS[0]} stroke="none" />
          {teapot && <g transform="translate(262 236) scale(0.4)">{teapot}</g>}
          {effectiveLight(shop.light) === 'night' && <rect x="230" y="190" width="140" height="150" fill="#2E2F5B" opacity="0.3" stroke="none" />}
          {effectiveLight(shop.light) === 'dusk' && <rect x="230" y="190" width="140" height="150" fill="#F4A15D" opacity="0.25" stroke="none" />}
        </g>
        <circle cx="300" cy="262" r="62" fill="none" stroke-width="5" />
        <circle cx="300" cy="262" r="70" fill="none" stroke="#C8693F" stroke-width="8" />
        <circle cx="300" cy="262" r="74" fill="none" stroke-width="3" />
        {/* Tür */}
        <path d="M470 360 v-90 q0 -34 40 -34 q40 0 40 34 v90 z" fill="#8A5A3C" />
        <path d="M486 290 q0 -30 24 -30 q24 0 24 30 z" fill="#FFF3B0" />
        <circle cx="538" cy="318" r="4" fill="#E9A23B" />
        <rect x="160" y="370" width="480" height="14" rx="4" fill="#C9CED6" />
      </g>
      {/* Vorplatz */}
      {has('banner') && (
        <g {...thin}>
          <path d="M175 186 Q400 214 625 186" fill="none" stroke-width="2" />
          {Array.from({ length: 12 }, (_, i) => {
            const x = 195 + i * 37;
            const y = 186 + Math.sin(((x - 175) / 450) * Math.PI) * 13;
            return <path key={i} d={`M${x - 9} ${y} h18 l-9 15 z`} fill={['#F2B5B0', '#A9D8E0', '#FFE08A', '#9CC08B'][i % 4]} stroke-width="2" />;
          })}
        </g>
      )}
      {has('lanterns') && (
        <g {...thin}>
          {[200, 600].map((x) => (
            <g key={x}>
              <path d={`M${x} 250 v26`} fill="none" stroke-width="2" />
              <ellipse cx={x} cy={290} rx="16" ry="13" fill="#E9A23B" />
              <path d={`M${x} 277 q-9 13 0 26 M${x} 277 q9 13 0 26`} fill="none" stroke="#FFFFFF" stroke-width="1.5" />
              <ellipse class="ov-glow" cx={x} cy={290} rx="22" ry="18" fill="#FFF3B0" opacity="0.35" stroke="none" />
            </g>
          ))}
        </g>
      )}
      {has('plants') && (
        <g {...thin}>
          {[440, 580].map((x) => (
            <g key={x}>
              <path d={`M${x - 18} 352 h36 l-5 26 h-26 z`} fill="#C8693F" />
              <circle cx={x - 8} cy={344} r="11" fill="#9CC08B" /><circle cx={x + 8} cy={342} r="11" fill="#9CC08B" /><circle cx={x} cy={332} r="10" fill="#B5CF8E" />
              <circle cx={x + 4} cy={330} r="4" fill="#F2B5B0" />
            </g>
          ))}
        </g>
      )}
      {has('bench') && (
        <g {...thin}>
          <rect x="80" y="370" width="90" height="10" rx="3" fill="#B07A4A" />
          <rect x="80" y="350" width="90" height="10" rx="3" fill="#B07A4A" />
          <path d="M88 380 v18 M162 380 v18 M88 360 v10 M162 360 v10" fill="none" stroke-width="4" />
        </g>
      )}
      {has('telescope') && (
        <g {...thin}>
          <path d="M700 400 l14 -40 l14 40 M714 360 v40" fill="none" stroke-width="4" />
          <rect x="680" y="320" width="64" height="18" rx="7" fill="#5B7DB8" transform="rotate(-28 712 329)" />
          <circle cx="744" cy="312" r="5" fill="#FFE08A" />
        </g>
      )}
      {has('robot') && (
        <g transform="translate(560 362) scale(0.9)">
          <RoboCatG />
        </g>
      )}
      {has('fountain') && (
        <g {...thin}>
          <ellipse cx="80" cy="420" rx="46" ry="12" fill="#A9D8E0" />
          <path d="M56 420 v-12 h48 v12" fill="#C9CED6" />
          <path d="M80 408 v-36" fill="none" stroke="#A9D8E0" stroke-width="6" />
          <path class="ov-spray" d="M80 372 q-20 -10 -26 14 M80 372 q20 -10 26 14" fill="none" stroke="#E6F7FA" stroke-width="4" />
          <path d={starPath(80, 366, 7)} fill="#E6F7FA" stroke-width="2" />
        </g>
      )}
      {drones > 0 && Array.from({ length: drones }, (_, i) => (
        <g key={i} transform={`translate(${150 + i * 230} ${80 + (i % 2) * 30})`}><g class={`ov-drone od${i}`} {...thin}>
          <path d="M-18 -10 h14 M4 -10 h14 M-11 -10 v6 M11 -10 v6" fill="none" />
          <rect x="-14" y="-5" width="28" height="18" rx="7" fill="#C9CED6" />
          <rect x="-8" y="0" width="16" height="7" rx="3" fill="#5BE1E6" stroke-width="2" />
          <path d="M-6 13 v4 M6 13 v4" fill="none" stroke-width="2" />
        </g></g>
      ))}
      {/* Gäste vor dem Laden */}
      {shown.map((sp, i) => {
        const G = GUESTS[sp];
        const x = [250, 380, 620, 120][i];
        return <G key={sp} x={x - 45} y={300} width="90" height="104" class={`ov-guest og${i}`} />;
      })}
      {weeds && (
        <g {...thin} stroke-width="2.5">
          {[[110, 418], [205, 404], [440, 392], [600, 402], [700, 420], [330, 440]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path d="M0 0 q-10 -12 -16 -22 q10 4 16 22 M0 0 q4 -16 0 -28 q8 10 0 28 M0 0 q10 -10 18 -16 q-4 10 -18 16" fill={i % 2 ? '#7FA66A' : '#8DB86F'} />
              {i % 3 === 0 && <circle cx="0" cy="-30" r="5" fill="#A99BD6" stroke-width="2" />}
            </g>
          ))}
        </g>
      )}
      {has('snow') && (
        <g class="ov-snow" fill="#FFF8D6">
          {Array.from({ length: 24 }, (_, i) => <path key={i} class={`flake f${i % 4}`} d={starPath((i * 97) % 800, (i * 61) % 380, 4 + (i % 3))} />)}
        </g>
      )}
      <FestOutside />
    </svg>
  );
}

function RoboCatG() {
  return (
    <g {...thin}>
      <path d="M48 38 q12 -4 8 -20" fill="none" stroke-width="3" />
      <rect x="12" y="24" width="38" height="20" rx="8" fill="#C9CED6" />
      <path d="M8 26 v-14 l6 6 h14 l6 -6 v14 q0 10 -13 10 q-13 0 -13 -10 z" fill="#C9CED6" />
      <circle cx="16" cy="24" r="2.5" fill="#5BE1E6" /><circle cx="26" cy="24" r="2.5" fill="#5BE1E6" />
    </g>
  );
}

/** Kleines Farbfeld für die Auswahl im Gestaltungsfenster. */
export function Swatch({ color }: { color: string }) {
  return <span class="swatch" style={{ background: color }} />;
}

// ---------- v1.11 „Ganz meins“: Vorhänge und Tresendecke ----------

const CURTAIN_LOOK: Record<Exclude<CurtainStyle, 'none' | 'beads'>, { fill: string; fold: string; tie: string; opacity?: number }> = {
  lace: { fill: '#FFFDF6', fold: '#E8DCC8', tie: '#F2B5B0', opacity: 0.88 },
  linen: { fill: '#E9D8B4', fold: '#CDB98F', tie: '#9CC08B' },
  velvet: { fill: '#8E3B4A', fold: '#6E2A38', tie: '#E9A23B' },
  stars: { fill: '#2E2F5B', fold: '#22234A', tie: '#FFE08A' },
};

/** Gebundene Vorhänge links und rechts vom Rundfenster (Fenster: Mitte 400/150, Rahmen r 126). */
export function Curtains({ kind }: { kind: CurtainStyle }) {
  if (kind === 'none') return null;
  if (kind === 'beads') {
    const strings = [262, 278, 294, 506, 522, 538];
    const colors = ['#F2B5B0', '#A9D8E0', '#FFE08A', '#A99BD6', '#9CC08B'];
    return (
      <g class="curtains beads" {...thin}>
        <path d="M244 12 H556" fill="none" stroke-width="5" />
        {strings.map((x, si) => {
          const len = 180 + ((si * 37) % 60);
          return (
            <g key={x}>
              <path d={`M${x} 12 V${len}`} fill="none" stroke-width="1.5" />
              {Array.from({ length: Math.floor(len / 18) }, (_, i) => <circle key={i} cx={x} cy={24 + i * 18} r="5" fill={colors[(i + si) % colors.length]} stroke-width="1.8" />)}
            </g>
          );
        })}
      </g>
    );
  }
  const look = CURTAIN_LOOK[kind];
  const left = 'M252 14 H336 Q326 110 304 192 Q324 236 318 296 H250 Q256 240 280 192 Q256 110 252 14 Z';
  return (
    <g class={`curtains ${kind}`}>
      <path d="M240 12 H560" fill="none" stroke={INK} stroke-width="6" stroke-linecap="round" />
      <circle cx="240" cy="12" r="7" fill={look.tie} stroke={INK} stroke-width="2.5" />
      <circle cx="560" cy="12" r="7" fill={look.tie} stroke={INK} stroke-width="2.5" />
      {[false, true].map((mirror) => (
        <g key={String(mirror)} transform={mirror ? 'translate(800 0) scale(-1 1)' : undefined}>
          <path d={left} fill={look.fill} fill-opacity={look.opacity ?? 1} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
          <path d="M276 18 Q284 110 292 190 M300 18 Q300 110 298 190 M286 200 Q282 250 278 292 M302 200 Q306 250 304 292" fill="none" stroke={look.fold} stroke-width="3" stroke-linecap="round" />
          {kind === 'lace' && <path d="M250 296 q4 8 8 0 q4 8 8 0 q4 8 8 0 q4 8 8 0 q4 8 8 0 q4 8 8 0 q4 8 8 0 q4 8 8 0 q4 8 8 0" fill="none" stroke={INK} stroke-width="2" />}
          {kind === 'lace' && [[270, 60], [300, 90], [282, 140], [292, 240], [272, 270]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="none" stroke={look.fold} stroke-width="2" />)}
          {kind === 'stars' && [[272, 50], [306, 84], [284, 130], [296, 236], [270, 276], [312, 40]].map(([x, y]) => <path key={`${x}${y}`} d={starPath(x, y, 5)} fill="#FFE08A" stroke="none" />)}
          {kind === 'velvet' && <path d="M250 290 h68" fill="none" stroke="#E9A23B" stroke-width="4" stroke-dasharray="2 6" stroke-linecap="round" />}
          <path d="M276 186 q16 -6 34 4 l-3 10 q-14 -8 -30 -4 z" fill={look.tie} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
        </g>
      ))}
    </g>
  );
}

const RUNNER_H = 30;

function runnerTile(kind: Exclude<RunnerStyle, 'none'>, color: string) {
  if (kind === 'lace') {
    return { w: 16, body: (<>
      <rect x="-1" y="0" width="18" height="12" fill="#FFFDF6" />
      <path d="M-1 12 H17" stroke="#FFFDF6" stroke-width="2" />
      <path d="M0 12 a8 8 0 0 0 16 0 z" fill="#FFFDF6" stroke={INK} stroke-width="2" />
      <path d="M0 12 H16" stroke="#FFFDF6" stroke-width="3" />
      <circle cx="8" cy="6" r="2" fill="#E8DCC8" /><circle cx="8" cy="15" r="1.6" fill="#E8DCC8" />
    </>) };
  }
  if (kind === 'checks') {
    return { w: 20, body: (<>
      <rect x="0" y="0" width="20" height="18" fill="#FFFDF6" />
      <rect x="0" y="0" width="10" height="18" fill="#D9534F" opacity="0.45" />
      <rect x="0" y="0" width="20" height="6" fill="#D9534F" opacity="0.45" /><rect x="0" y="12" width="20" height="6" fill="#D9534F" opacity="0.45" />
      <path d="M0 18 L10 26 L20 18 Z" fill="#FFFDF6" stroke={INK} stroke-width="2" stroke-linejoin="round" />
      <path d="M0 18 H20" stroke="#FFFDF6" stroke-width="2" />
    </>) };
  }
  return { w: 28, body: (<>
    <rect x="-1" y="0" width="30" height="8" fill={color} />
    <path d="M0 8 a14 14 0 0 0 28 0 z" fill={color} stroke={INK} stroke-width="2.5" />
    <path d="M1 8 H27" stroke={color} stroke-width="3" />
    <circle cx="14" cy="13" r="2.4" fill="#FFF8D6" />
  </>) };
}

/** Decke über der Tresenkante als wiederholtes Muster; `width` darf auch "100%" sein. */
export function RunnerArt({ kind, color, y = 0, width = 800, id = 'runner' }: { kind: RunnerStyle; color: string; y?: number; width?: number | string; id?: string }) {
  if (kind === 'none') return null;
  const tile = runnerTile(kind, color);
  return (
    <g class="runner">
      <defs>
        <pattern id={`${id}-${kind}`} patternUnits="userSpaceOnUse" width={tile.w} height={RUNNER_H} x="0" y={y}>{tile.body}</pattern>
      </defs>
      <rect x="0" y={y} width={width} height={RUNNER_H} fill={`url(#${id}-${kind})`} />
      <path d={`M0 ${y + 1} H${typeof width === 'number' ? width : 4000}`} stroke={INK} stroke-width="3" />
    </g>
  );
}

/** Tresendecke in der Ladenszene: eigene Zeichenfläche in Pixeln, damit das Muster nicht verzerrt. */
export function CounterRunner({ shop }: { shop: ShopStyle }) {
  const kind = shop.runner ?? 'none';
  if (kind === 'none') return null;
  return (
    <svg class="counter-runner" width="100%" height={RUNNER_H} aria-hidden="true">
      <RunnerArt kind={kind} color={AWNING_COLORS[shop.awning] ?? AWNING_COLORS[0]} width="100%" id="scene-runner" />
    </svg>
  );
}
