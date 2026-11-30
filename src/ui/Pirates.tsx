// Ernster Modus „Piratenabwehr“: Die Piratinnen der Schwarzen Kanne greifen das Teehaus an.
// Kleines Tower-Defense: Abwehranlagen auf Bauplätze stellen, Wellen von Schiffen aufhalten.
// Bewusst anders als der Rest: dunkle Farben, Alarmlicht, ernste Musik. Verlieren kostet im Laden nichts.
// v1.1: Kampagne mit fünf Einsätzen gegen Käpt'n Bitterblatt, Ausbaupfade, Patrouille und Endlosmodus.
import { useEffect, useRef, useState } from 'preact/hooks';
import { PIRATE_MISSIONS, PIRATE_WAVES, PirateMode, finishPirates, pirateCampaignDone, piratesAvailable, piratesCooldownLeft } from '../game/engine';
import { game, notify } from '../store';
import { buzz, play, setMood, setMoodLevel, unlockAudio } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { clock } from './Minigames';
import { closeModal } from './uistate';
import { Bitterblatt } from './characters';

const INK = '#1A1424';
const LW = 600, LH = 360;
const SHIELDS = 10;
const COZY_SHIELDS = 15;
const START_LEAVES = 120;
const BREAK = 8;

type TowerKind = 'cannon' | 'steam' | 'mortar';
type EnemyKind = 'pod' | 'sloop' | 'frigate' | 'hook' | 'ghost' | 'boss';
type MissionId = 'alarm' | 'fog' | 'hooks' | 'ghost' | 'flagship';
type Mod = 'fog' | 'hooks' | 'ghost' | null;

interface Stats { range: number; rate: number; dmg: number; slow?: number; splash?: number }
/** Stufe 1 und 2; Stufe 3 ist ein Ausbaupfad (zwei Wahlmöglichkeiten). */
const TOWERS: Record<TowerKind, { cost: number; up: [number, number]; lv: [Stats, Stats]; branch: [Stats, Stats] }> = {
  cannon: {
    cost: 50, up: [60, 110],
    lv: [{ range: 95, rate: 0.6, dmg: 10 }, { range: 105, rate: 0.5, dmg: 18 }],
    branch: [{ range: 110, rate: 0.5, dmg: 24, splash: 30 }, { range: 150, rate: 0.55, dmg: 42 }],
  },
  steam: {
    cost: 60, up: [70, 120],
    lv: [{ range: 70, rate: 0.25, dmg: 2.5, slow: 0.45 }, { range: 75, rate: 0.25, dmg: 4, slow: 0.55 }],
    branch: [{ range: 86, rate: 0.25, dmg: 4.5, slow: 0.75 }, { range: 78, rate: 0.25, dmg: 11, slow: 0.5 }],
  },
  mortar: {
    cost: 80, up: [90, 150],
    lv: [{ range: 140, rate: 2, dmg: 22, splash: 45 }, { range: 150, rate: 1.8, dmg: 36, splash: 45 }],
    branch: [{ range: 160, rate: 1.7, dmg: 52, splash: 72 }, { range: 155, rate: 0.95, dmg: 40, splash: 45 }],
  },
};
const ENEMIES: Record<EnemyKind, { speed: number; hp: number; reward: number; dmg: number; size: number }> = {
  pod: { speed: 75, hp: 22, reward: 6, dmg: 1, size: 0.9 },
  sloop: { speed: 48, hp: 60, reward: 10, dmg: 1, size: 0.95 },
  frigate: { speed: 30, hp: 200, reward: 22, dmg: 2, size: 1.2 },
  hook: { speed: 52, hp: 75, reward: 12, dmg: 1, size: 1 },
  ghost: { speed: 58, hp: 34, reward: 10, dmg: 1, size: 0.9 },
  boss: { speed: 22, hp: 1000, reward: 100, dmg: 5, size: 1.7 },
};
type Wave = [EnemyKind, number, number][];
/** Wellen: [Art, Anzahl, Abstand in Sekunden]. */
const RAID: Wave[] = [
  [['pod', 8, 1.0]],
  [['sloop', 6, 1.4], ['pod', 6, 0.8]],
  [['pod', 8, 0.6], ['sloop', 10, 1.1]],
  [['frigate', 3, 3], ['pod', 10, 0.6], ['sloop', 6, 1]],
  [['sloop', 12, 0.9], ['frigate', 6, 2.2]],
  [['pod', 12, 0.5], ['frigate', 4, 2.5], ['boss', 1, 1]],
];
/** Kampagne: jede Mission bringt eine neue Gefahr und etwas mehr Startblätter. */
const MISSIONS: { id: MissionId; mod: Mod; leaves: number; waves: Wave[] }[] = [
  { id: 'alarm', mod: null, leaves: START_LEAVES, waves: RAID.slice(0, 4) },
  {
    id: 'fog', mod: 'fog', leaves: 140, waves: [
      [['pod', 8, 0.9]],
      [['sloop', 6, 1.3], ['pod', 8, 0.7]],
      [['frigate', 2, 3.2], ['sloop', 5, 1.2]],
      [['pod', 12, 0.55], ['sloop', 8, 1]],
      [['frigate', 5, 2.2], ['sloop', 8, 0.9]],
    ],
  },
  {
    id: 'hooks', mod: 'hooks', leaves: 160, waves: [
      [['pod', 8, 0.9], ['hook', 2, 2.5]],
      [['sloop', 7, 1.2], ['hook', 3, 2]],
      [['hook', 5, 1.5], ['pod', 8, 0.6]],
      [['frigate', 3, 2.6], ['hook', 5, 1.4]],
      [['sloop', 10, 0.9], ['hook', 6, 1.2], ['frigate', 3, 2.6]],
    ],
  },
  {
    id: 'ghost', mod: 'ghost', leaves: 180, waves: [
      [['pod', 8, 0.9], ['ghost', 2, 2]],
      [['sloop', 6, 1.2], ['ghost', 4, 1.4]],
      [['ghost', 7, 1], ['pod', 8, 0.7]],
      [['frigate', 3, 2.6], ['ghost', 6, 1]],
      [['sloop', 10, 0.9], ['ghost', 8, 0.8]],
      [['frigate', 5, 2.2], ['ghost', 9, 0.7], ['hook', 3, 1.8]],
    ],
  },
  {
    id: 'flagship', mod: null, leaves: 200, waves: [
      [['pod', 10, 0.7], ['hook', 2, 2]],
      [['sloop', 8, 1.1], ['ghost', 4, 1.2]],
      [['frigate', 3, 2.4], ['hook', 4, 1.4]],
      [['ghost', 7, 0.9], ['sloop', 8, 0.9]],
      [['frigate', 5, 2.2], ['hook', 4, 1.2], ['pod', 10, 0.6]],
      [['pod', 10, 0.6], ['frigate', 3, 2.5], ['boss', 1, 1]],
    ],
  },
];

/** Endlosmodus: jede Welle etwas größer, alle zehn Wellen kommt das Flaggschiff. */
function endlessWave(n: number): Wave {
  const w: Wave = [['pod', 6 + 2 * n, Math.max(0.3, 0.8 - n * 0.02)], ['sloop', n, 1]];
  if (n >= 3) w.push(['frigate', Math.floor(n / 3), 2.2]);
  if (n >= 4) w.push(['hook', Math.floor(n / 2), 1.2]);
  if (n >= 6) w.push(['ghost', Math.floor(n / 2), 0.9]);
  if (n % 10 === 0) w.push(['boss', 1, 1]);
  return w;
}

// Flugbahn (Querformat): von rechts oben aus dem All bis zum Teehaus unten links.
const PATH: [number, number][] = [[640, 60], [470, 60], [470, 200], [300, 200], [300, 80], [150, 80], [150, 290], [52, 290]];
const PADS: [number, number][] = [[540, 130], [400, 130], [385, 265], [225, 140], [225, 250], [80, 195], [225, 28], [545, 250]];
const HOUSE: [number, number] = [44, 290];

interface Tower { pad: number; kind: TowerKind; lvl: number; branch: 0 | 1 | -1; cd: number; aim: number; stun: number; fired: number }
interface Enemy { id: number; kind: EnemyKind; hp: number; max: number; d: number; slow: number; hit: number; reveal: number; hooked: boolean; split: boolean }
interface Shot { id: number; x: number; y: number; tx: number; ty: number; t: number; dur: number; kind: 'cannon' | 'mortar'; target?: number; dmg: number; splash: number }
interface Boom { id: number; x: number; y: number; t: number; r: number; big: boolean }
interface Float { id: number; x: number; y: number; t: number; text: string }
interface Chain { id: number; x: number; y: number; tx: number; ty: number; t: number }

const SEGS = PATH.slice(1).map((p, i) => {
  const a = PATH[i];
  return { a, b: p, len: Math.hypot(p[0] - a[0], p[1] - a[1]) };
});
const PATH_LEN = SEGS.reduce((s, x) => s + x.len, 0);

function posAt(d: number): [number, number] {
  let rest = d;
  for (const s of SEGS) {
    if (rest <= s.len) { const t = rest / s.len; return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]; }
    rest -= s.len;
  }
  return PATH[PATH.length - 1];
}

function stats(t: Pick<Tower, 'kind' | 'lvl' | 'branch'>): Stats {
  const d = TOWERS[t.kind];
  return t.lvl >= 3 && t.branch !== -1 ? d.branch[t.branch] : d.lv[t.lvl >= 2 ? 1 : 0];
}

const BRANCH_COLORS: Record<TowerKind, [string, string]> = {
  cannon: ['#E9A23B', '#9ED8F0'],
  steam: ['#BFE7FF', '#FF8A5C'],
  mortar: ['#FFD447', '#F2B5B0'],
};

// ---------- Grafik ----------

/** Piratenschiff: dunkler Rumpf, rote Segel, Flagge mit schwarzer Teekanne, Triebwerksflamme. */
function ShipArt({ kind, hit }: { kind: EnemyKind; hit: boolean }) {
  const hull = hit ? '#FFFFFF' : kind === 'boss' ? '#241826' : kind === 'ghost' ? '#3A4A6A' : '#3A2C40';
  const sail = kind === 'boss' ? '#A3202E' : kind === 'ghost' ? '#7FA3C8' : '#C7413E';
  if (kind === 'pod') {
    return (
      <g stroke={INK} stroke-width="3" stroke-linejoin="round">
        <path d="M14 0 q12 -5 18 0 q-6 5 -18 0 z" fill="#FFB86B" class="td-flame" />
        <ellipse cx="0" cy="0" rx="17" ry="12" fill={hull} />
        <path d="M-17 0 h34" stroke="#C7413E" stroke-width="2.5" />
        <circle cx="-4" cy="-3" r="5.5" fill="#FF8A7A" />
        <circle cx="-5.5" cy="-4.5" r="1.8" fill="#FFF6EE" stroke="none" />
        <path d="M-8 12 l-4 6 M8 12 l4 6" stroke-width="2.5" />
      </g>
    );
  }
  return (
    <g stroke={INK} stroke-width="3" stroke-linejoin="round">
      <g class="td-flame"><path d="M24 12 q16 -6 22 0 q-6 6 -22 0 z" fill="#FFB86B" /><path d="M24 12 q9 -3 12 0 q-3 3 -12 0 z" fill="#FFF3C4" /></g>
      <path d="M-34 4 h58 l-12 16 h-36 z" fill={hull} />
      <path d="M-30 10 h50" stroke="#E9A23B" stroke-width="2" />
      {[-22, -11, 0, 11].slice(0, kind === 'sloop' || kind === 'ghost' ? 2 : 4).map((x) => <circle key={x} cx={x} cy="14" r="2.4" fill="#FFE08A" stroke="none" />)}
      <path d="M-4 4 v-36" />
      <path d="M-4 -32 q-22 13 -2 32 h-24 q6 -19 26 -32 z" fill={sail} />
      <path d="M-4 -32 l18 6 l-18 6" fill="#120E18" stroke-width="2" />
      <path d="M4 -26 q0 -3 3 -3 q3 0 3 3 v1.5 h-6 z" fill="#E8E2D6" stroke="none" />
      {kind === 'hook' && (<>
        <path d="M20 4 l14 -14" stroke-width="3.5" />
        <path d="M34 -10 q8 -2 6 6 M34 -10 q-2 -8 6 -6" fill="none" stroke="#C9C3E6" stroke-width="3" />
      </>)}
      {(kind === 'frigate' || kind === 'boss') && <path d="M-34 4 h58" stroke="#8A8AA0" stroke-width="4" />}
      {kind === 'boss' && (<>
        <path d="M8 4 v-28" /><path d="M8 -24 q18 11 0 28 h18 q-4 -16 -18 -28 z" fill={sail} />
        <path d="M-36 20 h52" stroke="#E9A23B" stroke-width="2.5" />
        <path d="M-12 -40 l4 -8 l4 8 l4 -8 l4 8 z" fill="#FFD447" stroke-width="2" />
      </>)}
    </g>
  );
}

function TowerArt({ kind, lvl, branch, aim, stun }: { kind: TowerKind; lvl: number; branch: number; aim: number; stun?: boolean }) {
  const s = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  const accent = lvl >= 3 && branch >= 0 ? BRANCH_COLORS[kind][branch] : '#E9A23B';
  const base = (
    <g {...s}>
      <path d="M-20 12 h40 l-5 10 h-30 z" fill="#4A4766" />
      <path d="M-14 17 h28" stroke={accent} stroke-width="2" />
    </g>
  );
  const pips = Array.from({ length: lvl }, (_, i) => <path key={i} d={`M${-9 + i * 9} 30 l3 -6 l3 6 z`} fill={accent} stroke={INK} stroke-width="1.5" />);
  let body;
  if (kind === 'cannon') {
    const long = lvl >= 3 && branch === 1;
    const twin = lvl >= 3 && branch === 0;
    body = (
      <g transform={`rotate(${aim})`} {...s}>
        {twin
          ? <><path d="M6 -8 h22 v6 h-22 z" fill="#2E3150" /><path d="M6 2 h22 v6 h-22 z" fill="#2E3150" /></>
          : <path d={`M8 -4 h${long ? 34 : 24} v8 h-${long ? 34 : 24} z`} fill="#2E3150" />}
        <path d="M-15 9 q-2 -24 15 -24 q17 0 15 24 z" fill="#5B7DB8" />
        <ellipse cx="0" cy="-15" rx="8" ry="3" fill={accent} />
        <circle cx="-5" cy="0" r="2" fill="#FFF6EE" stroke="none" />
      </g>
    );
  } else if (kind === 'steam') {
    body = (
      <g {...s}>
        <path d="M-15 12 q-5 -22 15 -24 q20 2 15 24 z" fill={lvl >= 3 && branch === 1 ? '#E0855A' : '#8EC27E'} />
        <path d="M13 -2 q11 -4 13 -15" fill="none" />
        <path d="M-7 -13 h14 v-5 h-14 z" fill={accent} />
        <circle cx="-5" cy="2" r="2" fill={INK} stroke="none" /><circle cx="5" cy="2" r="2" fill={INK} stroke="none" />
        <path d="M-3 7 q3 2 6 0" fill="none" stroke-width="2" />
      </g>
    );
  } else {
    body = (
      <g {...s}>
        <path d="M-17 12 q0 -19 17 -19 q17 0 17 19 z" fill="#F2B5B0" />
        <g transform={`rotate(${Math.max(-60, Math.min(60, aim / 3)) - 30})`}>
          <path d={lvl >= 3 && branch === 0 ? 'M-7 -6 v-20 h14 v20 z' : 'M-5 -6 v-19 h10 v19 z'} fill="#2E3150" />
        </g>
        <rect x="-4.5" y="-2" width="9" height="9" rx="1.5" fill="#FFFFFF" stroke-width="2" />
      </g>
    );
  }
  return (
    <g opacity={stun ? 0.55 : 1}>
      {base}
      {body}
      {pips}
      {stun && <g stroke="#C9C3E6" stroke-width="2.5" fill="none"><path d="M-14 -24 l6 4 l-4 4 l6 4" /><path d="M10 -26 l4 5 l-5 3 l5 4" /></g>}
    </g>
  );
}

/** Hintergrund: Nebel, Planet, Asteroiden, Raumstraße mit Fließpfeilen, Wurmloch der Piraten. */
function Backdrop({ fog }: { fog: boolean }) {
  const pathD = PATH.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  return (
    <g>
      <rect x="-20" y="-20" width={LW + 40} height={LH + 40} fill="url(#td-sky)" />
      <ellipse cx="420" cy="300" rx="240" ry="120" fill="url(#td-neb-a)" />
      <ellipse cx="160" cy="70" rx="200" ry="110" fill="url(#td-neb-b)" />
      <ellipse cx="560" cy="40" rx="150" ry="90" fill="url(#td-neb-c)" />
      {Array.from({ length: 70 }, (_, i) => {
        const x = (i * 137.5) % LW, y = (i * 71.3 + (i % 7) * 13) % LH;
        const tw = i % 4 === 0;
        return <circle key={i} cx={x} cy={y} r={i % 9 === 0 ? 1.9 : i % 3 ? 0.9 : 1.3} fill="#E6E1FF" class={tw ? 'td-twinkle' : undefined} style={tw ? { animationDelay: `${(i % 11) * 0.37}s` } : undefined} opacity={i % 3 ? 0.55 : 0.85} />;
      })}
      {/* Ringplanet unten rechts */}
      <g transform="translate(560 345)">
        <circle r="58" fill="#3D2A5C" stroke={INK} stroke-width="3" />
        <path d="M-50 -24 q50 -14 100 4" fill="none" stroke="#5A3E80" stroke-width="7" stroke-linecap="round" />
        <path d="M-56 2 q56 -12 112 6" fill="none" stroke="#4A3470" stroke-width="5" stroke-linecap="round" />
        <ellipse rx="92" ry="16" fill="none" stroke="#C9A6E8" stroke-width="3" opacity="0.7" transform="rotate(-12)" />
      </g>
      {/* Kleiner Mond oben links */}
      <g transform="translate(40 34)">
        <circle r="16" fill="#8C88B0" stroke={INK} stroke-width="2.5" />
        <circle cx="-5" cy="-3" r="4" fill="#77739B" /><circle cx="6" cy="5" r="2.5" fill="#77739B" />
      </g>
      {/* Asteroiden */}
      {[[355, 330, 1], [110, 340, 0.8], [600, 175, 0.7], [365, 20, 0.6]].map(([x, y, k], i) => (
        <path key={i} transform={`translate(${x} ${y}) scale(${k})`} d="M-14 -4 l6 -10 l12 2 l10 8 l-4 12 l-14 4 l-10 -6 z" fill="#4E4A68" stroke={INK} stroke-width="3" stroke-linejoin="round" />
      ))}
      {/* Raumstraße */}
      <path d={pathD} fill="none" stroke="#E85D4A" stroke-opacity="0.12" stroke-width="64" stroke-linecap="round" stroke-linejoin="round" />
      <path d={pathD} fill="none" stroke="#5A5488" stroke-width="50" stroke-linecap="round" stroke-linejoin="round" />
      <path d={pathD} fill="none" stroke="#211E3A" stroke-width="42" stroke-linecap="round" stroke-linejoin="round" />
      <path d={pathD} fill="none" stroke="#FF8A7A" stroke-opacity="0.55" stroke-width="5" stroke-dasharray="3 22" stroke-linecap="round" stroke-linejoin="round" class="td-flow" />
      {/* Bojen an den Kurven */}
      {PATH.slice(1, -1).map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="5" fill="#2A2742" stroke="#8A84C0" stroke-width="2" />
          <circle r="2.5" fill="#FF6B5A" class="td-blink" style={{ animationDelay: `${i * 0.25}s` }} />
        </g>
      ))}
      {/* Wurmloch der Piraten */}
      <g transform="translate(600 60)">
        <ellipse rx="38" ry="46" fill="url(#td-portal)" />
        <g class="td-spin">
          <ellipse rx="30" ry="38" fill="none" stroke="#FF8A7A" stroke-width="3" stroke-dasharray="20 12" />
          <ellipse rx="18" ry="24" fill="none" stroke="#C9A6E8" stroke-width="2.5" stroke-dasharray="10 8" />
        </g>
      </g>
      {fog && (
        <g class="td-fog" opacity="0.5">
          {[[120, 120, 120], [330, 160, 150], [500, 90, 120], [260, 300, 160], [480, 280, 120]].map(([x, y, r], i) => (
            <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.45} fill="#B9C2E0" fill-opacity="0.22" />
          ))}
        </g>
      )}
    </g>
  );
}

/** Das Teehaus auf seinem Asteroiden, mit Schildkuppel und je einem Segment pro Schild. */
function HouseArt({ shields, max }: { shields: number; max: number }) {
  const r = 54;
  const seg = (Math.PI * 2) / max;
  return (
    <g>
      <circle r={r} fill="url(#td-dome)" stroke="#7FE3F0" stroke-opacity={0.25 + 0.6 * (shields / max)} stroke-width="2" />
      {Array.from({ length: max }, (_, i) => {
        const a0 = -Math.PI / 2 + i * seg + 0.05, a1 = a0 + seg - 0.1;
        const R = r + 7;
        return <path key={i} d={`M${Math.cos(a0) * R} ${Math.sin(a0) * R} A${R} ${R} 0 0 1 ${Math.cos(a1) * R} ${Math.sin(a1) * R}`} fill="none" stroke={i < shields ? '#7FE3F0' : '#3A3858'} stroke-width="5" stroke-linecap="round" />;
      })}
      <g stroke={INK} stroke-width="3" stroke-linejoin="round">
        <path d="M-40 22 q4 -10 40 -12 q36 2 40 12 q-6 16 -40 16 q-34 0 -40 -16 z" fill="#6E6890" />
        <path d="M-30 26 q30 8 60 0" fill="none" stroke="#575275" />
        <path d="M14 -24 v-12 h8 v18" fill="#8A5A3C" />
        <path d="M-26 -6 l26 -24 l26 24 z" fill="#C8693F" />
        <rect x="-21" y="-6" width="42" height="28" fill="#F6E3C4" />
        <rect x="-6" y="5" width="12" height="17" fill="#8A5A3C" />
        <rect x="-17" y="0" width="9" height="9" fill="#FFE08A" /><rect x="8" y="0" width="9" height="9" fill="#FFE08A" />
        <path d="M-12 -14 h24" stroke="#E9A23B" stroke-width="2.5" />
      </g>
      <g class="td-steam" fill="#E6E1FF" fill-opacity="0.5">
        <circle cx="18" cy="-42" r="4" /><circle cx="22" cy="-50" r="5" /><circle cx="17" cy="-59" r="4" />
      </g>
    </g>
  );
}

const hex = (r: number) => Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i + Math.PI / 6; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ');
const HEX_OUT = hex(27), HEX_IN = hex(19);

function Pad({ selected, empty }: { selected: boolean; empty: boolean }) {
  return (
    <g>
      <polygon points={HEX_OUT} fill="#2C2A48" stroke={selected ? '#FFD447' : '#5E5A8C'} stroke-width="3" stroke-linejoin="round" />
      <polygon points={HEX_IN} fill="#201E36" stroke="#3E3B60" stroke-width="2" />
      {[0, 2, 4].map((i) => { const a = (Math.PI / 3) * i + Math.PI / 6; return <circle key={i} cx={Math.cos(a) * 23} cy={Math.sin(a) * 23} r="1.8" fill="#8A84C0" />; })}
      {empty && <path d="M-7 0 h14 M0 -7 v14" stroke="#9AF0B4" stroke-width="3" stroke-linecap="round" class="td-blink-soft" />}
    </g>
  );
}

function Defs() {
  return (
    <defs>
      <linearGradient id="td-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E0B1E" /><stop offset="1" stop-color="#1B1030" /></linearGradient>
      <radialGradient id="td-neb-a"><stop offset="0" stop-color="#8E1F4A" stop-opacity="0.45" /><stop offset="1" stop-color="#8E1F4A" stop-opacity="0" /></radialGradient>
      <radialGradient id="td-neb-b"><stop offset="0" stop-color="#3B3FA0" stop-opacity="0.4" /><stop offset="1" stop-color="#3B3FA0" stop-opacity="0" /></radialGradient>
      <radialGradient id="td-neb-c"><stop offset="0" stop-color="#E85D4A" stop-opacity="0.35" /><stop offset="1" stop-color="#E85D4A" stop-opacity="0" /></radialGradient>
      <radialGradient id="td-portal"><stop offset="0" stop-color="#000" /><stop offset="0.55" stop-color="#3A0F2A" /><stop offset="1" stop-color="#E85D4A" stop-opacity="0" /></radialGradient>
      <radialGradient id="td-dome"><stop offset="0.6" stop-color="#7FE3F0" stop-opacity="0.04" /><stop offset="1" stop-color="#7FE3F0" stop-opacity="0.28" /></radialGradient>
      <radialGradient id="td-boom"><stop offset="0" stop-color="#FFF3C4" /><stop offset="0.5" stop-color="#FFB86B" /><stop offset="1" stop-color="#E85D4A" stop-opacity="0" /></radialGradient>
    </defs>
  );
}

const DEBRIS = [0, 1, 2, 3, 4, 5].map((i) => (Math.PI / 3) * i + 0.4);

// ---------- Spiel ----------

type Phase = 'intro' | 'play' | 'done';
interface Result { won: boolean; waves: number; coins: number; sunk: number; mode: PirateMode }

function initialState(cozy: boolean, leaves = START_LEAVES) {
  return {
    towers: [] as Tower[], enemies: [] as Enemy[], shots: [] as Shot[], booms: [] as Boom[], floats: [] as Float[], chains: [] as Chain[],
    leaves, shields: cozy ? COZY_SHIELDS : SHIELDS, max: cozy ? COZY_SHIELDS : SHIELDS,
    wave: 0, cleared: 0, queue: [] as { kind: EnemyKind; at: number }[], waveT: 0,
    breakT: 6, id: 1, speed: 1, over: false, shake: 0, boss: false, bubble: 0, bubbleLine: 0, sunk: 0,
  };
}

export function PiratesGame() {
  const { L, f, fill } = useL();
  const T = L.v1.pirates;
  const [phase, setPhase] = useState<Phase>('intro');
  const [, force] = useState(0);
  const [menu, setMenu] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [portrait] = useState(() => typeof window !== 'undefined' && window.innerHeight > window.innerWidth * 1.1);
  const done = pirateCampaignDone(game);
  const nextMission = Math.min(PIRATE_MISSIONS - 1, game.pirates.mission);
  const [raidMod] = useState<Exclude<Mod, null>>(() => (['fog', 'hooks', 'ghost'] as const)[Math.floor(Math.random() * 3)]);
  const mode = useRef<PirateMode>(done ? { kind: 'raid' } : { kind: 'mission', idx: nextMission });
  const st = useRef(initialState(game.pirates.cozy));
  const s = st.current;

  const m = mode.current;
  const mission = m.kind === 'mission' ? MISSIONS[m.idx] : null;
  const mod: Mod = mission ? mission.mod : m.kind === 'raid' ? raidMod : null;
  const waves: Wave[] | null = mission ? mission.waves
    : m.kind === 'raid' ? RAID.map((w) => (raidMod === 'hooks' ? [...w, ['hook', 2 + w.length, 1.4]] : raidMod === 'ghost' ? [...w, ['ghost', 2 + w.length * 2, 0.9]] : w) as Wave)
    : null;
  const total = waves ? waves.length : Infinity;
  const rangeMult = mod === 'fog' ? 0.85 : 1;

  // Hochformat: Karte drehen, damit sie das Handy ausfüllt (Piraten kommen von oben).
  const P = (x: number, y: number): [number, number] => (portrait ? [y, LW - x] : [x, y]);
  const VW = portrait ? LH : LW, VH = portrait ? LW : LH;

  useEffect(() => { setMood('pirates'); return () => { setMoodLevel(0); setMood(null); }; }, []);

  const waveAt = (i: number): Wave => (waves ? waves[i] : endlessWave(i + 1));

  const startWave = () => {
    if (s.wave >= total) return;
    const plan = waveAt(s.wave);
    const q: { kind: EnemyKind; at: number }[] = [];
    let t0 = 0;
    for (const [kind, n, gap] of plan) {
      for (let i = 0; i < n; i++) q.push({ kind, at: t0 + i * gap });
      t0 += n * gap * 0.55;
    }
    s.queue = q.sort((a, b) => a.at - b.at);
    s.waveT = 0;
    s.wave++;
    s.breakT = 0;
    setMoodLevel(Math.min(1, s.wave / Math.min(total, 8)));
    if (plan.some(([k]) => k === 'boss')) { s.boss = true; play('alarm'); buzz([60, 60, 60]); }
    else play('alarm');
  };

  const finish = (won: boolean) => {
    if (s.over) return;
    s.over = true;
    const coins = finishPirates(game, s.cleared, won, m);
    setResult({ won, waves: s.cleared, coins, sunk: s.sunk, mode: m });
    setPhase('done');
    setMoodLevel(0);
    play(won ? 'discover' : 'page');
    notify();
  };

  useEffect(() => {
    if (phase !== 'play') return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const real = Math.min(0.1, (now - last) / 1000);
      last = now;
      for (let k = 0; k < s.speed; k++) step(real);
      force((n) => n + 1);
    }, 33);
    return () => clearInterval(timer);
  }, [phase]);

  function spawn(kind: EnemyKind, d = 0) {
    const cozy = game.pirates.cozy ? 0.7 : 1;
    const hp = ENEMIES[kind].hp * (1 + 0.18 * (s.wave - 1)) * cozy;
    s.enemies.push({ id: s.id++, kind, hp, max: hp, d, slow: 0, hit: 0, reveal: 0, hooked: false, split: false });
    if (kind === 'boss') { s.bubble = 3.5; s.bubbleLine = 0; }
  }

  function step(dt: number) {
    if (s.over) return;
    s.shake = Math.max(0, s.shake - dt);
    s.bubble = Math.max(0, s.bubble - dt);
    // Wellensteuerung
    if (s.breakT > 0) {
      s.breakT -= dt;
      if (s.breakT <= 0) startWave();
    } else if (s.queue.length) {
      s.waveT += dt;
      while (s.queue.length && s.queue[0].at <= s.waveT) spawn(s.queue.shift()!.kind);
    } else if (!s.enemies.length && s.wave > 0) {
      s.cleared = s.wave;
      if (s.wave >= total) { finish(true); return; }
      s.breakT = BREAK;
      s.leaves += 15 + s.wave * 5;
      s.boss = false;
    }
    // Schiffe bewegen
    for (const e of s.enemies) {
      const def = ENEMIES[e.kind];
      e.d += def.speed * (1 - e.slow) * dt;
      e.slow = Math.max(0, e.slow - dt * 0.8);
      e.hit = Math.max(0, e.hit - dt);
      e.reveal = Math.max(0, e.reveal - dt);
      // Tarnkapseln flackern alle paar Sekunden kurz auf, auch ohne Dampfturm (sonst wäre die Mission zu hart).
      if (e.kind === 'ghost' && (e.d / def.speed + e.id * 0.7) % 3.2 < 0.7) e.reveal = Math.max(e.reveal, 0.05);
      // Enterhaken: legt die nächste Anlage kurz lahm.
      if (e.kind === 'hook' && !e.hooked) {
        const [x, y] = posAt(e.d);
        const t = s.towers.find((tw) => { const [tx, ty] = PADS[tw.pad]; return Math.hypot(tx - x, ty - y) < 70 && tw.stun <= 0; });
        if (t) {
          e.hooked = true;
          t.stun = 2;
          const [tx, ty] = PADS[t.pad];
          s.chains.push({ id: s.id++, x, y, tx, ty, t: 0 });
          play('snap');
        }
      }
      // Flaggschiff: ruft bei halber Kraft Verstärkung.
      if (e.kind === 'boss' && !e.split && e.hp < e.max / 2) {
        e.split = true;
        for (let i = 1; i <= 4; i++) spawn('pod', Math.max(0, e.d - i * 14));
        s.bubble = 3; s.bubbleLine = 1;
        play('alarm');
      }
    }
    const arrived = s.enemies.filter((e) => e.d >= PATH_LEN);
    if (arrived.length) {
      for (const e of arrived) s.shields -= ENEMIES[e.kind].dmg;
      s.enemies = s.enemies.filter((e) => e.d < PATH_LEN);
      s.shake = 0.4;
      play('hit');
      buzz(60);
      if (s.shields <= 0) { s.shields = 0; finish(false); return; }
    }
    // Abwehranlagen
    for (const t of s.towers) {
      const st0 = stats(t);
      const [tx, ty] = PADS[t.pad];
      t.cd -= dt;
      t.fired = Math.max(0, t.fired - dt);
      if (t.stun > 0) { t.stun -= dt; continue; }
      const range = st0.range * rangeMult;
      const near = s.enemies.filter((e) => { const [x, y] = posAt(e.d); return Math.hypot(x - tx, y - ty) <= range; });
      if (t.kind === 'steam') for (const e of near) if (e.kind === 'ghost') e.reveal = 2.5;
      const inRange = t.kind === 'steam' ? near : near.filter((e) => e.kind !== 'ghost' || e.reveal > 0);
      if (!inRange.length) continue;
      const target = inRange.reduce((a, b) => (a.d > b.d ? a : b));
      const [ex, ey] = posAt(target.d);
      t.aim = (Math.atan2(ey - ty, ex - tx) * 180) / Math.PI;
      if (t.cd > 0) continue;
      t.cd = st0.rate;
      t.fired = 0.15;
      if (t.kind === 'steam') {
        for (const e of inRange) { e.hp -= st0.dmg; e.slow = Math.max(e.slow, st0.slow!); }
      } else if (t.kind === 'cannon') {
        s.shots.push({ id: s.id++, x: tx, y: ty, tx: ex, ty: ey, t: 0, dur: 0.18, kind: 'cannon', target: target.id, dmg: st0.dmg, splash: st0.splash ?? 0 });
        if (Math.random() < 0.5) play('cannon');
      } else {
        const lead = posAt(target.d + ENEMIES[target.kind].speed * 0.7 * (1 - target.slow));
        s.shots.push({ id: s.id++, x: tx, y: ty, tx: lead[0], ty: lead[1], t: 0, dur: 0.7, kind: 'mortar', dmg: st0.dmg, splash: st0.splash ?? 45 });
      }
    }
    // Geschosse
    const keep: Shot[] = [];
    for (const sh of s.shots) {
      sh.t += dt;
      if (sh.t < sh.dur) { keep.push(sh); continue; }
      if (sh.kind === 'cannon' && !sh.splash) {
        const e = s.enemies.find((x) => x.id === sh.target);
        if (e) { e.hp -= sh.dmg; e.hit = 0.08; }
      } else {
        const e0 = sh.kind === 'cannon' ? s.enemies.find((x) => x.id === sh.target) : undefined;
        const [cx, cy] = e0 ? posAt(e0.d) : [sh.tx, sh.ty];
        for (const e of s.enemies) { const [x, y] = posAt(e.d); if (Math.hypot(x - cx, y - cy) <= sh.splash) { e.hp -= sh.dmg; e.hit = 0.08; } }
        s.booms.push({ id: s.id++, x: cx, y: cy, t: 0, r: sh.splash, big: false });
        if (sh.kind === 'mortar') play('boom');
      }
    }
    s.shots = keep;
    s.booms = s.booms.filter((b) => (b.t += dt) < 0.5);
    s.floats = s.floats.filter((fl) => (fl.t += dt) < 0.9);
    s.chains = s.chains.filter((c) => (c.t += dt) < 0.6);
    const dead = s.enemies.filter((e) => e.hp <= 0);
    if (dead.length) {
      for (const e of dead) {
        const rw = ENEMIES[e.kind].reward;
        s.leaves += rw;
        s.sunk++;
        const [x, y] = posAt(e.d);
        s.booms.push({ id: s.id++, x, y, t: 0, r: 18 * ENEMIES[e.kind].size + 8, big: true });
        s.floats.push({ id: s.id++, x, y: y - 14, t: 0, text: `+${rw}` });
      }
      s.enemies = s.enemies.filter((e) => e.hp > 0);
    }
  }

  const start = (pm: PirateMode) => {
    unlockAudio();
    mode.current = pm;
    st.current = initialState(game.pirates.cozy, pm.kind === 'mission' ? MISSIONS[pm.idx].leaves : START_LEAVES);
    setMenu(null);
    setPhase('play');
  };

  const build = (pad: number, kind: TowerKind) => {
    const def = TOWERS[kind];
    if (s.leaves < def.cost) return;
    s.leaves -= def.cost;
    s.towers.push({ pad, kind, lvl: 1, branch: -1, cd: 0, aim: 180, stun: 0, fired: 0 });
    setMenu(null);
    play('buy');
    buzz(15);
  };
  const upgrade = (t: Tower, branch?: 0 | 1) => {
    const c = TOWERS[t.kind].up[t.lvl - 1];
    if (c === undefined || s.leaves < c) return;
    s.leaves -= c;
    t.lvl++;
    if (t.lvl === 3) t.branch = branch ?? 0;
    setMenu(null);
    play('upgrade');
  };
  const spent = (t: Tower) => TOWERS[t.kind].cost + TOWERS[t.kind].up.slice(0, t.lvl - 1).reduce((a, b) => a + b, 0);
  const sell = (t: Tower) => {
    s.leaves += Math.floor(spent(t) * 0.6);
    s.towers = s.towers.filter((x) => x !== t);
    setMenu(null);
    play('page');
  };

  const wait = piratesCooldownLeft(game);
  const ready = piratesAvailable(game);
  const house = P(...HOUSE);
  const menuTower = menu !== null ? s.towers.find((t) => t.pad === menu) : undefined;
  const menuPos = menu !== null ? P(...PADS[menu]) : [0, 0];
  const rot = portrait ? 'matrix(0 -1 1 0 0 600)' : undefined;
  const modeName = m.kind === 'mission' ? T.missions[MISSIONS[m.idx].id].name : m.kind === 'raid' ? T.raidName : T.endlessName;
  const nm = MISSIONS[nextMission];

  return (
    <Modal title={phase === 'intro' ? T.alarmTitle : T.title} wide full>
      <div class="pirates-mode">
        {phase === 'intro' && (
          <div class="pirate-intro">
            <div class="radio" role="status"><span class="rec" aria-hidden="true" /><span>{done ? T.radio : T.missions[nm.id].radio}</span></div>
            <div class="pirate-brief">
              <div class="wanted" aria-hidden="true">
                <span class="wanted-head">{T.wanted}</span>
                <Bitterblatt class="wanted-art" />
                <strong>{T.captain}</strong>
                <small>{T.wantedFor}</small>
              </div>
              <div class="pirate-brief-text">
                <ol class="mission-track" aria-label={T.campaign}>
                  {MISSIONS.map((ms, i) => (
                    <li key={ms.id} class={i < game.pirates.mission ? 'won' : i === game.pirates.mission ? 'next' : ''}>
                      <span class="mission-dot" aria-hidden="true">{i < game.pirates.mission ? '✓' : i + 1}</span>
                      <span class="mission-name">{T.missions[ms.id].name}</span>
                    </li>
                  ))}
                </ol>
                {!done ? (<>
                  <h3>{fill(T.missionHead, { n: nextMission + 1, name: T.missions[nm.id].name })}</h3>
                  <p>{T.missions[nm.id].brief}</p>
                  {nm.mod && <p class="mod-hint">{T.mods[nm.mod]}</p>}
                </>) : (<>
                  <h3>{T.campaignDone}</h3>
                  <p>{T.raidBrief}</p>
                  <p class="mod-hint">{T.mods[raidMod]}</p>
                </>)}
                <p class="muted">{fill(T.intro, { hp: game.pirates.cozy ? COZY_SHIELDS : SHIELDS })}</p>
              </div>
            </div>
            <ul class="tower-legend">
              {(Object.keys(TOWERS) as TowerKind[]).map((k) => (
                <li key={k}><svg viewBox="-26 -30 52 64" aria-hidden="true"><TowerArt kind={k} lvl={1} branch={-1} aim={0} /></svg><span><strong>{T.towers[k].name}</strong> · 🍃 {TOWERS[k].cost}<br /><small>{T.towers[k].desc}</small></span></li>
              ))}
            </ul>
            <p class="muted small">{T.how}</p>
            <label class="check cozy-toggle">
              <input type="checkbox" checked={game.pirates.cozy} onChange={(e) => { game.pirates.cozy = (e.target as HTMLInputElement).checked; notify(); force((n) => n + 1); }} />
              <span><strong>{T.cozy}</strong> · {T.cozyHint}</span>
            </label>
            <p class="garden-stats">{game.pirates.rounds ? fill(T.stats, { wins: game.pirates.wins, best: game.pirates.endless }) : T.first}</p>
            {wait > 0 && <p class="garden-wait" role="status">{fill(T.readyIn, { t: clock(wait) })}</p>}
            <div class="row">
              <button type="button" class="btn danger" disabled={!ready} onClick={() => start(done ? { kind: 'raid' } : { kind: 'mission', idx: nextMission })}>{done ? T.startRaid : T.start}</button>
              {done && <button type="button" class="btn" disabled={!ready} onClick={() => start({ kind: 'endless' })}>{T.startEndless}</button>}
              <button type="button" class="btn ghost" onClick={closeModal}>{T.later}</button>
            </div>
            {ready && <p class="muted small">{T.laterHint}</p>}
          </div>
        )}
        {phase === 'play' && (
          <>
            <div class="pirate-bar" role="status">
              <span class="td-hud td-hud-mode">{modeName}</span>
              <span class="td-hud">
                <span class="td-hud-label">{total === Infinity ? fill(T.waveEndless, { n: Math.max(1, s.wave) }) : fill(T.wave, { n: Math.max(1, s.wave), total })}</span>
                {total !== Infinity && <span class="td-pips" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} class={i < s.cleared ? 'on' : i < s.wave ? 'now' : ''} />)}</span>}
              </span>
              <span class={`td-hud ${s.shields <= 3 ? 'hurry' : ''}`}>
                <span class="td-hud-label">{fill(T.shields, { n: s.shields })}</span>
                <span class="td-bar" aria-hidden="true"><i style={{ width: `${(s.shields / s.max) * 100}%` }} /></span>
              </span>
              <span class="td-hud td-leaves"><span aria-hidden="true">🍃</span> {fill(T.leaves, { n: s.leaves })}</span>
              <button type="button" class="td-speed" aria-pressed={s.speed === 2} onClick={() => { s.speed = s.speed === 1 ? 2 : 1; force((n) => n + 1); }}>{T.speed} ×{s.speed}</button>
            </div>
            <div class={`td-stage ${portrait ? 'portrait' : ''} ${s.shake > 0 ? 'shake' : ''} ${s.shields <= 3 ? 'critical' : ''}`}>
              <svg viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true" onPointerDown={(e) => { if (e.target === e.currentTarget) setMenu(null); }}>
                <Defs />
                <g transform={rot} pointer-events="none"><Backdrop fog={mod === 'fog'} /></g>
                <g transform={`translate(${house[0]} ${house[1]})`} pointer-events="none"><HouseArt shields={s.shields} max={s.max} /></g>
                {PADS.map(([x, y], i) => {
                  const [px, py] = P(x, y);
                  const t = s.towers.find((tw) => tw.pad === i);
                  const st0 = t ? stats(t) : null;
                  const r = st0 ? st0.range * rangeMult : 0;
                  return (
                    <g key={i} transform={`translate(${px} ${py})`} class="td-pad" onPointerDown={(e) => { e.stopPropagation(); setMenu(menu === i ? null : i); play('page'); }}>
                      <Pad selected={menu === i} empty={!t} />
                      {menu === i && st0 && <circle r={r} fill="#FFD447" fill-opacity="0.06" stroke="#FFD447" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="6 6" />}
                      {t && t.kind === 'steam' && t.stun <= 0 && s.enemies.some((e) => { const [ex, ey] = posAt(e.d); return Math.hypot(ex - x, ey - y) <= r; }) && (
                        <g class="steam-cloud">
                          <circle r={r} fill={t.lvl >= 3 && t.branch === 1 ? '#FFB08A' : '#FFFFFF'} fill-opacity="0.07" />
                          {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={Math.cos(k * 1.26) * r * 0.55} cy={Math.sin(k * 1.26) * r * 0.55} r="12" fill="#FFFFFF" fill-opacity="0.12" />)}
                        </g>
                      )}
                      {t && <g transform={`translate(0 -3) scale(${t.fired > 0 ? 1.22 : 1.15})`}><TowerArt kind={t.kind} lvl={t.lvl} branch={t.branch} aim={portrait ? t.aim - 90 : t.aim} stun={t.stun > 0} /></g>}
                    </g>
                  );
                })}
                {s.chains.map((c) => { const [x, y] = P(c.x, c.y); const [tx, ty] = P(c.tx, c.ty); return <line key={c.id} x1={x} y1={y} x2={tx} y2={ty} stroke="#C9C3E6" stroke-width="3" stroke-dasharray="5 4" opacity={1 - c.t / 0.6} />; })}
                {s.enemies.map((e) => {
                  const [x0, y0] = posAt(e.d);
                  const [x1] = posAt(e.d + 2);
                  const [x, y] = P(x0, y0);
                  const ahead = P(...posAt(e.d + 2));
                  const flip = portrait ? ahead[0] < x - 0.01 : x1 < x0;
                  const def = ENEMIES[e.kind];
                  const hidden = e.kind === 'ghost' && e.reveal <= 0;
                  return (
                    <g key={e.id} transform={`translate(${x} ${y})`} opacity={hidden ? 0.28 : 1}>
                      <ellipse cy={18 * def.size} rx={20 * def.size} ry={4 * def.size} fill="#000" fill-opacity="0.25" />
                      <g class="td-bob" style={{ animationDelay: `${(e.id % 7) * 0.13}s` }}>
                        <g transform={`scale(${flip ? def.size : -def.size} ${def.size})`}><ShipArt kind={e.kind} hit={e.hit > 0} /></g>
                      </g>
                      {e.slow > 0.05 && <circle r={22 * def.size} fill="#BFE7FF" fill-opacity="0.16" stroke="#BFE7FF" stroke-opacity="0.4" stroke-width="1.5" />}
                      {!hidden && (<>
                        <rect x={-17 * def.size} y={-34 * def.size - 7} width={34 * def.size} height="6" rx="3" fill="#120E18" stroke="#120E18" stroke-width="1.5" />
                        <rect x={-17 * def.size} y={-34 * def.size - 7} width={34 * def.size * Math.max(0, e.hp / e.max)} height="6" rx="3" fill={e.kind === 'boss' ? '#FF6B5A' : '#9AF0B4'} />
                      </>)}
                    </g>
                  );
                })}
                {s.shots.map((sh) => {
                  const k = sh.t / sh.dur;
                  const arc = sh.kind === 'mortar' ? Math.sin(k * Math.PI) * 55 : 0;
                  const [x, y] = P(sh.x + (sh.tx - sh.x) * k, sh.y + (sh.ty - sh.y) * k - arc);
                  if (sh.kind === 'mortar') {
                    const [gx, gy] = P(sh.tx, sh.ty);
                    return (
                      <g key={sh.id}>
                        <circle cx={gx} cy={gy} r={sh.splash * 0.5 * k} fill="none" stroke="#FFD447" stroke-opacity={0.5 * k} stroke-width="2" stroke-dasharray="4 4" />
                        <rect x={x - 6} y={y - 6} width="12" height="12" rx="2" fill="#FFFFFF" stroke={INK} stroke-width="2" transform={`rotate(${k * 360} ${x} ${y})`} />
                      </g>
                    );
                  }
                  const k0 = Math.max(0, k - 0.35);
                  const [bx, by] = P(sh.x + (sh.tx - sh.x) * k0, sh.y + (sh.ty - sh.y) * k0);
                  return (
                    <g key={sh.id}>
                      <line x1={bx} y1={by} x2={x} y2={y} stroke="#FFD08A" stroke-width="3" stroke-linecap="round" opacity="0.6" />
                      <circle cx={x} cy={y} r="4.5" fill="#2E3150" stroke="#FFD08A" stroke-width="1.5" />
                    </g>
                  );
                })}
                {s.booms.map((b) => {
                  const [x, y] = P(b.x, b.y);
                  const k = b.t / 0.5;
                  return (
                    <g key={b.id} transform={`translate(${x} ${y})`} opacity={1 - k}>
                      <circle r={b.r * (0.35 + k * 0.9)} fill="url(#td-boom)" />
                      <circle r={b.r * (0.5 + k)} fill="none" stroke="#FFD08A" stroke-width="2" />
                      {b.big && DEBRIS.map((a, i) => <rect key={i} x={Math.cos(a) * b.r * (0.4 + k * 1.4) - 2.5} y={Math.sin(a) * b.r * (0.4 + k * 1.4) - 2.5} width="5" height="5" fill={i % 2 ? '#3A2C40' : '#C7413E'} />)}
                    </g>
                  );
                })}
                {s.floats.map((fl) => { const [x, y] = P(fl.x, fl.y); return <text key={fl.id} x={x} y={y - fl.t * 30} class="td-float" opacity={1 - fl.t / 0.9}>{fl.text}</text>; })}
              </svg>
              {menu !== null && (
                <div class={`td-menu card ${menuPos[1] / VH > 0.55 ? 'up' : ''}`} style={{ left: `${Math.min(78, Math.max(22, (menuPos[0] / VW) * 100))}%`, top: `${(menuPos[1] / VH) * 100}%` }} onPointerDown={(e) => e.stopPropagation()}>
                  {!menuTower && (Object.keys(TOWERS) as TowerKind[]).map((k) => (
                    <button key={k} type="button" class="td-opt" disabled={s.leaves < TOWERS[k].cost} onClick={() => build(menu, k)}>
                      <svg viewBox="-26 -30 52 64" aria-hidden="true"><TowerArt kind={k} lvl={1} branch={-1} aim={0} /></svg>
                      <span>{T.towers[k].name}<small>🍃 {TOWERS[k].cost} · {T.towers[k].short}</small></span>
                    </button>
                  ))}
                  {menuTower && (<>
                    <strong class="td-title">{menuTower.lvl >= 3 && menuTower.branch >= 0 ? T.branches[menuTower.kind][menuTower.branch].name : T.towers[menuTower.kind].name} {'★'.repeat(menuTower.lvl)}</strong>
                    {menuTower.lvl === 1 && (
                      <button type="button" class="btn small primary" disabled={s.leaves < TOWERS[menuTower.kind].up[0]} onClick={() => upgrade(menuTower)}>{fill(T.upgrade, { c: TOWERS[menuTower.kind].up[0] })}</button>
                    )}
                    {menuTower.lvl === 2 && (<>
                      <span class="small muted">{fill(T.branchPick, { c: TOWERS[menuTower.kind].up[1] })}</span>
                      {([0, 1] as const).map((b) => (
                        <button key={b} type="button" class="td-opt td-branch" disabled={s.leaves < TOWERS[menuTower.kind].up[1]} onClick={() => upgrade(menuTower, b)}>
                          <svg viewBox="-26 -30 52 64" aria-hidden="true"><TowerArt kind={menuTower.kind} lvl={3} branch={b} aim={0} /></svg>
                          <span>{T.branches[menuTower.kind][b].name}<small>{T.branches[menuTower.kind][b].desc}</small></span>
                        </button>
                      ))}
                    </>)}
                    {menuTower.lvl >= 3 && <span class="muted small">{T.maxed}</span>}
                    <button type="button" class="btn small ghost" onClick={() => sell(menuTower)}>{fill(T.sell, { c: Math.floor(spent(menuTower) * 0.6) })}</button>
                  </>)}
                  <button type="button" class="link-btn small" onClick={() => setMenu(null)}>{T.cancel}</button>
                </div>
              )}
              {s.breakT > 0 && s.wave < total && (
                <div class="td-next">
                  <span>{fill(T.waveIn, { n: s.wave + 1, s: Math.ceil(s.breakT) })}</span>
                  <button type="button" class="btn small danger" onClick={() => { s.breakT = 0.01; }}>{T.nextWave}</button>
                </div>
              )}
              {s.bubble > 0 && (
                <div class="td-bubble" role="status">
                  <Bitterblatt class="td-bubble-art" />
                  <span><strong>{T.captain}</strong>{T.bossLines[s.bubbleLine]}</span>
                </div>
              )}
              {s.boss && s.bubble <= 0 && <div class="td-boss" role="status">{T.bossWarn}</div>}
            </div>
          </>
        )}
        {phase === 'done' && result && (
          <div class={`pirate-intro pirate-result ${result.won ? 'won' : 'lost'}`}>
            <div class="pirate-emblem" aria-hidden="true">
              <svg viewBox="-60 -60 120 120">
                <path d="M0 -48 L40 -32 Q40 20 0 48 Q-40 20 -40 -32 Z" fill={result.won ? '#2F6B5A' : '#4A2430'} stroke="#EDE7F6" stroke-width="4" stroke-linejoin="round" />
                {result.won
                  ? <path d="M0 -24 l7 14 l15 2 l-11 10 l3 15 l-14 -7 l-14 7 l3 -15 l-11 -10 l15 -2 z" fill="#FFD447" stroke="#1A1424" stroke-width="3" stroke-linejoin="round" />
                  : <path d="M-4 -40 l10 22 l-12 12 l10 18 l-6 20" fill="none" stroke="#EDE7F6" stroke-width="4" stroke-linejoin="round" />}
              </svg>
            </div>
            <h3>{result.mode.kind === 'endless' ? fill(T.endlessOver, { n: result.waves }) : result.won ? T.won : T.lost}</h3>
            <p>{result.mode.kind === 'mission' && result.won ? T.missions[MISSIONS[result.mode.idx].id].won : result.won ? T.wonText : result.mode.kind === 'endless' ? T.endlessText : T.lostText}</p>
            <ul class="pirate-tally">
              <li><strong>{result.waves}</strong><span>{T.tallyWaves}</span></li>
              <li><strong>{result.sunk}</strong><span>{T.tallySunk}</span></li>
              <li><strong>{f(result.coins)}</strong><span>{T.tallyCoins}</span></li>
            </ul>
            {result.mode.kind === 'mission' && result.won && result.mode.idx === PIRATE_MISSIONS - 1 && <p class="mod-hint">{T.campaignWon}</p>}
            {result.mode.kind === 'mission' && !result.won && <p class="muted">{T.retryHint}</p>}
            <p class="muted">{fill(T.again, { t: clock(piratesCooldownLeft(game)) })}</p>
            <button type="button" class="btn primary" onClick={closeModal}>{T.finish}</button>
          </div>
        )}
      </div>
    </Modal>
  );
}

/** Für Tests: Anzahl Wellen je Einsatz. */
export const MISSION_WAVES = MISSIONS.map((ms) => ms.waves.length);
export { PIRATE_WAVES };
