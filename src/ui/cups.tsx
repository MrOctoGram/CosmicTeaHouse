// Tassen im Tusche-&-Tee-Stil: dieselbe Zeichnung für die Gäste, das Anrichten und das Rezeptbuch.
// Jede Tasse zeigt den Tee darin (Farbe, Temperatur) und die Deko obendrauf.
import { useId } from 'preact/hooks';
import type { JSX } from 'preact';
import { BaseTea, Recipe, Temp } from '../game/data';
import { CupDecor, CupKind, CupPattern, FoamArt, INGREDIENT_TOPPING, SideTreat, ToppingKind, signatureFor } from '../game/engine';

const INK = '#3B2A2F';
const ink = { stroke: INK, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

export const CUP_COLORS = ['#FFF8D6', '#A9D8E0', '#F2B5B0', '#A99BD6', '#9CC08B', '#E9A23B', '#5B7DB8', '#FFFFFF'];
export const TEA_COLORS: Record<BaseTea, string> = { green: '#B5CF8E', black: '#9A5A34', white: '#F1D9A2' };

interface Surface { cx: number; cy: number; rx: number; ry: number }
/** `wall`: Unterkante der geraden Wand, `bottom`: tiefster Punkt der Rundung (für Muster, die der Form folgen). */
interface Geom { body: string; surface: Surface; wall: number; bottom: number; handle?: string; extra?: (color: string, w: number) => JSX.Element;
  /** Gerade, schräge Wand (Glas): Halbbreite oben und unten, statt Rundung. */
  taper?: { y0: number; hw0: number; y1: number; hw1: number } }

/** Form jeder Tasse im 50×50-Raster; `surface` ist die Teeoberfläche, auf der die Deko liegt. */
export const CUP_GEOM: Record<CupKind, Geom> = {
  cup: {
    wall: 28, bottom: 42,
    body: 'M8 18 h28 v10 q0 14 -14 14 q-14 0 -14 -14 z',
    handle: 'M35 22 q10 0 9 8 q-1 7 -9 6',
    surface: { cx: 22, cy: 18, rx: 14, ry: 4.6 },
  },
  saucer: {
    wall: 30, bottom: 42,
    body: 'M12 22 h22 v8 q0 12 -11 12 q-11 0 -11 -12 z',
    handle: 'M33 26 q8 0 7 6 q-1 5 -7 5',
    surface: { cx: 23, cy: 22, rx: 11, ry: 3.8 },
    extra: (_c, w) => <ellipse cx="24" cy="44" rx="20" ry="4" fill="#FBF4E6" stroke={INK} stroke-width={w} />,
  },
  mug: {
    wall: 41, bottom: 46,
    body: 'M10 14 v27 q0 5 5 5 h15 q5 0 5 -5 v-27 z',
    handle: 'M34 21 q11 0 10 9 q-1 8 -10 7',
    surface: { cx: 22.5, cy: 14, rx: 12.5, ry: 4.2 },
  },
  glass: {
    wall: 12, bottom: 46,
    body: 'M12 12 h24 l-3 34 h-18 z',
    surface: { cx: 24, cy: 21, rx: 11.2, ry: 3.2 },
    taper: { y0: 12, hw0: 12, y1: 46, hw1: 9 },
  },
  bowl: {
    wall: 22, bottom: 44,
    body: 'M4 22 h42 q0 22 -21 22 q-21 0 -21 -22 z',
    surface: { cx: 25, cy: 22, rx: 21, ry: 5.8 },
    extra: (_c, w) => <path d="M17 46 h16" fill="none" stroke={INK} stroke-width={w} stroke-linecap="round" />,
  },
  goblet: {
    wall: 14, bottom: 32,
    body: 'M11 14 h28 q0 18 -14 18 q-14 0 -14 -18 z',
    surface: { cx: 25, cy: 14, rx: 14, ry: 4.6 },
    extra: (_c, w) => <path d="M25 32 v8 M16 44 h18" fill="none" stroke={INK} stroke-width={w} stroke-linecap="round" />,
  },
};

/** Ohne eigene Deko zeigt der Tee seine Zutaten als kleine Garnitur. */
const GARNISH_SPOTS = [[-0.45, -0.05], [0.4, 0.1], [0, -0.35], [-0.1, 0.4]];

export interface CupLook { kind: CupKind; color: string; tea: string; temp: Temp; decor?: CupDecor; garnish?: ToppingKind[] }

/** Was ein Gast mit diesem Rezept in der Hand hält: eigene Deko, sonst Garnitur aus den Zutaten. */
export function lookForRecipe(r: Recipe | null, fallback: { kind: CupKind; color: string }, decorOf: (id: string) => CupDecor | undefined): CupLook {
  if (!r) return { ...fallback, tea: TEA_COLORS.black, temp: 'hot' };
  const sig = signatureFor(r);
  const decor = sig ? decorOf(sig.id) : undefined;
  const iced = r.temp === 'iced';
  const kind = decor?.kind ?? (iced && fallback.kind !== 'goblet' ? 'glass' : fallback.kind);
  return {
    kind,
    color: decor ? CUP_COLORS[decor.cup] ?? fallback.color : fallback.color,
    tea: TEA_COLORS[r.base],
    temp: r.temp,
    decor,
    garnish: decor ? undefined : [...new Set(r.ingredients.map((i) => INGREDIENT_TOPPING[i]))].slice(0, 3),
  };
}

/** Normierte Position (-1..1) auf der Teeoberfläche aus SVG-Koordinaten; null außerhalb. */
export function surfacePoint(kind: CupKind, x: number, y: number): { x: number; y: number } | null {
  const s = CUP_GEOM[kind].surface;
  const nx = (x - s.cx) / (s.rx * 0.8);
  const ny = (y - s.cy) / (s.ry * 0.8);
  const d = Math.hypot(nx, ny);
  // Großzügig: Tipps knapp neben dem Tee landen am Rand der Oberfläche.
  if (d > 2.2) return null;
  const k = d > 1 ? 1 / d : 1;
  return { x: nx * k, y: ny * k };
}

/** Halbe Breite des Tassenkörpers auf Höhe y: gerade Wand, darunter die Rundung (quadratische Kurve wie im Pfad). */
function halfWidth(g: Geom, y: number): number {
  if (g.taper) {
    const t = g.taper;
    if (y < t.y0 || y > t.y1) return 0;
    return t.hw0 + ((y - t.y0) / (t.y1 - t.y0)) * (t.hw1 - t.hw0);
  }
  const rx = g.surface.rx;
  if (y <= g.wall) return rx;
  if (y >= g.bottom) return 0;
  const u = Math.sqrt((g.bottom - y) / (g.bottom - g.wall)); // = 1 - t der Kurve
  const t = 1 - u;
  return rx * (1 - t * t);
}

/** Ein Ring um die Tasse auf Höhe y (Seitenhöhe): Halbellipse von Wand zu Wand, so flach wie der Rand
 *  im selben Blickwinkel. So folgen Streifen und Goldrand der Rundung und enden genau an der Kontur. */
function ringPath(g: Geom, y: number): string {
  const s = g.surface;
  const hw = halfWidth(g, y);
  if (hw < 1) return '';
  const ry = s.ry * (hw / s.rx);
  return `M${s.cx - hw - 0.6} ${y} A${hw + 0.6} ${ry} 0 0 0 ${s.cx + hw + 0.6} ${y}`;
}

/** Zwei Farben mischen (t = Anteil von b). */
function mix(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Helle Tassen bekommen farbige statt weiße Streifen, sonst sieht man sie nicht. */
function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, gr = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * gr + 0.114 * b > 215;
}

export function CupArt({ look, large, showSide, ...props }: { look: CupLook; large?: boolean; showSide?: boolean } & JSX.SVGAttributes<SVGSVGElement>) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = CUP_GEOM[look.kind];
  const w = large ? 1.6 : 3;
  const s = g.surface;
  const d = look.decor;
  const pattern: CupPattern = d?.pattern ?? 'plain';
  const art: FoamArt = d?.art ?? 'none';
  const side: SideTreat = showSide ? d?.side ?? 'none' : 'none';
  const hot = look.temp === 'hot' || look.temp === 'boiling';
  const glass = look.kind === 'glass';
  const tk = (s.rx / 44) * (large ? 1.25 : 1.6);
  const toppings = d ? d.toppings : (look.garnish ?? []).map((kind, i) => ({ kind, x: GARNISH_SPOTS[i][0], y: GARNISH_SPOTS[i][1] }));
  const flat = Math.min(1, (s.ry / s.rx) * 1.25);
  const stripe = glass ? (isLight(look.color) ? '#A99BD6' : look.color) : isLight(look.color) ? '#A99BD6' : '#FFFFFF';
  const viewBox = large ? (showSide ? '-1 -4 74 54' : '-1 -4 52 54') : '0 0 50 50';
  return (
    <svg viewBox={viewBox} aria-hidden="true" {...props}>
      <defs>
        <clipPath id={`b${uid}`}><path d={g.body} /></clipPath>
        <clipPath id={`t${uid}`}><ellipse cx={s.cx} cy={s.cy + 0.4} rx={s.rx - (glass ? 0.6 : 1.2)} ry={s.ry - 0.6} /></clipPath>
      </defs>
      {hot && (
        <g class="cup-steam" fill="none" stroke="#FFFFFF" stroke-width={large ? 2 : 2.5} stroke-linecap="round" opacity="0.85">
          <path d={`M${s.cx - 4} ${s.cy - 5} q-3 -4 0 -8`} /><path d={`M${s.cx + 4} ${s.cy - 5} q-3 -4 0 -8`} />
        </g>
      )}
      {look.kind === 'goblet' && <circle cx="25" cy="22" r="15" fill="#FFF8D6" opacity="0.55" />}
      {g.extra?.(look.color, w)}
      {glass && <path d="M30 2 l-4 20" fill="none" stroke={isLight(look.color) ? '#E9A23B' : look.color} stroke-width={large ? 2.4 : 3.5} stroke-linecap="round" />}
      {g.handle && <path d={g.handle} fill="none" stroke={INK} stroke-width={look.kind === 'mug' ? w * 1.3 : w} stroke-linecap="round" />}
      {/* Glas: leicht in der Tassenfarbe getönt, der Tee steht satt darin wie in den anderen Tassen. */}
      <path d={g.body} fill={glass ? mix('#F4FBFD', look.color, 0.28) : look.color} fill-opacity={glass ? 0.92 : 1} />
      {glass && <rect x="0" y={s.cy} width="50" height="30" fill={look.tea} clip-path={`url(#b${uid})`} />}
      {glass && <path d="M15.5 24 l-1.2 18" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.7" />}
      {pattern !== 'plain' && (
        <g clip-path={`url(#b${uid})`} opacity="0.9">
          {pattern === 'dots' && [0, 1, 2].flatMap((row) => {
            const y = s.cy + 5 + row * 7;
            const hw = halfWidth(g, y);
            const ry = s.ry * (hw / s.rx);
            return [-75, -45, -15, 15, 45, 75].map((deg) => {
              const a = ((deg + (row % 2 ? 15 : 0)) * Math.PI) / 180;
              if (Math.abs(a) > 1.4 || hw < 3) return null;
              return <ellipse key={`${row}-${deg}`} cx={s.cx + hw * Math.sin(a)} cy={y + ry * Math.cos(a)} rx={1.8 * Math.max(0.4, Math.cos(a))} ry="1.8"
                fill={stripe} stroke={INK} stroke-width="0.6" />;
            });
          })}
          {pattern === 'stripes' && [0, 1, 2].map((i) => <path key={i} d={ringPath(g, s.cy + 6 + i * 7)} fill="none" stroke={stripe} stroke-width="3" />)}
          {pattern === 'rim' && <path d={ringPath(g, s.cy + 3)} fill="none" stroke="#E9A23B" stroke-width="3.2" />}
        </g>
      )}
      {look.kind === 'mug' && pattern === 'plain' && <path d="M10 27 h25" fill="none" stroke="#FFFFFF" stroke-width="4" />}
      <path d={g.body} fill="none" stroke={INK} stroke-width={w} stroke-linejoin="round" />
      {!glass && <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={look.color} stroke={INK} stroke-width={w} />}
      <ellipse cx={s.cx} cy={s.cy + (glass ? 0 : 0.4)} rx={s.rx - (glass ? 0.4 : 1.8)} ry={s.ry - (glass ? 0 : 1.1)} fill={glass ? mix(look.tea, '#FFFFFF', 0.12) : look.tea} stroke={INK} stroke-width={w * 0.4} />
      {glass && <ellipse cx="24" cy="12" rx="12" ry="2.6" fill="none" stroke={INK} stroke-width={w} />}
      {art !== 'none' && (
        // Schaumbild liegt auf dem Tee und wird auf die Oberfläche zugeschnitten, damit es nie über den Rand ragt.
        <g clip-path={`url(#t${uid})`}>
          <g transform={`translate(${s.cx} ${s.cy + 0.3}) scale(${(s.rx - 2) / 12} ${(s.ry - 1) / 12})`}><Foam art={art} /></g>
        </g>
      )}
      {look.temp === 'iced' && (
        <g {...ink} stroke-width={w * 0.5}>
          <rect x={s.cx - s.rx * 0.55} y={s.cy - 3} width="5" height="5" rx="1.2" fill="#FFFFFF" transform={`rotate(-12 ${s.cx} ${s.cy})`} />
          <rect x={s.cx + s.rx * 0.2} y={s.cy - 2} width="4.5" height="4.5" rx="1.2" fill="#FFFFFF" transform={`rotate(14 ${s.cx} ${s.cy})`} />
        </g>
      )}
      {toppings.length > 0 && (
        // Deko schwimmt flach auf dem Tee: gestaucht wie die Oberfläche und auf sie zugeschnitten.
        <g clip-path={`url(#t${uid})`}>
          {toppings.map((t, i) => (
            <g key={i} transform={`translate(${s.cx + t.x * s.rx * 0.8} ${s.cy + t.y * s.ry * 0.8}) scale(${tk * 1.15} ${tk * 1.15 * flat})`}><Topping kind={t.kind} /></g>
          ))}
        </g>
      )}
      {side !== 'none' && <g transform="translate(62 40)"><Side treat={side} /></g>}
    </svg>
  );
}

function Foam({ art }: { art: FoamArt }) {
  const c = { fill: '#FFF8EC', stroke: '#B08A5A', 'stroke-width': 1.2 } as const;
  switch (art) {
    case 'heart': return <path d="M0 8 q-11 -7 -8 -13 q3 -5 8 0 q5 -5 8 0 q3 6 -8 13 z" {...c} />;
    case 'leaf': return (
      <g {...c}>
        <path d="M0 10 q-10 -8 0 -20 q10 12 0 20 z" />
        <path d="M0 10 V-8 M0 -2 l-5 -3 M0 2 l5 -3 M0 6 l-6 -3" fill="none" stroke="#B08A5A" stroke-width="1.2" />
      </g>
    );
    case 'spiral': {
      const d = 'M0 0 m-1 0 a1.5 1.5 0 1 1 3 0 a3.5 3.5 0 1 1 -7 0 a6 6 0 1 1 12 0 a8.5 8.5 0 1 1 -17 0';
      return <g fill="none" stroke-linecap="round"><path d={d} stroke="#B08A5A" stroke-width="4" /><path d={d} stroke="#FFF8EC" stroke-width="2.4" /></g>;
    }
    case 'star': return <path d="M0 -10 l3 6.5 7 .8 -5.2 4.8 1.5 7 -6.3 -3.6 -6.3 3.6 1.5 -7 -5.2 -4.8 7 -.8 z" {...c} />;
    case 'tulip': return (
      // Schaumbilder werden stark gestaucht (Blick schräg auf den Tee), darum hoch gezeichnet.
      <g {...c}>
        <path d="M-9 10 q0 -9 9 -9 q9 0 9 9 q-9 3 -18 0 z" />
        <path d="M-6.5 1 q0 -8 6.5 -8 q6.5 0 6.5 8 q-6.5 3 -13 0 z" />
        <path d="M-4 -7 q0 -6 4 -6 q4 0 4 6 q-4 2.4 -8 0 z" />
      </g>
    );
    case 'rosetta': return (
      <g {...c}>
        {[10, 5, 0, -5, -10].map((y, i) => {
          const w = 10 - i * 1.6;
          return <path key={y} d={`M${-w} ${y - 3.5} Q0 ${y + 5} ${w} ${y - 3.5} Q0 ${y - 0.5} ${-w} ${y - 3.5} z`} />;
        })}
        <path d="M0 12 V-13" fill="none" stroke-width="1.6" />
      </g>
    );
    case 'moon': return (
      <g {...c}>
        <path d="M3 -9 a9 9 0 1 0 6 15 a7.5 7.5 0 1 1 -6 -15 z" />
        <circle cx="7" cy="-6" r="1.4" /><circle cx="9" cy="1" r="1" />
      </g>
    );
    case 'cat': return (
      <g {...c}>
        <path d="M-8 6 q-1 -10 2 -14 l3 4 q3 -1 6 0 l3 -4 q3 4 2 14 q-8 4 -16 0 z" />
        <circle cx="-3" cy="0" r="1" fill="#B08A5A" stroke="none" /><circle cx="3" cy="0" r="1" fill="#B08A5A" stroke="none" />
        <path d="M-1.4 3 q1.4 1.2 2.8 0" fill="none" />
      </g>
    );
    case 'planet': return (
      <g {...c}>
        <ellipse cx="0" cy="0" rx="6.5" ry="9" />
        <path d="M-11 4 q11 -14 22 -8" fill="none" stroke="#FFF8EC" stroke-width="4" stroke-linecap="round" />
        <path d="M-11 4 q11 -14 22 -8" fill="none" stroke="#B08A5A" stroke-width="1.2" stroke-linecap="round" />
        <circle cx="8" cy="9" r="1.6" /><circle cx="-8" cy="-9" r="1.2" />
      </g>
    );
    default: return null;
  }
}

export function Side({ treat }: { treat: SideTreat }) {
  const s = { stroke: INK, 'stroke-width': 1.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  return (
    <g {...s}>
      <ellipse cx="0" cy="5" rx="11" ry="3" fill="#FBF4E6" />
      {treat === 'cookie' && (<>
        <circle cx="0" cy="0" r="6.5" fill="#E2B36B" />
        <circle cx="-2" cy="-2" r="1" fill={INK} stroke="none" /><circle cx="2.5" cy="0" r="1" fill={INK} stroke="none" /><circle cx="-0.5" cy="2.5" r="1" fill={INK} stroke="none" />
      </>)}
      {treat === 'macaron' && (<>
        <path d="M-6 1 q0 -5 6 -5 q6 0 6 5 z" fill="#F2B5B0" />
        <rect x="-6.5" y="1" width="13" height="2" fill="#FFF8D6" />
        <path d="M-6 3 q0 4 6 4 q6 0 6 -4 z" fill="#F2B5B0" />
      </>)}
      {treat === 'mooncake' && (<>
        <rect x="-6.5" y="-4" width="13" height="9" rx="2.5" fill="#D99A55" />
        <path d="M-2 0.5 a2.5 2.5 0 1 0 4 -2 a2 2 0 1 1 -4 2 z" fill="#FFE08A" stroke-width="0.8" />
      </>)}
      {treat === 'sugar' && (<>
        <rect x="-7" y="-3" width="6" height="6" rx="1" fill="#FFFFFF" />
        <rect x="1" y="-3" width="6" height="6" rx="1" fill="#FFFFFF" />
        <rect x="-3" y="-8.5" width="6" height="6" rx="1" fill="#FFFFFF" />
      </>)}
    </g>
  );
}

export function Topping({ kind }: { kind: ToppingKind }) {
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
    case 'honey': return <path d="M-8 -2 q4 -5 8 0 q4 5 8 0 q-2 6 -6 5 q-1 4 -2 6 q-1 -3 -2 -6 q-4 1 -6 -5 z" fill="#F5BE45" {...s} />;
    case 'pearl': return <g {...s} fill="#5B4A6E"><circle cx="-4" cy="1" r="3.2" /><circle cx="3" cy="-2" r="3.2" /><circle cx="2" cy="5" r="3" /><circle cx="-3.5" cy="0" r="0.9" fill="#FFFFFF" stroke="none" /></g>;
    case 'moon': return <path d="M3 -8 a8 8 0 1 0 5 13 a6.5 6.5 0 1 1 -5 -13 z" fill="#FFF0B3" {...s} />;
    case 'ember': return <g {...s}><path d="M0 -8 q7 6 3 12 q-3 4 -6 0 q-4 -6 3 -12 z" fill="#E86A3A" /><path d="M0 -1 q3 3 1 5 q-2 1 -3 -1 q0 -2 2 -4 z" fill="#FFD34D" stroke-width="1" /></g>;
    case 'sparkle': return <path d="M0 -9 q1.5 7.5 9 9 q-7.5 1.5 -9 9 q-1.5 -7.5 -9 -9 q7.5 -1.5 9 -9 z" fill="#FFFBE0" {...s} />;
    case 'spore': return <g {...s}><path d="M-6 0 q0 -7 6 -7 q6 0 6 7 z" fill="#C8693F" /><path d="M-2 0 v5 h4 v-5" fill="#FBF4E6" /><circle cx="-2" cy="-3" r="1" fill="#FBF4E6" stroke="none" /><circle cx="2.5" cy="-4" r="1" fill="#FBF4E6" stroke="none" /></g>;
    case 'crystal': return <g {...s}><path d="M-5 6 l-2 -8 l4 -6 l3 3 l3 -4 l4 7 l-2 8 z" fill="#C9D7F2" /><path d="M-3 -8 l1 14 M3 -9 l0 15" fill="none" stroke-width="1.2" /></g>;
    case 'moss': return <g {...s} fill="#7FA05A"><circle cx="-4" cy="2" r="4.5" /><circle cx="3" cy="-1" r="5" /><circle cx="4" cy="5" r="3.5" /><circle cx="-1" cy="-2" r="1" fill="#C9E8A2" stroke="none" /><circle cx="4" cy="2" r="1" fill="#C9E8A2" stroke="none" /></g>;
    case 'berry': return <g {...s}><circle cx="-3" cy="2" r="4.5" fill="#B5446E" /><circle cx="4" cy="3" r="4" fill="#B5446E" /><path d="M0 -2 q-1 -5 3 -7 M0 -2 q3 -4 6 -3" fill="none" stroke="#6B8F4E" stroke-width="1.8" /><circle cx="-4.5" cy="0.5" r="1" fill="#FFFFFF" stroke="none" /></g>;
    case 'cloud': return <path d="M-8 4 q-3 -5 2 -7 q1 -5 6 -4 q4 -4 8 1 q4 1 2 6 q1 4 -3 4 h-12 q-4 0 -3 0 z" fill="#FFFFFF" {...s} />;
    case 'wave': return <g {...s}><path d="M-9 1 q3 -6 6 0 t6 0 t6 0" fill="none" stroke="#5B7DB8" stroke-width="2.6" /><path d="M-9 1 q3 -6 6 0 t6 0 t6 0" fill="none" stroke="#A9D8E0" stroke-width="1" /><path d="M-6 6 q3 -4 6 0 t6 0" fill="none" stroke="#5B7DB8" stroke-width="2" /></g>;
    default: return null;
  }
}
