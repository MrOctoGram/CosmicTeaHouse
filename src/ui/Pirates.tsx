// Ernster Modus „Piratenabwehr“: Die Piratinnen der Schwarzen Kanne greifen das Teehaus an.
// Kleines Tower-Defense: Abwehranlagen auf Bauplätze stellen, Wellen von Schiffen aufhalten.
// Bewusst anders als der Rest: dunkle Farben, Alarmlicht, ernste Musik. Verlieren kostet im Laden nichts.
// v1.1: Kampagne mit fünf Einsätzen gegen Käpt'n Bitterblatt, Ausbaupfade, Patrouille und Endlosmodus.
// v1.14: Spiellogik in game/pirates.ts, sechs Anlagen, zehn Schiffstypen, vier Karten, Werte und Reichweiten sichtbar.
import { useEffect, useRef, useState } from 'preact/hooks';
import { PIRATE_MISSIONS, PIRATE_WAVES, PirateMode, finishPirates, pirateCampaignDone, piratesAvailable, piratesCooldownLeft, setPiratesOff } from '../game/engine';
import {
  COZY_SHIELDS, ENEMIES, EnemyKind, LH, LW, MAPS, MAP_IDS, MISSIONS, MapDef, MapId, Mod, RAID_LEAVES, SHIELDS, Sim, SimEvent, Stats, TOWERS, TOWER_KINDS,
  TowerKind, Wave, baseStats, buildCost, upCost, buildTower, dps, enemiesIn, enemyPos, liveStats, newSim, posAt, raidWaves, sellTower, sellValue, step, upgradeTower, visible,
} from '../game/pirates';
import { game, notify, settings } from '../store';
import { buzz, play, setMood, setMoodLevel, unlockAudio } from '../audio';
import { Modal } from './Modal';
import { useFrame } from './frames';
import { useL } from './hooks';
import { clock } from './Minigames';
import { closeModal } from './uistate';
import { Bitterblatt } from './characters';
import { dict } from '../i18n';
import { pirateTalents } from '../game/talents';
import { fmtDecimal } from '../i18n/numbers';

const INK = '#1A1424';
type PT = ReturnType<typeof dict>['v1']['pirates'];

const BRANCH_COLORS: Record<TowerKind, [string, string]> = {
  cannon: ['#E9A23B', '#9ED8F0'],
  steam: ['#BFE7FF', '#FF8A5C'],
  mortar: ['#FFD447', '#F2B5B0'],
  spark: ['#9ED8F0', '#FFE36E'],
  harpoon: ['#C9A6E8', '#9AF0B4'],
  samovar: ['#FFB86B', '#FFD447'],
};
/** Farbe der Reichweitenkreise je Anlage. */
const RANGE_COLORS: Record<TowerKind, string> = {
  cannon: '#FFD08A', steam: '#BFE7FF', mortar: '#F2B5B0', spark: '#FFE36E', harpoon: '#C9A6E8', samovar: '#9AF0B4',
};

// ---------- Grafik ----------

/** Piratenschiff: dunkler Rumpf, rote Segel, Flagge mit schwarzer Teekanne, Triebwerksflamme. */
function ShipArt({ kind, hit }: { kind: EnemyKind; hit: boolean }) {
  const hull = hit ? '#FFFFFF'
    : ({ boss: '#241826', ghost: '#3A4A6A', armor: '#5E6378', medic: '#E8E2D6', blazer: '#4A2A2A', swarm: '#5A3A52' } as Partial<Record<EnemyKind, string>>)[kind] ?? '#3A2C40';
  const sail = ({ boss: '#A3202E', ghost: '#7FA3C8', armor: '#6E6A80', medic: '#7FC79A', blazer: '#FF8A3D' } as Partial<Record<EnemyKind, string>>)[kind] ?? '#C7413E';
  if (kind === 'pod' || kind === 'swarm') {
    return (
      <g stroke={INK} stroke-width="3" stroke-linejoin="round">
        <path d="M14 0 q12 -5 18 0 q-6 5 -18 0 z" fill="#FFB86B" class="td-flame" />
        <ellipse cx="0" cy="0" rx="17" ry="12" fill={hull} />
        <path d="M-17 0 h34" stroke={kind === 'swarm' ? '#E9A23B' : '#C7413E'} stroke-width="2.5" />
        <circle cx="-4" cy="-3" r="5.5" fill={kind === 'swarm' ? '#FFE08A' : '#FF8A7A'} />
        <circle cx="-5.5" cy="-4.5" r="1.8" fill="#FFF6EE" stroke="none" />
        <path d="M-8 12 l-4 6 M8 12 l4 6" stroke-width="2.5" />
      </g>
    );
  }
  const guns = kind === 'sloop' || kind === 'ghost' || kind === 'medic' || kind === 'blazer' ? 2 : 4;
  return (
    <g stroke={INK} stroke-width="3" stroke-linejoin="round">
      <g class="td-flame">
        <path d={kind === 'blazer' ? 'M24 12 q24 -10 32 0 q-8 10 -32 0 z' : 'M24 12 q16 -6 22 0 q-6 6 -22 0 z'} fill={kind === 'blazer' ? '#FF6B3D' : '#FFB86B'} />
        <path d="M24 12 q9 -3 12 0 q-3 3 -12 0 z" fill="#FFF3C4" />
      </g>
      <path d="M-34 4 h58 l-12 16 h-36 z" fill={hull} />
      <path d="M-30 10 h50" stroke={kind === 'medic' ? '#7FC79A' : '#E9A23B'} stroke-width="2" />
      {[-22, -11, 0, 11].slice(0, guns).map((x) => <circle key={x} cx={x} cy="14" r="2.4" fill="#FFE08A" stroke="none" />)}
      <path d="M-4 4 v-36" />
      <path d="M-4 -32 q-22 13 -2 32 h-24 q6 -19 26 -32 z" fill={sail} />
      <path d="M-4 -32 l18 6 l-18 6" fill="#120E18" stroke-width="2" />
      <path d="M4 -26 q0 -3 3 -3 q3 0 3 3 v1.5 h-6 z" fill="#E8E2D6" stroke="none" />
      {kind === 'hook' && (<>
        <path d="M20 4 l14 -14" stroke-width="3.5" />
        <path d="M34 -10 q8 -2 6 6 M34 -10 q-2 -8 6 -6" fill="none" stroke="#C9C3E6" stroke-width="3" />
      </>)}
      {kind === 'medic' && <path d="M-17 -16 h6 v-5 h5 v5 h6 v5 h-6 v5 h-5 v-5 h-6 z" fill="#FFFFFF" stroke-width="1.5" />}
      {kind === 'blazer' && <path d="M-16 -6 q-4 -8 2 -14 q0 6 5 6 q-1 -6 4 -10 q3 10 -2 18 z" fill="#FFD447" stroke-width="1.5" />}
      {kind === 'armor' && (<>
        <path d="M-32 5 h54 M-30 13 h46" stroke="#9AA0B8" stroke-width="2.5" />
        {[-26, -14, -2, 10].map((x) => <circle key={x} cx={x} cy="9" r="1.6" fill="#C9CCDA" stroke="none" />)}
        <path d="M-8 -40 h8 v10 q-4 4 -8 0 z" fill="#9AA0B8" stroke-width="2" />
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
  const b3 = (i: number) => lvl >= 3 && branch === i;
  const base = (
    <g {...s}>
      <path d="M-20 12 h40 l-5 10 h-30 z" fill="#4A4766" />
      <path d="M-14 17 h28" stroke={accent} stroke-width="2" />
    </g>
  );
  const pips = Array.from({ length: lvl }, (_, i) => <path key={i} d={`M${-9 + i * 9} 30 l3 -6 l3 6 z`} fill={accent} stroke={INK} stroke-width="1.5" />);
  let body;
  if (kind === 'cannon') {
    body = (
      <g transform={`rotate(${aim})`} {...s}>
        {b3(0)
          ? <><path d="M6 -8 h22 v6 h-22 z" fill="#2E3150" /><path d="M6 2 h22 v6 h-22 z" fill="#2E3150" /></>
          : <path d={`M8 -4 h${b3(1) ? 34 : 24} v8 h-${b3(1) ? 34 : 24} z`} fill="#2E3150" />}
        <path d="M-15 9 q-2 -24 15 -24 q17 0 15 24 z" fill="#5B7DB8" />
        <ellipse cx="0" cy="-15" rx="8" ry="3" fill={accent} />
        <circle cx="-5" cy="0" r="2" fill="#FFF6EE" stroke="none" />
      </g>
    );
  } else if (kind === 'steam') {
    body = (
      <g {...s}>
        <path d="M-15 12 q-5 -22 15 -24 q20 2 15 24 z" fill={b3(1) ? '#E0855A' : b3(0) ? '#9ED8F0' : '#8EC27E'} />
        <path d="M13 -2 q11 -4 13 -15" fill="none" />
        <path d="M-7 -13 h14 v-5 h-14 z" fill={accent} />
        <circle cx="-5" cy="2" r="2" fill={INK} stroke="none" /><circle cx="5" cy="2" r="2" fill={INK} stroke="none" />
        <path d="M-3 7 q3 2 6 0" fill="none" stroke-width="2" />
      </g>
    );
  } else if (kind === 'mortar') {
    body = (
      <g {...s}>
        <path d="M-17 12 q0 -19 17 -19 q17 0 17 19 z" fill="#F2B5B0" />
        <g transform={`rotate(${Math.max(-60, Math.min(60, aim / 3)) - 30})`}>
          <path d={b3(0) ? 'M-7 -6 v-20 h14 v20 z' : 'M-5 -6 v-19 h10 v19 z'} fill="#2E3150" />
        </g>
        <rect x="-4.5" y="-2" width="9" height="9" rx="1.5" fill="#FFFFFF" stroke-width="2" />
      </g>
    );
  } else if (kind === 'spark') {
    body = (
      <g {...s}>
        <path d="M-15 12 q-4 -20 15 -21 q19 1 15 21 z" fill="#C98A4B" />
        <path d="M-15 12 q-12 -6 -6 -14" fill="none" stroke-width="2.5" />
        <path d="M0 -9 v-14" stroke-width="2.5" />
        {[-13, -18].map((y) => <ellipse key={y} cx="0" cy={y} rx={b3(0) ? 8 : 6} ry="2" fill="none" stroke={accent} stroke-width="2" />)}
        <circle cx="0" cy="-25" r={b3(1) ? 5.5 : 4} fill="#FFE36E" stroke-width="2" class="td-spark" />
        <path d="M-6 0 l4 -2 l-2 5 l5 -2" fill="none" stroke="#FFE36E" stroke-width="2" />
      </g>
    );
  } else if (kind === 'harpoon') {
    body = (
      <g {...s}>
        <path d="M-12 12 l12 -16 l12 16" fill="none" stroke-width="3" />
        <g transform={`rotate(${aim})`}>
          <path d={`M-6 -3 h${b3(1) ? 26 : 32} v6 h-${b3(1) ? 26 : 32} z`} fill="#C9C3E6" />
          <ellipse cx={b3(1) ? 22 : 28} cy="0" rx={b3(0) ? 9 : 7} ry="5.5" fill="#E8E2D6" />
          <path d="M-8 -9 q-6 9 0 18" fill="none" stroke={accent} stroke-width="3" />
        </g>
        <circle r="5" fill="#7A8CB8" />
      </g>
    );
  } else {
    body = (
      <g {...s}>
        <path d="M-11 12 q-5 -12 0 -20 q-2 -6 4 -8 h14 q6 2 4 8 q5 8 0 20 z" fill={b3(1) ? '#FFD447' : '#E9A23B'} />
        <path d="M-12 -2 q-8 0 -8 -6 M12 -2 q8 0 8 -6" fill="none" stroke-width="2.5" />
        <path d="M-5 -16 q5 -8 10 0" fill={accent} stroke-width="2" />
        <path d="M2 4 h7 v4" fill="none" stroke-width="2" />
        <path d="M-8 2 h12" stroke="#FFF3C4" stroke-width="2" />
        <g class="td-steam" fill="#E6E1FF" fill-opacity="0.55" stroke="none"><circle cx="0" cy="-24" r="3" /><circle cx="3" cy="-30" r="3.5" /><circle cx="-1" cy="-36" r="3" /></g>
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

const pathD = (p: [number, number][]) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

/** Hintergrund: Nebel, Planet, Asteroiden, Raumstraßen mit Fließpfeilen, Wurmlöcher der Piraten. */
function Backdrop({ map, fog }: { map: MapDef; fog: boolean }) {
  const ds = map.paths.map(pathD);
  const corners = [...new Map(map.paths.flatMap((p) => p.slice(1, -1)).map((pt) => [pt.join(','), pt] as const)).values()];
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
      {map.planet && (
        <g transform={`translate(${map.planet[0]} ${map.planet[1]}) scale(${map.planet[2]})`}>
          <circle r="58" fill="#3D2A5C" stroke={INK} stroke-width="3" />
          <path d="M-50 -24 q50 -14 100 4" fill="none" stroke="#5A3E80" stroke-width="7" stroke-linecap="round" />
          <path d="M-56 2 q56 -12 112 6" fill="none" stroke="#4A3470" stroke-width="5" stroke-linecap="round" />
          <ellipse rx="92" ry="16" fill="none" stroke="#C9A6E8" stroke-width="3" opacity="0.7" transform="rotate(-12)" />
        </g>
      )}
      {map.moon && (
        <g transform={`translate(${map.moon[0]} ${map.moon[1]})`}>
          <circle r="16" fill="#8C88B0" stroke={INK} stroke-width="2.5" />
          <circle cx="-5" cy="-3" r="4" fill="#77739B" /><circle cx="6" cy="5" r="2.5" fill="#77739B" />
        </g>
      )}
      {map.rocks.map(([x, y, k], i) => (
        <path key={i} transform={`translate(${x} ${y}) scale(${k})`} d="M-14 -4 l6 -10 l12 2 l10 8 l-4 12 l-14 4 l-10 -6 z" fill="#4E4A68" stroke={INK} stroke-width="3" stroke-linejoin="round" />
      ))}
      {ds.map((d, i) => <path key={`g${i}`} d={d} fill="none" stroke="#E85D4A" stroke-opacity="0.12" stroke-width="64" stroke-linecap="round" stroke-linejoin="round" />)}
      {ds.map((d, i) => <path key={`e${i}`} d={d} fill="none" stroke="#5A5488" stroke-width="50" stroke-linecap="round" stroke-linejoin="round" />)}
      {ds.map((d, i) => <path key={`r${i}`} d={d} fill="none" stroke="#211E3A" stroke-width="42" stroke-linecap="round" stroke-linejoin="round" />)}
      {ds.map((d, i) => <path key={`f${i}`} d={d} fill="none" stroke="#FF8A7A" stroke-opacity="0.55" stroke-width="5" stroke-dasharray="3 22" stroke-linecap="round" stroke-linejoin="round" class="td-flow" />)}
      {corners.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="5" fill="#2A2742" stroke="#8A84C0" stroke-width="2" />
          <circle r="2.5" fill="#FF6B5A" class="td-blink" style={{ animationDelay: `${i * 0.25}s` }} />
        </g>
      ))}
      {map.portals.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <ellipse rx="38" ry="46" fill="url(#td-portal)" />
          <g class="td-spin">
            <ellipse rx="30" ry="38" fill="none" stroke="#FF8A7A" stroke-width="3" stroke-dasharray="20 12" />
            <ellipse rx="18" ry="24" fill="none" stroke="#C9A6E8" stroke-width="2.5" stroke-dasharray="10 8" />
          </g>
        </g>
      ))}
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

/** Kleine Kartenvorschau für die Kartenwahl. */
function MiniMap({ map }: { map: MapDef }) {
  return (
    <svg viewBox={`0 0 ${LW} ${LH}`} aria-hidden="true">
      <rect width={LW} height={LH} fill="#15122A" />
      {map.paths.map((p, i) => <path key={i} d={pathD(p)} fill="none" stroke="#5A5488" stroke-width="44" stroke-linecap="round" stroke-linejoin="round" />)}
      {map.paths.map((p, i) => <path key={`i${i}`} d={pathD(p)} fill="none" stroke="#FF8A7A" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round" />)}
      {map.pads.map(([x, y], i) => <polygon key={i} transform={`translate(${x} ${y})`} points={HEX_IN} fill="#2C2A48" stroke="#9AF0B4" stroke-width="4" />)}
      <circle cx={map.house[0]} cy={map.house[1]} r="34" fill="#7FE3F0" fill-opacity="0.25" stroke="#7FE3F0" stroke-width="5" />
    </svg>
  );
}

// ---------- Werte-Anzeige ----------

const num = (n: number, lang: string, d = 0) => fmtDecimal(n, lang, d);

interface Row { key: string; label: string; val: string; old?: string; up?: boolean }
function statRows(T: PT, lang: string, kind: TowerKind, st: Stats, prev?: Stats): Row[] {
  const def = TOWERS[kind];
  const rows: Row[] = [];
  const add = (key: string, label: string, v: number | undefined, pv: number | undefined, fmt: (x: number) => string, higherBetter = true) => {
    if (!v) return;
    const changed = prev !== undefined && Math.abs((pv ?? 0) - v) > 1e-6;
    rows.push({ key, label, val: fmt(v), old: changed ? fmt(pv ?? 0) : undefined, up: changed ? (v > (pv ?? 0)) === higherBetter : undefined });
  };
  const pct = (x: number) => `${Math.round(x * 100)}${lang === 'de' ? ' %' : '%'}`;
  add('range', T.stat.range, st.range, prev?.range, (x) => num(x, lang));
  if (!def.support) {
    add('dmg', def.aura ? T.stat.dmgAura : T.stat.dmg, st.dmg, prev?.dmg, (x) => num(x, lang, 1));
    add('rate', T.stat.rate, 1 / st.rate, prev ? 1 / prev.rate : undefined, (x) => num(x, lang, 1));
    add('dps', def.aura ? T.stat.dpsAura : T.stat.dps, dps(st), prev ? dps(prev) : undefined, (x) => num(x, lang, 1));
  }
  add('splash', T.stat.splash, st.splash, prev?.splash, (x) => num(x, lang));
  add('slow', T.stat.slow, st.slow, prev?.slow, pct);
  add('chain', T.stat.chain, st.chain, prev?.chain, (x) => num(x, lang));
  add('stun', T.stat.stun, st.stun, prev?.stun, (x) => `${num(x, lang, 1)} s`);
  add('big', T.stat.big, st.big, prev?.big, (x) => `×${num(x, lang, 1)}`);
  add('buff', T.stat.buff, st.buff, prev?.buff, (x) => `+${pct(x)}`);
  add('haste', T.stat.haste, st.haste, prev?.haste, (x) => `+${pct(x)}`);
  add('bounty', T.stat.bounty, st.bounty, prev?.bounty, (x) => `+${num(x, lang)}`);
  return rows;
}

function StatList({ T, lang, kind, st, prev, buff }: { T: PT; lang: string; kind: TowerKind; st: Stats; prev?: Stats; buff?: number }) {
  const def = TOWERS[kind];
  const tags = [def.aura && T.tag.aura, def.reveal && T.tag.reveal, st.pierce && T.tag.pierce, def.strongest && T.tag.strongest, def.support && T.tag.support].filter(Boolean) as string[];
  return (
    <div class="td-stats">
      <dl>
        {statRows(T, lang, kind, st, prev).map((r) => (
          <div key={r.key} class={r.up === undefined ? '' : r.up ? 'better' : 'worse'}>
            <dt>{r.label}</dt>
            <dd>{r.old !== undefined && <s>{r.old}</s>}{r.old !== undefined && ' → '}<strong>{r.val}</strong></dd>
          </div>
        ))}
      </dl>
      {(tags.length > 0 || !!buff) && (
        <p class="td-tags">
          {tags.map((t) => <span key={t}>{t}</span>)}
          {!!buff && <span class="buffed">{T.tag.buffed.replace('{p}', `${Math.round(buff * 100)}${lang === 'de' ? ' %' : '%'}`)}</span>}
        </p>
      )}
    </div>
  );
}

function ShipLegend({ T, lang, kinds, fresh }: { T: PT; lang: string; kinds: EnemyKind[]; fresh: EnemyKind[] }) {
  return (
    <ul class="ship-legend">
      {kinds.map((k) => {
        const d = ENEMIES[k];
        return (
          <li key={k}>
            <svg viewBox="-40 -50 90 80" aria-hidden="true"><g transform={`scale(${-Math.min(1.1, d.size)} ${Math.min(1.1, d.size)})`}><ShipArt kind={k} hit={false} /></g></svg>
            <span>
              <strong>{T.ships[k].name}</strong>{fresh.includes(k) && <em class="td-new">{T.fresh}</em>}
              <small>{T.shipStats.replace('{hp}', num(d.hp, lang)).replace('{speed}', num(d.speed, lang))}{d.armor ? ` · ${T.shipArmor.replace('{a}', String(d.armor))}` : ''}</small>
              <small>{T.ships[k].desc}</small>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// ---------- Spiel ----------

type Phase = 'intro' | 'play' | 'done';
interface Result { won: boolean; waves: number; coins: number; sunk: number; mode: PirateMode }

const isMap = (x: unknown): x is MapId => typeof x === 'string' && (MAP_IDS as string[]).includes(x);

export function PiratesGame() {
  const { L, f, fill, lang } = useL();
  const T = L.v1.pirates;
  const [phase, setPhase] = useState<Phase>('intro');
  const [, force] = useState(0);
  const [menu, setMenu] = useState<number | null>(null);
  const [pick, setPick] = useState<TowerKind | null>(null);
  const [bpick, setBpick] = useState<0 | 1 | null>(null);
  const [ranges, setRanges] = useState(false);
  const [paused, setPaused] = useState(false);
  // Abbauen braucht einen zweiten Tipp, damit kein Turm aus Versehen verschwindet.
  const [sellArm, setSellArm] = useState<number | null>(null);
  // Dampfwolken blenden weich ein und aus statt bei jedem Schiff am Rand der Reichweite zu springen.
  const clouds = useRef(new Map<number, number>());
  const [result, setResult] = useState<Result | null>(null);
  const [portrait] = useState(() => typeof window !== 'undefined' && window.innerHeight > window.innerWidth * 1.1);
  const done = pirateCampaignDone(game);
  const nextMission = Math.min(PIRATE_MISSIONS - 1, game.pirates.mission);
  const [raidMod] = useState<Exclude<Mod, null>>(() => (['fog', 'hooks', 'ghost'] as const)[Math.floor(Math.random() * 3)]);
  const [raidMap, setRaidMap] = useState<MapId>(() => (isMap(game.pirates.map) ? game.pirates.map : 'harbor'));
  const mode = useRef<PirateMode>(done ? { kind: 'raid' } : { kind: 'mission', idx: nextMission });

  const setup = (pm: PirateMode): { map: MapId; mod: Mod; waves: Wave[] | null; leaves: number } => {
    if (pm.kind === 'mission') { const ms = MISSIONS[pm.idx]; return { map: ms.map, mod: ms.mod, waves: ms.waves, leaves: ms.leaves }; }
    if (pm.kind === 'raid') return { map: raidMap, mod: raidMod, waves: raidWaves(raidMod), leaves: RAID_LEAVES };
    return { map: raidMap, mod: null, waves: null, leaves: RAID_LEAVES };
  };
  const sim = useRef<Sim>(newSim({ ...setup(mode.current), cozy: game.pirates.cozy, bonus: pirateTalents(game) }));
  const s = sim.current;
  const m = mode.current;
  const map = s.map;

  // Hochformat: Karte drehen, damit sie das Handy ausfüllt (Piraten kommen von oben).
  const P = (x: number, y: number): [number, number] => (portrait ? [y, LW - x] : [x, y]);
  const VW = portrait ? LH : LW, VH = portrait ? LW : LH;

  useEffect(() => { setMood('pirates'); return () => { setMoodLevel(0); setMood(null); }; }, []);

  const finish = () => {
    const coins = finishPirates(game, s.cleared, s.won, m);
    setResult({ won: s.won, waves: s.cleared, coins, sunk: s.sunk, mode: m });
    setPhase('done');
    setMoodLevel(0);
    play(s.won ? 'discover' : 'page');
    notify();
  };

  const battleLevel = () => Math.max(0.1, Math.min(1, s.wave / Math.min(s.total, 8)));
  // Pause: Die Zeit steht, Bauen, Verbessern und Reichweiten gehen weiter. Musik wird ruhig.
  const togglePause = (on = !paused) => {
    setPaused(on);
    setMoodLevel(on ? 0 : battleLevel());
    play('page');
  };
  useEffect(() => {
    if (phase !== 'play') return;
    const kd = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
      if (e.key === ' ' || e.key === 'p' || e.key === 'P') { e.preventDefault(); togglePause(); }
    };
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
  });

  const onEvent = (e: SimEvent) => {
    switch (e) {
      case 'wave': setMoodLevel(battleLevel()); break;
      case 'boss': play('alarm'); buzz([60, 60, 60]); break;
      case 'alarm': play('alarm'); break;
      case 'snap': play('snap'); break;
      case 'hit': play('hit'); buzz(60); break;
      case 'cannon': play('cannon'); break;
      case 'boom': play('boom'); break;
      case 'zap': play('zap'); break;
      case 'harpoon': play('harpoon'); break;
      case 'won': case 'lost': finish(); break;
    }
  };

  useFrame((real) => {
    for (let k = 0; k < s.speed; k++) step(s, real, onEvent);
    for (const t of s.towers) {
      const [x, y] = map.pads[t.pad];
      const r = liveStats(s, t).range;
      const on = t.kind === 'steam' && t.stun <= 0 && s.enemies.some((e) => { const [ex, ey] = enemyPos(s, e); return Math.hypot(ex - x, ey - y) <= r; });
      const cur = clouds.current.get(t.pad) ?? 0;
      clouds.current.set(t.pad, Math.max(0, Math.min(1, cur + (on ? real * 5 : -real * 2.5))));
    }
    force((n) => n + 1);
  }, phase === 'play' && !paused, 0.1);

  const start = (pm: PirateMode) => {
    unlockAudio();
    mode.current = pm;
    if (pm.kind !== 'mission') game.pirates.map = raidMap;
    sim.current = newSim({ ...setup(pm), cozy: game.pirates.cozy, bonus: pirateTalents(game) });
    closeMenu();
    setPaused(false);
    setMoodLevel(0.1);
    setPhase('play');
  };

  const openMenu = (i: number | null) => { setMenu(i); setPick(null); setBpick(null); setSellArm(null); };
  const closeMenu = () => openMenu(null);
  const build = (pad: number, kind: TowerKind) => {
    if (!buildTower(s, pad, kind)) return;
    closeMenu();
    play('buy');
    buzz(15);
  };
  const upgrade = (pad: number, branch: 0 | 1 = 0) => {
    const t = s.towers.find((x) => x.pad === pad);
    if (!t || !upgradeTower(s, t, branch)) return;
    setBpick(null);
    setSellArm(null);
    play('upgrade');
    if (t.lvl >= 3) closeMenu();
  };
  const sell = (pad: number) => {
    const t = s.towers.find((x) => x.pad === pad);
    if (!t) return;
    if (sellArm !== pad) { setSellArm(pad); play('page'); return; }
    clouds.current.delete(pad);
    sellTower(s, t);
    closeMenu();
    play('page');
  };

  const wait = piratesCooldownLeft(game);
  const ready = piratesAvailable(game);
  const house = P(...map.house);
  const menuTower = menu !== null ? s.towers.find((t) => t.pad === menu) : undefined;
  const menuPos = menu !== null ? P(...map.pads[menu]) : [0, 0];
  const rot = portrait ? 'matrix(0 -1 1 0 0 600)' : undefined;
  const modeName = m.kind === 'mission' ? T.missions[MISSIONS[m.idx].id].name : m.kind === 'raid' ? T.raidName : T.endlessName;
  const nm = MISSIONS[nextMission];
  const introSetup = setup(done ? { kind: 'raid' } : { kind: 'mission', idx: nextMission });
  // Bauplatz-Menü dockt an der gegenüberliegenden Seite an, damit Bauplatz und Reichweite sichtbar bleiben.
  const dock = portrait ? (menuPos[1] / VH > 0.5 ? 'top' : 'bottom') : (menuPos[0] / VW > 0.5 ? 'left' : 'right');
  // Platz bis zum Bauplatz (in % der Bühne): Das Menü darf den angetippten Turm nie überdecken,
  // sonst landet der Tipp auf Android auf einem Menüknopf (Bauen abgebrochen, Turm abgebaut).
  const PAD_R = 40;
  const room = dock === 'top' ? (menuPos[1] - PAD_R) / VH : dock === 'bottom' ? (VH - menuPos[1] - PAD_R) / VH : dock === 'left' ? (menuPos[0] - PAD_R) / VW : (VW - menuPos[0] - PAD_R) / VW;
  // Bildschirmwackeln als SVG-Verschiebung statt CSS-Animation auf der Bühne (die flackerte auf Android).
  const shakeT = s.shake > 0 && !paused && !settings.reduceMotion ? s.shake : 0;
  const shakeAt = shakeT ? `translate(${Math.round(Math.sin(shakeT * 55) * 3)} ${Math.round(Math.cos(shakeT * 47) * 2)})` : undefined;

  // Vorschau: aktuelle und künftige Reichweite am gewählten Bauplatz.
  const preview: { r: number; now?: number; color: string } | null = (() => {
    if (menu === null) return null;
    if (!menuTower) return pick ? { r: TOWERS[pick].lv[0].range * s.rangeMult, color: RANGE_COLORS[pick] } : null;
    const now = liveStats(s, menuTower).range;
    const next = menuTower.lvl === 1 ? TOWERS[menuTower.kind].lv[1] : menuTower.lvl === 2 && bpick !== null ? TOWERS[menuTower.kind].branch[bpick] : null;
    return { r: next ? next.range * s.rangeMult : now, now: next ? now : undefined, color: RANGE_COLORS[menuTower.kind] };
  })();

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
                  <p class="muted small">{fill(T.mapLine, { name: T.maps[nm.map].name })} · {T.maps[nm.map].desc}</p>
                  {nm.mod && <p class="mod-hint">{T.mods[nm.mod]}</p>}
                </>) : (<>
                  <h3>{T.campaignDone}</h3>
                  <p>{T.raidBrief}</p>
                  <p class="mod-hint">{T.mods[raidMod]}</p>
                </>)}
                <p class="muted">{fill(T.intro, { hp: (game.pirates.cozy ? COZY_SHIELDS : SHIELDS) + pirateTalents(game).shields })}</p>
              </div>
            </div>
            {done && (
              <fieldset class="map-pick">
                <legend>{T.mapPick}</legend>
                {MAP_IDS.map((id) => (
                  <button key={id} type="button" class="map-opt" aria-pressed={raidMap === id} onClick={() => { setRaidMap(id); play('page'); }}>
                    <MiniMap map={MAPS[id]} />
                    <strong>{T.maps[id].name}</strong>
                    <small>{T.maps[id].desc}</small>
                  </button>
                ))}
              </fieldset>
            )}
            <details class="td-guide" open={game.pirates.rounds < 3}>
              <summary>{T.guideTowers}</summary>
              <p class="muted small">{T.guideTowersIntro}</p>
              <ul class="tower-legend">
                {TOWER_KINDS.map((k) => (
                  <li key={k}>
                    <svg viewBox="-26 -30 52 64" aria-hidden="true"><TowerArt kind={k} lvl={1} branch={-1} aim={0} /></svg>
                    <span>
                      <strong>{T.towers[k].name}</strong> <em class="td-role">{T.towers[k].short}</em> · 🍃 {TOWERS[k].cost}<br /><small>{T.towers[k].desc}</small>
                      <small class="td-use">{T.towers[k].use}</small>
                      <small class="td-legend-stats">{TOWERS[k].support
                        ? fill(T.legendSupport, { r: TOWERS[k].lv[0].range, p: Math.round((TOWERS[k].lv[0].buff ?? 0) * 100) })
                        : fill(T.legendStats, { r: TOWERS[k].lv[0].range, d: num(dps(TOWERS[k].lv[0]), lang, 1) })}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </details>
            <details class="td-guide" open={!done && nm.fresh.length > 0}>
              <summary>{T.guideShips}</summary>
              <ShipLegend T={T} lang={lang} kinds={enemiesIn(introSetup.waves)} fresh={done ? [] : nm.fresh} />
            </details>
            <p class="muted small">{T.how}</p>
            <label class="check cozy-toggle">
              <input type="checkbox" checked={game.pirates.cozy} onChange={(e) => { game.pirates.cozy = (e.target as HTMLInputElement).checked; notify(); force((n) => n + 1); }} />
              <span><strong>{T.cozy}</strong> · {T.cozyHint}</span>
            </label>
            <label class="check cozy-toggle">
              <input type="checkbox" checked={!game.pirates.off} onChange={(e) => { setPiratesOff(game, !(e.target as HTMLInputElement).checked); notify(); force((n) => n + 1); }} />
              <span><strong>{T.alarmToggle}</strong> · {T.alarmToggleHint}</span>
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
                <span class="td-hud-label">{s.total === Infinity ? fill(T.waveEndless, { n: Math.max(1, s.wave) }) : fill(T.wave, { n: Math.max(1, s.wave), total: s.total })}</span>
                {s.total !== Infinity && <span class="td-pips" aria-hidden="true">{Array.from({ length: s.total }, (_, i) => <i key={i} class={i < s.cleared ? 'on' : i < s.wave ? 'now' : ''} />)}</span>}
              </span>
              <span class={`td-hud ${s.shields <= 3 ? 'hurry' : ''}`}>
                <span class="td-hud-label">{fill(T.shields, { n: s.shields })}</span>
                <span class="td-bar" aria-hidden="true"><i style={{ width: `${(s.shields / s.max) * 100}%` }} /></span>
              </span>
              <span class="td-hud td-leaves"><span aria-hidden="true">🍃</span> {fill(T.leaves, { n: s.leaves })}</span>
              <button type="button" class="td-speed td-ranges" aria-pressed={ranges} onClick={() => setRanges(!ranges)}>{T.ranges}</button>
              <button type="button" class="td-speed td-pause" aria-pressed={paused} aria-keyshortcuts="Space P" title={T.pauseKey} onClick={() => togglePause()}>{paused ? `▶ ${T.resume}` : `❚❚ ${T.pause}`}</button>
              <button type="button" class="td-speed" aria-pressed={s.speed === 2} onClick={() => { s.speed = s.speed === 1 ? 2 : 1; force((n) => n + 1); }}>{T.speed} ×{s.speed}</button>
            </div>
            <div class={`td-stage ${portrait ? 'portrait' : ''} ${paused ? 'paused' : ''} ${s.shields <= 3 ? 'critical' : ''}`}>
              <svg viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true" onClick={(e) => { if (e.target === e.currentTarget) closeMenu(); }}>
                <Defs />
                <g transform={shakeAt}>
                <g transform={rot} pointer-events="none"><Backdrop map={map} fog={s.mod === 'fog'} /></g>
                <g transform={`translate(${house[0]} ${house[1]})`} pointer-events="none"><HouseArt shields={s.shields} max={s.max} /></g>
                {ranges && s.towers.map((t) => {
                  const [x, y] = P(...map.pads[t.pad]);
                  return <circle key={`r${t.pad}`} cx={x} cy={y} r={liveStats(s, t).range} fill={RANGE_COLORS[t.kind]} fill-opacity="0.05" stroke={RANGE_COLORS[t.kind]} stroke-opacity="0.5" stroke-width="1.5" stroke-dasharray="4 5" pointer-events="none" />;
                })}
                {map.pads.map(([x, y], i) => {
                  const [px, py] = P(x, y);
                  const t = s.towers.find((tw) => tw.pad === i);
                  const r = t ? liveStats(s, t).range : 0;
                  return (
                    <g key={i} transform={`translate(${px} ${py})`} class="td-pad" onClick={(e) => { e.stopPropagation(); openMenu(menu === i ? null : i); play('page'); }}>
                      <Pad selected={menu === i} empty={!t} />
                      {t && t.kind === 'steam' && (clouds.current.get(i) ?? 0) > 0.01 && (
                        <g class="steam-cloud" opacity={clouds.current.get(i)}>
                          <circle r={r} fill={t.lvl >= 3 && t.branch === 1 ? '#FFB08A' : t.lvl >= 3 && t.branch === 0 ? '#BFE7FF' : '#FFFFFF'} fill-opacity="0.07" />
                          {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={Math.cos(k * 1.26) * r * 0.55} cy={Math.sin(k * 1.26) * r * 0.55} r="12" fill="#FFFFFF" fill-opacity="0.12" />)}
                        </g>
                      )}
                      {t && t.buff > 0 && <circle r="30" fill="none" stroke="#9AF0B4" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="2 4" />}
                      {t && <g transform={`translate(0 -3) scale(${t.fired > 0 ? 1.22 : 1.15})`}><TowerArt kind={t.kind} lvl={t.lvl} branch={t.branch} aim={portrait ? t.aim - 90 : t.aim} stun={t.stun > 0} /></g>}
                    </g>
                  );
                })}
                {preview && menu !== null && (
                  <g transform={`translate(${menuPos[0]} ${menuPos[1]})`} pointer-events="none" class="td-preview">
                    {preview.now !== undefined && <circle r={preview.now} fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="3 5" />}
                    <circle r={preview.r} fill={preview.color} fill-opacity="0.1" stroke={preview.color} stroke-opacity="0.9" stroke-width="2.5" stroke-dasharray="8 6" />
                    <text y={-preview.r - 6} class="td-range-label">{fill(T.rangeLabel, { r: Math.round(preview.r) })}</text>
                  </g>
                )}
                {s.chains.map((c) => { const [x, y] = P(c.x, c.y); const [tx, ty] = P(c.tx, c.ty); return <line key={c.id} x1={x} y1={y} x2={tx} y2={ty} stroke="#C9C3E6" stroke-width="3" stroke-dasharray="5 4" opacity={1 - c.t / 0.6} />; })}
                {s.enemies.map((e) => {
                  const [x0, y0] = enemyPos(s, e);
                  const ahead = P(...posAt(map, e.path, e.d + 2));
                  const [x, y] = P(x0, y0);
                  const flip = portrait ? ahead[0] < x - 0.01 : ahead[0] < x0 - 0.01;
                  const def = ENEMIES[e.kind];
                  const hidden = !visible(e);
                  return (
                    <g key={e.id} transform={`translate(${x} ${y})`} opacity={hidden ? 0.28 : 1}>
                      <ellipse cy={18 * def.size} rx={20 * def.size} ry={4 * def.size} fill="#000" fill-opacity="0.25" />
                      <g class="td-bob" style={{ animationDelay: `${(e.id % 7) * 0.13}s` }}>
                        <g transform={`scale(${flip ? def.size : -def.size} ${def.size})`}><ShipArt kind={e.kind} hit={e.hit > 0} /></g>
                      </g>
                      {e.slow > 0.05 && <circle r={22 * def.size} fill="#BFE7FF" fill-opacity="0.16" stroke="#BFE7FF" stroke-opacity="0.4" stroke-width="1.5" />}
                      {e.stun > 0 && <path d={`M${-12 * def.size} ${-30 * def.size} l5 4 l-3 3 l6 3`} stroke="#FFE36E" stroke-width="2.5" fill="none" />}
                      {e.healed > 0 && <circle r={24 * def.size} fill="none" stroke="#9AF0B4" stroke-width="2.5" opacity={e.healed / 0.4} />}
                      {def.heal && <circle r="75" fill="#9AF0B4" fill-opacity="0.04" stroke="#9AF0B4" stroke-opacity="0.25" stroke-dasharray="3 6" />}
                      {!hidden && (<>
                        <rect x={-17 * def.size} y={-34 * def.size - 7} width={34 * def.size} height="6" rx="3" fill="#120E18" stroke="#120E18" stroke-width="1.5" />
                        <rect x={-17 * def.size} y={-34 * def.size - 7} width={34 * def.size * Math.max(0, e.hp / e.max)} height="6" rx="3" fill={e.kind === 'boss' ? '#FF6B5A' : def.armor ? '#C9CCDA' : '#9AF0B4'} />
                        {def.armor ? <path transform={`translate(${-17 * def.size - 7} ${-34 * def.size - 4})`} d="M-4 -4 h8 v3 q0 4 -4 6 q-4 -2 -4 -6 z" fill="#C9CCDA" stroke="#120E18" stroke-width="1.5" /> : null}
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
                  if (sh.kind === 'harpoon') {
                    const [sx, sy] = P(sh.x, sh.y);
                    return (
                      <g key={sh.id}>
                        <line x1={sx} y1={sy} x2={x} y2={y} stroke="#C9C3E6" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.7" />
                        <line x1={bx} y1={by} x2={x} y2={y} stroke="#E8E2D6" stroke-width="4" stroke-linecap="round" />
                      </g>
                    );
                  }
                  return (
                    <g key={sh.id}>
                      <line x1={bx} y1={by} x2={x} y2={y} stroke="#FFD08A" stroke-width="3" stroke-linecap="round" opacity="0.6" />
                      <circle cx={x} cy={y} r="4.5" fill="#2E3150" stroke="#FFD08A" stroke-width="1.5" />
                    </g>
                  );
                })}
                {s.bolts.map((b) => (
                  <polyline key={b.id} points={b.pts.map((pt) => P(...pt).join(',')).join(' ')} fill="none" stroke="#FFE36E" stroke-width="3" stroke-linejoin="round" opacity={1 - b.t / 0.2} class="td-bolt" />
                ))}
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
                {s.floats.map((fl) => { const [x, y] = P(fl.x, fl.y); return <text key={fl.id} x={x} y={y - fl.t * 30} class={`td-float ${fl.tone ?? ''}`} opacity={1 - fl.t / 0.9}>{fl.text}</text>; })}
                </g>
              </svg>
              {menu !== null && (
                <div class={`td-menu card dock-${dock}`} style={{ '--room': `${Math.max(0, room * 100).toFixed(1)}%` }} onClick={(e) => e.stopPropagation()}>
                  {!menuTower && (<>
                    <strong class="td-title">{T.buildTitle}</strong>
                    <div class="td-grid">
                      {TOWER_KINDS.map((k) => (
                        <button key={k} type="button" class="td-opt" aria-pressed={pick === k} onClick={() => { setPick(k); play('page'); }}>
                          <svg viewBox="-26 -30 52 64" aria-hidden="true"><TowerArt kind={k} lvl={1} branch={-1} aim={0} /></svg>
                          <span>{T.towers[k].name}<em class="td-role">{T.towers[k].short}</em><small class={s.leaves < buildCost(s, k) ? 'short' : ''}>🍃 {buildCost(s, k)}</small></span>
                        </button>
                      ))}
                    </div>
                    {pick ? (<>
                      <button type="button" class="btn small primary" disabled={s.leaves < buildCost(s, pick)} onClick={() => build(menu, pick)}>{fill(T.build, { c: buildCost(s, pick) })}</button>
                      <p class="td-desc">{T.towers[pick].desc}</p>
                      <p class="td-desc td-use">{T.towers[pick].use}</p>
                      <StatList T={T} lang={lang} kind={pick} st={{ ...TOWERS[pick].lv[0], range: TOWERS[pick].lv[0].range * s.rangeMult }} />
                    </>) : <p class="muted small">{T.pickHint}</p>}
                  </>)}
                  {menuTower && (() => {
                    const def = TOWERS[menuTower.kind];
                    const cur = baseStats(menuTower);
                    return (<>
                      <strong class="td-title">{menuTower.lvl >= 3 && menuTower.branch >= 0 ? T.branches[menuTower.kind][menuTower.branch].name : T.towers[menuTower.kind].name} {'★'.repeat(menuTower.lvl)}</strong>
                      <p class="td-desc">{menuTower.lvl >= 3 && menuTower.branch >= 0 ? T.branches[menuTower.kind][menuTower.branch].desc : T.towers[menuTower.kind].desc}</p>
                      <StatList T={T} lang={lang} kind={menuTower.kind} st={liveStats(s, menuTower)} buff={menuTower.buff} />
                      {menuTower.lvl === 1 && (<>
                        <button type="button" class="btn small primary" disabled={s.leaves < upCost(s, menuTower.kind, 1)!} onClick={() => upgrade(menu)}>{fill(T.upgrade, { c: upCost(s, menuTower.kind, 1)! })}</button>
                        <span class="td-sub">{T.nextLevel}</span>
                        <StatList T={T} lang={lang} kind={menuTower.kind} st={def.lv[1]} prev={cur} />
                      </>)}
                      {menuTower.lvl === 2 && (<>
                        <span class="td-sub">{fill(T.branchPick, { c: upCost(s, menuTower.kind, 2)! })}</span>
                        {([0, 1] as const).map((b) => (
                          <button key={b} type="button" class="td-opt td-branch" aria-pressed={bpick === b} onClick={() => { setBpick(b); play('page'); }}>
                            <svg viewBox="-26 -30 52 64" aria-hidden="true"><TowerArt kind={menuTower.kind} lvl={3} branch={b} aim={0} /></svg>
                            <span>{T.branches[menuTower.kind][b].name}<small>{T.branches[menuTower.kind][b].desc}</small></span>
                          </button>
                        ))}
                        {bpick !== null && (<>
                          <button type="button" class="btn small primary" disabled={s.leaves < upCost(s, menuTower.kind, 2)!} onClick={() => upgrade(menu, bpick)}>{fill(T.upgradeTo, { name: T.branches[menuTower.kind][bpick].name, c: upCost(s, menuTower.kind, 2)! })}</button>
                          <StatList T={T} lang={lang} kind={menuTower.kind} st={def.branch[bpick]} prev={cur} />
                        </>)}
                      </>)}
                      {menuTower.lvl >= 3 && <span class="muted small">{T.maxed}</span>}
                      <button type="button" class={`btn small ${sellArm === menu ? 'danger' : 'ghost'}`} onClick={() => sell(menu)}>{fill(sellArm === menu ? T.sellConfirm : T.sell, { c: sellValue(s, menuTower) })}</button>
                    </>);
                  })()}
                  <button type="button" class="link-btn small" onClick={closeMenu}>{T.cancel}</button>
                </div>
              )}
              {paused && <div class={`td-paused ${menu !== null && dock === 'top' ? 'low' : ''}`} role="status"><strong>{T.paused}</strong><span>{T.pausedHint}</span></div>}
              {s.breakT > 0 && s.wave < s.total && !paused && (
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
