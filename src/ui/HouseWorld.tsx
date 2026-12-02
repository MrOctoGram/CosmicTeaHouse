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
export { HOUSE_ZOOM, houseZoom, worldBox, worldPct } from './houseZoom';
import { houseZoom, worldBox, worldPct } from './houseZoom';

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
  const top = stage >= 5 ? -200 : b.y;
  /** Das Glasdach wird mit jeder großen Stufe höher. */
  const rd = 120 + 40 * Math.max(0, stage - 4);
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={outer} />
      {/* Holzboden über die ganze Breite */}
      <rect x={b.x} y="380" width={b.w} height="40" fill="#B9855A" stroke={INK} stroke-width="3" />
      <path d={Array.from({ length: Math.ceil(b.w / 60) }, (_, i) => `M${b.x + i * 60} 380 v40`).join(' ')} stroke={INK} stroke-width="1.5" opacity="0.35" />
      {stage >= 5 && <ShopHigh stage={stage} />}
      {stage >= 4 && (
        <g>
          {/* Glasdach mit Sternen */}
          <path d={`M${b.x} ${b.y + rd} Q400 ${b.y - 40} ${b.x + b.w} ${b.y + rd} V${b.y} H${b.x} Z`} fill="#2E2F5B" />
          <Stars pts={[[-150, 24], [40, 10], [260, 18], [520, 12], [760, 24], [960, 32], [-40, 44], [640, 40]].map(([x, y]) => [x, b.y + y] as [number, number])} />
          <path d={`M${b.x} ${b.y + rd} Q400 ${b.y - 40} ${b.x + b.w} ${b.y + rd}`} fill="none" stroke={INK} stroke-width="6" />
          <path d={[-120, 120, 400, 680, 920].map((x) => `M${x} ${b.y} L${x + (400 - x) * 0.12} ${b.y + rd - 10}`).join(' ')} stroke="#FBF4E6" stroke-width="5" opacity="0.8" />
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
      {stage >= 9 && <ShopSky stage={stage} />}
      {stage >= 3 && (
        <g>
          {/* Galerie über dem Laden */}
          <rect x={Math.max(b.x, -180)} y="-14" width={Math.min(b.w, 1160)} height="14" fill="#C8693F" stroke={INK} stroke-width="3.5" />
          <path d={`M${Math.max(b.x, -180)} -58 H${Math.min(b.x + b.w, 980)}`} stroke={INK} stroke-width="4" />
          <path d={Array.from({ length: 48 }, (_, i) => -170 + i * 24).filter((x) => x < 980).map((x) => `M${x} -58 v44`).join(' ')} stroke={INK} stroke-width="2.5" />
          <RoundWindow x={140} y={-120} r={28} /><RoundWindow x={400} y={-128} r={34} /><RoundWindow x={660} y={-120} r={28} />
          <Lantern x={20} y={top} len={Math.max(30, -150 - top)} c="#F2B5B0" />
          <Lantern x={270} y={top} len={Math.max(30, -175 - top)} c="#FFE08A" />
          <Lantern x={530} y={top} len={Math.max(30, -175 - top)} c="#A9D8E0" />
          <Lantern x={780} y={top} len={Math.max(30, -150 - top)} c="#A99BD6" />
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

function Awning({ x, y, w, c }: { x: number; y: number; w: number; c: string }) {
  const n = Math.max(3, Math.round(w / 22));
  return (
    <g stroke={INK} stroke-width="3" stroke-linejoin="round">
      <path d={`M${x} ${y} h${w} l8 26 h${-w - 16} z`} fill={c} />
      {Array.from({ length: n }, (_, i) => i % 2 === 0 && <path key={i} d={`M${x + (i * w) / n} ${y} h${w / n} l${8 * ((i + 1) / n * 2 - 1) + 1} 26 h${-w / n - 1} z`} fill="#FBF4E6" stroke="none" opacity="0.85" />)}
      <path d={Array.from({ length: n }, (_, i) => `M${x - 8 + (i * (w + 16)) / n} ${y + 26} q${(w + 16) / n / 2} 12 ${(w + 16) / n} 0`).join(' ')} fill={c} />
    </g>
  );
}

function Porthole({ x, y, r, planet }: { x: number; y: number; r: number; planet: string }) {
  return (
    <g stroke={INK} stroke-width="5">
      <circle cx={x} cy={y} r={r + 12} fill="#9AA3B5" />
      <circle cx={x} cy={y} r={r} fill="#1F2B55" />
      <circle cx={x + r * 0.25} cy={y + r * 0.15} r={r * 0.42} fill={planet} stroke-width="3" />
      <circle cx={x - r * 0.5} cy={y - r * 0.4} r="3" fill="#FFF8D6" stroke="none" />
      {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={x + Math.cos(i * 1.047) * (r + 6)} cy={y + Math.sin(i * 1.047) * (r + 6)} r="2.5" fill={INK} stroke="none" />)}
    </g>
  );
}

/** Was am Himmel über dem Glasdach passiert: Mond (9), Feuerwerk (10). */
function ShopSky({ stage }: { stage: number }) {
  const b = worldBox(stage);
  const R = b.x + b.w;
  return (
    <g>
      {stage >= 9 && (
        <g stroke={INK} stroke-width="3.5">
          <circle cx={b.x + 110} cy={b.y + 62} r="36" fill="#E9E4D0" />
          <circle cx={b.x + 98} cy={b.y + 54} r="7" fill="#D2CBB0" stroke-width="2.5" /><circle cx={b.x + 122} cy={b.y + 74} r="5" fill="#D2CBB0" stroke-width="2.5" />
        </g>
      )}
      {stage >= 10 && (
        <g>
          {[[b.x + 260, b.y + 60, '#F2B5B0'], [R - 260, b.y + 56, '#A9D8E0'], [b.x + 470, b.y + 34, '#FFE08A'], [R - 480, b.y + 36, '#9CC08B']].map(([x, y, c], i) => (
            <g key={i} class="hw-firework" style={{ animationDelay: `${i * 0.7}s` }} stroke={c as string} stroke-width="5" stroke-linecap="round">
              {Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2; return <path key={k} d={`M${(x as number) + Math.cos(a) * 8} ${(y as number) + Math.sin(a) * 8} L${(x as number) + Math.cos(a) * 24} ${(y as number) + Math.sin(a) * 24}`} />; })}
            </g>
          ))}
        </g>
      )}
    </g>
  );
}

/** Stufen 5–10 im Teeladen: Obergeschoss, Viertel, Stationsring, Bahn, Mondhafen, riesige Station. */
function ShopHigh({ stage }: { stage: number }) {
  const b = worldBox(stage);
  const R = b.x + b.w;
  return (
    <g>
      {stage >= 10 && (
        <g>
          {/* Goldene Kanne als Kronleuchter, Feuerwerk */}
          <path d={`M400 ${b.y} V-440`} stroke={INK} stroke-width="4" />
          <g transform="translate(400 -400)" stroke={INK} stroke-width="5" stroke-linejoin="round">
            <circle r="56" fill="#FFD447" />
            <path d="M-50 -10 q-40 -6 -44 30 q20 -6 44 -2" fill="#FFD447" />
            <path d="M50 -4 q30 0 36 -26" fill="none" stroke-width="10" />
            <path d="M-34 -50 h68" stroke-width="7" />
            <circle cx="-18" cy="0" r="6" fill={INK} /><circle cx="18" cy="0" r="6" fill={INK} />
            <path d="M-12 18 q12 12 24 0" fill="none" />
            <circle class="hw-glow" r="110" fill="#FFE9A8" opacity="0.2" stroke="none" />
          </g>
        </g>
      )}
      {stage >= 9 && (
        <g stroke={INK} stroke-width="4" stroke-linejoin="round">
          {/* Mondhafen: Mond links, angedocktes Schiff rechts */}
          <rect x={R - 230} y={b.y + 200} width="170" height="22" rx="8" fill="#9AA3B5" />
          <path d={`M${R - 220} ${b.y + 200} q10 -60 80 -60 h40 l40 30 l-40 30 h-40 z`} fill="#A99BD6" />
          <circle cx={R - 130} cy={b.y + 168} r="10" fill="#FFF8D6" />
          <path d={`M${R - 60} ${b.y + 211} h40`} stroke-width="6" />
        </g>
      )}
      {stage >= 8 && (
        <g>
          {/* Teebahn unter dem Dach */}
          <path d={`M${b.x} -470 H${R}`} stroke={INK} stroke-width="8" />
          <path d={Array.from({ length: Math.ceil(b.w / 50) }, (_, i) => `M${b.x + i * 50} -466 v10`).join(' ')} stroke={INK} stroke-width="3" />
          <g class="hw-train" stroke={INK} stroke-width="3.5" stroke-linejoin="round">
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(${-60 - i * 92} -530)`}>
                <rect width="86" height="56" rx="16" fill={['#F2B5B0', '#A9D8E0', '#FFE08A'][i]} />
                <rect x="14" y="12" width="22" height="20" rx="5" fill="#FFF8D6" /><rect x="48" y="12" width="22" height="20" rx="5" fill="#FFF8D6" />
              </g>
            ))}
          </g>
        </g>
      )}
      {stage >= 7 && (
        <g>
          {/* Stationsring: gewölbte Außenwände mit Bullaugen, Teekapsel-Röhre */}
          <path d={`M${b.x} ${b.y} H${b.x + 70} Q${b.x + 10} 0 ${b.x + 70} 380 H${b.x} Z`} fill="#9AA3B5" stroke={INK} stroke-width="5" />
          <path d={`M${R} ${b.y} H${R - 70} Q${R - 10} 0 ${R - 70} 380 H${R} Z`} fill="#9AA3B5" stroke={INK} stroke-width="5" />
          <Porthole x={b.x + 120} y={60} r={40} planet="#F2B5B0" />
          <Porthole x={R - 120} y={-60} r={44} planet="#9CC08B" />
          <rect x={b.x} y={b.y + 150} width={b.w} height="26" rx="13" fill="#A9D8E0" fill-opacity="0.5" stroke={INK} stroke-width="3.5" />
          <g class="hw-capsules" style={{ '--step': `${b.w / 8}px` } as JSX.CSSProperties}>
            {Array.from({ length: 8 }, (_, i) => <rect key={i} x={b.x + i * (b.w / 8)} y={b.y + 156} width="30" height="14" rx="7" fill={['#E9A23B', '#9CC08B', '#A99BD6', '#F2B5B0'][i % 4]} stroke={INK} stroke-width="2.5" />)}
          </g>
        </g>
      )}
      {stage >= 6 && (
        <g stroke={INK} stroke-width="3.5" stroke-linejoin="round">
          {/* Teehaus-Viertel: Marktstände links und rechts */}
          <rect x="-440" y="290" width="110" height="90" rx="6" fill="#F6E3C4" />
          <Awning x={-446} y={262} w={122} c="#F2B5B0" />
          <path d="M-430 310 q14 -12 28 0 q14 -12 28 0 q14 -12 28 0" fill="#E9A23B" />
          <rect x="1130" y="290" width="110" height="90" rx="6" fill="#DDE6F3" />
          <Awning x={1124} y={262} w={122} c="#A9D8E0" />
          {[0, 1, 2].map((i) => <path key={i} d={`M${1146 + i * 32} 330 h22 v10 q0 10 -11 10 q-11 0 -11 -10 z`} fill={['#9CC08B', '#A99BD6', '#FFE08A'][i]} />)}
          <path d={`M-360 380 V200 M1160 380 V200`} stroke-width="4" />
          <circle class="hw-glow" cx="-360" cy="196" r="10" fill="#FFE08A" /><circle class="hw-glow" cx="1160" cy="196" r="10" fill="#FFE08A" />
        </g>
      )}
      {/* Stufe 5: Obergeschoss mit Leseecke, Fenstern und Aufzug */}
      <g stroke={INK} stroke-linejoin="round">
        <rect x="-300" y="-212" width="1400" height="14" fill="#C8693F" stroke-width="3.5" />
        {[20, 260, 540, 780].map((x) => <RoundWindow key={x} x={x} y={-282} r={22} />)}
        <rect x="120" y="-252" width="130" height="40" rx="12" fill="#A99BD6" stroke-width="3.5" />
        <rect x="112" y="-270" width="146" height="22" rx="10" fill="#B9A9E6" stroke-width="3.5" />
        <rect x="600" y="-300" width="70" height="88" rx="4" fill="#8A5A3C" stroke-width="3" />
        {[0, 1, 2].map((r) => <path key={r} d={`M600 ${-272 + r * 28} h70`} stroke-width="2.5" />)}
        <rect x="-330" y={b.y + 60} width="60" height={380 - b.y - 60} fill="#A9D8E0" fill-opacity="0.35" stroke-width="3.5" />
        <rect class="hw-lift" x="-324" y="-120" width="48" height="60" rx="6" fill="#E9A23B" stroke-width="3" />
        <Plant x={1130} y={-212} s={1.1} />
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
      {stage >= 5 && <KitchenHigh stage={stage} />}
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

/** Stufen 5–10 der Teeküche: Kisten, Lieferdrohnen, Braukessel, Förderband, Personaltisch, Riesen-Samowar. */
function KitchenHigh({ stage }: { stage: number }) {
  const b = worldBox(stage);
  const R = b.x + b.w;
  return (
    <g stroke={INK} stroke-width="3.5" stroke-linejoin="round">
      {stage >= 10 && (
        <g transform="translate(400 -330)">
          <path d="M-70 120 h140 l-14 -26 h-112 z" fill="#8A5A3C" />
          <path d="M-60 94 q-10 -110 60 -120 q70 10 60 120 z" fill="#E9A23B" />
          <path d="M-30 -26 h60 l-10 -24 h-40 z" fill="#C8693F" />
          <circle cy="-58" r="10" fill="#C8693F" />
          <path d="M60 40 h30 v14" fill="none" stroke-width="6" />
          <circle cx="-20" cy="30" r="6" fill={INK} /><circle cx="20" cy="30" r="6" fill={INK} /><path d="M-12 50 q12 10 24 0" fill="none" />
          <circle class="hw-glow" cy="20" r="120" fill="#FFE9A8" opacity="0.15" stroke="none" />
        </g>
      )}
      {stage >= 9 && <Table x={-440} y={400} />}
      {stage >= 8 && (
        <g>
          <rect x={b.x} y="-112" width={b.w} height="16" rx="8" fill="#9AA3B5" />
          <g class="hw-capsules" style={{ '--step': `${b.w / 10}px` } as JSX.CSSProperties}>
            {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${b.x + i * (b.w / 10)} -112 h22 v-10 q0 -10 -11 -10 q-11 0 -11 10 z`} fill={['#F2B5B0', '#A9D8E0', '#FFE08A', '#9CC08B'][i % 4]} stroke-width="2.5" />)}
          </g>
        </g>
      )}
      {stage >= 7 && [b.x + 70, R - 70].map((x) => (
        <g key={x}>
          <path d={`M${x - 46} 400 v-120 q0 -40 46 -40 q46 0 46 40 v120 z`} fill="#C8693F" />
          <path d={`M${x - 46} 300 h92 M${x - 46} 350 h92`} stroke-width="2.5" opacity="0.6" />
          <path d={`M${x} 240 v-60 h${x < 400 ? 80 : -80}`} fill="none" stroke-width="6" />
          <path class="ov-steam" d={`M${x - 10} 230 q-10 -14 0 -28`} fill="none" stroke="#FFFFFF" stroke-width="4" opacity="0.8" />
        </g>
      ))}
      {stage >= 6 && (
        <g>
          <circle cx="-120" cy="-330" r="48" fill="#A99BD6" />
          <ellipse cx="-120" cy="-326" rx="80" ry="15" fill="none" stroke="#F2B5B0" stroke-width="6" transform="rotate(-12 -120 -326)" />
          <path d="M20 -250 q120 -40 240 -10 q120 30 260 -20" fill="none" stroke="#FFE9A8" stroke-width="2.5" />
          {Array.from({ length: 9 }, (_, i) => <circle key={i} class="hw-glow" cx={40 + i * 60} cy={-252 + Math.sin(i) * 14} r="6" fill={['#FFE08A', '#F2B5B0', '#A9D8E0'][i % 3]} stroke-width="2" />)}
        </g>
      )}
      {stage >= 6 && [[120, -330], [640, -360]].map(([x, y], i) => (
        <g key={i} class="hw-drone" style={{ animationDelay: `${i * 1.2}s` }}>
          <path d={`M${x - 30} ${y - 18} h60`} stroke-width="3" />
          <rect x={x - 24} y={y - 12} width="48" height="26" rx="10" fill="#9AA3B5" />
          <circle cx={x} cy={y + 1} r="6" fill="#FFF8D6" />
          <rect x={x - 16} y={y + 20} width="32" height="26" rx="3" fill="#E3C49A" />
          <path d={`M${x} ${y + 20} v26`} stroke-width="2" />
        </g>
      ))}
      {[-260, 1060].map((x) => (
        <g key={x}>
          <rect x={x - 40} y="330" width="80" height="70" rx="4" fill="#C9A06E" />
          <rect x={x - 30} y="270" width="60" height="60" rx="4" fill="#D9B482" />
          <path d={`M${x - 40} 365 h80 M${x - 30} 300 h60`} stroke-width="2.5" opacity="0.6" />
        </g>
      ))}
    </g>
  );
}

/** Stufen 5–10 im Gewächshaus: zweite Ebene, Bäume, Teich, Bienen, Mondblume, Teebaum. */
function GreenHigh({ stage }: { stage: number }) {
  const b = worldBox(stage);
  const R = b.x + b.w;
  return (
    <g stroke={INK} stroke-width="3" stroke-linejoin="round">
      {stage >= 10 && (
        <g>
          <path d={`M400 -60 V${b.y + 260}`} stroke="#7A4E32" stroke-width="26" />
          <path d={`M400 ${b.y + 300} q-60 -30 -120 -10 M400 ${b.y + 320} q70 -30 130 -6`} fill="none" stroke="#7A4E32" stroke-width="12" />
          <ellipse cx="400" cy={b.y + 200} rx="260" ry="120" fill="#6FA35A" />
          <ellipse cx="300" cy={b.y + 170} rx="120" ry="70" fill="#86B86F" stroke-width="2.5" />
          <ellipse cx="510" cy={b.y + 180} rx="120" ry="70" fill="#86B86F" stroke-width="2.5" />
          {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={180 + (i * 37) % 440} cy={b.y + 130 + ((i * 53) % 150)} r="7" fill="#FFFFFF" stroke-width="2" />)}
        </g>
      )}
      {stage >= 9 && (
        <g transform={`translate(${R - 110} 356)`}>
          <path d="M0 0 q-8 -120 6 -200" fill="none" stroke="#3E7A2E" stroke-width="7" />
          {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={6 + Math.cos(i * 1.047) * 34} cy={-210 + Math.sin(i * 1.047) * 34} rx="26" ry="14" transform={`rotate(${i * 60} ${6 + Math.cos(i * 1.047) * 34} ${-210 + Math.sin(i * 1.047) * 34})`} fill="#E6E9FF" />)}
          <circle cx="6" cy="-210" r="16" fill="#FFE08A" />
          <circle class="hw-glow" cx="6" cy="-210" r="70" fill="#E6E9FF" opacity="0.2" stroke="none" />
        </g>
      )}
      {stage >= 8 && (
        <g>
          <path d="M-300 356 v-60 q0 -16 16 -16 h48 q16 0 16 16 v60 z" fill="#FFD447" />
          <path d="M-300 316 h80 M-300 336 h80" stroke-width="2.5" />
          {[[-240, -60], [60, -120], [760, -110], [1020, -40]].map(([x, y], i) => (
            <g key={i} class="hw-drone" style={{ animationDelay: `${i * 0.8}s` }}>
              <path d={`M${x} ${y} q-14 -14 -20 0 q6 14 20 0 q14 -14 20 0 q-6 14 -20 0`} fill={['#F2B5B0', '#A9D8E0', '#FFE08A', '#A99BD6'][i]} stroke-width="2" />
            </g>
          ))}
        </g>
      )}
      {stage >= 7 && (
        <g>
          <path d={`M${b.x + 20} 356 q0 -30 60 -30 h80 q60 0 60 30 z`} fill="#5B7DB8" />
          <path d={`M${b.x + 60} 330 V${b.y + 300}`} stroke="#A9D8E0" stroke-width="18" opacity="0.8" />
          <rect x={b.x + 30} y={b.y + 270} width="70" height="40" rx="8" fill="#9AA3B5" />
        </g>
      )}
      {stage >= 6 && [-340, 1140].map((x) => (
        <g key={x}>
          <path d={`M${x} 356 V200`} stroke="#7A4E32" stroke-width="16" />
          <circle cx={x} cy="170" r="70" fill="#6FA35A" />
          <circle cx={x - 30} cy="150" r="10" fill="#F2B5B0" stroke-width="2" /><circle cx={x + 26} cy="186" r="9" fill="#FFE08A" stroke-width="2" />
        </g>
      ))}
      <rect x="-300" y="-196" width="1400" height="12" rx="4" fill="#B07A4A" />
      {Array.from({ length: 10 }, (_, i) => -260 + i * 140).map((x, i) => (
        <g key={x}>
          <path d={`M${x - 26} -196 h52 l-6 -24 h-40 z`} fill="#C8693F" />
          <path d={`M${x} -220 q-4 -24 2 -40`} fill="none" stroke="#3E7A2E" stroke-width="4" />
          <circle cx={x + 2} cy="-262" r="7" fill={['#F2B5B0', '#FFE08A', '#FFFFFF', '#A99BD6'][i % 4]} />
        </g>
      ))}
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
      {stage >= 5 && <GreenHigh stage={stage} />}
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
    { stage: 5, x: 60, y: -206, w: 52 }, { stage: 5, x: 180, y: -252, w: 50 }, { stage: 5, x: 420, y: -206, w: 52, walk: true }, { stage: 5, x: 720, y: -206, w: 52 }, { stage: 5, x: 960, y: -206, w: 52, walk: true },
    { stage: 6, x: -390, y: 392, w: 74 }, { stage: 6, x: 1190, y: 392, w: 74, walk: true }, { stage: 6, x: -300, y: 392, w: 74, walk: true }, { stage: 6, x: -80, y: -206, w: 52 },
    { stage: 7, x: 1060, y: 392, w: 76 }, { stage: 7, x: 880, y: -206, w: 52, walk: true }, { stage: 7, x: -240, y: -6, w: 58 },
    { stage: 8, x: -420, y: -6, w: 58, walk: true }, { stage: 8, x: 1220, y: -6, w: 58 }, { stage: 8, x: 300, y: -206, w: 52 },
    { stage: 9, x: 1250, y: 392, w: 76, walk: true }, { stage: 9, x: -470, y: 392, w: 76 }, { stage: 9, x: 1100, y: -206, w: 52 },
    { stage: 10, x: -560, y: 392, w: 78, walk: true }, { stage: 10, x: 1360, y: 392, w: 78 }, { stage: 10, x: -260, y: -206, w: 52, walk: true }, { stage: 10, x: 1240, y: -206, w: 52 },
  ],
  kitchen: [
    { stage: 3, x: -140, y: 400, w: 66, walk: true },
    { stage: 4, x: 1000, y: 400, w: 70 },
    { stage: 6, x: -330, y: 400, w: 70, walk: true },
    { stage: 8, x: 1200, y: 400, w: 72 },
    { stage: 9, x: -470, y: 400, w: 72 }, { stage: 9, x: -400, y: 400, w: 72, walk: true },
    { stage: 10, x: 1320, y: 400, w: 74, walk: true },
  ],
  greenhouse: [
    { stage: 3, x: -60, y: 362, w: 60, walk: true },
    { stage: 4, x: 1020, y: 362, w: 66, walk: true },
    { stage: 5, x: 200, y: -190, w: 50 }, { stage: 5, x: 600, y: -190, w: 50, walk: true },
    { stage: 7, x: -380, y: 362, w: 66, walk: true },
    { stage: 9, x: 1230, y: 362, w: 68 },
    { stage: 10, x: -560, y: 362, w: 70, walk: true },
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
