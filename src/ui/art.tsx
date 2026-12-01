// SVG-Grafiken im Stil „Tusche & Tee“: dicke runde Tuschelinie, flache Farben.
import type { JSX } from 'preact';
import type { BuildingId, SpeciesId } from '../game/data';
import { DEFAULT_TEAPOT, TEAPOT_ACCENTS, TEAPOT_BODIES, TEAPOT_LIDS } from '../game/engine';
import type { SectorId, TeapotAcc, TeapotFace, TeapotHat, TeapotPattern, TeapotStyle } from '../game/engine';
import { Spark, starPath } from './stageArt';
import type { PotMood, PotOutfit } from '../game/potmind';
import { MoodFace, OutfitExtra, OutfitHead } from './potArt';

const INK = '#3B2A2F';
const ink = { stroke: INK, 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

type SvgProps = JSX.SVGAttributes<SVGSVGElement>;

const BODY_PATH = 'M50 140 Q50 80 150 80 Q250 80 250 140 L250 200 Q250 245 150 245 Q50 245 50 200 Z';

/** mood: kurze Reaktion statt des gewählten Gesichts; outfit: Saison-Outfit (v1.20). */
export function Teapot({ look, mood, outfit, ...props }: SvgProps & { look?: TeapotStyle; mood?: PotMood | null; outfit?: PotOutfit | null }) {
  const t = look ?? DEFAULT_TEAPOT;
  const body = TEAPOT_BODIES[t.body] ?? TEAPOT_BODIES[0];
  const lid = TEAPOT_LIDS[t.lid] ?? TEAPOT_LIDS[0];
  const accent = TEAPOT_ACCENTS[t.accent ?? 0] || '';
  const clip = `pot-${t.body}-${t.pattern}-${t.accent ?? 0}`;
  return (
    <svg viewBox="-20 -30 320 280" aria-hidden="true" {...props}>
      <defs><clipPath id={clip}><path d={BODY_PATH} /></clipPath></defs>
      <g {...ink}>
        <path d="M70 60 q-10 -14 0 -26 q10 -12 0 -24" fill="none" class="steam s1" />
        <path d="M100 52 q-10 -14 0 -26 q10 -12 0 -24" fill="none" class="steam s2" />
        <path d="M130 60 q-10 -14 0 -26 q10 -12 0 -24" fill="none" class="steam s3" />
        <path d="M195 120 Q285 110 272 192 Q260 248 195 234 L195 212 Q242 216 248 188 Q256 140 195 144 Z" fill={lid} />
        <path d="M56 168 Q24 168 6 122 L-10 130 Q4 200 56 220 Z" fill={body} />
        <path d={BODY_PATH} fill={body} />
      </g>
      <g clip-path={`url(#${clip})`}><PotPattern kind={t.pattern} accent={accent} />{t.acc === 'scarf' && <Scarf />}</g>
      <g {...ink}>
        <path d={BODY_PATH} fill="none" />
        <path d="M51 166 Q150 190 249 166" fill="none" />
        <path d="M90 80 Q95 45 150 45 Q205 45 210 80 Z" fill={lid} />
        <circle cx="150" cy="34" r="12" fill="#F2B5B0" />
        <path d="M72 132 Q78 106 102 96" fill="none" stroke="#FFFFFF" />
        <ellipse cx="102" cy="226" rx="10" ry="5" fill="#F2B5B0" stroke="none" />
        <ellipse cx="198" cy="226" rx="10" ry="5" fill="#F2B5B0" stroke="none" />
        {outfit && <OutfitExtra outfit={outfit} />}
        <g class="pot-gaze">{mood ? <MoodFace mood={mood} cat={t.face === 'cat'} /> : <PotFace kind={t.face} />}</g>
        <PotAcc kind={t.acc ?? 'none'} />
        <PotHat kind={t.hat} />
        {outfit && t.hat === 'none' && <OutfitHead outfit={outfit} />}
      </g>
    </svg>
  );
}

function PotPattern({ kind, accent }: { kind: TeapotPattern; accent: string }) {
  const c = accent || '#FFF8D6';
  if (kind === 'dots') {
    return <g fill={c}>{[[90, 182], [150, 190], [210, 182], [80, 120], [120, 104], [180, 104], [220, 120], [150, 130]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i < 3 ? 4 : 6} opacity={i < 3 ? 1 : 0.55} />)}</g>;
  }
  if (kind === 'stripes') {
    return <g fill={c} opacity="0.6">{[96, 124, 196, 222].map((y) => <rect key={y} x="40" y={y} width="220" height="9" />)}</g>;
  }
  if (kind === 'checks') {
    const cells: [number, number][] = [];
    for (let y = 84; y < 250; y += 24) for (let x = 44; x < 256; x += 24) if (((x - 44) / 24 + (y - 84) / 24) % 2 === 0) cells.push([x, y]);
    return <g fill={c} opacity="0.42">{cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="24" height="24" />)}</g>;
  }
  if (kind === 'waves') {
    return <g fill="none" stroke={accent || '#A9D8E0'} stroke-width="7" stroke-linecap="round" opacity="0.8">
      {[104, 134, 196, 230].map((y) => <path key={y} d={`M40 ${y} q15 -12 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0`} />)}
    </g>;
  }
  if (kind === 'moons') {
    return <g fill={accent || '#FFE08A'} stroke={INK} stroke-width="2.5" stroke-linejoin="round">
      {[[86, 118, -20], [150, 104, 10], [214, 118, 30], [72, 198, -10], [228, 198, 20]].map(([x, y, r], i) => <path key={i} transform={`translate(${x} ${y}) rotate(${r})`} d="M4 -11.3 A12 12 0 1 0 11.3 4 A9.5 9.5 0 0 1 4 -11.3 Z" />)}
    </g>;
  }
  if (kind === 'hearts') {
    return <g fill={accent || '#F2B5B0'} stroke={INK} stroke-width="2.5">{[[88, 118], [150, 108], [212, 118], [74, 198], [226, 198]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y})`} d="M0 8 q-12 -8 -9 -15 q3 -5 9 0 q6 -5 9 0 q3 7 -9 15 z" />)}</g>;
  }
  if (kind === 'stars') {
    return <g fill={accent || '#FFE08A'} stroke={INK} stroke-width="2.5" stroke-linejoin="round">{[[86, 118], [150, 104], [214, 118], [74, 200], [226, 200]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y}) scale(1.2)`} d="M0 -9 l2.6 5.6 6.2 .7 -4.6 4.2 1.3 6.1 -5.5 -3.2 -5.5 3.2 1.3 -6.1 -4.6 -4.2 6.2 -.7 z" />)}</g>;
  }
  return null;
}

/** Strickschal um den Kannenbauch (liegt im Körper-Clip, das Ende hängt extra). */
function Scarf() {
  return (
    <g stroke={INK} stroke-width="4" stroke-linejoin="round">
      <path d="M40 150 Q150 182 260 150 L260 176 Q150 208 40 176 Z" fill="#C8693F" />
      <path d="M70 162 v24 M100 168 v26 M130 172 v26 M160 172 v26 M190 170 v26 M220 164 v24" fill="none" stroke="#F2B5B0" stroke-width="4" opacity="0.8" />
    </g>
  );
}

function PotAcc({ kind }: { kind: TeapotAcc }) {
  if (kind === 'scarf') {
    // Nur das herabhängende Ende; das Band selbst liegt im Clip.
    return (<g>
      <path d="M206 180 l-6 46 l20 4 l8 -48 z" fill="#C8693F" stroke-width="4" />
      <path d="M200 226 l-2 9 M206 228 l-1 9 M213 229 l0 9 M219 230 l1 8" fill="none" stroke-width="3" />
    </g>);
  }
  if (kind === 'glasses') {
    return (<g stroke-width="4">
      <circle cx="122" cy="210" r="17" fill="#FFFFFF" fill-opacity="0.25" />
      <circle cx="178" cy="210" r="17" fill="#FFFFFF" fill-opacity="0.25" />
      <path d="M139 208 q11 -7 22 0 M105 206 l-20 -6 M195 206 l20 -6" fill="none" />
    </g>);
  }
  if (kind === 'freckles') {
    return (<g fill="#C8693F" stroke="none">
      {[[92, 214], [100, 220], [108, 214], [96, 228], [192, 214], [200, 220], [208, 214], [204, 228]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" />)}
    </g>);
  }
  if (kind === 'pearls') {
    return (<g fill="#FFFDF6" stroke-width="2.4">
      {Array.from({ length: 11 }, (_, i) => {
        const u = i / 10;
        const x = 92 + u * 116;
        const y = 82 + Math.sin(u * Math.PI) * 14;
        return <circle key={i} cx={x} cy={y} r="6" />;
      })}
    </g>);
  }
  if (kind === 'monocle') {
    return (<g>
      <circle cx="178" cy="210" r="18" fill="#FFFFFF" fill-opacity="0.25" stroke="#E9A23B" stroke-width="5" />
      <circle cx="178" cy="210" r="21" fill="none" stroke-width="2.5" />
      <path d="M194 222 q16 14 10 30" fill="none" stroke="#E9A23B" stroke-width="3" stroke-dasharray="3 4" />
    </g>);
  }
  return null;
}

function PotFace({ kind }: { kind: TeapotFace }) {
  if (kind === 'happy') {
    return (<>
      <path d="M112 212 q10 -12 20 0 M168 212 q10 -12 20 0" fill="none" stroke-width="5" />
      <path d="M136 222 q14 18 28 0 z" fill="#C8693F" stroke-width="4" />
    </>);
  }
  if (kind === 'sleepy') {
    return (<>
      <path d="M112 210 q10 7 20 0 M168 210 q10 7 20 0" fill="none" stroke-width="5" />
      <path d="M144 228 q6 4 12 0" fill="none" stroke-width="4" />
      <path d="M226 150 h12 l-12 12 h12" fill="none" stroke-width="3" />
    </>);
  }
  if (kind === 'cat') {
    return (<>
      <g class="eyes pot-eyes"><circle cx="122" cy="210" r="6" fill={INK} stroke="none" /><circle cx="178" cy="210" r="6" fill={INK} stroke="none" /></g>
      <path d="M140 222 q5 6 10 0 q5 6 10 0" fill="none" stroke-width="4" />
      <path d="M96 214 h-22 M98 222 l-20 6 M204 214 h22 M202 222 l20 6" fill="none" stroke-width="3" />
    </>);
  }
  return (<>
    <g class="eyes pot-eyes">
      <circle cx="122" cy="210" r="7" fill={INK} stroke="none" />
      <circle cx="178" cy="210" r="7" fill={INK} stroke="none" />
      <circle cx="125" cy="207" r="2.2" fill="#FFFFFF" stroke="none" />
      <circle cx="181" cy="207" r="2.2" fill="#FFFFFF" stroke="none" />
    </g>
    <path d="M138 224 Q150 234 162 224" fill="none" stroke-width="4" />
  </>);
}

function PotHat({ kind }: { kind: TeapotHat }) {
  if (kind === 'bow') {
    return (<g fill="#F2B5B0">
      <path d="M150 50 l-30 -16 v32 z M150 50 l30 -16 v32 z" />
      <circle cx="150" cy="50" r="8" />
    </g>);
  }
  if (kind === 'beanie') {
    return (<g>
      <path d="M112 50 q38 -60 76 0 z" fill="#5B7DB8" />
      <rect x="108" y="44" width="84" height="14" rx="6" fill="#A9D8E0" />
      <circle cx="150" cy="8" r="10" fill="#FFF8D6" />
    </g>);
  }
  if (kind === 'flower') {
    return (<g transform="translate(186 50)">
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-11" rx="8" ry="11" transform={`rotate(${a})`} fill="#FFE08A" />)}
      <circle r="7" fill="#C8693F" />
    </g>);
  }
  if (kind === 'crown') {
    return <path d="M118 46 l-6 -34 l20 16 l18 -26 l18 26 l20 -16 l-6 34 z" fill="#FFE08A" />;
  }
  if (kind === 'party') {
    return (<g>
      <path d="M124 48 L150 -10 L176 48 z" fill="#A99BD6" />
      <path d="M133 30 l26 -10 M128 41 l38 -14 M140 12 l14 -5" fill="none" stroke="#FFF8D6" stroke-width="5" />
      <path d="M124 48 L150 -10 L176 48 z" fill="none" />
      <circle cx="150" cy="-12" r="8" fill="#F2B5B0" />
    </g>);
  }
  if (kind === 'mortar') {
    return (<g>
      <path d="M122 46 q28 10 56 0 v-16 q-28 8 -56 0 z" fill="#2E2F5B" />
      <path d="M104 22 L150 4 L196 22 L150 40 z" fill="#3D4170" />
      <path d="M150 22 q22 4 26 16 v18" fill="none" stroke="#E9A23B" stroke-width="4" />
      <circle cx="176" cy="60" r="5" fill="#E9A23B" />
      <circle cx="150" cy="22" r="4" fill="#E9A23B" />
    </g>);
  }
  if (kind === 'chef') {
    return (<g fill="#FFFDF6">
      <path d="M114 48 v-12 q-16 -6 -10 -22 q8 -14 24 -6 q6 -16 22 -16 q16 0 22 16 q16 -8 24 6 q6 16 -10 22 v12 z" />
      <path d="M114 36 h72" fill="none" />
      <path d="M134 34 v-12 M150 34 v-14 M166 34 v-12" fill="none" stroke-width="3" />
    </g>);
  }
  if (kind === 'antenna') {
    return (<g>
      <path d="M140 26 q-10 -20 -26 -30 M160 26 q10 -20 26 -30" fill="none" />
      <circle cx="112" cy="-6" r="9" fill="#FFE08A" />
      <circle cx="188" cy="-6" r="9" fill="#9CC08B" />
    </g>);
  }
  return null;
}

type GuestProps = SvgProps & { v?: number };

const CREW = [
  { skin: '#A8704C', hair: INK, suit: '#5B7DB8', bun: true },
  { skin: '#F1C9A5', hair: '#C8693F', suit: '#9CC08B', bun: false },
  { skin: '#6B4430', hair: '#2B2024', suit: '#C8693F', bun: true },
  { skin: '#E3B48A', hair: '#E9D8A6', suit: '#A99BD6', bun: false },
];

export function Ada({ v = 0, ...props }: GuestProps) {
  const c = CREW[v % CREW.length];
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M58 228 Q56 160 100 156 Q144 160 142 228 Z" fill={c.suit} />
        <path d="M84 158 L100 178 L116 158" fill="#FBF4E6" />
        <circle cx="128" cy="176" r="7" fill="#E9A23B" stroke-width="4" />
        {c.bun && <circle cx="100" cy="48" r="18" fill={c.hair} />}
        <circle cx="100" cy="104" r="46" fill={c.skin} />
        <path d="M54 100 Q52 56 100 54 Q148 56 146 100 Q138 78 112 74 Q92 86 62 84 Q56 90 54 100 Z" fill={c.hair} />
        {v === 0 && <path d="M118 62 Q132 68 138 84" fill="none" stroke="#E8E1D9" stroke-width="4" />}
        <path d="M76 102 Q84 98 92 102" fill="none" stroke-width="4" />
        <path d="M108 102 Q116 98 124 102" fill="none" stroke-width="4" />
        <g class="face-rest">
          <g class="eyes">
          <circle cx="84" cy="110" r="5" fill={INK} stroke="none" />
          <circle cx="116" cy="110" r="5" fill={INK} stroke="none" />
          </g>
          <path d="M92 126 Q100 133 108 126" fill="none" stroke-width="4" />
        </g>
        <g class="face-sip">
          <path d="M77 110 q7 6 14 0 M109 110 q7 6 14 0" fill="none" stroke-width="4" />
          <ellipse cx="100" cy="129" rx="4" ry="5" fill={INK} stroke="none" />
        </g>
        <ellipse cx="73" cy="122" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        <ellipse cx="127" cy="122" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
      </g>
      <Accessory v={v} top={58} eyeY={110} eyes={[84, 116]} />
    </svg>
  );
}

const GLORB = ['#9FE0C9', '#F2B5B0', '#A9D8E0', '#FFE08A'];

export function Blubb({ v = 0, ...props }: GuestProps) {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M100 96 Q96 72 108 62" fill="none" />
        <circle cx="110" cy="58" r="8" fill="#F2B5B0" />
        <path d="M36 222 Q26 128 100 96 Q174 128 164 222 Q132 232 100 224 Q68 232 36 222 Z" fill={GLORB[v % GLORB.length]} />
        <circle cx="70" cy="194" r="8" fill="#C9F0E2" stroke-width="3" />
        <circle cx="128" cy="202" r="5" fill="#C9F0E2" stroke-width="3" />
        <path d="M54 170 Q54 136 78 118" fill="none" stroke="#FFFFFF" />
        <g class="face-rest">
          <g class="eyes">
          <circle cx="80" cy="146" r="16" fill="#FFFFFF" />
          <circle cx="120" cy="146" r="16" fill="#FFFFFF" />
          <circle cx="83" cy="149" r="7" fill={INK} stroke="none" />
          <circle cx="123" cy="149" r="7" fill={INK} stroke="none" />
          <circle cx="86" cy="145" r="2.5" fill="#FFFFFF" stroke="none" />
          <circle cx="126" cy="145" r="2.5" fill="#FFFFFF" stroke="none" />
          </g>
          <path d="M92 174 Q100 182 108 174" fill="none" stroke-width="4" />
        </g>
        <g class="face-sip">
          <path d="M68 148 q12 10 24 0 M108 148 q12 10 24 0" fill="none" stroke-width="4" />
          <ellipse cx="100" cy="177" rx="4" ry="5" fill={INK} stroke="none" />
        </g>
        <ellipse cx="66" cy="170" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        <ellipse cx="134" cy="170" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
      </g>
      <Accessory v={v} top={100} eyeY={148} eyes={[80, 120]} />
    </svg>
  );
}

const VEXARI = [
  { skin: '#B9C76A', robe: '#7E5BA6' },
  { skin: '#8FC1A9', robe: '#C8693F' },
  { skin: '#D9A066', robe: '#2E2F5B' },
  { skin: '#A3B0D9', robe: '#9CC08B' },
];

export function Zix({ v = 0, ...props }: GuestProps) {
  const c = VEXARI[v % VEXARI.length];
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M86 72 Q76 42 60 36" fill="none" />
        <circle cx="58" cy="34" r="7" fill="#E9A23B" />
        <path d="M114 72 Q124 42 140 36" fill="none" />
        <circle cx="142" cy="34" r="7" fill="#E9A23B" />
        <path d="M66 172 Q44 170 40 150" fill="none" />
        <path d="M134 172 Q156 170 160 150" fill="none" />
        {v === 0 && <circle cx="40" cy="126" r="13" fill="#E9A23B" />}
        {v === 0 && <circle cx="40" cy="126" r="5" fill="none" stroke-width="3" />}
        {v === 0 && <rect x="148" y="108" width="24" height="32" rx="4" fill="#C8693F" />}
        <circle cx="40" cy="146" r="8" fill={c.skin} />
        <circle cx="160" cy="146" r="8" fill={c.skin} />
        <path d="M52 228 L66 156 Q100 140 134 156 L148 228 Z" fill={c.robe} />
        <ellipse cx="100" cy="108" rx="40" ry="44" fill={c.skin} />
        <g class="face-rest">
          <g class="eyes">
          <ellipse cx="82" cy="104" rx="14" ry="17" fill="#E9A23B" />
          <ellipse cx="118" cy="104" rx="14" ry="17" fill="#E9A23B" />
          <ellipse cx="85" cy="108" rx="5" ry="7" fill={INK} stroke="none" />
          <ellipse cx="121" cy="108" rx="5" ry="7" fill={INK} stroke="none" />
          <ellipse cx="78" cy="97" rx="3.5" ry="4.5" fill="#FFFFFF" stroke="none" />
          <ellipse cx="114" cy="97" rx="3.5" ry="4.5" fill="#FFFFFF" stroke="none" />
          </g>
          <path d="M88 134 Q100 141 112 134" fill="none" stroke-width="4" />
        </g>
        <g class="face-sip">
          <path d="M70 106 q12 9 24 0 M106 106 q12 9 24 0" fill="none" stroke-width="4" />
          <ellipse cx="100" cy="137" rx="4" ry="5" fill={INK} stroke="none" />
        </g>
      </g>
      <Accessory v={v} top={64} eyeY={106} eyes={[82, 118]} />
    </svg>
  );
}

const LUMID = ['#FFE68A', '#FFD0E0', '#CDE8FF', '#E0D4FF'];

export function Lumid({ v = 0, ...props }: GuestProps) {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <circle cx="100" cy="146" r="70" fill="#FFFBE6" opacity="0.9" />
      <g stroke="#E9A23B" stroke-width="4" stroke-linecap="round" fill="none">
        <path d="M100 34 V50" /><path d="M162 66 L152 78" /><path d="M38 66 L48 78" /><path d="M186 140 H170" /><path d="M14 140 H30" />
      </g>
      <g {...ink}>
        <path d="M100 62 Q150 128 144 178 Q138 224 100 224 Q62 224 56 178 Q50 128 100 62 Z" fill={LUMID[v % LUMID.length]} />
        <ellipse cx="100" cy="184" rx="22" ry="26" fill="#FFF8D6" stroke="none" />
        <path d="M78 142 Q85 148 92 142" fill="none" stroke-width="4" />
        <path d="M108 142 Q115 148 122 142" fill="none" stroke-width="4" />
        <ellipse cx="75" cy="156" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        <ellipse cx="125" cy="156" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        <path class="face-rest" d="M94 162 Q100 167 106 162" fill="none" stroke-width="4" />
        <ellipse class="face-sip" cx="100" cy="164" rx="3.5" ry="4.5" fill={INK} stroke="none" />
        <path d="M70 100 Q74 86 84 78" fill="none" stroke="#FFFFFF" />
      </g>
      <Accessory v={v} top={86} eyeY={144} eyes={[85, 115]} />
    </svg>
  );
}

const PEBBLE = [
  { stone: '#A7A9A0', moss: '#7FA36A' },
  { stone: '#C2B59B', moss: '#9CC08B' },
  { stone: '#8E99A8', moss: '#6B8F5A' },
  { stone: '#B79F8E', moss: '#A6C47A' },
];

/** Opa Gneis und die Kieselinge: rundliche Steinwesen mit Moos auf dem Kopf. */
export function Gneis({ v = 0, ...props }: GuestProps) {
  const c = PEBBLE[v % PEBBLE.length];
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M40 180 Q34 160 48 150" fill="none" />
        <path d="M160 180 Q166 160 152 150" fill="none" />
        <circle cx="44" cy="184" r="11" fill={c.stone} />
        <circle cx="156" cy="184" r="11" fill={c.stone} />
        <path d="M100 74 C150 74 168 112 166 158 C164 206 136 226 100 226 C64 226 36 206 34 158 C32 112 50 74 100 74 Z" fill={c.stone} />
        <path d="M58 98 Q66 70 92 70 Q100 58 112 68 Q140 66 146 94 Q130 86 120 92 Q108 82 98 92 Q84 84 72 96 Q64 92 58 98 Z" fill={c.moss} />
        {v === 0 && <path d="M100 62 v-10 M100 52 q-8 -6 -10 -14 q8 2 10 14 z" fill={c.moss} stroke-width="3" />}
        <path d="M60 186 l10 -6 M140 196 l-8 -8 M118 210 l4 -8" fill="none" stroke-width="3" opacity="0.5" />
        <path d="M70 116 q12 -8 24 0 M106 116 q12 -8 24 0" fill="none" stroke-width="6" />
        <g class="face-rest">
          <g class="eyes">
          <circle cx="82" cy="130" r="6" fill={INK} stroke="none" />
          <circle cx="118" cy="130" r="6" fill={INK} stroke="none" />
          <circle cx="84" cy="128" r="2" fill="#FFFFFF" stroke="none" />
          <circle cx="120" cy="128" r="2" fill="#FFFFFF" stroke="none" />
          </g>
          <path d="M88 152 Q100 160 112 152" fill="none" stroke-width="4" />
        </g>
        <g class="face-sip">
          <path d="M74 130 q8 6 16 0 M110 130 q8 6 16 0" fill="none" stroke-width="4" />
          <ellipse cx="100" cy="154" rx="4" ry="5" fill={INK} stroke="none" />
        </g>
        <ellipse cx="68" cy="146" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        <ellipse cx="132" cy="146" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
      </g>
      <Accessory v={v} top={72} eyeY={130} eyes={[82, 118]} />
    </svg>
  );
}

const SQUID = [
  { body: '#7E8FD6', spot: '#B9C4F2' },
  { body: '#D98BB8', spot: '#F4C6DF' },
  { body: '#5FB3B0', spot: '#B5E3DF' },
  { body: '#E0A060', spot: '#F6D2A6' },
];

/** Ink und die Tintlinge: dichtende Weltraum-Kraken mit acht Armen. */
export function Ink({ v = 0, ...props }: GuestProps) {
  const c = SQUID[v % SQUID.length];
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        {v === 0 && (<g stroke-width="3">
          <circle cx="160" cy="44" r="12" fill="#3B2A5B" opacity="0.85" />
          <circle cx="176" cy="30" r="8" fill="#3B2A5B" opacity="0.7" />
          <circle cx="186" cy="16" r="5" fill="#3B2A5B" opacity="0.5" />
        </g>)}
        {[52, 74, 126, 148].map((x, i) => (
          <path key={x} d={`M${x} 176 q${i < 2 ? -14 : 14} 24 ${i < 2 ? -4 : 4} 46`} fill="none" stroke={INK} stroke-width="16" />
        ))}
        {[52, 74, 126, 148].map((x, i) => (
          <path key={`c${x}`} d={`M${x} 176 q${i < 2 ? -14 : 14} 24 ${i < 2 ? -4 : 4} 46`} fill="none" stroke={c.body} stroke-width="10" />
        ))}
        <path d="M100 30 C150 30 164 80 160 128 C158 160 140 182 100 182 C60 182 42 160 40 128 C36 80 50 30 100 30 Z" fill={c.body} />
        <circle cx="70" cy="70" r="8" fill={c.spot} stroke="none" />
        <circle cx="128" cy="58" r="6" fill={c.spot} stroke="none" />
        <circle cx="138" cy="86" r="5" fill={c.spot} stroke="none" />
        <g class="face-rest">
          <g class="eyes">
          <ellipse cx="80" cy="118" rx="14" ry="16" fill="#FFFFFF" />
          <ellipse cx="120" cy="118" rx="14" ry="16" fill="#FFFFFF" />
          <circle cx="82" cy="122" r="7" fill={INK} stroke="none" />
          <circle cx="122" cy="122" r="7" fill={INK} stroke="none" />
          <circle cx="85" cy="118" r="2.2" fill="#FFFFFF" stroke="none" />
          <circle cx="125" cy="118" r="2.2" fill="#FFFFFF" stroke="none" />
          </g>
          <path d="M92 146 Q100 152 108 146" fill="none" stroke-width="4" />
        </g>
        <g class="face-sip">
          <path d="M68 120 q12 9 24 0 M108 120 q12 9 24 0" fill="none" stroke-width="4" />
          <ellipse cx="100" cy="148" rx="4" ry="5" fill={INK} stroke="none" />
        </g>
        <ellipse cx="64" cy="140" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        <ellipse cx="136" cy="140" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        <path d="M70 52 Q76 40 88 36" fill="none" stroke="#FFFFFF" />
      </g>
      <Accessory v={v} top={36} eyeY={118} eyes={[80, 120]} />
    </svg>
  );
}

/** Kleine Erkennungsmerkmale für Laufkundschaft: Variante 1 Mütze, 2 Brille, 3 Schleife. */
/** Ausrüstung der Gäste im aktuellen Sektor (Nebelmaske, Mütze, Hitzebrille, Schlafmütze). Wird vom App-Rahmen gesetzt. */
let guestGear: SectorId = 'home';
export function setGuestGear(sector: SectorId) { guestGear = sector; }

function SectorGear({ top, eyeY, eyes }: { top: number; eyeY: number; eyes: [number, number] }) {
  const [l, r] = eyes;
  switch (guestGear) {
    case 'nebula': {
      // Nebelhelm: eine runde Glasblase um den Kopf, unten zieht ein bisschen Nebel hinein.
      const cx = (l + r) / 2;
      const rx = (r - l) / 2 + 44;
      const cy = eyeY - 4;
      const ry = Math.min(64, eyeY - top + 40);
      return (
        <g {...ink} stroke-width="3.5">
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#E6F7FA" fill-opacity="0.22" />
          <path d={`M${cx - rx * 0.62} ${cy - ry * 0.55} q${rx * 0.25} ${-ry * 0.38} ${rx * 0.62} ${-ry * 0.4}`} fill="none" stroke="#FFFFFF" stroke-width="5" />
          <circle cx={cx + rx * 0.62} cy={cy - ry * 0.5} r="3.5" fill="#FFFFFF" stroke="none" />
          <g fill="#F4FBF6" stroke-width="3">
            <circle cx={cx - rx * 0.55} cy={cy + ry * 0.78} r="9" /><circle cx={cx - rx * 0.3} cy={cy + ry * 0.9} r="10" />
            <circle cx={cx + rx * 0.35} cy={cy + ry * 0.88} r="9" /><circle cx={cx + rx * 0.58} cy={cy + ry * 0.74} r="7" />
          </g>
          <rect x={cx - rx * 0.7} y={cy + ry * 0.92} width={rx * 1.4} height="10" rx="5" fill="#9CC08B" />
        </g>
      );
    }
    case 'frost': return (
      <g {...ink} stroke-width="4">
        <path d={`M${l - 26} ${top + 10} Q100 ${top - 46} ${r + 26} ${top + 10} Z`} fill="#A9D8E0" />
        <path d={`M${l - 14} ${top - 14} Q100 ${top - 34} ${r + 14} ${top - 14}`} fill="none" stroke="#FFFFFF" stroke-width="5" />
        <rect x={l - 30} y={top + 2} width={r - l + 60} height="14" rx="7" fill="#FFFFFF" />
        <circle cx="100" cy={top - 34} r="10" fill="#FFFFFF" />
      </g>
    );
    case 'ember': return (
      <g {...ink} stroke-width="4">
        <path d={`M${l - 30} ${eyeY - 2} H${r + 30}`} fill="none" stroke="#8A3B3B" stroke-width="6" />
        <circle cx={l} cy={eyeY} r="14" fill="#E86A3A" fill-opacity="0.45" />
        <circle cx={r} cy={eyeY} r="14" fill="#E86A3A" fill-opacity="0.45" />
        <path d={`M${l - 6} ${eyeY - 6} l5 -3 M${r - 6} ${eyeY - 6} l5 -3`} fill="none" stroke="#FFFFFF" stroke-width="3" />
      </g>
    );
    case 'quiet': return (
      <g {...ink} stroke-width="4">
        <path d={`M${l - 24} ${top + 8} Q${l} ${top - 40} ${r + 34} ${top - 28} Q${r + 52} ${top - 22} ${r + 46} ${top + 4} Q${r + 30} ${top - 10} ${r + 24} ${top + 8} Z`} fill="#5B6FB8" />
        <rect x={l - 28} y={top + 1} width={r - l + 56} height="13" rx="6.5" fill="#C9D7F2" />
        <path d={starPath(r + 46, top + 8, 8)} fill="#FFE08A" stroke-width="2.4" />
      </g>
    );
    default: return null;
  }
}

function Accessory({ v, top, eyeY, eyes }: { v: number; top: number; eyeY: number; eyes: [number, number] }) {
  // Mützen der Sektoren ersetzen Hut und Schleife, Brillen weichen der Hitzebrille.
  const hatGear = guestGear === 'frost' || guestGear === 'quiet';
  const skip = (hatGear && (v === 1 || v === 3)) || (guestGear === 'ember' && v === 2);
  return <>{!skip && <BaseAccessory v={v} top={top} eyeY={eyeY} eyes={eyes} />}<SectorGear top={top} eyeY={eyeY} eyes={eyes} /></>;
}

function BaseAccessory({ v, top, eyeY, eyes }: { v: number; top: number; eyeY: number; eyes: [number, number] }) {
  if (v === 1) {
    return (
      <g {...ink} stroke-width="4">
        <path d={`M66 ${top + 4} Q100 ${top - 30} 134 ${top + 4} Z`} fill="#C8693F" />
        <circle cx="100" cy={top - 16} r="6" fill="#E9A23B" />
      </g>
    );
  }
  if (v === 2) {
    return (
      <g stroke={INK} stroke-width="4" fill="rgba(255,255,255,0.25)">
        <circle cx={eyes[0]} cy={eyeY} r="14" /><circle cx={eyes[1]} cy={eyeY} r="14" />
        <path d={`M${eyes[0] + 14} ${eyeY} H${eyes[1] - 14}`} fill="none" />
      </g>
    );
  }
  if (v === 3) {
    return (
      <g {...ink} stroke-width="4" fill="#F2B5B0">
        <path d={`M100 ${top + 2} l-22 -12 v24 z M100 ${top + 2} l22 -12 v24 z`} />
        <circle cx="100" cy={top + 2} r="6" />
      </g>
    );
  }
  return null;
}


// ---------- v1.20 Ferne Gäste (Sektorgäste, ohne Sektor-Ausrüstung: sie sind dort zu Hause) ----------

const MOTH = [
  { body: '#E9D6EE', wing: '#B98BC8', spot: '#FFF3B0' },
  { body: '#F5E3C8', wing: '#C9A27A', spot: '#FFFFFF' },
  { body: '#DCE6F4', wing: '#8FA6D6', spot: '#FFE08A' },
  { body: '#F4DDE4', wing: '#D98BA8', spot: '#FFF3B0' },
];

/** Fussel und die Nebelfalter: flauschige Motten mit zwei Laternen an den Fühlern. */
export function Fussel({ v = 0, ...props }: GuestProps) {
  const c = MOTH[v % MOTH.length];
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M88 118 Q20 70 14 128 Q10 178 76 172 Z" fill={c.wing} />
        <path d="M112 118 Q180 70 186 128 Q190 178 124 172 Z" fill={c.wing} />
        <circle cx="42" cy="132" r="11" fill={c.spot} stroke-width="3" />
        <circle cx="158" cy="132" r="11" fill={c.spot} stroke-width="3" />
        <path d="M80 170 Q34 196 50 220 Q72 228 92 196 Z" fill={c.wing} />
        <path d="M120 170 Q166 196 150 220 Q128 228 108 196 Z" fill={c.wing} />
        <path d="M84 70 Q74 40 58 30" fill="none" />
        <path d="M116 70 Q126 40 142 30" fill="none" />
        {[[-1, 58], [1, 142]].map(([d, x]) => (
          <g key={x}>
            <circle cx={x} cy="26" r="15" fill="#FFE08A" fill-opacity="0.35" stroke="none" class="mm-glow" />
            <rect x={x - 7} y="17" width="14" height="17" rx="5" fill="#FFE08A" stroke-width="3.5" />
            <path d={`M${x - 8} 17 h16`} stroke-width="3.5" />
            <path d={`M${x - 3 * d} 24 q${3 * d} -4 ${6 * d} 0`} fill="none" stroke="#E86A3A" stroke-width="2.5" />
          </g>
        ))}
        <path d="M100 66 C150 66 156 120 152 150 C148 196 128 214 100 214 C72 214 52 196 48 150 C44 120 50 66 100 66 Z" fill={c.body} />
        <path d="M54 162 q10 12 20 0 q10 12 22 0 q10 12 22 0 q10 12 22 0 q8 10 14 2" fill="#FFFFFF" fill-opacity="0.75" stroke-width="4" />
        <path d="M70 90 Q78 78 92 74" fill="none" stroke="#FFFFFF" />
        <g class="face-rest">
          <g class="eyes">
          <ellipse cx="82" cy="122" rx="12" ry="14" fill={INK} stroke="none" />
          <ellipse cx="118" cy="122" rx="12" ry="14" fill={INK} stroke="none" />
          <circle cx="86" cy="117" r="4" fill="#FFFFFF" stroke="none" />
          <circle cx="122" cy="117" r="4" fill="#FFFFFF" stroke="none" />
          <circle cx="79" cy="127" r="2" fill="#FFFFFF" stroke="none" />
          <circle cx="115" cy="127" r="2" fill="#FFFFFF" stroke="none" />
          </g>
          <path d="M93 146 Q100 152 107 146" fill="none" stroke-width="4" />
        </g>
        <g class="face-sip">
          <path d="M70 124 q12 9 24 0 M106 124 q12 9 24 0" fill="none" stroke-width="4" />
          <ellipse cx="100" cy="148" rx="4" ry="5" fill={INK} stroke="none" />
        </g>
        <ellipse cx="66" cy="142" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        <ellipse cx="134" cy="142" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
      </g>
      <BaseAccessory v={v} top={70} eyeY={122} eyes={[82, 118]} />
    </svg>
  );
}

const TARDI = [
  { body: '#C9DCEB', belly: '#EAF3FA', tuft: '#9FBBD3' },
  { body: '#E6D7C3', belly: '#F7EFE3', tuft: '#C4A98A' },
  { body: '#D5E8D0', belly: '#EFF7EC', tuft: '#9CC08B' },
  { body: '#E3D3EA', belly: '#F4EDF8', tuft: '#B79CC8' },
];

/** Tilda und die Frostbärtierchen: zottelige Weltraum-Bärtierchen mit acht Stummelbeinen. */
export function Tilda({ v = 0, ...props }: GuestProps) {
  const c = TARDI[v % TARDI.length];
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        {[44, 76, 124, 156].map((x) => (
          <g key={x}>
            <path d={`M${x - 12} 196 q0 26 12 26 q12 0 12 -26 z`} fill={c.body} />
            <path d={`M${x - 8} 222 l-3 6 M${x} 222 v7 M${x + 8} 222 l3 6`} fill="none" stroke-width="3" />
          </g>
        ))}
        <path d="M100 66 C168 66 180 118 178 156 C176 200 146 212 100 212 C54 212 24 200 22 156 C20 118 32 66 100 66 Z" fill={c.body} />
        <path d="M44 120 Q100 108 156 120 M34 160 Q100 148 166 160" fill="none" stroke-width="3" opacity="0.55" />
        <path d="M58 178 Q100 200 142 178 Q138 206 100 208 Q62 206 58 178 Z" fill={c.belly} stroke-width="3" />
        <path d="M54 82 l8 -18 l8 14 l8 -20 l8 16 l8 -22 l8 18 l8 -20 l8 16 l8 -18 l8 14 l8 -12" fill={c.tuft} stroke-width="4" />
        <path d="M14 132 l-10 -4 M16 148 l-12 2 M186 132 l10 -4 M184 148 l12 2" fill="none" stroke-width="3.5" />
        <g fill="#FFFFFF" stroke="none" opacity="0.85">
          <path d={starPath(166, 92, 6)} />
          <path d={starPath(34, 100, 5)} />
        </g>
        <g class="face-rest">
          <g class="eyes">
          <circle cx="78" cy="124" r="8" fill={INK} stroke="none" />
          <circle cx="122" cy="124" r="8" fill={INK} stroke="none" />
          <circle cx="81" cy="121" r="2.6" fill="#FFFFFF" stroke="none" />
          <circle cx="125" cy="121" r="2.6" fill="#FFFFFF" stroke="none" />
          </g>
          <ellipse cx="100" cy="146" rx="12" ry="9" fill={c.belly} stroke-width="4" />
          <circle cx="100" cy="146" r="3" fill={INK} stroke="none" />
        </g>
        <g class="face-sip">
          <path d="M68 126 q10 8 20 0 M112 126 q10 8 20 0" fill="none" stroke-width="4" />
          <ellipse cx="100" cy="148" rx="5" ry="6" fill={INK} stroke="none" />
        </g>
        <ellipse cx="62" cy="142" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        <ellipse cx="138" cy="142" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
      </g>
      <BaseAccessory v={v} top={70} eyeY={124} eyes={[78, 122]} />
    </svg>
  );
}

const NEWT = [
  { skin: '#E8743F', belly: '#FFD27A', spot: '#B84A26' },
  { skin: '#E05A6A', belly: '#FFD0A8', spot: '#A8364A' },
  { skin: '#E9A23B', belly: '#FFF0B0', spot: '#B8741F' },
  { skin: '#C2563A', belly: '#F6C98A', spot: '#8A3420' },
];

/** Zisch und die Funkmolche: kleine Salamander mit glühender Schwanzspitze. */
export function Zisch({ v = 0, ...props }: GuestProps) {
  const c = NEWT[v % NEWT.length];
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M136 200 Q186 196 182 150 Q180 118 160 110" fill="none" stroke={INK} stroke-width="22" />
        <path d="M136 200 Q186 196 182 150 Q180 118 160 110" fill="none" stroke={c.skin} stroke-width="13" />
        <path d="M160 112 q-16 -14 -6 -34 q4 12 12 10 q-2 -14 10 -22 q-2 14 8 22 q8 12 -6 26 q-8 6 -18 -2 z" fill="#FFB347" class="newt-flame" />
        <path d="M162 104 q-6 -8 0 -18 q4 8 10 8 q2 8 -10 10 z" fill="#FFE08A" stroke-width="3" />
        <path d="M58 226 Q50 160 100 150 Q150 160 142 226 Z" fill={c.skin} />
        <path d="M80 226 Q78 178 100 172 Q122 178 120 226 Z" fill={c.belly} stroke-width="4" />
        <path d="M62 184 q-18 6 -22 22 M138 184 q18 6 22 22" fill="none" stroke-width="10" />
        <path d="M62 184 q-18 6 -22 22 M138 184 q18 6 22 22" fill="none" stroke={c.skin} stroke-width="5" />
        <path d="M100 58 C156 58 168 96 164 122 C160 152 132 162 100 162 C68 162 40 152 36 122 C32 96 44 58 100 58 Z" fill={c.skin} />
        <circle cx="64" cy="86" r="6" fill={c.spot} stroke="none" />
        <circle cx="140" cy="80" r="5" fill={c.spot} stroke="none" />
        <circle cx="128" cy="68" r="3.5" fill={c.spot} stroke="none" />
        <path d="M58 96 Q62 76 78 68" fill="none" stroke="#FFFFFF" />
        <g class="face-rest">
          <g class="eyes">
          <circle cx="76" cy="106" r="15" fill="#FFFFFF" />
          <circle cx="124" cy="106" r="15" fill="#FFFFFF" />
          <circle cx="78" cy="108" r="7" fill={INK} stroke="none" />
          <circle cx="126" cy="108" r="7" fill={INK} stroke="none" />
          <circle cx="81" cy="104" r="2.4" fill="#FFFFFF" stroke="none" />
          <circle cx="129" cy="104" r="2.4" fill="#FFFFFF" stroke="none" />
          </g>
          <path d="M80 134 Q100 146 120 134" fill="none" stroke-width="4" />
        </g>
        <g class="face-sip">
          <path d="M62 108 q14 10 28 0 M110 108 q14 10 28 0" fill="none" stroke-width="4" />
          <ellipse cx="100" cy="138" rx="4" ry="5" fill={INK} stroke="none" />
        </g>
        <ellipse cx="56" cy="128" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        <ellipse cx="144" cy="128" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
      </g>
      <BaseAccessory v={v} top={62} eyeY={106} eyes={[76, 124]} />
    </svg>
  );
}

const WHALE = [
  { body: '#6FA8C8', belly: '#DDEFF5' },
  { body: '#8E9BCF', belly: '#E6E9F8' },
  { body: '#6FB5A8', belly: '#DDF2EC' },
  { body: '#9A8FB8', belly: '#ECE6F4' },
];

/** Tante Melodie und die Summwale: kleine Wale, die beim Teetrinken summen. */
export function Melodie({ v = 0, ...props }: GuestProps) {
  const c = WHALE[v % WHALE.length];
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M150 140 Q176 112 170 76 Q190 70 194 52 Q176 54 166 66 Q160 50 142 46 Q146 62 158 74 Q160 110 138 132 Z" fill={c.body} />
        <path d="M100 70 C170 70 182 126 178 164 C174 206 140 222 100 222 C60 222 26 206 22 164 C18 126 30 70 100 70 Z" fill={c.body} />
        <path d="M44 168 Q100 156 156 168 Q150 214 100 216 Q50 214 44 168 Z" fill={c.belly} stroke-width="4" />
        <path d="M72 176 v32 M90 172 v40 M110 172 v40 M128 176 v32" fill="none" stroke-width="2.5" opacity="0.5" />
        <path d="M26 168 Q4 172 6 192 Q22 190 34 178 Z M174 168 Q196 172 194 192 Q178 190 166 178 Z" fill={c.body} />
        <path d="M96 66 q-4 -12 -14 -14 M104 66 q4 -12 14 -14 M100 64 v-14" fill="none" stroke="#A9D8E0" stroke-width="4" />
        <g class="whale-notes" fill={INK} stroke="none">
          <ellipse cx="34" cy="62" rx="6" ry="4.5" transform="rotate(-20 34 62)" />
          <path d="M39 60 v-22 l10 4 v5 l-10 -4" />
          <ellipse cx="160" cy="28" rx="5" ry="4" transform="rotate(-20 160 28)" />
          <path d="M164 26 v-18" stroke={INK} stroke-width="3" />
        </g>
        <path d="M50 108 Q56 90 74 82" fill="none" stroke="#FFFFFF" />
        <g class="face-rest">
          <g class="eyes">
          <circle cx="76" cy="128" r="7" fill={INK} stroke="none" />
          <circle cx="124" cy="128" r="7" fill={INK} stroke="none" />
          <circle cx="78.5" cy="125.5" r="2.4" fill="#FFFFFF" stroke="none" />
          <circle cx="126.5" cy="125.5" r="2.4" fill="#FFFFFF" stroke="none" />
          </g>
          <path d="M70 148 Q100 160 130 148" fill="none" stroke-width="4" />
        </g>
        <g class="face-sip">
          <path d="M66 130 q10 8 20 0 M114 130 q10 8 20 0" fill="none" stroke-width="4" />
          <ellipse cx="100" cy="152" rx="5" ry="6" fill={INK} stroke="none" />
        </g>
        <ellipse cx="60" cy="144" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        <ellipse cx="140" cy="144" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />
        {v === 0 && <path d="M64 164 Q100 178 136 164" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="0.1 9" />}
      </g>
      <BaseAccessory v={v} top={74} eyeY={128} eyes={[76, 124]} />
    </svg>
  );
}

export const GUESTS: Record<SpeciesId, (p: GuestProps) => JSX.Element> = {
  crew: Ada,
  glorbs: Blubb,
  vexari: Zix,
  lumids: Lumid,
  pebbles: Gneis,
  squids: Ink,
  moths: Fussel,
  tardis: Tilda,
  newts: Zisch,
  whales: Melodie,
};

export function ShootingStar(props: SvgProps) {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true" {...props}>
      <path d="M8 70 L60 40" stroke="#FFE68A" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 10" fill="none" />
      <g {...ink} stroke-width="4">
        <path d="M78 6 l8 17 l18 2 l-13 12 l4 18 l-17 -9 l-16 9 l3 -18 l-13 -12 l18 -2 z" fill="#FFE68A" />
        <circle cx="74" cy="30" r="2.5" fill={INK} stroke="none" />
        <circle cx="86" cy="30" r="2.5" fill={INK} stroke="none" />
        <path d="M76 37 Q80 41 84 37" fill="none" stroke-width="3" />
      </g>
    </svg>
  );
}

export function Coin(props: SvgProps) {
  return (
    <svg viewBox="0 0 30 30" aria-hidden="true" {...props}>
      <circle cx="15" cy="15" r="12" fill="#E9A23B" stroke={INK} stroke-width="3" />
      <path d="M15 8 l2 4.5 l5 .5 l-3.8 3.3 l1.2 4.9 l-4.4 -2.7 l-4.4 2.7 l1.2 -4.9 l-3.8 -3.3 l5 -.5 z" fill="#FFF8D6" stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
    </svg>
  );
}

/**
 * v1.13: Monsieur Infusé, der Teekritiker. Ein Teebeutling, eine sehr seltene Sonderspezies:
 * ein lebendiger Teebeutel mit Monokel, Schnurrbart, Notizblock und Etikett an der Schnur.
 */
export function Critic({ mood = 'neutral', ...props }: SvgProps & { mood?: 'neutral' | 'happy' | 'sad' }) {
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true" {...props}>
      <g {...ink} stroke-width="3.5">
        {/* Schnur mit Etikett */}
        <path d="M60 22 q4 -14 18 -14" fill="none" stroke-width="2.5" />
        <g transform="rotate(12 90 10)"><rect x="78" y="0" width="24" height="20" rx="3" fill="#C8693F" stroke-width="3" /><path d={starPath(90, 10, 5)} fill="#FFE08A" stroke-width="1.5" /></g>
        {/* Beine */}
        <path d="M46 120 v14 M74 120 v14" fill="none" />
        <ellipse cx="42" cy="137" rx="9" ry="5" fill={INK} />
        <ellipse cx="78" cy="137" rx="9" ry="5" fill={INK} />
        {/* Beutel mit gefalteter Oberkante */}
        <path d="M28 32 L60 22 L92 32 L96 116 Q60 128 24 116 Z" fill="#EFDDB4" />
        <path d="M28 32 L92 32" fill="none" stroke-width="2.5" />
        <rect x="55" y="23" width="10" height="7" rx="1.5" fill="#C9CED6" stroke-width="2" />
        <g fill="#6B7F5A" stroke="none" opacity="0.55">
          {[[38, 96], [52, 106], [70, 102], [84, 92], [42, 50], [80, 48], [62, 112], [34, 74], [88, 74]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.8 : 2.6} />)}
        </g>
        {/* Gesicht */}
        {mood === 'happy'
          ? <path d="M42 70 q6 -7 12 0 M66 70 q6 -7 12 0" fill="none" stroke-width="3.5" />
          : <><circle cx="48" cy="68" r="4.5" fill={INK} stroke="none" /><circle cx="72" cy="68" r="4.5" fill={INK} stroke="none" /></>}
        <circle cx="72" cy="68" r="10" fill="#FFFFFF" fill-opacity="0.3" stroke="#E9A23B" stroke-width="3" />
        <path d="M80 74 q8 10 4 22" fill="none" stroke="#E9A23B" stroke-width="2" stroke-dasharray="2 3" />
        <path d="M44 84 q8 -8 16 -2 q8 -6 16 2 q-8 4 -16 0 q-8 4 -16 0 z" fill="#8A5A3C" stroke-width="2.5" />
        {mood === 'sad' && <path d="M52 96 q8 -5 16 0" fill="none" stroke-width="3" />}
        {mood === 'happy' && <path d="M50 92 q10 9 20 0" fill="none" stroke-width="3" />}
        {/* Arm mit Notizblock */}
        <path d="M94 88 l10 4" fill="none" stroke-width="3" />
        <rect x="100" y="80" width="16" height="22" rx="2" fill="#FFFDF6" stroke-width="2.5" />
        <path d="M104 87 h8 M104 92 h8 M104 97 h5" fill="none" stroke-width="1.6" />
        <path d="M26 88 l-8 8" fill="none" stroke-width="3" />
      </g>
    </svg>
  );
}

const iconInk = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

export function BuildingIcon({ id, ...props }: { id: BuildingId } & SvgProps) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" {...props}>
      <g {...iconInk}>
        {id === 'kettle' && (<>
          <path d="M10 20 q0 -8 14 -8 q14 0 14 8 v14 q0 6 -14 6 q-14 0 -14 -6 z" fill="#F2B5B0" />
          <path d="M38 22 l6 -4" fill="none" /><path d="M17 12 q0 -6 7 -6 q7 0 7 6" fill="none" />
          <circle cx="19" cy="28" r="2" fill={INK} stroke="none" /><circle cx="29" cy="28" r="2" fill={INK} stroke="none" />
        </>)}
        {id === 'drone' && (<>
          <path d="M10 8 h28 M24 8 v6" fill="none" />
          <circle cx="24" cy="24" r="11" fill="#A9D8E0" />
          <rect x="17" y="20" width="14" height="6" rx="3" fill="#2E2F5B" />
          <path d="M16 34 l-4 6 h24 l-4 -6" fill="none" />
        </>)}
        {id === 'garden' && (<>
          <path d="M12 30 h24 l-3 12 h-18 z" fill="#C8693F" />
          <path d="M24 30 q-10 -10 -4 -20 q8 8 4 20 M24 30 q8 -14 16 -12 q-2 10 -16 12 M24 30 q-12 -2 -14 -12 q10 0 14 12" fill="#9CC08B" />
        </>)}
        {id === 'lounge' && (<>
          <rect x="6" y="14" width="36" height="24" rx="8" fill="#E9A23B" />
          <circle cx="18" cy="26" r="6" fill="#2E2F5B" /><circle cx="32" cy="26" r="6" fill="#2E2F5B" />
          <path d="M14 14 v-6 M34 14 v-6" fill="none" />
        </>)}
        {id === 'asteroid' && (<>
          <path d="M6 32 q0 -16 18 -18 q20 -1 20 14 q-2 14 -20 14 q-18 0 -18 -10 z" fill="#9AA3B5" />
          <path d="M14 22 q8 -14 20 -8 q6 4 4 10 z" fill="#E6F7FA" />
          <circle cx="20" cy="22" r="4" fill="#9CC08B" /><circle cx="28" cy="19" r="5" fill="#9CC08B" />
        </>)}
        {id === 'caravan' && (<>
          <path d="M6 28 q4 -12 20 -12 h10 l8 8 l-8 8 h-10 q-16 0 -20 -4 z" fill="#A99BD6" />
          <rect x="16" y="20" width="10" height="8" rx="2" fill="#FFF8D6" />
          <path d="M2 24 h4 M2 30 h4" fill="none" stroke="#E9A23B" />
        </>)}
        {id === 'icewell' && (<>
          <path d="M10 40 h28 l-4 -16 h-20 z" fill="#C8693F" />
          <path d="M14 24 q10 -18 20 0 z" fill="#A9D8E0" />
          <path d="M24 10 v-6 M20 7 l8 0" fill="none" />
        </>)}
        {id === 'observatory' && (<>
          <path d="M6 42 q2 -10 18 -11 q16 1 18 11 z" fill="#8A7F99" />
          <rect x="13" y="22" width="22" height="12" fill="#FBF4E6" />
          <path d="M12 22 q0 -14 12 -14 q12 0 12 14 z" fill="#A9D8E0" />
          <path d="M25 13 l14 -9" fill="none" stroke-width="5" />
          <path d="M25 13 l14 -9" fill="none" stroke="#E9A23B" stroke-width="2" />
          <rect x="20" y="25" width="8" height="9" fill="#FFE08A" />
        </>)}
        {id === 'portal' && (<>
          <circle cx="24" cy="24" r="17" fill="#2E2F5B" stroke="#A99BD6" stroke-width="6" />
          <circle cx="24" cy="24" r="20" fill="none" />
          <path d="M24 13 a11 11 0 0 1 11 11 M24 35 a11 11 0 0 1 -11 -11" fill="none" stroke="#A9D8E0" stroke-width="3" />
          <path d="M18 21 a6 6 0 0 1 9 -2" fill="none" stroke="#FFFFFF" stroke-width="2.4" />
          <path d={starPath(39, 8, 5)} fill="#FFE08A" stroke-width="1.6" />
        </>)}
      </g>
    </svg>
  );
}

/** Symbol für Upgrades ohne Gebäude: Einrichtung zeigt ihr Stück, sonst Löffel, Tafel, Kreide oder Mond. */
export function UpgradeIcon({ kind, decor, ...props }: { kind: string; decor?: string } & SvgProps) {
  const k = decor ?? kind;
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" {...props}>
      <circle cx="24" cy="24" r="22" fill="#FBF4E6" stroke={INK} stroke-width="2.5" />
      <g {...iconInk} stroke-width="2.5">
        {(k === 'click' || k === 'clickPct') && (<>
          <ellipse cx="19" cy="17" rx="7" ry="9" fill="#C9CED6" transform="rotate(-35 19 17)" />
          <path d="M23 22 l13 15" fill="none" stroke-width="4" />
          <path d="M23 22 l13 15" fill="none" stroke="#C9CED6" stroke-width="1.6" />
        </>)}
        {k === 'menuSlot' && (<>
          <rect x="9" y="12" width="30" height="21" rx="2" fill="#3F4A44" />
          <path d="M14 19 h14 M14 25 h18" fill="none" stroke="#FFF8EC" stroke-width="2" />
          <path d="M16 33 l-3 7 M32 33 l3 7" fill="none" />
        </>)}
        {k === 'menuStrength' && (<>
          <rect x="13" y="20" width="24" height="8" rx="3" fill="#FFF8EC" transform="rotate(-30 25 24)" />
          <path d="M10 36 q6 -4 10 0 q5 4 10 0" fill="none" stroke="#F2B5B0" stroke-width="2.4" />
        </>)}
        {k === 'synergy' && (<>
          <circle cx="17" cy="24" r="8" fill="#A9D8E0" />
          <circle cx="31" cy="24" r="8" fill="#9CC08B" fill-opacity="0.85" />
          <path d="M21 20 q3 -4 6 0 M21 28 q3 4 6 0" fill="none" stroke-width="2" />
        </>)}
        {(k === 'buffTime' || k === 'starLuck') && (<>
          <path d="M24 9 l4 9 l10 1 l-7.5 6.5 l2.5 10 l-9 -5.5 l-9 5.5 l2.5 -10 l-7.5 -6.5 l10 -1 z" fill={k === 'starLuck' ? '#9CC08B' : '#FFE08A'} />
          {k === 'buffTime' && <path d="M24 20 v5 l3 2" fill="none" stroke-width="2" />}
          {k === 'starLuck' && <path d="M21 24 q3 -4 6 0 q-3 4 -6 0" fill="#FFF8EC" stroke-width="1.6" />}
        </>)}
        {k === 'scent' && (<>
          <rect x="17" y="20" width="14" height="18" rx="3" fill="#F2B5B0" />
          <path d="M24 20 v-4" fill="none" stroke-width="2" />
          <path d="M24 9 q4 4 0 7 q-4 -3 0 -7 z" fill="#FFE08A" />
          <path d="M14 14 q-3 -4 1 -7 M34 14 q3 -4 -1 -7" fill="none" stroke="#A99BD6" stroke-width="2" />
        </>)}
        {k === 'offlineHours' && <path d="M30 10 a14 14 0 1 0 8 22 a11 11 0 1 1 -8 -22 z" fill="#FFE08A" />}
        {k === 'offlinePct' && (<>
          <path d="M10 32 q-2 -8 6 -9 q2 -8 10 -6 q8 -3 11 5 q7 1 5 10 z" fill="#C9D7F2" />
          <path d="M28 8 h6 l-6 6 h6" fill="none" stroke-width="2" />
        </>)}
        {k === 'bunting' && (<>
          <path d="M6 14 q18 8 36 0" fill="none" stroke-width="2" />
          <path d="M9 15 l5 12 l5 -10 z" fill="#F2B5B0" /><path d="M20 18 l4 12 l5 -12 z" fill="#A9D8E0" /><path d="M30 17 l5 10 l4 -12 z" fill="#FFE08A" />
        </>)}
        {k === 'tipjar' && (<>
          <path d="M14 16 h20 v18 q0 6 -10 6 q-10 0 -10 -6 z" fill="#E6F7FA" />
          <rect x="15" y="10" width="18" height="6" rx="2" fill="#C8693F" />
          <circle cx="20" cy="31" r="3.5" fill="#F4C542" /><circle cx="27" cy="29" r="3.5" fill="#F4C542" />
        </>)}
        {k === 'plants' && (<>
          <path d="M15 28 h18 l-3 12 h-12 z" fill="#C8693F" />
          <path d="M24 28 q-9 -6 -7 -16 q8 4 7 16 M24 28 q4 -12 12 -12 q0 10 -12 12" fill="#6B8F4E" />
        </>)}
        {k === 'fairy' && (<>
          <path d="M6 16 q18 14 36 0" fill="none" stroke-width="2" />
          {[[12, 21, '#FFE08A'], [20, 25, '#F2B5B0'], [28, 25, '#A9D8E0'], [36, 21, '#9CC08B']].map(([x, y, c]) => <circle key={x as number} cx={x as number} cy={(y as number) + 4} r="3.6" fill={c as string} />)}
        </>)}
        {k === 'clock' && (<>
          <circle cx="24" cy="23" r="13" fill="#FBF4E6" />
          <path d="M24 23 v-8 M24 23 h6" fill="none" />
          <path d="M17 35 l-2 5 M31 35 l2 5" fill="none" />
        </>)}
        {k === 'neon' && (<>
          <rect x="7" y="15" width="34" height="18" rx="6" fill="#2E2F5B" />
          <path d="M13 21 h6 M16 21 v7 M22 21 v7 h4 M22 21 h4 M22 24.5 h3 M30 21 v7 h4 M30 21 h4 M30 24.5 h3" fill="none" stroke="#FF6FB5" stroke-width="1.8" />
        </>)}
        {k === 'cakestand' && (<>
          <path d="M24 10 v26 M14 40 h20" fill="none" />
          <ellipse cx="24" cy="30" rx="14" ry="3.5" fill="#F2B5B0" />
          <ellipse cx="24" cy="19" rx="9" ry="3" fill="#F2B5B0" />
          <circle cx="19" cy="26" r="3" fill="#FFF8EC" /><circle cx="28" cy="26" r="3" fill="#9CC08B" /><circle cx="24" cy="15" r="2.6" fill="#FFE08A" />
        </>)}
        {k === 'starmap' && (<>
          <rect x="8" y="12" width="32" height="24" rx="2" fill="#2E2F5B" />
          <path d="M13 31 L20 20 L28 25 L35 16" fill="none" stroke="#FFF8D6" stroke-width="1.4" stroke-dasharray="2 2" />
          <path d={starPath(20, 20, 3.4)} fill="#FFE08A" stroke-width="1" /><path d={starPath(35, 16, 3.4)} fill="#FFE08A" stroke-width="1" />
        </>)}
        {k === 'jukebox' && (<>
          <path d="M13 40 v-20 q0 -12 11 -12 q11 0 11 12 v20 z" fill="#C8693F" />
          <path d="M17 22 q0 -8 7 -8 q7 0 7 8 v4 h-14 z" fill="#FFE08A" />
          <path d="M17 31 h14 M17 35 h14" fill="none" stroke-width="2" />
        </>)}
        {k === 'aquarium' && (<>
          <rect x="8" y="14" width="32" height="22" rx="2" fill="#A9D8E0" />
          <path d="M20 25 q5 -5 10 0 q-5 5 -10 0 z M20 25 l-4 -3 v6 z" fill="#E9A23B" stroke-width="1.8" />
          <path d="M8 32 h32" fill="none" stroke="#E9C46A" stroke-width="3" />
        </>)}
        {k === 'robocat' && (<>
          <path d="M13 22 l2 -10 l6 6 h6 l6 -6 l2 10 v10 q0 6 -11 6 q-11 0 -11 -6 z" fill="#C9CED6" />
          <circle cx="19" cy="26" r="2.4" fill="#5BE1E6" /><circle cx="29" cy="26" r="2.4" fill="#5BE1E6" />
          <path d="M22 31 h4" fill="none" stroke-width="2" />
        </>)}
        {k === 'mosaic' && (<>
          <path d="M24 8 l14 16 l-14 16 l-14 -16 z" fill="#E9A23B" />
          <path d="M24 8 v32 M10 24 h28" fill="none" stroke-width="2" />
          <path d="M24 16 l7 8 l-7 8 l-7 -8 z" fill="#F1D9A2" stroke-width="2" />
        </>)}
        {k === 'chandelier' && (<>
          <path d="M24 6 v8" fill="none" />
          <path d="M10 22 q14 8 28 0" fill="none" stroke="#E9A23B" stroke-width="3" />
          <path d="M16 14 h16 l-3 6 h-10 z" fill="#E9A23B" />
          <path d={starPath(10, 30, 4)} fill="#FFE08A" stroke-width="1.4" /><path d={starPath(24, 34, 4)} fill="#FFE08A" stroke-width="1.4" /><path d={starPath(38, 30, 4)} fill="#FFE08A" stroke-width="1.4" />
        </>)}
        {(k === 'prodPct' || k === 'cupsPct' || k === 'starPct') && <path d={starPath(24, 24, 12)} fill="#FFE08A" />}
      </g>
    </svg>
  );
}

/** Kleine Drohne, die durch die Szene fliegt; sieht je Ausbaustufe anders aus. */
export function MiniDrone({ stage = 1, ...props }: SvgProps & { stage?: number }) {
  const st = Math.max(1, Math.min(6, stage));
  const body = st === 1 ? '#C9CED6' : st >= 6 ? '#A99BD6' : st === 5 ? '#F4C542' : '#A9D8E0';
  return (
    <svg viewBox="-4 -4 78 78" aria-hidden="true" {...props}>
      <g {...iconInk} stroke-width="4">
        {st >= 6 && <circle cx="35" cy="34" r="30" fill="#FFF3B0" opacity="0.45" stroke="none" />}
        <path d={st >= 4 ? 'M6 8 h22 M42 8 h22 M35 12 v6' : 'M10 8 h50 M35 8 v10'} fill="none" />
        {st >= 4 && <path d="M17 8 v8 M53 8 v8 M17 16 h36" fill="none" stroke-width="3" />}
        {st >= 6 ? <path d={starPath(35, 34, 21, 0.55)} fill={body} /> : <circle cx="35" cy="34" r="16" fill={body} />}
        {st >= 2 && <rect x="25" y="28" width="20" height="9" rx="4.5" fill="#2E2F5B" />}
        {st >= 2 && <circle cx="30" cy="32" r="1.6" fill="#FFFFFF" stroke="none" />}
        <path d="M24 48 l-8 10 h38 l-8 -10" fill="none" />
        {st >= 3 && <path d="M30 50 h10 v5 q0 6 -5 6 q-5 0 -5 -6 z" fill="#FFF8D6" stroke-width="3" />}
        {st >= 5 && <circle cx="35" cy="18" r="3" fill="#E86A3A" stroke-width="2" />}
        {st >= 5 && st < 6 && <path d="M19 34 h-4 M51 34 h4" fill="none" stroke="#E9A23B" stroke-width="3" />}
        {st >= 6 && (<><Spark x={6} y={46} r={4} /><Spark x={64} y={40} r={3.4} /><Spark x={60} y={60} r={2.6} /></>)}
      </g>
    </svg>
  );
}

export function Cup(props: SvgProps) {
  return (
    <svg viewBox="0 0 44 34" aria-hidden="true" {...props}>
      <g {...iconInk} stroke-width="3.5">
        <path d="M30 8 q10 0 9 8 q-1 7 -9 6" fill="none" />
        <path d="M4 4 h28 v12 q0 14 -14 14 q-14 0 -14 -14 z" fill="#FFF8D6" />
      </g>
    </svg>
  );
}

export function Jar({ color, ...props }: SvgProps & { color: string }) {
  return (
    <svg viewBox="0 0 30 40" aria-hidden="true" {...props}>
      <g {...iconInk}>
        <rect x="4" y="8" width="22" height="30" rx="5" fill={color} />
        <rect x="7" y="3" width="16" height="6" rx="2" fill="#FBF4E6" />
      </g>
    </svg>
  );
}

export function Lantern({ color, ...props }: SvgProps & { color: string }) {
  return (
    <svg viewBox="0 0 30 44" aria-hidden="true" {...props}>
      <g {...iconInk}>
        <path d="M15 0 v6" fill="none" />
        <rect x="10" y="5" width="10" height="5" rx="2" fill={INK} />
        <ellipse cx="15" cy="24" rx="12" ry="14" fill={color} />
        <path d="M15 10 v28 M5 20 q10 4 20 0 M5 28 q10 4 20 0" fill="none" stroke-width="2" />
        <rect x="10" y="37" width="10" height="5" rx="2" fill={INK} />
      </g>
    </svg>
  );
}

/** Sterne für Ausbaustufen (1 Stern ab Stufe 2). */
export function StageStars({ stage, ...props }: SvgProps & { stage: number }) {
  const n = Math.max(0, stage - 1);
  if (n === 0) return null;
  return (
    <svg viewBox={`0 0 ${n * 14 + 2} 14`} aria-hidden="true" {...props}>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} transform={`translate(${i * 14 + 1} 0)`} d="M6 0.8 l1.6 3.6 3.9 .4 -2.9 2.6 .9 3.8 -3.5 -2 -3.5 2 .9 -3.8 -2.9 -2.6 3.9 -.4 z"
          fill={stage >= 6 ? '#A99BD6' : '#E9A23B'} stroke={INK} stroke-width="1.2" stroke-linejoin="round" />
      ))}
    </svg>
  );
}

