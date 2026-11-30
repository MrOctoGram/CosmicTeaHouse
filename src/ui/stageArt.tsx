// Ausbaustufen sichtbar machen: Jedes Gebäude sieht auf jeder Stufe deutlich anders aus,
// von schlicht (Stufe 1) bis kosmisch mit Sternchen (Stufe 6).
import type { JSX } from 'preact';
import { BuildingId } from '../game/data';

const INK = '#3B2A2F';
const ink = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
type SvgProps = JSX.SVGAttributes<SVGSVGElement>;

/** Kleiner Funkelstern (Mittelpunkt x/y, Radius r). */
export function Spark({ x, y, r, fill = '#FFF3B0' }: { x: number; y: number; r: number; fill?: string }) {
  return <path d={`M${x} ${y - r} q${r * 0.18} ${r * 0.82} ${r} ${r} q${-r * 0.82} ${r * 0.18} ${-r} ${r} q${-r * 0.18} ${-r * 0.82} ${-r} ${-r} q${r * 0.82} ${-r * 0.18} ${r} ${-r} z`} fill={fill} stroke={INK} stroke-width="1.5" stroke-linejoin="round" />;
}

/** Fünfzackiger Stern als Pfad (Mittelpunkt, äußerer Radius). */
export function starPath(cx: number, cy: number, r: number, inner = 0.45): string {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)} `;
  }
  return d + 'z';
}

const KETTLE = ['#C9CED6', '#C9CED6', '#F2B5B0', '#F2B5B0', '#D98A4E', '#F4C542', '#5B7DB8'];
const POT = ['#C8693F', '#C8693F', '#C8693F', '#C8693F', '#E07B54', '#5B7DB8', '#A99BD6'];

export function StagedBuilding({ id, stage, ...props }: { id: BuildingId; stage: number } & SvgProps) {
  const st = Math.max(1, Math.min(6, stage));
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" {...props}>
      <g {...ink}>
        {id === 'kettle' && <Kettle st={st} />}
        {id === 'garden' && <GardenPot st={st} />}
        {id === 'icewell' && <IceWell st={st} />}
        {id === 'drone' && <DroneIcon st={st} />}
        {id === 'lounge' && <LoungeIcon st={st} />}
        {id === 'asteroid' && <AsteroidIcon st={st} />}
        {id === 'caravan' && <CaravanIcon st={st} />}
        {id === 'observatory' && <ObservatoryIcon st={st} />}
        {id === 'portal' && <PortalIcon st={st} />}
      </g>
    </svg>
  );
}

/** Sternwarte: Kuppel wird mit den Stufen größer, bekommt Fernrohr, Licht und am Ende einen Stern. */
function ObservatoryIcon({ st }: { st: number }) {
  const dome = st >= 5 ? '#A99BD6' : st >= 3 ? '#A9D8E0' : '#C9CED6';
  return (
    <>
      {st >= 6 && <circle cx="24" cy="26" r="21" fill="#FFF3B0" opacity="0.45" stroke="none" />}
      <path d="M6 42 q2 -10 18 -11 q16 1 18 11 z" fill="#8A7F99" />
      <rect x="13" y="22" width="22" height="12" fill="#FBF4E6" />
      <path d="M12 22 q0 -14 12 -14 q12 0 12 14 z" fill={dome} />
      {st >= 2 && <path d="M25 13 l14 -9" fill="none" stroke-width="5" />}
      {st >= 2 && <path d="M25 13 l14 -9" fill="none" stroke="#E9A23B" stroke-width="2" />}
      {st >= 3 ? <rect x="20" y="25" width="8" height="9" fill="#FFE08A" /> : <rect x="20" y="25" width="8" height="9" fill="#9AA3B5" />}
      {st >= 4 && <circle cx="8" cy="12" r="2.6" fill="#FFE08A" stroke-width="1.6" />}
      {st >= 6 && <Spark x={41} y={14} r={4} />}
    </>
  );
}

/** Teeportal: der Wirbel bekommt mit den Stufen mehr Farbe und Funkeln. */
function PortalIcon({ st }: { st: number }) {
  const ring = st >= 5 ? '#F2B5B0' : '#A99BD6';
  const swirl = st >= 4 ? '#FFE08A' : '#A9D8E0';
  return (
    <>
      {st >= 6 && <circle cx="24" cy="24" r="22" fill="#FFF3B0" opacity="0.45" stroke="none" />}
      <circle cx="24" cy="24" r="16" fill="#2E2F5B" stroke={ring} stroke-width="6" />
      <circle cx="24" cy="24" r="19.5" fill="none" />
      <path d="M24 13 a11 11 0 0 1 11 11 M24 35 a11 11 0 0 1 -11 -11" fill="none" stroke={swirl} stroke-width="3" />
      {st >= 3 && <path d="M18 21 a6 6 0 0 1 9 -2" fill="none" stroke="#FFFFFF" stroke-width="2.4" />}
      {st >= 2 && <circle cx="24" cy="24" r="2.5" fill="#FFF8D6" stroke="none" />}
      {st >= 6 && <Spark x={40} y={8} r={4} />}
    </>
  );
}

function Kettle({ st }: { st: number }) {
  const body = KETTLE[st];
  return (
    <>
      {st >= 6 && <circle cx="24" cy="26" r="21" fill="#FFF3B0" opacity="0.45" stroke="none" />}
      <path d="M38 22 l6 -4" fill="none" />
      {st >= 4 ? <path d="M15 13 q0 -8 9 -8 q9 0 9 8" fill="none" stroke="#B5832E" stroke-width="4" /> : <path d="M17 12 q0 -6 7 -6 q7 0 7 6" fill="none" />}
      <path d="M10 20 q0 -8 14 -8 q14 0 14 8 v14 q0 6 -14 6 q-14 0 -14 -6 z" fill={body} />
      {st === 1 && <path d="M14 26 h20" fill="none" stroke-width="2" opacity="0.5" />}
      {st >= 2 && (<>
        <circle cx="19" cy="27" r="2" fill={INK} stroke="none" /><circle cx="29" cy="27" r="2" fill={INK} stroke="none" />
        <path d="M21 32 q3 2.5 6 0" fill="none" stroke-width="2" />
      </>)}
      {st >= 3 && <circle cx="24" cy="11" r="3" fill={st >= 5 ? '#FFFFFF' : '#E9A23B'} stroke-width="2" />}
      {st >= 4 && (<><circle cx="15.5" cy="31" r="2.2" fill="#F2B5B0" stroke="none" opacity="0.9" /><circle cx="32.5" cy="31" r="2.2" fill="#F2B5B0" stroke="none" opacity="0.9" /></>)}
      {st === 5 && <g stroke-width="1.5"><circle cx="34" cy="20" r="2" fill="#FFFFFF" /><circle cx="31" cy="18" r="1.6" fill="#F2B5B0" /><circle cx="36.5" cy="17.5" r="1.6" fill="#F2B5B0" /></g>}
      {st >= 6 && (<>
        <path d={starPath(24, 9, 5)} fill="#FFE08A" stroke-width="1.8" />
        <Spark x={14} y={19} r={2.6} /><Spark x={33} y={36} r={2.2} /><Spark x={42} y={10} r={3} />
      </>)}
    </>
  );
}

function GardenPot({ st }: { st: number }) {
  const leaf = st >= 6 ? '#8FA6D9' : '#9CC08B';
  return (
    <>
      {st >= 6 && <circle cx="24" cy="22" r="20" fill="#E9E3FA" opacity="0.6" stroke="none" />}
      {st === 1 && <path d="M24 31 v-7 M24 26 q-5 -1 -6 -5 q5 0 6 5 z" fill={leaf} />}
      {st >= 2 && <path d="M24 30 q-10 -10 -4 -20 q8 8 4 20 M24 30 q8 -14 16 -12 q-2 10 -16 12 M24 30 q-12 -2 -14 -12 q10 0 14 12" fill={leaf} />}
      {st >= 3 && st < 6 && <path d="M24 30 q-4 -14 4 -22" fill="none" stroke-width="2" />}
      {st >= 4 && st < 6 && <g stroke-width="2"><circle cx="28" cy="9" r="4" fill="#F2B5B0" /><circle cx="28" cy="9" r="1.4" fill="#FFE08A" stroke="none" /></g>}
      {st === 5 && <g stroke-width="2"><circle cx="12" cy="17" r="3.4" fill="#FFE08A" /><circle cx="39" cy="17" r="3.4" fill="#FFFFFF" /></g>}
      {st >= 6 && (<>
        <path d={starPath(24, 9, 7)} fill="#FFE08A" stroke-width="2" />
        <Spark x={10} y={14} r={2.6} /><Spark x={40} y={12} r={2.4} />
      </>)}
      <path d={st === 1 ? 'M16 32 h16 l-2 9 h-12 z' : 'M12 30 h24 l-3 12 h-18 z'} fill={POT[st]} />
      {st >= 3 && <path d={st === 1 ? '' : 'M12.6 33 h22.8'} fill="none" stroke-width="2" />}
      {st >= 5 && <g stroke="none" fill="#FFFFFF"><circle cx="18" cy="37.5" r="1.3" /><circle cx="24" cy="37.5" r="1.3" /><circle cx="30" cy="37.5" r="1.3" /></g>}
      {st >= 6 && <path d={starPath(24, 37.5, 2.6)} fill="#FFE08A" stroke-width="1" />}
    </>
  );
}

function IceWell({ st }: { st: number }) {
  const base = st <= 2 ? '#B07A4E' : st <= 4 ? '#9AA3B5' : st === 5 ? '#A9D8E0' : '#5B7DB8';
  return (
    <>
      {st >= 6 && <circle cx="24" cy="24" r="20" fill="#E6F7FA" opacity="0.7" stroke="none" />}
      {st >= 3 && <path d="M24 10 v-6 M20 7 l8 0" fill="none" />}
      <path d={st >= 2 ? 'M14 24 q10 -18 20 0 z' : 'M16 26 l4 -6 l4 4 l4 -5 l4 7 z'} fill="#A9D8E0" />
      {st >= 4 && <path d="M19 22 l3 -8 l3 8 z" fill="#E6F7FA" stroke-width="2" />}
      <path d="M10 40 h28 l-4 -16 h-20 z" fill={base} />
      {st <= 2 && <path d="M11.5 34 h25 M12.8 29 h22.4" fill="none" stroke-width="2" />}
      {(st === 3 || st === 4) && <path d="M17 24 v16 M24 24 v16 M31 24 v16" fill="none" stroke-width="1.8" />}
      {st === 4 && <path d="M12 32 h24" fill="none" stroke="#A9D8E0" stroke-width="3" />}
      {st >= 5 && <path d="M14 30 l4 4 l4 -4 l4 4 l4 -4 l4 4" fill="none" stroke="#FFFFFF" stroke-width="2" />}
      {st >= 6 && (<><path d={starPath(24, 6, 5)} fill="#FFE08A" stroke-width="1.8" /><Spark x={8} y={20} r={2.6} fill="#E6F7FA" /><Spark x={41} y={28} r={2.4} fill="#E6F7FA" /></>)}
    </>
  );
}

function DroneIcon({ st }: { st: number }) {
  const body = st === 1 ? '#C9CED6' : st >= 6 ? '#A99BD6' : st === 5 ? '#F4C542' : '#A9D8E0';
  return (
    <>
      <path d={st >= 4 ? 'M6 8 h14 M28 8 h14 M24 10 v4' : 'M10 8 h28 M24 8 v6'} fill="none" />
      {st >= 4 && <path d="M13 8 v6 M35 8 v6" fill="none" stroke-width="2" />}
      {st >= 6 ? <path d={starPath(24, 24, 13, 0.55)} fill={body} /> : <circle cx="24" cy="24" r="11" fill={body} />}
      {st >= 2 && <rect x="17" y="20" width="14" height="6" rx="3" fill="#2E2F5B" />}
      {st >= 2 && <circle cx="21" cy="22.5" r="1.2" fill="#FFFFFF" stroke="none" />}
      <path d="M16 34 l-4 6 h24 l-4 -6" fill="none" />
      {st >= 3 && <path d="M20 37 h8 v3 q0 4 -4 4 q-4 0 -4 -4 z" fill="#FFF8D6" stroke-width="2" />}
      {st >= 5 && <circle cx="24" cy="12" r="2" fill="#E86A3A" stroke-width="1.5" />}
      {st >= 6 && (<><Spark x={6} y={30} r={2.6} /><Spark x={42} y={26} r={2.2} /></>)}
    </>
  );
}

function LoungeIcon({ st }: { st: number }) {
  return (
    <>
      <rect x="6" y="14" width="36" height="24" rx="8" fill={st >= 5 ? '#F4C542' : '#E9A23B'} />
      <circle cx="18" cy="26" r="6" fill="#2E2F5B" /><circle cx="32" cy="26" r="6" fill="#2E2F5B" />
      {st >= 3 && (<><circle cx="18" cy="26" r="2" fill="#FFE08A" stroke="none" /><circle cx="32" cy="26" r="2" fill="#FFE08A" stroke="none" /></>)}
      <path d="M14 14 v-6 M34 14 v-6" fill="none" />
      {st >= 4 && <path d="M10 36 q14 6 28 0" fill="none" stroke="#C8693F" />}
      {st >= 6 && (<><path d={starPath(14, 6, 4)} fill="#FFE08A" stroke-width="1.5" /><path d={starPath(34, 6, 4)} fill="#FFE08A" stroke-width="1.5" /></>)}
    </>
  );
}

function AsteroidIcon({ st }: { st: number }) {
  return (
    <>
      <path d="M6 32 q0 -16 18 -18 q20 -1 20 14 q-2 14 -20 14 q-18 0 -18 -10 z" fill="#9AA3B5" />
      {st >= 3 && <path d="M14 22 q8 -14 20 -8 q6 4 4 10 z" fill="#E6F7FA" />}
      <circle cx="20" cy="22" r="4" fill="#9CC08B" />{st >= 2 && <circle cx="28" cy="19" r="5" fill="#9CC08B" />}
      {st >= 5 && <circle cx="34" cy="28" r="3" fill="#F2B5B0" stroke-width="2" />}
      {st >= 6 && <Spark x={40} y={12} r={3} />}
    </>
  );
}

function CaravanIcon({ st }: { st: number }) {
  return (
    <>
      <path d="M6 28 q4 -12 20 -12 h10 l8 8 l-8 8 h-10 q-16 0 -20 -4 z" fill={st >= 6 ? '#5B7DB8' : st >= 4 ? '#F2B5B0' : '#A99BD6'} />
      <rect x="16" y="20" width="10" height="8" rx="2" fill="#FFF8D6" />
      {st >= 3 && <circle cx="32" cy="24" r="2.5" fill="#FFF8D6" stroke-width="2" />}
      <path d="M2 24 h4 M2 30 h4" fill="none" stroke="#E9A23B" />
      {st >= 6 && <Spark x={10} y={12} r={3} />}
    </>
  );
}

const LANTERN_TINT = ['#FBF4E6', '#FBF4E6'];

/**
 * Lampions der Teestube-Module: Stufe 1 schlichte Papierlaterne, dann breite Papierlampions mit Rippen,
 * mit Quaste, leuchtend, goldene Kappen mit Funkeln, am Ende kleine leuchtende Sterne.
 */
export function StagedLantern({ color, stage, ...props }: { color: string; stage: number } & SvgProps) {
  const st = Math.max(1, Math.min(6, stage));
  const fill = st === 1 ? LANTERN_TINT[0] : color;
  return (
    <svg viewBox="-4 0 38 50" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M15 0 v7" fill="none" stroke-width="2" />
        {st >= 4 && st < 6 && <ellipse cx="15" cy="21" rx="19" ry="15" fill="#FFF3B0" opacity="0.5" stroke="none" />}
        {st === 1 && (<>
          <rect x="6" y="8" width="18" height="26" rx="2" fill={fill} />
          <path d="M6 16 h18 M6 26 h18" fill="none" stroke-width="1.5" opacity="0.6" />
        </>)}
        {st >= 2 && st <= 5 && (<>
          {/* Papierlampion: breit und weich, helle Rippen, dünne Goldkappen, damit er nach Laterne und nicht nach Kugel aussieht */}
          <rect x="11" y="7" width="8" height="3.5" rx="1.5" fill={st >= 5 ? '#F4C542' : '#E9A23B'} stroke-width="2" />
          <ellipse cx="15" cy="21" rx="14.5" ry="11" fill={fill} />
          {st >= 4 && <ellipse cx="15" cy="21" rx="9" ry="7" fill="#FFF3B0" opacity="0.55" stroke="none" />}
          <g fill="none" stroke="#FFFFFF" stroke-width="1.4" opacity="0.75">
            <path d="M15 10 v22" />
            <path d="M15 10 q-8 11 0 22 M15 10 q8 11 0 22" />
            <path d="M15 10 q-14 11 0 22 M15 10 q14 11 0 22" />
          </g>
          <ellipse cx="15" cy="21" rx="14.5" ry="11" fill="none" />
          <rect x="11" y="31.5" width="8" height="3.5" rx="1.5" fill={st >= 5 ? '#F4C542' : '#E9A23B'} stroke-width="2" />
          {st >= 3 && <path d="M15 35 v4" fill="none" stroke="#E9A23B" stroke-width="2" />}
          {st >= 3 && <path d="M12.5 39 h5 l-1 8 h-3 z" fill={st >= 5 ? '#F4C542' : '#C8693F'} stroke-width="1.5" />}
          {st >= 5 && <Spark x={29} y={10} r={2.6} />}
        </>)}
        {st >= 6 && (<>
          <circle cx="15" cy="24" r="16" fill="#FFF3B0" opacity="0.6" stroke="none" />
          <path d={starPath(15, 25, 15, 0.5)} fill={color} />
          <path d={starPath(15, 25, 6, 0.5)} fill="#FFFBE0" stroke-width="1.5" />
          <Spark x={29} y={9} r={3} />
        </>)}
      </g>
    </svg>
  );
}
