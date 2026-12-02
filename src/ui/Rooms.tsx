// v1.16 „Lebendige Räume“: gemeinsame Bausteine für Teeküche und Gewächshaus.
// Wischen zwischen drei Seiten (Handy), Tageslicht wie im Laden, Wetter am Fenster und kleine Mitbewohner.
import { EggId, pokeEgg } from './Eggs';
import { HouseFrame } from './HouseWorld';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { effectiveLight } from '../game/engine';
import { Weather, weatherOf } from '../life';
import { game, settings } from '../store';
import { play } from '../audio';

export type RoomLight = 'day' | 'dusk' | 'night';
export interface RoomLife { light: RoomLight; weather: Weather }

/** Licht und Wetter für die Räume: folgt dem Licht des Ladens und dem Wetter des Tages. */
export function roomLife(now = new Date()): RoomLife {
  return { light: effectiveLight(game.shop.light, now.getHours()), weather: weatherOf(now) };
}

const INK = '#3B2A2F';

/** Himmelsfarben hinter Glas: tags heller Nebel, abends Rosé, nachts tiefes Blau. */
export const SKY: Record<RoomLight, [string, string]> = {
  day: ['#4E5FAE', '#93A1DC'],
  dusk: ['#4B3A7A', '#E59A86'],
  night: ['#1B1D44', '#33376E'],
};

const METEORS: [number, number, number, number][] = Array.from({ length: 7 }, (_, i) => [80 + ((i * 113) % 640), 10 + ((i * 41) % 120), -((i * 1.37) % 6), 0.8 + ((i * 7) % 4) / 10]);
const DROPS: [number, number, number][] = Array.from({ length: 34 }, (_, i) => [10 + ((i * 89) % 780), 10 + ((i * 53) % 300), -((i * 0.17) % 1.3)]);

/** Sternschnuppen oder Regen hinter dem Glas (Koordinaten im 800×420-Bild). */
export function RoomWeather({ weather, area = [0, 0, 800, 340] }: { weather: Weather; area?: [number, number, number, number] }) {
  const [ax, ay, aw, ah] = area;
  if (weather === 'stars') {
    return (
      <g class="room-meteors" aria-hidden="true">
        {METEORS.map(([x, y, d, s], i) => (
          <g key={i} transform={`translate(${ax + ((x - 80) / 640) * aw} ${ay + (y / 340) * ah}) scale(${s * Math.min(1, aw / 400)})`}>
            <g class="meteor" style={{ animationDelay: `${d}s` }}>
              <path d="M0 0 L-70 -30" stroke="#FFF3B0" stroke-width="3" stroke-linecap="round" opacity="0.8" />
              <circle r="4" fill="#FFFFFF" />
            </g>
          </g>
        ))}
      </g>
    );
  }
  if (weather === 'rain') {
    return (
      <g class="room-rain" stroke="#E6F7FA" stroke-width="2" stroke-linecap="round" opacity="0.5" aria-hidden="true">
        {DROPS.map(([x, y, d], i) => {
          const px = ax + (x / 800) * aw, py = ay + (y / 340) * ah;
          return <line key={i} x1={px} y1={py} x2={px - 5} y2={py + 16} style={{ animationDelay: `${d}s` }} />;
        })}
      </g>
    );
  }
  return null;
}

/** Glühwürmchen (nachts) oder Sternfalter (tags), unabhängig von der Deko. */
export function RoomCritters({ light, box = [60, 150, 680, 170] }: { light: RoomLight; box?: [number, number, number, number] }) {
  const [bx, by, bw, bh] = box;
  if (light === 'night' || light === 'dusk') {
    const n = light === 'night' ? 8 : 4;
    return (
      <g class="gh-fireflies room-fireflies" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => <circle key={i} class={`ff f${i % 4}`} cx={bx + ((i * 173) % bw)} cy={by + ((i * 61) % bh)} r="3.5" fill="#FFF3B0" stroke="#E9A23B" stroke-width="1" />)}
      </g>
    );
  }
  return (
    <g class="room-butterflies" aria-hidden="true">
      {[[bx + bw * 0.25, by + bh * 0.4, '#F2B5B0'], [bx + bw * 0.7, by + bh * 0.2, '#A9D8E0']].map(([x, y, c], i) => (
        <g key={i} transform={`translate(${x} ${y})`}><g class={`bfly b${i}`}>
          <g class="wing l"><path d="M0 0 q-14 -16 -18 -4 q0 10 18 4 z" fill={c as string} stroke={INK} stroke-width="1.8" /></g>
          <g class="wing r"><path d="M0 0 q14 -16 18 -4 q0 10 -18 4 z" fill={c as string} stroke={INK} stroke-width="1.8" /></g>
          <path d="M0 -6 v10" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
        </g></g>
      ))}
    </g>
  );
}

/** Seitenwechsel für einen breiten Raum: merkt sich die Seite und springt per Knopf. */
function usePager() {
  const ref = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const p = max > 0 ? Math.round((el.scrollLeft / max) * 2) : 1;
    if (p !== page) setPage(p);
  };
  const goPage = (p: number) => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    el.scrollTo({ left: (max * p) / 2, behavior: settings.reduceMotion ? 'auto' : 'smooth' });
  };
  return { ref, page, onScroll, goPage };
}

export interface Pet { x: number; y: number; w: number; h: number; label: string; lines: string[]; sleepy?: boolean; egg?: EggId; onPoke?: () => void }

/** Ein Raum: Bild, Licht, Mitbewohner zum Antippen und (auf dem Handy) drei Seiten zum Wischen. */
export function RoomStage({ cls, art, light, pages, pets = [], place, stage = 1 }: {
  cls?: string; art: ComponentChildren; light: RoomLight; place?: 'kitchen' | 'greenhouse'; stage?: number;
  pages: { label: string; left: string; center: string; right: string }; pets?: Pet[];
}) {
  const { ref, page, onScroll, goPage } = usePager();
  const [say, setSay] = useState<{ pet: number; text: string; id: number } | null>(null);
  const count = useRef(0);
  useEffect(() => {
    if (!say) return;
    const t = window.setTimeout(() => setSay(null), 4200);
    return () => window.clearTimeout(t);
  }, [say]);
  const poke = (i: number) => {
    const p = pets[i];
    const n = count.current++;
    setSay({ pet: i, text: p.lines[n % p.lines.length], id: n });
    if (p.egg) pokeEgg(p.egg); else play('page');
    p.onPoke?.();
  };
  return (
    <div class={`gh-stage room-stage light-${light} ${cls ?? ''}`}>
      <div class="room-scroll" ref={ref} onScroll={onScroll}>
        <div class="room-inner">
          <span class="scene-snap s0" /><span class="scene-snap s1" /><span class="scene-snap s2" />
          <HouseFrame place={place ?? 'kitchen'} stage={place ? stage : 1}>
          {art}
          <div class="light-overlay" aria-hidden="true" />
          {pets.map((p, i) => (
            <button key={i} type="button" class={`room-pet ${say?.pet === i ? 'poked' : ''}`} aria-label={p.label} title={p.label}
              style={{ left: `${(p.x / 800) * 100}%`, top: `${(p.y / 420) * 100}%`, width: `${(p.w / 800) * 100}%`, height: `${(p.h / 420) * 100}%` }}
              onClick={() => poke(i)} />
          ))}
          {say && (() => {
            const p = pets[say.pet];
            const cx = ((p.x + p.w / 2) / 800) * 100;
            const edge = cx < 22 ? 'l' : cx > 78 ? 'r' : '';
            const pos = edge === 'l' ? { left: `${(p.x / 800) * 100}%` } : edge === 'r' ? { left: 'auto', right: `${100 - ((p.x + p.w) / 800) * 100}%` } : { left: `${cx}%` };
            return (
              <div key={say.id} class={`speech room-say ${edge ? `edge-${edge}` : ''}`} role="status"
                style={{ ...pos, bottom: `${100 - (p.y / 420) * 100 + 2}%` }}>{say.text}</div>
            );
          })()}
          </HouseFrame>
        </div>
      </div>
      <div class="room-pages scene-pages" role="tablist" aria-label={pages.label}>
        {[pages.left, pages.center, pages.right].map((name, i) => (
          <button key={i} type="button" role="tab" aria-selected={page === i} class={page === i ? 'on' : ''} onClick={() => goPage(i)}>{name}</button>
        ))}
      </div>
    </div>
  );
}
