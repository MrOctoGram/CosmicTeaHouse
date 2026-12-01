// v1.20 Pflanzen fürs Herbarium und den Pflanztisch: eine Zeichnung je Wuchsform, Farben aus den Pflanzendaten.
// Stil wie überall: dicke runde Tuschelinie, flache Farben. Silhouetten werden direkt grau gezeichnet (kein CSS-Filter, Safari).
import type { JSX } from 'preact';
import { PlantId, plantDef } from '../game/herbarium';
import { starPath } from './stageArt';

const INK = '#3B2A2F';
const SIL = '#B3A79C';
const SIL_LINE = '#8F8278';
const STEM = '#5E8A45';

interface Ctx { c: (col: string) => string; line: string }

function Pot({ x: { c, line }, water }: { x: Ctx; water?: boolean }) {
  if (water) {
    return (
      <g stroke={line} stroke-width="3" stroke-linejoin="round">
        <path d="M-36 -10 q36 6 72 0 l-6 18 q-30 8 -60 0 z" fill={c('#A9D8E0')} />
        <path d="M-36 -10 q36 6 72 0" fill="none" />
        <path d="M-22 -6 q8 2 14 0 M8 -5 q8 2 14 -1" fill="none" stroke={c('#FFFFFF')} stroke-width="2.5" stroke-linecap="round" />
      </g>
    );
  }
  return (
    <g stroke={line} stroke-width="3" stroke-linejoin="round">
      <path d="M-24 -4 h48 l-6 22 q-18 4 -36 0 z" fill={c('#C8693F')} />
      <rect x="-28" y="-12" width="56" height="10" rx="3" fill={c('#D9824F')} />
      <path d="M-14 6 q6 2 10 0" fill="none" stroke={c('#E9A46F')} stroke-width="2.5" stroke-linecap="round" />
    </g>
  );
}

function Leaf({ x, y, a, s = 1, fill, line }: { x: number; y: number; a: number; s?: number; fill: string; line: string }) {
  return <path d="M0 0 q8 -10 20 -4 q-8 12 -20 4 z" transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} fill={fill} stroke={line} stroke-width={2.5 / s} stroke-linejoin="round" />;
}

/** Keimling bis Knospe: Stängel mit Blättern, wächst mit der Stufe. */
function Young({ stage, leaf, bud, x }: { stage: number; leaf: string; bud: string; x: Ctx }) {
  const h = stage === 1 ? 14 : stage === 2 ? 34 : 48;
  const { c, line } = x;
  return (
    <g>
      <path d={`M0 -12 q-3 ${-h / 2} 0 ${-h}`} fill="none" stroke={line} stroke-width="5.5" stroke-linecap="round" />
      <path d={`M0 -12 q-3 ${-h / 2} 0 ${-h}`} fill="none" stroke={c(STEM)} stroke-width="2.5" stroke-linecap="round" />
      <Leaf x={0} y={-12 - h * 0.5} a={-160} s={stage === 1 ? 0.7 : 1} fill={c(leaf)} line={line} />
      <Leaf x={0} y={-12 - h * 0.7} a={-20} s={stage === 1 ? 0.7 : 1} fill={c(leaf)} line={line} />
      {stage >= 2 && <Leaf x={0} y={-12 - h * 0.3} a={-30} s={0.8} fill={c(leaf)} line={line} />}
      {stage >= 3 && <ellipse cx="0" cy={-12 - h - 5} rx="6" ry="8" fill={c(bud)} stroke={line} stroke-width="2.5" />}
    </g>
  );
}

function Stem({ d, x }: { d: string; x: Ctx }) {
  return (<>
    <path d={d} fill="none" stroke={x.line} stroke-width="5.5" stroke-linecap="round" />
    <path d={d} fill="none" stroke={x.c(STEM)} stroke-width="2.5" stroke-linecap="round" />
  </>);
}

function Bloom({ id, x }: { id: PlantId; x: Ctx }) {
  const d = plantDef(id);
  const { c, line } = x;
  const col = c(d.color), leaf = c(d.leaf), acc = c(d.accent);
  const sw = { stroke: line, 'stroke-width': 2.5, 'stroke-linejoin': 'round' } as const;
  switch (d.shape) {
    case 'herb': return (
      <g {...sw}>
        <Stem d="M0 -12 v-40 M0 -30 q-12 -6 -16 -22 M0 -26 q12 -6 16 -24" x={x} />
        {[[-18, -40, -150], [-16, -56, -120], [0, -52, -90], [14, -58, -60], [16, -40, -30], [-8, -66, -100], [8, -70, -80]].map(([lx, ly, a], i) => <Leaf key={i} x={lx} y={ly} a={a} s={1.1} fill={leaf} line={line} />)}
        {[[-14, -74], [0, -80], [14, -74], [6, -70]].map(([fx, fy], i) => <circle key={i} cx={fx} cy={fy} r="4" fill={col} />)}
        {d.id === 'honeymint' && <circle cx="0" cy="-80" r="2" fill={acc} stroke="none" />}
      </g>
    );
    case 'daisy': return (
      <g {...sw}>
        <Stem d="M0 -12 q-2 -30 -14 -58 M0 -12 q2 -34 2 -66 M0 -12 q4 -26 16 -50" x={x} />
        <Leaf x={0} y={-26} a={-160} fill={leaf} line={line} /><Leaf x={2} y={-34} a={-20} fill={leaf} line={line} />
        {[[-14, -72, 1], [2, -80, 1.15], [16, -64, 0.95]].map(([fx, fy, s], i) => (
          <g key={i} transform={`translate(${fx} ${fy}) scale(${s})`}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <ellipse key={a} cx="0" cy="-8" rx="3.6" ry="7" fill={col} transform={`rotate(${a})`} stroke-width="2" />)}
            <circle r="5" fill={acc} stroke-width="2" />
          </g>
        ))}
      </g>
    );
    case 'lily': return (
      <g {...sw}>
        <Stem d="M0 -12 q-4 -30 0 -60" x={x} />
        <Leaf x={0} y={-24} a={-170} s={1.4} fill={leaf} line={line} /><Leaf x={0} y={-36} a={-10} s={1.3} fill={leaf} line={line} />
        <path d="M0 -70 q-26 -6 -30 -30 q18 4 30 22 z" fill={col} />
        <path d="M0 -70 q26 -6 30 -30 q-18 4 -30 22 z" fill={col} />
        <path d="M0 -68 q-12 -20 0 -44 q12 24 0 44 z" fill={col} />
        <path d="M-4 -80 l-6 -14 M4 -80 l6 -14 M0 -82 v-16" fill="none" stroke-width="2" />
        <circle cx="-10" cy="-95" r="3" fill={acc} stroke-width="1.6" /><circle cx="10" cy="-95" r="3" fill={acc} stroke-width="1.6" /><circle cx="0" cy="-99" r="3" fill={acc} stroke-width="1.6" />
      </g>
    );
    case 'clover': return (
      <g {...sw}>
        <Stem d="M-14 -12 q-4 -18 -12 -34 M2 -12 v-46 M14 -12 q6 -16 14 -28" x={x} />
        {[[-26, -48], [28, -42]].map(([cx, cy], k) => (
          <g key={k} transform={`translate(${cx} ${cy})`}>{[0, 72, 144, 216, 288].map((a) => <path key={a} d="M0 0 q-8 -8 -2 -13 q2 -1 2 3 q0 -4 2 -3 q6 5 -2 13 z" transform={`rotate(${a})`} fill={leaf} stroke-width="2" />)}</g>
        ))}
        <g transform="translate(2 -66)">
          {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => <ellipse key={a} cx="0" cy="-6" rx="3" ry="6" fill={col} transform={`rotate(${a})`} stroke-width="1.8" />)}
          <circle r="3.5" fill={acc} stroke-width="1.8" />
        </g>
      </g>
    );
    case 'puff': return (
      <g {...sw}>
        <Stem d="M0 -12 q-2 -30 2 -58" x={x} />
        <path d="M-2 -14 q-18 -6 -22 -18 q12 0 18 6 q-6 -12 -2 -20 q8 8 8 22 z" fill={leaf} />
        <circle cx="2" cy="-80" r="20" fill={acc} stroke-dasharray="3 4" />
        {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <path key={i} d={`M2 -80 L${2 + Math.cos(a) * 18} ${-80 + Math.sin(a) * 18}`} stroke={col} stroke-width="2.2" />; })}
        <circle cx="2" cy="-80" r="6" fill={col} />
        <path d="M30 -100 l4 -6 M30 -100 l6 2 M30 -100 l-2 6" fill="none" stroke-width="1.6" />
      </g>
    );
    case 'grass': return (
      <g {...sw}>
        {[[-16, -60, -18], [-6, -74, -10], [4, -80, 4], [14, -66, 14], [22, -52, 22]].map(([bx, by, lean], i) => (
          <g key={i}>
            <path d={`M${bx * 0.5} -12 Q${bx} ${by / 2} ${bx + lean} ${by} Q${bx + 6} ${by / 2} ${bx * 0.5 + 6} -12 z`} fill={leaf} />
            <circle cx={bx + lean} cy={by} r="4" fill={col} stroke-width="2" />
          </g>
        ))}
        <path d="M30 -84 l3 -3 M-26 -70 l-3 -3" stroke={acc} stroke-width="2" />
      </g>
    );
    case 'tree': return (
      <g {...sw}>
        <path d="M-5 -12 q2 -24 -2 -40 h12 q-4 16 -2 40 z" fill={c('#8A5A3C')} />
        <circle cx="-16" cy="-62" r="18" fill={leaf} /><circle cx="16" cy="-62" r="18" fill={leaf} /><circle cx="0" cy="-78" r="22" fill={leaf} />
        <path d="M-24 -66 q4 -6 10 -4 M10 -84 q4 -6 10 -4" fill="none" stroke={c('#B5CF8E')} stroke-width="2.5" stroke-linecap="round" />
        {[[-18, -54], [14, -58], [-4, -72], [10, -88], [-14, -86]].map(([fx, fy], i) => <ellipse key={i} cx={fx} cy={fy} rx="6" ry="5" fill={col} />)}
        <path d="M-18 -59 v-3 M14 -63 v-3" stroke={acc} stroke-width="2" />
      </g>
    );
    case 'water': return (
      <g {...sw}>
        <ellipse cx="-16" cy="-12" rx="16" ry="5" fill={leaf} /><ellipse cx="18" cy="-10" rx="13" ry="4.5" fill={leaf} />
        <path d="M-16 -12 l10 -3" stroke-width="2" />
        {[0, 50, -50, 100, -100].map((a) => <path key={a} d="M0 -14 q-9 -12 0 -26 q9 14 0 26 z" transform={`rotate(${a * 0.6} 0 -14)`} fill={col} />)}
        <circle cx="0" cy="-22" r="4" fill={c('#FFE08A')} />
        {[[22, -18], [28, -14], [16, -16]].map(([px, py], i) => <circle key={i} cx={px} cy={py} r="3.2" fill={acc} stroke-width="1.8" />)}
      </g>
    );
    case 'pepper': return (
      <g {...sw}>
        <Stem d="M0 -12 v-50 M0 -36 q-14 -8 -20 -24 M0 -40 q14 -8 20 -22" x={x} />
        {[[-22, -62, -150], [20, -64, -40], [-4, -66, -100], [8, -74, -70]].map(([lx, ly, a], i) => <Leaf key={i} x={lx} y={ly} a={a} s={1.2} fill={leaf} line={line} />)}
        {[[-20, -56, 10], [20, -58, -10], [-4, -46, 0], [10, -44, -14]].map(([px, py, r], i) => (
          <g key={i} transform={`translate(${px} ${py}) rotate(${r})`}>
            <path d="M0 0 q-6 10 -2 22 q2 4 4 0 q4 -12 -2 -22 z" fill={col} />
            <path d="M-1 4 q-2 6 -1 10" fill="none" stroke={acc} stroke-width="2" stroke-linecap="round" />
          </g>
        ))}
      </g>
    );
    case 'star': return (
      <g {...sw}>
        <Stem d="M0 -12 q-4 -28 0 -54" x={x} />
        <Leaf x={0} y={-26} a={-160} s={1.2} fill={leaf} line={line} /><Leaf x={0} y={-38} a={-20} s={1.2} fill={leaf} line={line} />
        <path d={starPath(0, -80, 24, 0.5)} fill={col} />
        <path d={starPath(0, -80, 10, 0.5)} fill={acc} stroke-width="2" />
        <path d="M-30 -100 l3 -3 M30 -96 l3 -3 M24 -110 l3 -3" stroke={acc} stroke-width="2.2" stroke-linecap="round" />
      </g>
    );
    case 'cactus': return (
      <g {...sw}>
        <path d="M-22 -12 q-4 -40 22 -44 q26 4 22 44 z" fill={leaf} />
        <path d="M-10 -14 q-2 -26 10 -40 M10 -14 q2 -26 -10 -40 M0 -14 v-42" fill="none" stroke-width="2" />
        <path d="M-22 -32 q-12 -2 -12 -14 q0 -6 6 -6 q4 8 8 10" fill={leaf} />
        <path d="M-6 -60 l6 -16 l6 16 l8 -6 l-4 12 h-20 l-4 -12 z" fill={col} />
        <path d="M0 -76 v10" stroke={acc} stroke-width="2.2" />
        <path d="M-16 -24 l-3 -1 M14 -34 l3 -1 M6 -20 l3 1" stroke-width="1.6" />
      </g>
    );
    case 'berry': return (
      <g {...sw}>
        <Stem d="M0 -12 v-34 M0 -30 q-14 -6 -18 -24 M0 -34 q14 -6 18 -26" x={x} />
        {[[-22, -56, -140], [20, -62, -40], [0, -60, -90], [-10, -70, -110], [10, -74, -70]].map(([lx, ly, a], i) => <Leaf key={i} x={lx} y={ly} a={a} s={1.2} fill={leaf} line={line} />)}
        {[[-18, -50], [-12, -44], [-22, -42], [18, -54], [24, -48], [14, -46], [2, -66], [-4, -60], [6, -58]].map(([bx, by], i) => (
          <g key={i}><circle cx={bx} cy={by} r="5.2" fill={col} /><circle cx={bx - 1.6} cy={by - 1.8} r="1.4" fill={acc} stroke="none" /></g>
        ))}
      </g>
    );
    case 'fern': return (
      <g {...sw}>
        {[-20, 20, 0].map((lean, k) => (
          <g key={k} transform={`rotate(${lean} 0 -12)`}>
            <Stem d="M0 -12 q-2 -40 6 -70 q4 -8 -2 -10" x={x} />
            {Array.from({ length: 6 }, (_, i) => <Leaf key={i} x={1 + i * 0.6} y={-22 - i * 10} a={i % 2 ? -10 : -170} s={1 - i * 0.1} fill={leaf} line={line} />)}
          </g>
        ))}
        <g fill={acc} stroke-width="2"><circle cx="-26" cy="-82" r="6" /><circle cx="-18" cy="-86" r="7" /><circle cx="24" cy="-90" r="6" /></g>
      </g>
    );
    case 'bell': return (
      <g {...sw}>
        <Stem d="M-8 -12 q-6 -50 22 -72 q14 -8 20 4" x={x} />
        <Leaf x={-10} y={-30} a={-160} s={1.2} fill={leaf} line={line} /><Leaf x={-8} y={-44} a={-30} s={1.1} fill={leaf} line={line} />
        {[[-4, -58], [10, -74], [32, -72]].map(([bx, by], i) => (
          <g key={i} transform={`translate(${bx} ${by})`}>
            <path d="M0 0 v4" stroke-width="2" />
            <path d="M-8 18 q0 -14 8 -14 q8 0 8 14 q-8 4 -16 0 z" fill={col} />
            <circle cx="0" cy="20" r="2.4" fill={acc} stroke-width="1.6" />
          </g>
        ))}
        {d.id === 'steamflower' && <path d="M32 -48 q-4 -6 0 -12 q4 -6 0 -12" fill="none" stroke={acc} stroke-width="2.4" stroke-linecap="round" />}
      </g>
    );
    case 'bush': return (
      <g {...sw}>
        <path d="M-4 -12 v-14 M4 -12 v-14" stroke-width="3" />
        <path d="M-34 -24 q-6 -26 14 -34 q4 -22 24 -20 q22 -4 26 18 q18 10 6 36 z" fill={leaf} />
        {[[-24, -36, -130], [-8, -52, -100], [12, -54, -70], [26, -38, -40], [0, -36, -90]].map(([lx, ly, a], i) => <Leaf key={i} x={lx} y={ly} a={a} s={0.9} fill={c('#7FA66A')} line={line} />)}
        {[[-18, -46], [6, -62], [22, -46], [-4, -30], [16, -30]].map(([fx, fy], i) => (
          <g key={i} transform={`translate(${fx} ${fy})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="0" cy="-3.5" r="3" fill={col} transform={`rotate(${a})`} stroke-width="1.6" />)}<circle r="2" fill={acc} stroke-width="1.4" /></g>
        ))}
      </g>
    );
  }
}

export function PlantArt({ id, stage = 4, gold, silhouette, pot = true, class: cls, ...rest }: { id: PlantId; stage?: number; gold?: boolean; silhouette?: boolean; pot?: boolean; class?: string } & JSX.SVGAttributes<SVGSVGElement>) {
  const d = plantDef(id);
  const x: Ctx = silhouette ? { c: () => SIL, line: SIL_LINE } : { c: (col) => col, line: INK };
  const water = d.shape === 'water';
  return (
    <svg class={cls} viewBox="-50 -116 100 136" aria-hidden="true" {...rest}>
      {stage >= 4 && gold && !silhouette && <circle cx="0" cy="-58" r="52" fill="#FFE08A" fill-opacity="0.45" />}
      {stage <= 0 ? (
        <g stroke={x.line} stroke-width="2.5"><path d="M-10 -12 q10 -10 20 0" fill={x.c('#8A5A3C')} /><ellipse cx="0" cy="-16" rx="3" ry="4" fill={x.c('#E9C38A')} /></g>
      ) : stage < 4 && !water ? <Young stage={stage} leaf={d.leaf} bud={d.color} x={x} /> : stage < 4 ? (
        <g stroke={x.line} stroke-width="2.5"><ellipse cx="-6" cy="-12" rx={6 + stage * 4} ry={2 + stage} fill={x.c(d.leaf)} />{stage >= 3 && <ellipse cx="4" cy="-18" rx="5" ry="7" fill={x.c(d.color)} />}</g>
      ) : <Bloom id={id} x={x} />}
      {pot && <Pot x={x} water={water} />}
      {stage >= 4 && gold && !silhouette && (
        <g fill="#FFF3B0" stroke={INK} stroke-width="1.8" stroke-linejoin="round">
          <path d={starPath(-34, -96, 7)} /><path d={starPath(36, -84, 6)} /><path d={starPath(30, -110, 4.5)} />
        </g>
      )}
    </svg>
  );
}
