// v1.33 Teehaus-Ausbau Teil 1: Das ganze Teehaus wächst. Mit jeder Stufe zoomt die Ansicht ein Stück heraus,
// der bisherige Raum wird kleiner und rundherum entstehen neue Bereiche mit wuseligen Gästen.
// Koordinaten: Der bisherige Raum liegt immer bei 0..800 × 0..420, alles Neue liegt außen herum.
import type { ComponentChildren, JSX } from 'preact';
import { SPECIES, SpeciesId } from '../game/data';
import { WALL_COLORS, hasArrived } from '../game/engine';
import { game, settings } from '../store';
import { GUESTS } from './art';
import { shade } from './shopArt';

const INK = '#3B2A2F';
/** Wie weit die Ansicht je Stufe herauszoomt (Index = Stufe - 1). Teil 2 ergänzt die Stufen 5–10. */
export const HOUSE_ZOOM = [1, 1.22, 1.45, 1.7];
export const houseZoom = (stage: number): number => HOUSE_ZOOM[Math.max(0, Math.min(HOUSE_ZOOM.length - 1, stage - 1))];

/** Sichtbarer Ausschnitt der Welt als viewBox (der alte Raum bleibt unten mittig). */
export function worldBox(stage: number, w = 800, h = 420): { x: number; y: number; w: number; h: number } {
  const z = houseZoom(stage);
  return { x: -(w / 2) * (z - 1), y: -h * (z - 1), w: w * z, h: h * z };
}

/** Prozent-Position eines Weltpunkts im sichtbaren Ausschnitt. */
export function worldPct(stage: number, x: number, y: number, w = 800, h = 420): { left: number; top: number } {
  const b = worldBox(stage, w, h);
  return { left: ((x - b.x) / b.w) * 100, top: ((y - b.y) / b.h) * 100 };
}

type Place = 'shop' | 'kitchen' | 'greenhouse';

/** Hülle um einen Raum: Welt dahinter, Raum verkleinert davor, Gäste in den neuen Bereichen. */
export function HouseFrame({ place, stage, children }: { place: Place; stage: number; children: ComponentChildren }) {
  const z = houseZoom(stage);
  const style = { '--hz': String(z), '--hz-inv': String(1 / z) } as JSX.CSSProperties;
  return (
    <>
      {stage > 1 && <HouseWorld place={place} stage={stage} />}
      <div class={`house-core st${stage}`} style={style}>{children}</div>
      {stage > 1 && <HouseCrowd place={place} stage={stage} />}
    </>
  );
}

function Stars({ pts }: { pts: [number, number][] }) {
  return <g fill="#FFF8D6">{pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 2 : 3} />)}</g>;
}

function Lantern({ x, y, len, c }: { x: number; y: number; len: number; c: string }) {
  return (
    <g stroke={INK} stroke-width="3" stroke-linejoin="round">
      <path d={`M${x} ${y} v${len}`} />
      <rect x={x - 14} y={y + len} width="28" height="34" rx="12" fill={c} />
      <path d={`M${x - 8} ${y + len} h16 M${x - 8} ${y + len + 34} h16`} />
      <circle class="hw-glow" cx={x} cy={y + len + 17} r="26" fill="#FFE9A8" opacity="0.18" stroke="none" />
    </g>
  );
}

function RoundWindow({ x, y, r, sky = '#2E2F5B' }: { x: number; y: number; r: number; sky?: string }) {
  return (
    <g stroke={INK} stroke-width="4">
      <circle cx={x} cy={y} r={r + 7} fill="#C8693F" />
      <circle cx={x} cy={y} r={r} fill={sky} />
      <circle cx={x - r * 0.35} cy={y - r * 0.3} r="2.5" fill="#FFF8D6" stroke="none" />
      <circle cx={x + r * 0.3} cy={y + r * 0.2} r="2" fill="#FFF8D6" stroke="none" />
    </g>
  );
}

function Table({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={INK} stroke-width="3.5" stroke-linejoin="round">
      <path d={`M${x} ${y - 40} v40 M${x - 18} ${y} h36`} fill="none" />
      <ellipse cx={x} cy={y - 44} rx="40" ry="9" fill="#B9855A" />
      <path d={`M${x - 14} ${y - 60} h16 v8 q0 6 -8 6 q-8 0 -8 -6 z`} fill="#F2B5B0" />
      <path d={`M${x + 8} ${y - 62} h14 v8 q0 6 -7 6 q-7 0 -7 -6 z`} fill="#A9D8E0" />
    </g>
  );
}

function Plant({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} stroke-width="3" stroke-linejoin="round">
      <path d="M-18 0 h36 l-5 -30 h-26 z" fill="#C8693F" />
      <path d="M0 -30 q-26 -20 -18 -56 q16 18 18 56 q4 -44 22 -60 q8 34 -22 60" fill="#9CC08B" />
    </g>
  );
}

/** Teeladen: Seitenräume (2), Galerie mit Treppe und Teebar (3), Glasdach und kleine Bühne (4). */
function ShopWorld({ stage }: { stage: number }) {
  const b = worldBox(stage);
  const wall = WALL_COLORS[game.shop.wall] ?? WALL_COLORS[0];
  const outer = shade(wall, -0.07);
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={outer} />
      {/* Holzboden über die ganze Breite */}
      <rect x={b.x} y="380" width={b.w} height="40" fill="#B9855A" stroke={INK} stroke-width="3" />
      <path d={Array.from({ length: Math.ceil(b.w / 60) }, (_, i) => `M${b.x + i * 60} 380 v40`).join(' ')} stroke={INK} stroke-width="1.5" opacity="0.35" />
      {stage >= 4 && (
        <g>
          {/* Glasdach mit Sternen */}
          <path d={`M${b.x} ${b.y + 120} Q400 ${b.y - 40} ${b.x + b.w} ${b.y + 120} V${b.y} H${b.x} Z`} fill="#2E2F5B" />
          <Stars pts={[[-150, -270], [40, -285], [260, -276], [520, -282], [760, -270], [960, -262], [-40, -250], [640, -255]]} />
          <path d={`M${b.x} ${b.y + 120} Q400 ${b.y - 40} ${b.x + b.w} ${b.y + 120}`} fill="none" stroke={INK} stroke-width="6" />
          <path d={[-120, 120, 400, 680, 920].map((x) => `M${x} ${b.y} L${x + (400 - x) * 0.12} ${b.y + 110}`).join(' ')} stroke="#FBF4E6" stroke-width="5" opacity="0.8" />
          <path d={`M${b.x} -180 Q400 -130 ${b.x + b.w} -180`} fill="none" stroke={INK} stroke-width="2" />
          {Array.from({ length: 16 }, (_, i) => {
            const x = b.x + 30 + i * ((b.w - 60) / 15);
            const t = (x - b.x) / b.w;
            const y = -180 + 200 * t * (1 - t) * 0.5 + 6;
            return <path key={i} d={`M${x - 12} ${y} h24 l-12 22 z`} fill={['#F2B5B0', '#A9D8E0', '#FFE08A', '#A99BD6', '#9CC08B'][i % 5]} stroke={INK} stroke-width="2" />;
          })}
          {/* Kleine Bühne mit Musik-Roboter */}
          <g stroke={INK} stroke-width="3.5" stroke-linejoin="round">
            <rect x="-268" y="340" width="76" height="40" rx="6" fill="#8A5A3C" />
            <rect x="-252" y="292" width="44" height="40" rx="10" fill="#9AA3B5" />
            <circle cx="-238" cy="310" r="5" fill="#FFF8D6" /><circle cx="-222" cy="310" r="5" fill="#FFF8D6" />
            <path d="M-230 292 v-14" /><circle cx="-230" cy="274" r="5" fill="#F2B5B0" />
            <path class="hw-note" d="M-196 280 v-18 l12 -4 v18" fill="none" />
          </g>
          <Plant x={1040} y={380} s={1.3} />
          <RoundWindow x={1030} y={150} r={34} />
        </g>
      )}
      {stage >= 3 && (
        <g>
          {/* Galerie über dem Laden */}
          <rect x={Math.max(b.x, -180)} y="-14" width={Math.min(b.w, 1160)} height="14" fill="#C8693F" stroke={INK} stroke-width="3.5" />
          <path d={`M${Math.max(b.x, -180)} -58 H${Math.min(b.x + b.w, 980)}`} stroke={INK} stroke-width="4" />
          <path d={Array.from({ length: 48 }, (_, i) => -170 + i * 24).filter((x) => x < 980).map((x) => `M${x} -58 v44`).join(' ')} stroke={INK} stroke-width="2.5" />
          <RoundWindow x={140} y={-120} r={28} /><RoundWindow x={400} y={-128} r={34} /><RoundWindow x={660} y={-120} r={28} />
          <Lantern x={20} y={b.y} len={Math.max(30, -150 - b.y)} c="#F2B5B0" />
          <Lantern x={270} y={b.y} len={Math.max(30, -175 - b.y)} c="#FFE08A" />
          <Lantern x={530} y={b.y} len={Math.max(30, -175 - b.y)} c="#A9D8E0" />
          <Lantern x={780} y={b.y} len={Math.max(30, -150 - b.y)} c="#A99BD6" />
          {/* Treppe links */}
          <path d="M-178 380 L-90 0 H-74 L-162 380 Z" fill="#B9855A" stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
          <path d={Array.from({ length: 12 }, (_, i) => { const y = 380 - (i + 1) * 31; const x = -178 + ((380 - y) / 380) * 88; return `M${x} ${y} h16`; }).join(' ')} stroke={INK} stroke-width="2.5" />
          {/* Teebar rechts */}
          <g stroke={INK} stroke-width="3.5" stroke-linejoin="round">
            <rect x="896" y="300" width="80" height="80" rx="6" fill="#C8693F" />
            <rect x="890" y="292" width="92" height="12" rx="4" fill="#E9A23B" />
            {['#F2B5B0', '#9CC08B', '#A99BD6'].map((c, i) => <rect key={i} x={902 + i * 26} y="250" width="18" height="40" rx="5" fill={c} />)}
            <path d="M906 330 h60 M906 352 h60" stroke-width="2" opacity="0.5" />
          </g>
        </g>
      )}
      {/* Seitenräume */}
      <g>
        <RoundWindow x={-46} y={130} r={24} />
        <Plant x={-46} y={70} s={0.8} />
        <Table x={-46} y={380} />
        <g stroke={INK} stroke-width="3" stroke-linejoin="round">
          <rect x="812" y="150" width="68" height="180" rx="4" fill="#8A5A3C" />
          {[0, 1, 2].map((r) => <path key={r} d={`M812 ${200 + r * 50} h68`} />)}
          {Array.from({ length: 12 }, (_, i) => {
            const row = Math.floor(i / 4);
            return <rect key={i} x={818 + (i % 4) * 15} y={162 + row * 50} width="11" height="36" rx="2" fill={['#F2B5B0', '#A9D8E0', '#FFE08A', '#9CC08B'][(i + row) % 4]} />;
          })}
          <rect x="818" y="312" width="56" height="16" rx="3" fill="#FBF4E6" />
        </g>
        {/* Holzbalken zwischen altem Raum und Anbau */}
        <g fill="#C8693F" stroke={INK} stroke-width="3.5">
          <rect x="-14" y={stage >= 3 ? -14 : b.y} width="14" height={380 - (stage >= 3 ? -14 : b.y)} />
          <rect x="800" y={stage >= 3 ? -14 : b.y} width="14" height={380 - (stage >= 3 ? -14 : b.y)} />
        </g>
      </g>
    </g>
  );
}

/** Teeküche: Vorratskammer (2), zweite Kochzeile mit Koch-Roboter (3), große Fensterfront (4). */
function KitchenWorld({ stage }: { stage: number }) {
  const b = worldBox(stage);
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#E9D3B0" />
      <rect x={b.x} y="400" width={b.w} height="20" fill="#8A5A3C" stroke={INK} stroke-width="3" />
      {stage >= 4 && (
        <g>
          <rect x={b.x + 20} y={b.y + 20} width={b.w - 40} height={-b.y - 226} rx="18" fill="#2E2F5B" stroke={INK} stroke-width="5" />
          <Stars pts={[[-200, -270], [0, -250], [300, -280], [600, -262], [900, -270], [-100, -230], [760, -236]]} />
          <path d={[-80, 200, 400, 600, 880].map((x) => `M${x} ${b.y + 20} V${-200}`).join(' ')} stroke="#FBF4E6" stroke-width="6" />
          <circle cx="980" cy="-250" r="26" fill="#FFE08A" stroke={INK} stroke-width="3" />
        </g>
      )}
      {stage >= 3 && (
        <g stroke={INK} stroke-width="3.5" stroke-linejoin="round">
          <rect x={Math.max(b.x, -180)} y="-150" width={Math.min(b.w, 1160)} height="12" rx="4" fill="#B9855A" />
          {Array.from({ length: 14 }, (_, i) => <rect key={i} x={-160 + i * 80} y="-190" width="24" height="40" rx="7" fill={['#C8693F', '#5B7DB8', '#9CC08B', '#E9A23B', '#A99BD6'][i % 5]} />).filter((_, i) => -160 + i * 80 < 960)}
          {/* Koch-Roboter */}
          <g transform="translate(910 300)">
            <rect x="-26" y="-50" width="52" height="50" rx="14" fill="#9AA3B5" />
            <circle cx="-10" cy="-30" r="5" fill="#FFF8D6" /><circle cx="10" cy="-30" r="5" fill="#FFF8D6" />
            <path d="M-20 -50 q20 -30 40 0" fill="#FFFFFF" />
            <path d="M-26 -18 l-20 -14 M26 -18 l20 -14" />
          </g>
          <rect x="860" y="300" width="110" height="100" rx="6" fill="#C8693F" />
          <rect x="-170" y="300" width="80" height="100" rx="6" fill="#C8693F" />
          <rect x="-166" y="272" width="30" height="28" rx="8" fill="#E9A23B" />
        </g>
      )}
      {/* Vorratskammer: Regale mit Dosen und Säcken */}
      <g stroke={INK} stroke-width="3" stroke-linejoin="round">
        {[150, 230, 310].map((y) => <rect key={y} x="-86" y={y} width="78" height="8" rx="3" fill="#B9855A" />)}
        {[150, 230, 310].map((y, r) => Array.from({ length: 3 }, (_, i) => <rect key={`${r}${i}`} x={-80 + i * 24} y={y - 30} width="18" height="30" rx="5" fill={['#F2B5B0', '#A9D8E0', '#FFE08A', '#9CC08B'][(i + r) % 4]} />))}
        <path d="M818 400 q-6 -50 30 -56 q36 6 30 56 z" fill="#E3D1B0" />
        <path d="M830 360 h36" opacity="0.5" />
        <rect x="816" y="130" width="70" height="90" rx="10" fill="#FBF4E6" />
        <path d="M851 130 v90 M816 175 h70" />
      </g>
      <g fill="#C8693F" stroke={INK} stroke-width="3.5">
        <rect x="-12" y={stage >= 3 ? -138 : b.y} width="12" height={400 - (stage >= 3 ? -138 : b.y)} />
        <rect x="800" y={stage >= 3 ? -138 : b.y} width="12" height={400 - (stage >= 3 ? -138 : b.y)} />
      </g>
    </g>
  );
}

/** Gewächshaus: zusätzliche Beete (2), hängende Gärten oben (3), große Glaskuppel (4). */
function GreenWorld({ stage }: { stage: number }) {
  const b = worldBox(stage);
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#3A4C8A" />
      <Stars pts={[[-60, 40], [860, 60], [-140, 180], [940, 200], [200, -60], [620, -80], [-220, -140], [1000, -120], [400, -250]]} />
      <rect x={b.x} y="356" width={b.w} height="64" fill="#B07A4A" stroke={INK} stroke-width="3" />
      {stage >= 4 && (
        <path d={`M${b.x + 10} 0 Q400 ${b.y - 60} ${b.x + b.w - 10} 0`} fill="#A9D8E0" fill-opacity="0.18" stroke="#FBF4E6" stroke-width="7" />
      )}
      {stage >= 4 && <path d={[-200, 0, 200, 400, 600, 800, 1000].map((x) => `M${x} ${x < 400 ? -40 + (x + 280) * 0.1 : -40 + (1080 - x) * 0.1} Q${(x + 400) / 2} ${b.y + 40} 400 ${b.y + 30}`).join(' ')} fill="none" stroke="#FBF4E6" stroke-width="3" opacity="0.6" />}
      {stage >= 3 && (
        <g stroke={INK} stroke-width="3" stroke-linejoin="round">
          {[60, 260, 540, 740].map((x, i) => (
            <g key={x}>
              <path d={`M${x} ${b.y} V${-120}`} />
              <path d={`M${x - 34} -120 h68 l-8 26 h-52 z`} fill="#C8693F" />
              <path d={`M${x - 26} -94 q-6 40 4 70 M${x} -94 q4 50 -4 90 M${x + 24} -94 q6 34 -2 60`} fill="none" stroke="#3E7A2E" stroke-width="4" />
              <circle cx={x - 22} cy={-30} r="6" fill={['#F2B5B0', '#FFE08A', '#A99BD6', '#FFFFFF'][i]} />
            </g>
          ))}
          <rect x="-178" y="300" width="84" height="56" rx="8" fill="#7A4E32" />
          <rect x="894" y="300" width="84" height="56" rx="8" fill="#7A4E32" />
          <Plant x={-136} y={300} s={0.9} /><Plant x={936} y={300} s={0.9} />
        </g>
      )}
      <g stroke={INK} stroke-width="3" stroke-linejoin="round">
        <rect x="-86" y="310" width="76" height="46" rx="8" fill="#7A4E32" />
        <rect x="810" y="310" width="76" height="46" rx="8" fill="#7A4E32" />
        {[-68, -44, -22, 828, 850, 872].map((x, i) => (
          <g key={x}>
            <path d={`M${x} 312 q-2 -30 2 -50`} fill="none" stroke="#3E7A2E" stroke-width="4" />
            <circle cx={x + 2} cy="258" r="7" fill={['#F2B5B0', '#FFE08A', '#FFFFFF'][i % 3]} />
          </g>
        ))}
      </g>
      <g fill="#FBF4E6" stroke={INK} stroke-width="3">
        <rect x="-10" y={b.y} width="10" height={356 - b.y} />
        <rect x="800" y={b.y} width="10" height={356 - b.y} />
      </g>
    </g>
  );
}

export function HouseWorld({ place, stage }: { place: Place; stage: number }) {
  const b = worldBox(stage);
  return (
    <svg class={`house-world ${settings.reduceMotion ? 'calm' : ''}`} viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {place === 'shop' ? <ShopWorld stage={stage} /> : place === 'kitchen' ? <KitchenWorld stage={stage} /> : <GreenWorld stage={stage} />}
    </svg>
  );
}

/** Wo in den neuen Bereichen Gäste stehen (Weltkoordinaten der Füße, Breite in Welteinheiten). */
const CROWD_SPOTS: Record<Place, { stage: number; x: number; y: number; w: number; walk?: boolean }[]> = {
  shop: [
    { stage: 2, x: -78, y: 392, w: 64 }, { stage: 2, x: 846, y: 392, w: 64, walk: true },
    { stage: 3, x: 110, y: -6, w: 58 }, { stage: 3, x: 330, y: -6, w: 58, walk: true }, { stage: 3, x: 560, y: -6, w: 58 }, { stage: 3, x: 740, y: -6, w: 58, walk: true },
    { stage: 3, x: -130, y: 392, w: 70, walk: true }, { stage: 3, x: 936, y: 392, w: 70 },
    { stage: 4, x: -150, y: -6, w: 58, walk: true }, { stage: 4, x: 940, y: -6, w: 58 }, { stage: 4, x: 1010, y: 392, w: 76, walk: true }, { stage: 4, x: -200, y: 392, w: 76 },
  ],
  kitchen: [
    { stage: 3, x: -140, y: 400, w: 66, walk: true },
    { stage: 4, x: 1000, y: 400, w: 70 },
  ],
  greenhouse: [
    { stage: 3, x: -60, y: 362, w: 60, walk: true },
    { stage: 4, x: 1020, y: 362, w: 66, walk: true },
  ],
};

function arrivedSpecies(): SpeciesId[] {
  const list = SPECIES.filter((sp) => hasArrived(game, sp.id)).map((sp) => sp.id);
  return list.length ? list : ['crew'];
}

/** Wuselige Gäste in den neuen Bereichen: echte Gäste-Figuren, nur kleiner und weiter weg. */
export function HouseCrowd({ place, stage }: { place: Place; stage: number }) {
  const b = worldBox(stage);
  const sp = arrivedSpecies();
  const spots = CROWD_SPOTS[place].filter((p) => p.stage <= stage);
  return (
    <div class={`house-crowd ${settings.reduceMotion ? 'calm' : ''}`} aria-hidden="true">
      {spots.map((p, i) => {
        const id = sp[(i * 3 + stage) % sp.length];
        const G = GUESTS[id];
        const pos = worldPct(stage, p.x, p.y);
        const width = (p.w / b.w) * 100;
        return (
          <div key={`${i}-${id}`} class={`hc-guest ${p.walk ? 'walk' : ''}`} style={{ left: `${pos.left - width / 2}%`, top: `${pos.top}%`, width: `${width}%`, animationDelay: `${-i * 2.3}s` }}>
            <G class="hc-art" />
          </div>
        );
      })}
    </div>
  );
}
