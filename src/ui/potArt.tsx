// v1.20 „Kanne mit Herz“: Gesichtsausdrücke für Reaktionen und Saison-Outfits der Kanne.
// Gleiches Koordinatensystem wie <Teapot> in art.tsx (viewBox -20 -30 320 280).
// Keine CSS-Filter (Safari), Animationen nur auf inneren Gruppen (äußere tragen das transform-Attribut).
import type { PotMood, PotOutfit } from '../game/potmind';
import { Spark } from './stageArt';

const INK = '#3B2A2F';
const BLUSH = '#F2B5B0';

function Eye({ x, r = 7 }: { x: number; r?: number }) {
  return (<>
    <circle cx={x} cy="210" r={r} fill={INK} stroke="none" />
    <circle cx={x + 3} cy="207" r={r * 0.32} fill="#FFFFFF" stroke="none" />
  </>);
}

/** Gesicht für eine kurze Reaktion. Liegt in der Tusche-Gruppe der Kanne (Strichfarbe und -breite sind gesetzt). */
export function MoodFace({ mood, cat }: { mood: PotMood; cat: boolean }) {
  const whiskers = cat && <path d="M96 214 h-22 M98 222 l-20 6 M204 214 h22 M202 222 l20 6" fill="none" stroke-width="3" />;
  if (mood === 'wow') return (<>
    <circle cx="122" cy="208" r="10" fill="#FFFFFF" stroke-width="3.5" /><circle cx="178" cy="208" r="10" fill="#FFFFFF" stroke-width="3.5" />
    <circle cx="123" cy="209" r="5.5" fill={INK} stroke="none" /><circle cx="179" cy="209" r="5.5" fill={INK} stroke="none" />
    <circle cx="125" cy="206" r="1.8" fill="#FFFFFF" stroke="none" /><circle cx="181" cy="206" r="1.8" fill="#FFFFFF" stroke="none" />
    <ellipse cx="150" cy="231" rx="6" ry="7.5" fill="#C8693F" stroke-width="3.5" />
    <g class="pot-twinkle"><Spark x={96} y={186} r={9} /><Spark x={206} y={184} r={7} /></g>
    {whiskers}
  </>);
  if (mood === 'proud') return (<>
    <path d="M112 212 q10 -12 20 0 M168 212 q10 -12 20 0" fill="none" stroke-width="5" />
    <path d="M134 222 q16 20 32 0 z" fill="#C8693F" stroke-width="4" />
    <ellipse cx="104" cy="226" rx="13" ry="6" fill="#F29A94" stroke="none" opacity="0.9" />
    <ellipse cx="196" cy="226" rx="13" ry="6" fill="#F29A94" stroke="none" opacity="0.9" />
    {whiskers}
  </>);
  if (mood === 'nervous') return (<>
    <Eye x={122} r={6} /><Eye x={178} r={6} />
    <path d="M136 230 q4 -5 7 0 t7 0 t7 0 t7 0" fill="none" stroke-width="3.5" />
    <g class="pot-sweat"><path d="M224 168 q-9 13 0 17 q9 -4 0 -17 z" fill="#A9D8E0" stroke-width="2.5" /></g>
    {whiskers}
  </>);
  if (mood === 'worried' || mood === 'sad') return (<>
    <path d="M108 196 L132 189 M192 196 L168 189" fill="none" stroke-width="4" />
    <Eye x={122} r={6.5} /><Eye x={178} r={6.5} />
    <path d={mood === 'sad' ? 'M140 233 Q150 226 160 233' : 'M139 233 Q150 223 161 233'} fill="none" stroke-width="4" />
    {mood === 'sad' && <path d="M128 220 q-4 7 0 9 q4 -2 0 -9 z" fill="#A9D8E0" stroke-width="2" />}
    {whiskers}
  </>);
  if (mood === 'dizzy') return (<>
    <g class="pot-spiral" fill="none" stroke-width="3">
      <path d="M122 210 m0 -2 a2 2 0 1 1 -2 2 a4 4 0 1 1 4 4 a6 6 0 1 1 -6 -6 a8 8 0 1 1 8 8" />
      <path d="M178 210 m0 -2 a2 2 0 1 1 -2 2 a4 4 0 1 1 4 4 a6 6 0 1 1 -6 -6 a8 8 0 1 1 8 8" />
    </g>
    <path d="M138 232 q6 -6 12 0 q6 6 12 0" fill="none" stroke-width="4" />
    {whiskers}
  </>);
  if (mood === 'sleep') return (<>
    <path d="M112 210 q10 7 20 0 M168 210 q10 7 20 0" fill="none" stroke-width="5" />
    <ellipse cx="150" cy="229" rx="4" ry="3.2" fill="#C8693F" stroke-width="3" />
    <g class="pot-zzz" fill="none" stroke-width="3.5">
      <path d="M222 156 h11 l-11 11 h11" /><path d="M240 132 h14 l-14 14 h14" /><path d="M260 102 h17 l-17 17 h17" />
    </g>
    {whiskers}
  </>);
  if (mood === 'wink') return (<>
    <Eye x={122} />
    <path d="M168 211 q10 -9 20 0" fill="none" stroke-width="5" />
    <path d="M136 224 Q150 238 164 224" fill="none" stroke-width="4" />
    {whiskers}
  </>);
  if (mood === 'love') return (<>
    {[122, 178].map((x) => <path key={x} transform={`translate(${x} 212) scale(1.15)`} d="M0 8 q-12 -8 -9 -15 q3 -5 9 0 q6 -5 9 0 q3 7 -9 15 z" fill="#E86A7A" stroke-width="3" />)}
    <path d="M134 224 q16 18 32 0 z" fill="#C8693F" stroke-width="4" />
    <ellipse cx="102" cy="228" rx="12" ry="5.5" fill="#F29A94" stroke="none" />
    <ellipse cx="198" cy="228" rx="12" ry="5.5" fill="#F29A94" stroke="none" />
    {whiskers}
  </>);
  // startled
  return (<>
    <circle cx="122" cy="208" r="10" fill="#FFFFFF" stroke-width="3.5" /><circle cx="178" cy="208" r="10" fill="#FFFFFF" stroke-width="3.5" />
    <circle cx="122" cy="208" r="3.2" fill={INK} stroke="none" /><circle cx="178" cy="208" r="3.2" fill={INK} stroke="none" />
    <ellipse cx="150" cy="230" rx="5" ry="4" fill="#C8693F" stroke-width="3.5" />
    <path d="M232 132 v22 M232 164 v1" fill="none" stroke-width="6" />
    {whiskers}
  </>);
}

// ---------- Saison-Outfits ----------

const BULBS = ['#FFE08A', '#F2B5B0', '#9CC08B', '#A9D8E0', '#E9A23B'];

function Flake({ x, y, s = 1, cls = '' }: { x: number; y: number; s?: number; cls?: string }) {
  const arms = 'M0 -9 V9 M-7.8 -4.5 L7.8 4.5 M-7.8 4.5 L7.8 -4.5';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g class={cls}>
        <path d={arms} fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
        <path d={arms} fill="none" stroke="#E6F7FA" stroke-width="2.4" stroke-linecap="round" />
      </g>
    </g>
  );
}

function Blossom({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke-width="2.2">
      {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 6} cy={Math.sin((a * Math.PI) / 180) * 6} r="5.2" fill={c} />)}
      <circle r="3.4" fill="#FFE08A" />
    </g>
  );
}

/** Kopfteil des Outfits. Nur sichtbar, wenn die Kanne keinen eigenen Hut trägt. */
export function OutfitHead({ outfit }: { outfit: PotOutfit }) {
  if (outfit === 'winter') return (<g>
    <path d="M88 80 Q90 42 150 42 Q210 42 212 80 q-6 10 -12 2 q-4 12 -12 3 q-7 9 -14 0 q-8 11 -16 1 q-8 10 -16 0 q-7 9 -14 0 q-8 10 -14 -1 q-6 7 -12 -5 z" fill="#FFFFFF" stroke-width="4" />
    <path d="M134 32 q16 -22 32 0 q-6 7 -16 3 q-10 5 -16 -3 z" fill="#FFFFFF" stroke-width="4" />
    <path d="M108 62 q10 -10 22 -12" fill="none" stroke="#A9D8E0" stroke-width="4" />
  </g>);
  if (outfit === 'xmas') return (<g>
    <path d="M104 56 Q112 -12 168 -8 Q214 -4 226 34 L204 52 Q150 40 104 56 z" fill="#D9534F" stroke-width="5" />
    <path d="M120 22 Q140 2 168 4" fill="none" stroke="#F2847F" stroke-width="5" />
    <path d="M98 58 Q150 36 206 56 L208 72 Q150 54 96 74 z" fill="#FFFFFF" stroke-width="4.5" />
    <circle cx="228" cy="38" r="12" fill="#FFFFFF" stroke-width="4.5" />
  </g>);
  if (outfit === 'newyear') return (<g transform="rotate(-8 150 40)">
    <ellipse cx="150" cy="50" rx="44" ry="9" fill={INK} stroke-width="4" />
    <path d="M124 48 L128 2 Q150 -4 172 2 L176 48 Q150 54 124 48 z" fill={INK} stroke-width="4" />
    <path d="M126 36 Q150 42 174 36 L175 45 Q150 51 125 45 z" fill="#FFE08A" stroke-width="3" />
    <path d="M136 10 q2 10 0 20" fill="none" stroke="#6B5A60" stroke-width="3.5" />
    <Spark x={180} y={-2} r={8} />
  </g>);
  if (outfit === 'spring') return (<g>
    <path d="M92 76 Q150 50 208 76" fill="none" stroke="#7FA86E" stroke-width="7" />
    {[[100, 72, -40], [128, 60, -15], [172, 60, 15], [200, 72, 40]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx="8" ry="4.2" transform={`rotate(${r} ${x} ${y})`} fill="#9CC08B" stroke-width="2.4" />)}
    <Blossom x={92} y={78} c="#FFFFFF" /><Blossom x={114} y={66} c={BLUSH} /><Blossom x={150} y={58} c="#FFFFFF" />
    <Blossom x={186} y={66} c={BLUSH} /><Blossom x={208} y={78} c="#FFFFFF" />
  </g>);
  if (outfit === 'summer') return (<g>
    <ellipse cx="150" cy="50" rx="80" ry="17" fill="#F1D38A" stroke-width="4.5" />
    <path d="M86 46 q64 16 128 0" fill="none" stroke="#D9B45E" stroke-width="3" stroke-dasharray="2 7" />
    <path d="M110 48 Q110 6 150 6 Q190 6 190 48 Q150 56 110 48 z" fill="#F1D38A" stroke-width="4.5" />
    <path d="M111 36 Q150 44 189 36 L190 47 Q150 55 110 47 z" fill="#5B7DB8" stroke-width="3" />
    <Blossom x={180} y={40} c={BLUSH} />
  </g>);
  if (outfit === 'autumn') return (<g>
    <path d="M98 58 Q92 28 150 22 Q214 22 210 52 Q204 64 150 62 Q110 62 98 58 z" fill="#C8693F" stroke-width="4.5" />
    <path d="M104 52 Q150 62 206 48" fill="none" stroke="#A4532F" stroke-width="3.5" />
    <path d="M150 22 q4 -8 0 -14" fill="none" stroke-width="4" />
    <path d="M118 34 q14 -8 30 -8" fill="none" stroke="#E08A5E" stroke-width="4" />
  </g>);
  if (outfit === 'halloween') return (<g>
    <path d="M150 6 q2 -14 12 -18" fill="none" stroke="#5E8A4A" stroke-width="6" />
    <ellipse cx="150" cy="44" rx="58" ry="36" fill="#F0913A" stroke-width="4.5" />
    <path d="M150 9 Q132 44 150 79 M150 9 Q168 44 150 79 M112 18 Q98 44 112 72 M188 18 Q202 44 188 72" fill="none" stroke="#C86A25" stroke-width="3" />
    <ellipse cx="150" cy="44" rx="58" ry="36" fill="none" stroke-width="4.5" />
    <path d="M128 40 l7 -10 l7 10 z M158 40 l7 -10 l7 10 z" fill={INK} stroke-width="2" />
    <path d="M134 52 q16 14 32 0 q-16 6 -32 0 z" fill={INK} stroke-width="2" />
  </g>);
  return null;
}

/** Saison-Zubehör, das immer dazukommt (auch mit eigenem Hut). Liegt unter dem Gesicht. */
export function OutfitExtra({ outfit }: { outfit: PotOutfit }) {
  if (outfit === 'winter') return (<g class="pot-flakes">
    <Flake x={12} y={40} s={1.4} cls="pf a" /><Flake x={280} y={86} s={1.1} cls="pf b" /><Flake x={-2} y={230} s={1} cls="pf c" />
  </g>);
  if (outfit === 'xmas') {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const u = (i + 0.5) / 9;
      const x = 54 + u * 192;
      const y = 152 + Math.sin(u * Math.PI) * 26 - (i % 2 ? 0 : 3);
      return [x, y];
    });
    return (<g>
      <path d="M52 150 Q150 196 248 150" fill="none" stroke="#5E8A4A" stroke-width="3.5" />
      {pts.map(([x, y], i) => (
        <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(i - 4) * 6})`}>
          <rect x="-3.5" y="-2" width="7" height="5" rx="1" fill="#6B5A60" stroke-width="1.8" />
          <ellipse class={`pot-bulb b${i % 3}`} cx="0" cy="9" rx="5.2" ry="7.5" fill={BULBS[i % BULBS.length]} stroke-width="2.4" />
        </g>
      ))}
    </g>);
  }
  if (outfit === 'newyear') return (<g stroke-width="2">
    {[[8, 30, '#F2B5B0', 20], [270, 50, '#FFE08A', -30], [-6, 210, '#A9D8E0', 45], [282, 220, '#9CC08B', 10], [36, 0, '#A99BD6', -15]].map(([x, y, c, r], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}><rect class={`pot-confetti c${i % 3}`} x="-5" y="-3" width="10" height="6" rx="1.2" fill={c as string} /></g>
    ))}
    <path d="M250 128 q16 6 10 18 q-8 12 6 18 q14 6 6 18" fill="none" stroke="#A99BD6" stroke-width="5" />
  </g>);
  if (outfit === 'spring') return (<g transform="translate(-2 114)">
    <g class="pot-butterfly" stroke-width="2.4">
      <path d="M0 0 q-16 -18 -20 -4 q-2 10 20 4 z" fill="#A99BD6" />
      <path d="M0 0 q16 -18 20 -4 q2 10 -20 4 z" fill="#A99BD6" />
      <path d="M0 2 q-12 12 -14 4 q0 -6 14 -4 z M0 2 q12 12 14 4 q0 -6 -14 -4 z" fill="#FFE08A" />
      <path d="M0 -6 v12" stroke-width="3.5" />
      <path d="M0 -6 q-3 -8 -7 -9 M0 -6 q3 -8 7 -9" fill="none" stroke-width="1.8" />
    </g>
  </g>);
  if (outfit === 'summer') return (<g transform="translate(-2 120) rotate(-18) scale(1.45)">
    {/* Kleiner Papierschirm im Ausguss */}
    <path d="M0 0 V-30" fill="none" stroke-width="3" />
    <path d="M-20 -28 Q0 -50 20 -28 Q15 -32 10 -27 Q5 -32 0 -27 Q-5 -32 -10 -27 Q-15 -32 -20 -28 z" fill="#E86A7A" stroke-width="3" />
    <path d="M0 -44 L-10 -27 M0 -44 L10 -27" fill="none" stroke="#FFFDF6" stroke-width="2" />
    <circle cx="0" cy="-45" r="2.6" fill="#FFE08A" stroke-width="2" />
  </g>);
  if (outfit === 'autumn') return (<g>
    <g transform="translate(262 156) rotate(24)" stroke-width="2.6">
      <path d="M0 -16 l4 8 l8 -3 l-3 9 l8 3 l-9 4 l2 8 l-10 -5 l-10 5 l2 -8 l-9 -4 l8 -3 l-3 -9 l8 3 z" fill="#E9A23B" />
      <path d="M0 -10 V14" fill="none" stroke-width="2" />
    </g>
    <g transform="translate(6 30) scale(1.5)"><g class="pot-leaf" stroke-width="2.4">
      <path d="M0 -10 q12 4 8 14 q-8 6 -14 -2 q-4 -8 6 -12 z" fill="#C8693F" />
      <path d="M-4 4 q4 -6 9 -9" fill="none" stroke-width="1.8" />
    </g></g>
  </g>);
  if (outfit === 'halloween') return (<g transform="translate(266 54) scale(1.3)">
    <g class="pot-bat" stroke-width="2.4">
      <path d="M0 0 q-10 -12 -26 -8 q6 4 4 10 q6 -2 8 4 q6 -6 14 -6 z" fill="#5A4A6B" />
      <path d="M0 0 q10 -12 26 -8 q-6 4 -4 10 q-6 -2 -8 4 q-6 -6 -14 -6 z" fill="#5A4A6B" />
      <circle r="8" fill="#5A4A6B" />
      <path d="M-5 -6 l-2 -6 l5 3 M5 -6 l2 -6 l-5 3" fill="#5A4A6B" stroke-width="2" />
      <circle cx="-3" cy="-1" r="1.6" fill="#FFF3B0" stroke="none" /><circle cx="3" cy="-1" r="1.6" fill="#FFF3B0" stroke="none" />
    </g>
  </g>);
  return null;
}
