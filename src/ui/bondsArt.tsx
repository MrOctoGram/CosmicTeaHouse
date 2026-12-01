// v1.20 Grafiken im Stil „Tusche & Tee“: Quarz, Funkel, Glimmer, Herz-Sprechblase, Torte, Würfelbecher, Schachbrett, Hochzeitsschmuck.
// Keine CSS-Filter (Safari), nur flache Farben, Verläufe und Tuschelinien.
import type { JSX } from 'preact';
import type { SpeciesId } from '../game/data';
import { Ada, Blubb, Gneis, Ink, Lumid, Zix } from './art';

const INK = '#3B2A2F';
const ink = { stroke: INK, 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
type SvgProps = JSX.SVGAttributes<SVGSVGElement>;

/** Kopfhöhe je Spezies im 200×230-Raster der Gäste (für Partyhütchen). */
export const HEAD_TOP: Record<SpeciesId, number> = { crew: 58, glorbs: 100, vexari: 64, lumids: 86, pebbles: 72, squids: 36, moths: 62, tardis: 70, newts: 76, whales: 60 };

function Crystal({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} {...ink} stroke-width="4">
      <path d="M-14 4 L-18 -14 L-10 -26 L-4 -12 Z" fill="#C9B6F2" />
      <path d="M12 4 L18 -10 L10 -22 L4 -10 Z" fill="#A9D8E0" />
      <path d="M-6 6 L-8 -24 L0 -40 L8 -24 L6 6 Z" fill="#E4D9FF" />
      <path d="M-2 -28 L0 -34" stroke="#FFFFFF" stroke-width="3" />
    </g>
  );
}

/** Quarz: junger Kieseling mit einem Kristall auf dem Kopf (Opa Gneis’ Urenkel). */
export function Quarz({ wedding, ...props }: SvgProps & { wedding?: boolean }) {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <Gneis v={5} x="0" y="0" width="200" height="230" />
      <Crystal x={100} y={76} />
      {wedding && (
        <g {...ink} stroke-width="4">
          <path d="M100 182 L76 170 V194 Z M100 182 L124 170 V194 Z" fill="#3D5A9E" />
          <circle cx="100" cy="182" r="7" fill="#5B7DB8" />
        </g>
      )}
    </svg>
  );
}

/** Funkel: junges Lichtwesen, Nichte von Eins-das-Leuchtet. Zur Hochzeit mit Schleier. */
export function Funkel({ wedding, ...props }: SvgProps & { wedding?: boolean }) {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <Lumid v={5} x="0" y="0" width="200" height="230" />
      <g fill="#FFFFFF" stroke={INK} stroke-width="3">
        <path d="M150 104 l4 -10 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 z" />
        <path d="M44 132 l3 -7 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 z" />
      </g>
      {wedding && (
        <g>
          <path d="M100 66 Q56 80 46 168 Q72 150 100 146 Q128 150 154 168 Q144 80 100 66 Z" fill="#FFFFFF" fill-opacity="0.55" stroke={INK} stroke-width="3" stroke-linejoin="round" />
          <g {...ink} stroke-width="3">
            <circle cx="88" cy="74" r="7" fill="#F2B5B0" /><circle cx="100" cy="68" r="7" fill="#FFF8D6" /><circle cx="112" cy="74" r="7" fill="#F2B5B0" />
          </g>
        </g>
      )}
    </svg>
  );
}

/** Glimmer: ein winziger leuchtender Kiesel. */
export function Glimmer(props: SvgProps) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" {...props}>
      <defs>
        <radialGradient id="glimmer-glow"><stop offset="0" stop-color="#FFF3B0" stop-opacity="0.9" /><stop offset="1" stop-color="#FFF3B0" stop-opacity="0" /></radialGradient>
      </defs>
      <circle cx="30" cy="34" r="28" fill="url(#glimmer-glow)" />
      <g {...ink} stroke-width="3">
        <path d="M30 18 C44 18 48 28 48 38 C48 50 40 54 30 54 C20 54 12 50 12 38 C12 28 16 18 30 18 Z" fill="#E6DCC6" />
        <path d="M26 20 L28 10 L32 6 L34 12 L33 20" fill="#E4D9FF" stroke-width="2.4" />
      </g>
      <circle cx="24" cy="36" r="2.6" fill={INK} /><circle cx="36" cy="36" r="2.6" fill={INK} />
      <path d="M27 43 q3 3 6 0" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
      <ellipse cx="19" cy="42" rx="3.5" ry="2" fill="#F2B5B0" /><ellipse cx="41" cy="42" rx="3.5" ry="2" fill="#F2B5B0" />
    </svg>
  );
}

/** Quarz und Funkel zusammen (Album-Foto der Teehochzeit). */
export function CoupleArt({ wedding, ...props }: SvgProps & { wedding?: boolean }) {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      {wedding && (
        <g fill="none" stroke-width="7" stroke-linecap="round" opacity="0.85">
          <path d="M20 150 Q100 10 180 150" stroke="#F2B5B0" />
          <path d="M30 152 Q100 30 170 152" stroke="#FFE08A" />
          <path d="M40 154 Q100 50 160 154" stroke="#A9D8E0" />
        </g>
      )}
      <Quarz wedding={wedding} x="-4" y="78" width="118" height="136" />
      <Funkel wedding={wedding} x="88" y="66" width="118" height="136" />
      <Heart x={100} y={44} s={0.9} />
    </svg>
  );
}

/** Alle sechs Stammgäste beisammen (Album-Foto). */
export function StammtischArt(props: SvgProps) {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <Gneis x="-6" y="30" width="80" height="92" />
      <Lumid x="60" y="18" width="80" height="92" />
      <Ink x="126" y="30" width="80" height="92" />
      <Ada x="-6" y="118" width="84" height="97" />
      <Blubb x="58" y="124" width="84" height="97" />
      <Zix x="122" y="118" width="84" height="97" />
    </svg>
  );
}

export function Heart({ x, y, s = 1, fill = '#E8826F' }: { x: number; y: number; s?: number; fill?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 14 C-22 0 -18 -16 -8 -16 C-3 -16 0 -12 0 -8 C0 -12 3 -16 8 -16 C18 -16 22 0 0 14 Z" fill={fill} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />;
}

/** Sprechblase mit Herz (Freundschaftsszene wartet). */
export function HeartBubbleArt() {
  return (
    <svg viewBox="0 0 40 34" width="40" height="34" aria-hidden="true">
      <path d="M4 4 h32 v18 h-18 l-8 8 v-8 h-6 z" fill="#FFF0F3" stroke={INK} stroke-width="3" stroke-linejoin="round" />
      <path d="M20 19 C11 13 12 7 16 7 C18 7 20 9 20 10.5 C20 9 22 7 24 7 C28 7 29 13 20 19 Z" fill="#E8826F" stroke={INK} stroke-width="2" stroke-linejoin="round" />
    </svg>
  );
}

/** Sprechblase mit Torte (Geburtstag). */
export function CakeBubbleArt() {
  return (
    <svg viewBox="0 0 40 34" width="40" height="34" aria-hidden="true">
      <path d="M4 4 h32 v18 h-18 l-8 8 v-8 h-6 z" fill="#FFF8D6" stroke={INK} stroke-width="3" stroke-linejoin="round" />
      <path d="M12 19 v-6 h16 v6 z" fill="#F2B5B0" stroke={INK} stroke-width="2" stroke-linejoin="round" />
      <path d="M20 13 v-4" stroke={INK} stroke-width="2" stroke-linecap="round" /><path d="M20 6 q2 1.5 0 3 q-2 -1.5 0 -3" fill="#FFB45A" stroke="none" />
    </svg>
  );
}

/** Partyhütchen über einem Gast (gleiches Raster wie die Gästegrafik). */
export function PartyHat({ top }: { top: number }) {
  return (
    <svg class="party-hat" viewBox="0 0 200 230" aria-hidden="true">
      <g {...ink} stroke-width="4">
        <path d={`M76 ${top + 6} L100 ${top - 46} L124 ${top + 6} Z`} fill="#A99BD6" />
        <path d={`M84 ${top - 12} L116 ${top - 12} M90 ${top - 26} L110 ${top - 26}`} stroke="#FFE08A" stroke-width="5" />
        <circle cx="100" cy={top - 50} r="8" fill="#F2B5B0" />
      </g>
    </svg>
  );
}

export function CakeArt(props: SvgProps) {
  return (
    <svg viewBox="0 0 80 64" aria-hidden="true" {...props}>
      <g {...ink} stroke-width="3.5">
        <ellipse cx="40" cy="58" rx="34" ry="5" fill="#FFFFFF" />
        <path d="M12 56 V34 Q40 26 68 34 V56 Z" fill="#F9E1DE" />
        <path d="M12 38 q7 6 14 0 q7 6 14 0 q7 6 14 0 q7 6 14 0" fill="none" stroke="#E8826F" stroke-width="4" />
        <path d="M20 30 V20 M40 28 V16 M60 30 V20" stroke-width="3" />
      </g>
      <g fill="#FFB45A">
        <path d="M20 12 q4 4 0 7 q-4 -3 0 -7" /><path d="M40 8 q4 4 0 7 q-4 -3 0 -7" /><path d="M60 12 q4 4 0 7 q-4 -3 0 -7" />
      </g>
    </svg>
  );
}

export function DiceCupArt(props: SvgProps) {
  return (
    <svg viewBox="0 0 70 56" aria-hidden="true" {...props}>
      <g {...ink} stroke-width="3.5">
        <path d="M6 50 L12 14 H34 L40 50 Z" fill="#C8693F" />
        <path d="M10 26 H36" stroke="#E9A23B" stroke-width="4" />
        <rect x="44" y="34" width="18" height="18" rx="4" fill="#FFFFFF" transform="rotate(-10 53 43)" />
      </g>
      <g fill={INK}><circle cx="49" cy="40" r="2" /><circle cx="54" cy="44" r="2" /><circle cx="58" cy="48" r="2" /></g>
    </svg>
  );
}

export function ChessArt({ move = 1, ...props }: SvgProps & { move?: number }) {
  const squares = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if ((r + c) % 2) squares.push(<rect key={`${r}${c}`} x={6 + c * 10} y={18 + r * 7} width="10" height="7" fill="#6B4430" />);
  // Ein paar Figuren; mit jedem Zug rückt eine ein Stück weiter.
  const shift = (move % 5) * 2;
  return (
    <svg viewBox="0 0 72 52" aria-hidden="true" {...props}>
      <path d="M2 16 H70 L66 48 H6 Z" fill="#E9D8A6" stroke={INK} stroke-width="3" stroke-linejoin="round" />
      <g transform="skewX(-6) translate(4 0)">{squares}</g>
      <g {...ink} stroke-width="2.4">
        <path d={`M${14 + shift} 30 q-4 -8 0 -12 q4 4 0 12 z`} fill="#FFFFFF" />
        <path d="M30 34 v-10 h6 v10 z" fill="#FFFFFF" />
        <path d={`M${50 - shift} 28 q-4 -8 0 -12 q4 4 0 12 z`} fill="#3B3F5C" />
        <path d="M58 36 v-12 l3 -4 l3 4 v12 z" fill="#3B3F5C" />
      </g>
      <path d="M58 6 q6 6 2 10" fill="none" stroke="#9CC08B" stroke-width="3" stroke-linecap="round" />
    </svg>
  );
}

/** Girlande aus kleinen Teetassen und Herzen quer über den Laden (Hochzeitstag). */
export function WeddingGarland() {
  const items = Array.from({ length: 13 }, (_, i) => i);
  return (
    <svg class="wedding-garland" viewBox="0 0 800 70" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 6 Q200 56 400 26 Q600 -2 800 44" fill="none" stroke={INK} stroke-width="2.5" />
      {items.map((i) => {
        const x = 30 + i * 60;
        const t = x / 800;
        const y = t < 0.5 ? 6 + (1 - Math.abs(t - 0.25) / 0.25) * 34 + t * 40 : 26 - (1 - Math.abs(t - 0.75) / 0.25) * 14 + (t - 0.5) * 72;
        return i % 2 ? (
          <Heart key={i} x={x} y={y + 14} s={0.62} fill={i % 4 === 1 ? '#F2B5B0' : '#E8826F'} />
        ) : (
          <g key={i} transform={`translate(${x} ${y + 8})`} {...ink} stroke-width="2.5">
            <path d="M-9 0 h18 v6 q0 9 -9 9 q-9 0 -9 -9 z" fill={['#A9D8E0', '#FFE08A', '#A99BD6', '#9CC08B'][(i / 2) % 4]} />
            <path d="M9 3 q6 0 5 5 q-1 4 -6 3" fill="none" />
          </g>
        );
      })}
    </svg>
  );
}
