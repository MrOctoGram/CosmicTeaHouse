// v1.20 Zeichnungen für Feste: Festgäste, Fundstücke, Feststücke im Laden, vor der Tür und im Fenster.
// Stil „Tusche & Tee“: runde dunkelbraune Linie, flache Farben. Keine CSS-Filter (Safari).
import type { JSX } from 'preact';
import type { FestId, WeekId } from '../game/festivals';
import { starPath } from './stageArt';

const INK = '#3B2A2F';
const ink = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
type SvgProps = JSX.SVGAttributes<SVGSVGElement>;

// ---------- Festgäste (120 × 150 wie Monsieur Infusé) ----------

/** Frau Flocke: alte Schneewolke mit Brille, Schal und Strickzeug. */
export function MrsFlurry(props: SvgProps) {
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M36 128 v10 M84 128 v10" fill="none" />
        <ellipse cx="34" cy="140" rx="9" ry="5" fill="#8A5A3C" /><ellipse cx="86" cy="140" rx="9" ry="5" fill="#8A5A3C" />
        <path d="M22 118 q-16 -6 -12 -26 q-14 -16 4 -34 q-2 -26 26 -28 q14 -22 40 -8 q26 -4 30 22 q18 14 4 34 q8 22 -14 30 q-30 14 -78 10 z" fill="#FFFFFF" />
        <path d="M30 40 q10 -6 18 2 M70 30 q10 -4 16 4" fill="none" stroke="#A9D8E0" stroke-width="2.5" />
        {/* Brille, Augen, Wangen */}
        <circle cx="47" cy="66" r="9" fill="#FFFFFF" fill-opacity="0.4" stroke-width="2.5" /><circle cx="73" cy="66" r="9" fill="#FFFFFF" fill-opacity="0.4" stroke-width="2.5" />
        <path d="M56 66 h8" fill="none" stroke-width="2.5" />
        <g class="eyes"><circle cx="47" cy="67" r="3" fill={INK} stroke="none" /><circle cx="73" cy="67" r="3" fill={INK} stroke="none" /></g>
        <circle cx="38" cy="80" r="5" fill="#F2B5B0" stroke="none" /><circle cx="82" cy="80" r="5" fill="#F2B5B0" stroke="none" />
        <path d="M52 82 q8 7 16 0" fill="none" stroke-width="2.5" />
        {/* Schal */}
        <path d="M30 92 q30 12 60 0 l2 10 q-32 14 -64 0 z" fill="#C8693F" />
        <path d="M76 100 l6 22 l-10 2 l-4 -20" fill="#C8693F" />
        <path d="M40 96 v8 M52 99 v8 M64 99 v8" fill="none" stroke="#FBF4E6" stroke-width="2" />
        {/* Stricknadeln mit Wollknäuel */}
        <path d="M14 104 l30 -14 M16 92 l26 12" fill="none" stroke="#8A5A3C" stroke-width="2.5" />
        <path d="M24 98 q6 6 12 0 q6 -6 10 2" fill="none" stroke="#5B7DB8" stroke-width="4" />
        <circle cx="100" cy="122" r="9" fill="#5B7DB8" />
        <path d="M94 118 q6 4 12 0 M93 124 q7 4 14 0" fill="none" stroke="#A9D8E0" stroke-width="1.6" />
      </g>
      <g fill="#A9D8E0">
        <path d={starPath(104, 30, 5, 0.3)} /><path d={starPath(14, 50, 4, 0.3)} /><path d={starPath(110, 70, 3.5, 0.3)} />
      </g>
    </svg>
  );
}

/** Sencha: Schnecke mit einem winzigen Teegarten auf dem Haus. */
export function Sencha(props: SvgProps) {
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true" {...props}>
      <g {...ink}>
        {/* Körper */}
        <path d="M8 132 q0 -10 14 -12 h66 q14 0 18 -16 l4 -36 q2 -10 10 -8 q4 22 -4 52 q-6 26 -30 30 h-66 q-12 0 -12 -10 z" fill="#E7D9A8" />
        <path d="M104 60 l-6 -24 M112 60 l6 -24" fill="none" stroke-width="2.5" />
        <circle cx="97" cy="33" r="5" fill="#FFFFFF" /><circle cx="119" cy="33" r="5" fill="#FFFFFF" />
        <circle cx="98" cy="34" r="2.2" fill={INK} stroke="none" /><circle cx="118" cy="34" r="2.2" fill={INK} stroke="none" />
        <circle cx="108" cy="80" r="3.5" fill="#F2B5B0" stroke="none" />
        <path d="M104 88 q5 4 10 0" fill="none" stroke-width="2.5" />
        {/* Haus */}
        <circle cx="54" cy="94" r="34" fill="#C8693F" />
        <path d="M54 94 m0 -20 a20 20 0 1 1 -18 12 a12 12 0 1 1 12 -10 a5 5 0 1 1 6 6" fill="none" stroke="#8A5A3C" stroke-width="3" />
        {/* Teegarten obendrauf: Reihen von Teesträuchern */}
        <path d="M24 72 q30 -22 62 0" fill="none" stroke="#6B7F5A" stroke-width="2" />
        <g fill="#7FA66A">
          <ellipse cx="32" cy="64" rx="9" ry="7" /><ellipse cx="48" cy="56" rx="10" ry="8" /><ellipse cx="64" cy="56" rx="10" ry="8" /><ellipse cx="78" cy="64" rx="9" ry="7" />
        </g>
        <g fill="#B7D79E" stroke-width="1.5"><ellipse cx="40" cy="48" rx="6" ry="5" /><ellipse cx="58" cy="44" rx="6" ry="5" /><ellipse cx="72" cy="50" rx="5" ry="4" /></g>
        <path d="M58 40 q2 -10 8 -12 q-2 8 -8 12" fill="#B7D79E" stroke-width="1.5" />
      </g>
    </svg>
  );
}

/** Pip: ein kleiner gefallener Stern. Leuchtet heller, je weiter die Geschichte ist. */
export function Pip({ glow = 0, ...props }: SvgProps & { glow?: number }) {
  const body = glow >= 2 ? '#FFE08A' : glow === 1 ? '#F4E3A6' : '#E3DCC2';
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true" {...props}>
      {glow > 0 && <circle cx="60" cy="86" r={34 + glow * 8} fill="#FFF3B0" fill-opacity={0.25 + glow * 0.12} />}
      <g {...ink}>
        <path d="M50 124 v12 M70 124 v12" fill="none" />
        <ellipse cx="48" cy="138" rx="7" ry="4" fill={INK} /><ellipse cx="72" cy="138" rx="7" ry="4" fill={INK} />
        <path d={starPath(60, 88, 44, 0.52)} fill={body} stroke-width="4" />
        <g class="eyes"><circle cx="51" cy="86" r="3.6" fill={INK} stroke="none" /><circle cx="69" cy="86" r="3.6" fill={INK} stroke="none" /></g>
        <circle cx="44" cy="96" r="4" fill="#F2B5B0" stroke="none" /><circle cx="76" cy="96" r="4" fill="#F2B5B0" stroke="none" />
        <path d={glow >= 1 ? 'M54 98 q6 6 12 0' : 'M55 100 q5 -3 10 0'} fill="none" stroke-width="2.5" />
        <path d="M88 40 q10 -4 18 -16" fill="none" stroke="#A9D8E0" stroke-width="2" stroke-dasharray="3 5" />
      </g>
    </svg>
  );
}

/** Yue: Kaninchen vom Mond mit einer Laterne. */
export function Yue({ lit = false, ...props }: SvgProps & { lit?: boolean }) {
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M40 40 q-10 -34 4 -38 q12 0 8 40 z" fill="#FFFFFF" /><path d="M44 36 q-4 -22 2 -28" fill="none" stroke="#F2B5B0" stroke-width="3" />
        <path d="M64 40 q4 -36 18 -34 q12 4 -6 42 z" fill="#FFFFFF" /><path d="M70 36 q4 -20 10 -24" fill="none" stroke="#F2B5B0" stroke-width="3" />
        <path d="M24 136 q-6 -40 10 -64 q-6 -30 26 -32 q32 2 26 32 q16 24 10 64 z" fill="#FFFFFF" />
        <ellipse cx="44" cy="138" rx="12" ry="5" fill="#FFFFFF" /><ellipse cx="78" cy="138" rx="12" ry="5" fill="#FFFFFF" />
        <g class="eyes"><circle cx="49" cy="62" r="3.4" fill={INK} stroke="none" /><circle cx="71" cy="62" r="3.4" fill={INK} stroke="none" /></g>
        <circle cx="42" cy="72" r="5" fill="#F2B5B0" stroke="none" /><circle cx="78" cy="72" r="5" fill="#F2B5B0" stroke="none" />
        <path d="M56 70 l4 3 l4 -3 M60 73 v4 q-4 4 -8 1 M60 77 q4 4 8 1" fill="none" stroke-width="2.2" />
        <path d="M34 100 q20 10 52 0" fill="none" stroke="#C8693F" stroke-width="5" />
        {/* Laterne an einem Stab */}
        <path d="M86 108 l16 -30" fill="none" stroke="#8A5A3C" stroke-width="3" />
        <path d="M102 78 v6" fill="none" stroke-width="2" />
        {lit && <circle cx="102" cy="96" r="20" fill="#FFE08A" fill-opacity="0.35" stroke="none" />}
        <ellipse cx="102" cy="96" rx="13" ry="12" fill={lit ? '#E86A3A' : '#B9A9A0'} />
        <path d="M95 85 q-4 11 0 22 M109 85 q4 11 0 22" fill="none" stroke-width="1.6" />
        <rect x="97" y="82" width="10" height="4" rx="1" fill="#E9A23B" stroke-width="2" /><rect x="97" y="106" width="10" height="4" rx="1" fill="#E9A23B" stroke-width="2" />
        <path d="M102 110 v8" fill="none" stroke="#E9A23B" stroke-width="2" />
      </g>
    </svg>
  );
}

export function FestGuestArt({ fest, step = 0, ...props }: SvgProps & { fest: FestId; step?: number }) {
  if (fest === 'winter') return <MrsFlurry {...props} />;
  if (fest === 'blossom') return <Sencha {...props} />;
  if (fest === 'meteor') return <Pip glow={Math.min(2, step)} {...props} />;
  return <Yue lit={step >= 2} {...props} />;
}

// ---------- Fundstücke und Festsymbole ----------

export function FestToken({ fest, ...props }: SvgProps & { fest: FestId }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" {...props}>
      <g {...ink} stroke-width="2.5">
        {fest === 'winter' && (<>
          <path d="M24 4 v40 M6.7 14 l34.6 20 M6.7 34 l34.6 -20" fill="none" stroke="#5B7DB8" stroke-width="4.5" />
          <path d="M24 4 v40 M6.7 14 l34.6 20 M6.7 34 l34.6 -20" fill="none" stroke="#E6F7FA" stroke-width="2" />
          <path d="M18 8 l6 5 l6 -5 M18 40 l6 -5 l6 5" fill="none" stroke="#5B7DB8" stroke-width="2.5" />
          <circle cx="24" cy="24" r="5" fill="#E6F7FA" />
        </>)}
        {fest === 'blossom' && (<>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="24" cy="12" rx="8" ry="11" fill="#F7C6D3" transform={`rotate(${a} 24 24)`} />)}
          <circle cx="24" cy="24" r="5" fill="#FFE08A" />
        </>)}
        {fest === 'meteor' && (<>
          <path d="M30 18 L4 44" fill="none" stroke="#A9D8E0" stroke-width="5" />
          <path d={starPath(31, 17, 14, 0.45)} fill="#FFE08A" />
          <circle cx="28" cy="17" r="1.6" fill={INK} stroke="none" /><circle cx="34" cy="17" r="1.6" fill={INK} stroke="none" />
        </>)}
        {fest === 'lantern' && (<>
          <path d="M24 2 v6" fill="none" />
          <rect x="17" y="7" width="14" height="5" rx="1.5" fill="#E9A23B" />
          <ellipse cx="24" cy="25" rx="15" ry="14" fill="#E86A3A" />
          <path d="M16 13 q-6 12 0 24 M32 13 q6 12 0 24 M24 11 v28" fill="none" stroke-width="1.6" />
          <rect x="17" y="38" width="14" height="5" rx="1.5" fill="#E9A23B" />
          <path d="M24 43 v4" fill="none" stroke="#E9A23B" />
        </>)}
      </g>
    </svg>
  );
}

/** Symbole der Wochenereignisse (für Kalender, Stempel und Postkarten). */
export function WeekIcon({ id, ...props }: SvgProps & { id: WeekId }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" {...props}>
      <g {...ink} stroke-width="2.5">
        {id === 'comet' && (<><path d="M30 18 L6 42" fill="none" stroke="#A99BD6" stroke-width="5" /><path d={starPath(31, 17, 13)} fill="#FFE08A" /></>)}
        {id === 'orders' && (<><rect x="10" y="6" width="28" height="36" rx="3" fill="#FFFDF6" /><path d="M16 16 h16 M16 23 h16 M16 30 h10" fill="none" /><path d="M30 34 l4 4 l8 -10" fill="none" stroke="#5E8A45" stroke-width="3.5" /></>)}
        {id === 'garden' && (<><path d="M12 30 h24 l-3 14 h-18 z" fill="#C8693F" /><path d="M24 30 v-12" fill="none" stroke="#5E8A45" /><path d="M24 22 q-12 -2 -12 -12 q10 0 12 10 z" fill="#9CC08B" /><path d="M24 20 q10 -4 12 -12 q-10 0 -12 10 z" fill="#B7D79E" /></>)}
        {id === 'regular' && (<><path d="M24 40 q-18 -10 -18 -22 q0 -10 9 -10 q6 0 9 6 q3 -6 9 -6 q9 0 9 10 q0 12 -18 22 z" fill="#F2B5B0" /></>)}
        {id === 'fishing' && (<><path d="M8 26 q12 -14 26 -4 l8 -6 v16 l-8 -6 q-14 10 -26 0 z" fill="#E9A23B" /><circle cx="16" cy="23" r="2.2" fill={INK} stroke="none" /></>)}
        {id === 'bakery' && (<><circle cx="24" cy="25" r="16" fill="#E9B872" /><circle cx="19" cy="20" r="2.6" fill="#6B4430" /><circle cx="29" cy="19" r="2.2" fill="#6B4430" /><circle cx="28" cy="31" r="2.6" fill="#6B4430" /><circle cx="17" cy="30" r="1.8" fill="#6B4430" /></>)}
        {id === 'critic' && (<><rect x="12" y="6" width="24" height="34" rx="2" fill="#FFFDF6" /><path d={starPath(24, 20, 7)} fill="#FFE08A" stroke-width="1.8" /><path d="M17 32 h14" fill="none" /></>)}
        {id === 'teapot' && (<><path d="M10 22 q0 -8 14 -8 q14 0 14 8 v10 q0 8 -14 8 q-14 0 -14 -8 z" fill="#9CC08B" /><path d="M38 24 q8 0 6 8 q-2 4 -6 4" fill="none" /><path d="M10 26 q-6 -4 -6 -10" fill="none" /><path d="M18 14 q6 -6 12 0" fill="#E9A23B" /><circle cx="24" cy="9" r="2.5" fill="#F2B5B0" /></>)}
      </g>
    </svg>
  );
}

// ---------- Fensterblick ----------

const SNOW = [[318, 40], [352, 80], [380, 20], [420, 60], [452, 30], [486, 72], [334, 120], [400, 100], [466, 120], [430, 150], [360, 160], [500, 150], [310, 190], [450, 190]];
const PETALS = [[310, 60], [350, 30], [400, 70], [440, 40], [480, 90], [330, 140], [420, 130], [470, 170], [370, 190]];
const LANTERNS = [[330, 230, 0.8], [372, 260, 1], [420, 240, 0.7], [460, 270, 0.9], [496, 240, 0.6], [350, 290, 0.7]];

/** Liegt im runden Fenster (innerhalb des Ausschnitts). */
export function FestWindowFx({ fest, moonItem }: { fest: FestId; moonItem?: boolean }) {
  if (fest === 'winter') return (
    <g class="fx-snow" fill="#FFFFFF" stroke="#A9D8E0" stroke-width="1">
      {SNOW.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y - 60})`}><circle class="fx-fall" style={{ animationDelay: `${-(i * 0.9) % 8}s`, animationDuration: `${7 + (i % 4)}s` }} r={i % 3 ? 3 : 4.5} /></g>)}
      <path d="M296 238 Q400 214 504 238 L504 260 L296 260 Z" fill="#FFFFFF" stroke="none" opacity="0.9" />
    </g>
  );
  if (fest === 'blossom') return (
    <g class="fx-petals">
      {PETALS.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y - 40})`}><ellipse class="fx-drift" style={{ animationDelay: `${-(i * 1.3) % 9}s`, animationDuration: `${8 + (i % 3)}s` }} rx="5" ry="3" fill={i % 2 ? '#F7C6D3' : '#FBE0E8'} stroke="#C97A93" stroke-width="1" /></g>)}
    </g>
  );
  if (fest === 'meteor') return (
    <g class="fx-meteors" stroke-linecap="round">
      {[[300, 40], [360, 20], [420, 60], [330, 110], [460, 30], [390, 140]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}><g class="fx-streak" style={{ animationDelay: `${-(i * 1.1)}s`, animationDuration: `${3.2 + (i % 3) * 0.7}s` }}>
          <path d="M0 0 l-34 -16" stroke="#FFF3B0" stroke-width="3" /><circle r="3" fill="#FFFFFF" />
        </g></g>
      ))}
    </g>
  );
  return (
    <g class="fx-lanterns">
      {!moonItem && <circle cx="460" cy="86" r="24" fill="#FFF3B0" stroke={INK} stroke-width="3" />}
      {LANTERNS.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}><g class="fx-rise" style={{ animationDelay: `${-(i * 2.3) % 14}s`, animationDuration: `${12 + (i % 3) * 2}s` }}>
          <circle r="14" fill="#FFE08A" opacity="0.35" />
          <path d="M-8 -9 h16 l-2 18 h-12 z" fill="#E86A3A" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
          <path d="M-5 9 h10" stroke="#FFE08A" stroke-width="2" />
        </g></g>
      ))}
    </g>
  );
}

/** Der große Mond (Feststück „Vollmond im Fenster“), auch im Fenster. */
export function FestMoon() {
  return (
    <g {...ink}>
      <circle cx="455" cy="92" r="40" fill="#FFF3B0" fill-opacity="0.35" stroke="none" />
      <circle cx="455" cy="92" r="32" fill="#FFF3B0" />
      <circle cx="442" cy="82" r="5" fill="#F0DFA0" stroke="none" /><circle cx="468" cy="104" r="7" fill="#F0DFA0" stroke="none" /><circle cx="462" cy="76" r="3" fill="#F0DFA0" stroke="none" />
      <path d="M446 94 q4 -4 8 0 M458 94 q4 -4 8 0" fill="none" stroke-width="2.4" />
      <path d="M450 102 q6 5 12 0" fill="none" stroke-width="2.4" />
      <circle cx="444" cy="100" r="3" fill="#F2B5B0" stroke="none" /><circle cx="468" cy="100" r="3" fill="#F2B5B0" stroke="none" />
    </g>
  );
}

// ---------- Decke (oben links und rechts, über den Regalen) ----------

const SWAGS: [number, number, number][] = [[0, 130, 262], [538, 670, 800]];
function swagPoint(a: number, c: number, b: number, t: number): [number, number] {
  const x = (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;
  const y = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * 46 + t * t * 6;
  return [x, y];
}

export function FestCeiling({ fest }: { fest: FestId }) {
  return (
    <g class="fest-ceiling">
      {SWAGS.map(([a, c, b], k) => {
        const pts = Array.from({ length: 7 }, (_, i) => swagPoint(a, c, b, (i + 0.5) / 7));
        const line = `M${a} 6 Q${c} 46 ${b} 6`;
        if (fest === 'winter') return (
          <g key={k}>
            <path d={line} fill="none" stroke={INK} stroke-width="14" stroke-linecap="round" />
            <path d={line} fill="none" stroke="#5E8A45" stroke-width="9" stroke-linecap="round" stroke-dasharray="6 3" />
            {pts.map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y + 9} r="9" fill="#FFE08A" opacity="0.3" class="fest-bulb" style={{ animationDelay: `${i * 0.4}s` }} />
                <ellipse cx={x} cy={y + 9} rx="4" ry="5.5" fill={['#FFE08A', '#F2B5B0', '#A9D8E0'][i % 3]} stroke={INK} stroke-width="2" />
              </g>
            ))}
            {k === 0 ? <path d="M246 10 l10 -6 l2 12 z M252 8 l12 2 l-6 10 z" fill="#C8693F" stroke={INK} stroke-width="2" stroke-linejoin="round" /> : <path d="M552 10 l-10 -6 l-2 12 z M546 8 l-12 2 l6 10 z" fill="#C8693F" stroke={INK} stroke-width="2" stroke-linejoin="round" />}
          </g>
        );
        if (fest === 'blossom') return (
          <g key={k}>
            <path d={line} fill="none" stroke={INK} stroke-width="2" />
            {pts.map(([x, y], i) => <path key={i} d={`M${x - 10} ${y - 2} h20 l-10 18 z`} fill={['#F7C6D3', '#DDF3EC', '#FFF4CF', '#E8DFF3'][i % 4]} stroke={INK} stroke-width="2" stroke-linejoin="round" />)}
          </g>
        );
        if (fest === 'meteor') return (
          <g key={k}>
            <path d={line} fill="none" stroke={INK} stroke-width="2" />
            {pts.map(([x, y], i) => (
              <g key={i} transform={`rotate(${(i % 2 ? 8 : -8)} ${x} ${y})`}>
                <path d={`M${x} ${y} v5`} stroke={INK} stroke-width="1.5" />
                <rect x={x - 6} y={y + 5} width="12" height="22" rx="1.5" fill={['#F2B5B0', '#A9D8E0', '#FFE08A', '#C9E8D2', '#E0D4FF'][i % 5]} stroke={INK} stroke-width="2" />
                <path d={`M${x - 3} ${y + 12} h6 M${x - 3} ${y + 17} h5`} stroke={INK} stroke-width="1.2" />
              </g>
            ))}
          </g>
        );
        return (
          <g key={k}>
            <path d={line} fill="none" stroke={INK} stroke-width="2" />
            {pts.map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y + 13} r="13" fill="#FFE08A" opacity="0.25" class="fest-bulb" style={{ animationDelay: `${i * 0.5}s` }} />
                <rect x={x - 4} y={y + 1} width="8" height="3" fill="#E9A23B" stroke={INK} stroke-width="1.5" />
                <ellipse cx={x} cy={y + 13} rx="9" ry="9" fill={i % 2 ? '#E86A3A' : '#E9A23B'} stroke={INK} stroke-width="2" />
                <path d={`M${x - 4} ${y + 6} q-3 7 0 14 M${x + 4} ${y + 6} q3 7 0 14`} fill="none" stroke={INK} stroke-width="1.2" />
                <path d={`M${x} ${y + 22} v5`} stroke="#E9A23B" stroke-width="2" />
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}

// ---------- Fensterrahmen ----------

const polar = (deg: number, r: number): [number, number] => [400 + r * Math.cos((deg * Math.PI) / 180), 150 + r * Math.sin((deg * Math.PI) / 180)];

export function FestWindowFrame({ fest }: { fest: FestId }) {
  if (fest === 'winter') {
    // Schwibbogen: Holzbogen mit Kerzen über dem Fenster.
    const arc = (r: number) => { const [x1, y1] = polar(200, r); const [x2, y2] = polar(340, r); return `M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}`; };
    return (
      <g class="fest-arch">
        <path d={arc(140)} fill="none" stroke={INK} stroke-width="16" stroke-linecap="round" />
        <path d={arc(140)} fill="none" stroke="#E7C98B" stroke-width="11" stroke-linecap="round" />
        <path d={arc(140)} fill="none" stroke="#B08A4A" stroke-width="2" stroke-dasharray="2 9" />
        {[210, 230, 250, 270, 290, 310, 330].map((a, i) => {
          const [x, y] = polar(a, 148);
          return (
            <g key={a} transform={`translate(${x} ${y}) rotate(${a + 90})`}>
              <rect x="-4" y="-18" width="8" height="16" fill="#FBF4E6" stroke={INK} stroke-width="2" />
              <circle cy="-25" r="9" fill="#FFE08A" opacity="0.4" class="fest-bulb" style={{ animationDelay: `${i * 0.3}s` }} />
              <path d="M0 -31 q5 5 0 10 q-5 -5 0 -10 z" fill="#E9A23B" stroke={INK} stroke-width="1.6" />
            </g>
          );
        })}
      </g>
    );
  }
  if (fest === 'blossom') {
    const flowers = [200, 215, 232, 248, 292, 308, 325, 340].map((a, i) => polar(a, 132 + (i % 2) * 8));
    return (
      <g class="fest-branches">
        <path d={`M${polar(190, 140).join(' ')} Q${polar(220, 160).join(' ')} ${polar(255, 134).join(' ')}`} fill="none" stroke={INK} stroke-width="7" stroke-linecap="round" />
        <path d={`M${polar(190, 140).join(' ')} Q${polar(220, 160).join(' ')} ${polar(255, 134).join(' ')}`} fill="none" stroke="#8A5A3C" stroke-width="4" stroke-linecap="round" />
        <path d={`M${polar(350, 140).join(' ')} Q${polar(320, 160).join(' ')} ${polar(285, 134).join(' ')}`} fill="none" stroke={INK} stroke-width="7" stroke-linecap="round" />
        <path d={`M${polar(350, 140).join(' ')} Q${polar(320, 160).join(' ')} ${polar(285, 134).join(' ')}`} fill="none" stroke="#8A5A3C" stroke-width="4" stroke-linecap="round" />
        {flowers.map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="0" cy="-6" rx="4.5" ry="6" fill={i % 3 ? '#F7C6D3' : '#FBE0E8'} stroke={INK} stroke-width="1.5" transform={`rotate(${r})`} />)}
            <circle r="2.5" fill="#E9A23B" />
          </g>
        ))}
      </g>
    );
  }
  if (fest === 'meteor') {
    return (
      <g class="fest-starlights">
        {[205, 225, 245, 265, 285, 305, 325].map((a, i) => {
          const [x, y] = polar(a, 134);
          const len = 10 + (i % 3) * 8;
          return (
            <g key={a}>
              <path d={`M${x} ${y} v${len}`} stroke={INK} stroke-width="1.5" />
              <circle cx={x} cy={y + len + 8} r="11" fill="#FFF3B0" opacity="0.3" class="fest-bulb" style={{ animationDelay: `${i * 0.35}s` }} />
              <path d={starPath(x, y + len + 8, 8)} fill={i % 2 ? '#FFE08A' : '#FFF8D6'} stroke={INK} stroke-width="1.8" stroke-linejoin="round" />
            </g>
          );
        })}
      </g>
    );
  }
  // Laternenfest: der Mond selbst wird im Fenster gezeichnet; außen ein Kranz aus Laub.
  return (
    <g class="fest-moonframe">
      {[200, 218, 236, 254, 286, 304, 322, 340].map((a, i) => {
        const [x, y] = polar(a, 134);
        return <path key={a} d={`M${x} ${y - 8} q8 6 0 16 q-8 -10 0 -16 z`} fill={['#E9A23B', '#C8693F', '#E86A3A'][i % 3]} stroke={INK} stroke-width="1.8" stroke-linejoin="round" transform={`rotate(${a + 90} ${x} ${y})`} />;
      })}
    </g>
  );
}

// ---------- Wand: das Geschenk des Festgasts, an einer Schnur ----------

export function FestWallGift({ fest }: { fest: FestId }) {
  return (
    <g class="fest-gift" {...ink} stroke-width="2.5" transform="translate(292 0) scale(0.82) translate(-292 0)">
      <path d="M292 18 v18" fill="none" stroke-width="1.6" />
      <circle cx="292" cy="17" r="2.5" fill="#C9CED6" stroke-width="1.5" />
      {fest === 'winter' && (<g transform="translate(292 36)">
        <path d="M-22 40 q0 -40 22 -40 q22 0 22 40 z" fill="#C8693F" />
        <path d="M-19 24 h38 M-21 32 h42" fill="none" stroke="#FBF4E6" stroke-width="3" />
        <path d="M-2 10 v10 M-6 15 h8" fill="none" stroke="#FBF4E6" stroke-width="2" />
        <circle cy="-2" r="5" fill="#FBF4E6" />
        <rect x="-24" y="38" width="48" height="6" rx="3" fill="#A9D8E0" />
      </g>)}
      {fest === 'blossom' && (<g transform="translate(292 36)">
        <path d="M-12 0 l-6 20 M12 0 l6 20 M0 0 v16" fill="none" stroke="#8A5A3C" stroke-width="1.6" />
        <path d="M-18 20 h36 l-5 20 h-26 z" fill="#C8693F" />
        <path d="M0 20 v-14" fill="none" stroke="#5E8A45" />
        <path d="M0 10 q-12 -2 -12 -12 q10 0 12 10 z M0 8 q10 -4 12 -14 q-10 0 -12 12 z" fill="#9CC08B" />
        <circle cx="2" cy="-6" r="2.5" fill="#F7C6D3" stroke-width="1.2" />
      </g>)}
      {fest === 'meteor' && (<g transform="translate(292 58)">
        <circle r="22" fill="#FFF3B0" opacity="0.4" stroke="none" class="fest-bulb" />
        <path d="M0 -20 l10 12 l-4 22 l-12 4 l-8 -18 z" fill="#FFE08A" />
        <path d="M0 -20 l-2 18 l8 20 M-2 -2 l-12 -2" fill="none" stroke-width="1.4" />
      </g>)}
      {fest === 'lantern' && (<g transform="translate(292 58)">
        <circle r="26" fill="#FFE08A" opacity="0.35" stroke="none" class="fest-bulb" />
        <rect x="-8" y="-24" width="16" height="5" rx="1.5" fill="#E9A23B" />
        <circle r="19" fill="#FFF3B0" />
        <circle cx="-6" cy="-5" r="3" fill="#F0DFA0" stroke="none" /><circle cx="7" cy="6" r="4" fill="#F0DFA0" stroke="none" />
        <rect x="-8" y="18" width="16" height="5" rx="1.5" fill="#E9A23B" />
      </g>)}
    </g>
  );
}

// ---------- Theke ----------

export function FestCounterArt({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <g {...ink}>
        {id === 'winter:tree' && (<>
          <path d="M40 6 l20 30 h-8 l12 18 h-48 l12 -18 h-8 z" fill="#5E8A45" />
          <path d={starPath(40, 8, 7)} fill="#FFE08A" stroke-width="2" />
          <circle cx="32" cy="34" r="3" fill="#F2B5B0" stroke-width="1.5" /><circle cx="48" cy="44" r="3" fill="#A9D8E0" stroke-width="1.5" /><circle cx="38" cy="48" r="3" fill="#FFE08A" stroke-width="1.5" />
          <path d="M18 56 h44 l-4 18 q-18 6 -36 0 z" fill="#F2B5B0" /><path d="M62 60 q10 0 8 8 q-2 5 -9 4" fill="none" />
        </>)}
        {id === 'winter:globe' && (<>
          <circle cx="40" cy="36" r="28" fill="#DDE6F3" fill-opacity="0.85" />
          <path d="M28 50 v-12 l12 -10 l12 10 v12 z" fill="#F2B5B0" stroke-width="2.5" />
          <rect x="36" y="42" width="8" height="8" fill="#8A5A3C" stroke-width="2" />
          <path d="M14 48 q26 10 52 0" fill="#FFFFFF" stroke-width="2" />
          <g fill="#FFFFFF" stroke="none"><circle cx="24" cy="24" r="2" /><circle cx="52" cy="20" r="2" /><circle cx="58" cy="34" r="1.6" /><circle cx="34" cy="16" r="1.6" /></g>
          <path d="M16 62 h48 l-4 14 h-40 z" fill="#8A5A3C" />
        </>)}
        {id === 'blossom:basket' && (<>
          <path d="M22 40 q18 -34 36 0" fill="none" stroke="#C8A15B" stroke-width="4" />
          <path d="M28 34 q-6 -14 4 -18 q4 10 -4 18 M40 30 q2 -16 12 -16 q-2 12 -12 16 M48 36 q8 -10 16 -6 q-6 8 -16 6" fill="#9CC08B" stroke-width="2" />
          <path d="M10 40 h60 l-8 34 h-44 z" fill="#E7C98B" />
          <path d="M14 50 h52 M16 60 h48 M30 40 l-2 34 M50 40 l2 34" fill="none" stroke="#B08A4A" stroke-width="2" />
        </>)}
        {id === 'blossom:bonsai' && (<>
          <path d="M40 60 q-4 -14 4 -22 q-10 -2 -14 -10" fill="none" stroke="#8A5A3C" stroke-width="5" />
          <ellipse cx="30" cy="26" rx="18" ry="11" fill="#7FA66A" /><ellipse cx="54" cy="32" rx="16" ry="10" fill="#9CC08B" /><ellipse cx="44" cy="18" rx="12" ry="8" fill="#B7D79E" />
          <circle cx="52" cy="30" r="2" fill="#FBF4E6" stroke-width="1" /><circle cx="28" cy="24" r="2" fill="#FBF4E6" stroke-width="1" />
          <path d="M8 60 h64 l-6 12 h-52 z" fill="#5B7DB8" />
        </>)}
        {id === 'meteor:picnic' && (<>
          <path d="M50 22 h14 v8 q6 2 6 14 v22 h-26 v-22 q0 -12 6 -14 z" fill="#C9E8D2" fill-opacity="0.9" />
          <path d="M46 46 h22" fill="none" stroke="#C8693F" stroke-width="2" />
          <path d="M14 44 q12 -22 24 0" fill="none" stroke="#C8A15B" stroke-width="3.5" />
          <path d="M6 44 h40 l-4 30 h-32 z" fill="#E7C98B" />
          <path d="M8 44 h36 l-6 10 h-24 z" fill="#F2B5B0" />
          <path d="M16 44 v10 M26 44 v10 M36 44 v10" fill="none" stroke="#FBF4E6" stroke-width="2" />
        </>)}
        {id === 'meteor:jar' && (<>
          <circle cx="40" cy="46" r="26" fill="#FFF3B0" opacity="0.35" stroke="none" class="fest-bulb" />
          <rect x="26" y="10" width="28" height="8" rx="2" fill="#C8693F" />
          <path d="M22 22 q0 -4 6 -4 h24 q6 0 6 4 v46 q0 6 -6 6 h-24 q-6 0 -6 -6 z" fill="#DDE6F3" fill-opacity="0.8" />
          <g fill="#FFE08A" stroke-width="1.2">{[[32, 34], [46, 30], [40, 46], [30, 56], [50, 54], [44, 64]].map(([x, y], i) => <path key={i} d={starPath(x, y, i % 2 ? 4 : 5)} />)}</g>
        </>)}
        {id === 'lantern:mooncakes' && (<>
          <ellipse cx="40" cy="66" rx="34" ry="8" fill="#FBF4E6" />
          {[[22, 54], [40, 50], [58, 54]].map(([x, y], i) => (
            <g key={i}>
              <ellipse cx={x} cy={y + 4} rx="13" ry="6" fill="#B9773E" />
              <ellipse cx={x} cy={y} rx="13" ry="6" fill="#D9984F" />
              <path d={`M${x - 6} ${y} q6 -4 12 0 q-6 4 -12 0`} fill="none" stroke="#9C5A28" stroke-width="1.6" />
            </g>
          ))}
          <path d="M30 40 l20 -18" fill="none" stroke="#8A5A3C" stroke-width="2" />
        </>)}
        {id === 'lantern:rabbit' && (<>
          <path d="M28 20 q-6 -18 2 -18 q6 2 4 18 M42 20 q2 -18 10 -16 q4 4 -4 18" fill="#FFFFFF" />
          <path d="M18 64 q-4 -26 10 -38 q-2 -10 12 -10 q14 0 12 12 q10 10 8 36 z" fill="#FFFFFF" />
          <circle cx="34" cy="28" r="2" fill={INK} stroke="none" /><circle cx="46" cy="28" r="2" fill={INK} stroke="none" />
          <circle cx="30" cy="34" r="3" fill="#F2B5B0" stroke="none" />
          <path d="M44 50 l14 -16" fill="none" stroke="#8A5A3C" stroke-width="3" />
          <path d="M48 52 h22 l-3 18 h-16 z" fill="#5B7DB8" />
          <path d="M12 72 h60" fill="none" />
        </>)}
        {id === 'birthday' && (<>
          <path d="M14 46 h52 v24 h-52 z" fill="#F2B5B0" />
          <path d="M14 52 q6 6 13 0 q6 6 13 0 q6 6 13 0 q6 6 13 0" fill="#FBF4E6" stroke-width="2" />
          <path d="M8 72 h64" fill="none" />
          {[28, 40, 52].map((x, i) => (
            <g key={x}>
              <rect x={x - 2.5} y="30" width="5" height="16" fill={['#A9D8E0', '#FFE08A', '#9CC08B'][i]} stroke-width="1.6" />
              <path d={`M${x} 20 q4 4 0 8 q-4 -4 0 -8 z`} fill="#E9A23B" stroke-width="1.4" />
            </g>
          ))}
        </>)}
      </g>
    </svg>
  );
}

// ---------- Vor der Tür (Außenansicht, 800 × 480) ----------

export function FestOutsideArt({ fest }: { fest: FestId }) {
  return (
    <g class="fest-outside" {...ink} stroke-width="3.5" transform="translate(650 398)">
      {fest === 'winter' && (<>
        <path d="M-50 0 v-60 M50 0 v-60" fill="none" />
        <path d="M-56 -60 l56 -26 l56 26 z" fill="#C8693F" />
        <path d="M-40 -66 l12 -6 M-14 -78 l10 -4 M10 -80 l10 4 M30 -72 l12 6" fill="none" stroke="#FBF4E6" stroke-width="4" />
        <path d="M-56 -60 q14 10 28 0 q14 10 28 0 q14 10 28 0 q14 10 28 0" fill="#FFFFFF" stroke-width="2.5" />
        <rect x="-50" y="-26" width="100" height="26" fill="#8A5A3C" />
        <path d="M-40 -26 v-10 h12 v10 M-8 -26 v-14 q8 -6 16 0 v14 M22 -26 v-10 h14 v10" fill="#F2B5B0" stroke-width="2.5" />
        {[-44, -28, -12, 4, 20, 36].map((x, i) => <circle key={x} cx={x} cy={-54 + (i % 2) * 4} r="3.5" fill={['#FFE08A', '#F2B5B0', '#A9D8E0'][i % 3]} stroke-width="1.6" />)}
      </>)}
      {fest === 'blossom' && (<>
        <path d="M0 0 v-60 M0 -40 l-18 -16 M0 -50 l16 -14" fill="none" stroke="#8A5A3C" stroke-width="6" />
        <circle cx="-28" cy="-74" r="22" fill="#F7C6D3" /><circle cx="2" cy="-90" r="26" fill="#FBE0E8" /><circle cx="30" cy="-70" r="22" fill="#F7C6D3" />
        <path d="M-40 -8 h-24 M-64 -8 v8 M-44 -8 v8 M-66 -14 h28" fill="none" stroke="#8A5A3C" stroke-width="4" />
        <g fill="#F7C6D3" stroke-width="1.2"><ellipse cx="36" cy="-6" rx="4" ry="2.5" /><ellipse cx="-14" cy="-3" rx="4" ry="2.5" /><ellipse cx="18" cy="-2" rx="4" ry="2.5" /></g>
      </>)}
      {fest === 'meteor' && (<>
        <path d="M-60 0 l20 -10 h60 l-20 10 z" fill="#F2B5B0" />
        <path d="M-48 -4 h56" fill="none" stroke="#FBF4E6" stroke-width="2" />
        <path d="M30 0 l10 -40 l10 40 M40 -40 v40" fill="none" stroke-width="3.5" />
        <path d="M22 -44 l40 -24 l6 10 l-40 24 z" fill="#5B7DB8" />
        <circle cx="68" cy="-64" r="5" fill="#A9D8E0" stroke-width="2" />
        <path d={starPath(-20, -70, 7)} fill="#FFE08A" stroke-width="2" />
      </>)}
      {fest === 'lantern' && (<>
        <g fill="#E9A23B" stroke-width="2"><path d="M-60 0 q8 -10 16 0 z" /><path d="M-30 0 q8 -12 18 0 z" fill="#C8693F" /><path d="M10 0 q8 -10 16 0 z" /><path d="M40 0 q8 -12 18 0 z" fill="#E86A3A" /></g>
        {[-46, 0, 46].map((x, i) => (
          <g key={x}>
            <path d={`M${x} 0 v-46`} fill="none" stroke="#8A5A3C" stroke-width="3" />
            <circle cx={x} cy={-58} r="16" fill="#FFE08A" opacity="0.35" stroke="none" class="fest-bulb" style={{ animationDelay: `${i * 0.5}s` }} />
            <ellipse cx={x} cy={-58} rx="10" ry="11" fill={i % 2 ? '#E9A23B' : '#E86A3A'} stroke-width="2.5" />
            <rect x={x - 5} y={-71} width="10" height="3" fill="#E9A23B" stroke-width="1.6" />
          </g>
        ))}
      </>)}
    </g>
  );
}

// ---------- Wandkalender ----------

export function WallCalendarArt({ fest, week, golden, day }: { fest: FestId | null; week: WeekId | null; golden: boolean; day: number }) {
  const head = fest === 'winter' ? '#5B7DB8' : fest === 'blossom' ? '#E58FA8' : fest === 'meteor' ? '#3D5A9E' : fest === 'lantern' ? '#C8693F' : '#9CC08B';
  return (
    <svg viewBox="0 0 48 60" aria-hidden="true">
      <g {...ink} stroke-width="2.5">
        <rect x="4" y="8" width="40" height="48" rx="4" fill={golden ? '#FFE08A' : '#FFFDF6'} />
        <rect x="4" y="8" width="40" height="13" rx="4" fill={head} />
        <path d="M14 4 v8 M34 4 v8" fill="none" stroke-width="3" />
        <text x="24" y="19" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="10" fill="#FFFFFF" stroke="none">{day}</text>
        <path d="M8 52 q16 4 32 0" fill="none" stroke-width="1.2" opacity="0.4" />
      </g>
      <g transform="translate(13 24) scale(0.46)">
        {fest ? <FestTokenShape fest={fest} /> : week ? <WeekIconShape id={week} /> : null}
      </g>
    </svg>
  );
}

function FestTokenShape({ fest }: { fest: FestId }) {
  return <FestToken fest={fest} width="48" height="48" />;
}
function WeekIconShape({ id }: { id: WeekId }) {
  return <WeekIcon id={id} width="48" height="48" />;
}
