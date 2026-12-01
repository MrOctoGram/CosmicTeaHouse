// v1.20 Tee-Expeditionen: Sternenhafen (Ort), Planer mit Sternkarte, Postkarten, Sternatlas, Fernzutaten.
import { useEffect, useState } from 'preact/hooks';
import {
  AFFINITY, ATLAS_BONUS, ATLAS_CARDS, ATLAS_PLANETS, CARDS_PER_PLANET, FAR_BREW, FAR_ITEMS, FarItem, HARBOR_MAX, PLANETS, PlanetDef, PlanetId,
  ShipId, Trip, TripPlan, TripResult, atlasComplete, brewFar, canProvision, cardsRead, checkPlan, collectTrip, crewBusy, crewSeats,
  farTotal, freeShip, harborNextCost, isHome, luckChance, matchesOf, planetDef, planetVisible, shipBusy, ships, startTrip, tripCoins,
  tripDone, tripDuration, tripFinds, tripProgress, upgradeHarbor,
} from '../game/expeditions';
import { CORE_SPECIES, SpeciesId } from '../game/data';
import { checkAchievements, hasArrived } from '../game/engine';
import { game, notify, rng, settings } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { closeModal, openModal, toast } from './uistate';
import { GUESTS } from './art';
import { RoomCritters, RoomLife, RoomStage, RoomWeather, SKY, roomLife } from './Rooms';
import type { Dict } from '../i18n';

const INK = '#3B2A2F';
const ln = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

/** Dauer als „2 Std. 15 Min.“ (Texte aus dem Teekeller). */
export function dur(ms: number, L: Dict, fill: (t: string, p: Record<string, string | number>) => string): string {
  const mins = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(mins / 60), m = mins % 60;
  return h > 0 ? (m > 0 ? fill(L.keller.hm, { h, m }) : fill(L.keller.h, { h })) : fill(L.keller.m, { m });
}

// ---------- Bilder ----------

/** Fliegendes Teegeschirr (Mittelpunkt 0,0, etwa 120 × 90). */
export function ShipArt({ id, gold }: { id: ShipId; gold?: boolean }) {
  switch (id) {
    case 'saucer': return (
      <g {...ln}>
        <path d="M-14 26 l-6 12 M14 26 l6 12" stroke="#FFB36B" stroke-width="4" class="ship-flame" />
        <path d="M-30 -6 q0 -30 30 -30 q30 0 30 30 z" fill="#E6F7FA" opacity="0.9" />
        <path d="M-22 -6 h44 l-4 20 q-18 8 -36 0 z" fill="#A9D8E0" />
        <path d="M22 -2 q14 0 10 10 q-3 6 -12 4" fill="none" stroke-width="3.5" />
        <ellipse cx="0" cy="18" rx="56" ry="13" fill="#FBF4E6" stroke={gold ? '#E9A23B' : INK} stroke-width={gold ? 5 : 3} />
        <ellipse cx="0" cy="18" rx="30" ry="6" fill="none" stroke="#5B7DB8" stroke-width="2.5" />
        {[-40, -14, 14, 40].map((x) => <circle key={x} cx={x} cy={22} r="3" fill="#FFE08A" stroke-width="1.5" />)}
        <path d="M-12 -24 q6 -4 12 0" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.8" />
      </g>
    );
    case 'jug': return (
      <g {...ln}>
        <path d="M-12 40 l-4 12 M0 42 v14 M12 40 l4 12" stroke="#FFB36B" stroke-width="4" class="ship-flame" />
        <path d="M-26 40 q-6 -40 0 -62 l-10 -10 h48 q10 0 18 -6 q-2 14 -14 18 q8 24 -2 60 z" fill="#FFFFFF" />
        <path d="M-28 6 h50 M-28 20 h48" stroke="#F2B5B0" stroke-width="7" />
        <path d="M-26 -22 q-24 4 -22 24 q2 14 18 12" fill="none" stroke-width="4" />
        <path d="M-36 30 l-12 10 l14 0 z M32 30 l12 10 l-14 0 z" fill="#5B7DB8" />
        <circle cx="2" cy="-6" r="7" fill="#A9D8E0" />
      </g>
    );
    case 'sugar': return (
      <g {...ln}>
        <path d="M-10 38 l-4 12 M10 38 l4 12" stroke="#FFB36B" stroke-width="4" class="ship-flame" />
        <path d="M-50 -6 q-18 -4 -14 10 q4 10 18 6 M50 -6 q18 -4 14 10 q-4 10 -18 6" fill="#FFF8D6" />
        <path d="M-40 -10 q0 50 40 50 q40 0 40 -50 z" fill="#FFE08A" />
        <path d="M-44 -10 q44 -20 88 0 z" fill="#F2B5B0" />
        <circle cx="0" cy="-22" r="6" fill="#E9A23B" />
        {[[-20, 8], [0, 18], [20, 8], [-10, 26], [12, 26]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill="#FFFFFF" stroke-width="1.5" />)}
      </g>
    );
    case 'black': return (
      <g {...ln}>
        <path d="M-6 -36 v-30" stroke-width="3" />
        <path d="M-4 -64 q30 12 2 30 z" fill="#FBF4E6" />
        <path d="M2 -52 l6 -4 M2 -46 l8 0" stroke="#C8693F" stroke-width="2.5" />
        <path d="M-40 34 q-10 -44 40 -54 q50 10 40 54 z" fill="#3B2A2F" stroke="#1B1418" />
        <path d="M40 4 q22 -6 30 -24" fill="none" stroke="#3B2A2F" stroke-width="8" />
        <path d="M-40 4 q-24 0 -20 18 q4 10 18 6" fill="none" stroke="#3B2A2F" stroke-width="7" />
        <path d="M-38 22 h76" stroke="#C8693F" stroke-width="4" />
        <circle cx="-14" cy="6" r="6" fill="#FFE08A" stroke="#1B1418" stroke-width="2" />
        <circle cx="14" cy="6" r="6" fill="#FFE08A" stroke="#1B1418" stroke-width="2" />
        <path d="M-12 40 l-4 10 M12 40 l4 10" stroke="#FFB36B" stroke-width="4" class="ship-flame" />
      </g>
    );
  }
}

/** Ein Planet (Mittelpunkt 0,0, Radius r). Unbekannte Planeten als Schatten mit Fragezeichen. */
export function PlanetArt({ p, r = 30, known = true }: { p: PlanetDef; r?: number; known?: boolean }) {
  if (!known) return (
    <g>
      <circle r={r} fill="#CFC6B8" stroke={INK} stroke-width="2.5" stroke-dasharray="6 5" opacity="0.8" />
      <text y={r * 0.32} text-anchor="middle" font-size={r} font-weight="800" fill="#6B5249">?</text>
    </g>
  );
  const b = p.biomes[0];
  const k = r / 30;
  return (
    <g>
      {p.ring && <path d={`M${-r * 1.55} ${r * 0.25} q${r * 1.55} ${-r * 0.75} ${r * 3.1} 0`} fill="none" stroke={p.accent} stroke-width={6 * k} stroke-linecap="round" />}
      <circle r={r} fill={p.color} stroke={INK} stroke-width="3" />
      <g transform={`scale(${k})`} stroke={INK} stroke-width={2 / k} stroke-linejoin="round">
        {b === 'ice' && <><path d="M-22 -14 q10 -10 22 -4 q10 -8 20 2" fill="none" stroke="#FFFFFF" stroke-width="5" /><circle cx="8" cy="10" r="6" fill="#FFFFFF" /></>}
        {b === 'flower' && <>{[[-10, -8], [10, 4], [-4, 14]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r="5" fill={p.accent} /><circle r="2" fill="#FFE08A" stroke="none" /></g>)}</>}
        {b === 'fire' && <><path d="M-8 -26 l8 -10 l8 10 z" fill={p.accent} /><path d="M-18 8 q10 -6 18 2 q8 8 18 0" fill="none" stroke={p.accent} stroke-width="4" /></>}
        {b === 'light' && <><circle cx="-8" cy="-6" r="8" fill={p.accent} /><circle cx="12" cy="10" r="4" fill={p.accent} /></>}
        {b === 'rock' && <><circle cx="-10" cy="-6" r="6" fill={p.accent} /><circle cx="10" cy="8" r="8" fill={p.accent} /></>}
        {b === 'ocean' && <path d="M-24 0 q6 -6 12 0 q6 6 12 0 q6 -6 12 0 q6 6 12 0" fill="none" stroke={p.accent} stroke-width="4" />}
      </g>
      {p.ring && <path d={`M${-r * 1.55} ${r * 0.25} q${r * 1.55} ${r * 0.6} ${r * 3.1} 0`} fill="none" stroke={p.accent} stroke-width={6 * k} stroke-linecap="round" />}
      <path d={`M${-r * 0.55} ${-r * 0.6} q${r * 0.3} ${-r * 0.2} ${r * 0.6} ${-r * 0.15}`} fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.55" stroke-linecap="round" />
    </g>
  );
}

const ITEM_COLOR: Record<FarItem, string> = {
  kandis: '#F2B5B0', cloudmint: '#A9D8E0', smokesalt: '#B07A4A', mistberry: '#A99BD6', morel: '#FFE08A', cometsnow: '#E6F7FA',
  aurorahoney: '#9CE0B8', cinnamon: '#C8693F', sundate: '#E9A23B', moonkelp: '#5B7DB8', beaconleaf: '#FFE08A', firstleaf: '#9CC08B',
};

/** Kleine Bilder für die Fernzutaten. */
export function FarIcon({ item, class: cls }: { item: FarItem; class?: string }) {
  const c = ITEM_COLOR[item];
  const l = { stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  let body;
  switch (item) {
    case 'kandis': body = <g {...l}><path d="M0 -14 l10 8 l-4 18 h-12 l-4 -18 z" fill={c} /><path d="M0 -14 v26 M-10 -6 l10 6 l10 -6" fill="none" stroke-width="1.5" /></g>; break;
    case 'cloudmint': body = <g {...l}><path d="M-14 8 q-6 -10 4 -12 q2 -10 12 -6 q8 -6 12 4 q8 2 2 14 z" fill="#FFFFFF" /><path d="M0 4 q-8 -10 0 -16 q8 6 0 16 z" fill="#9CC08B" /></g>; break;
    case 'smokesalt': body = <g {...l}><path d="M-10 14 h20 l-2 -16 h-16 z" fill="#FBF4E6" /><rect x="-9" y="-8" width="18" height="6" rx="2" fill={c} /><path d="M-2 -10 q-4 -6 2 -10 M4 -10 q-4 -6 2 -10" fill="none" stroke-width="1.8" opacity="0.7" /></g>; break;
    case 'mistberry': body = <g {...l}><path d="M0 -6 q2 -8 8 -10" fill="none" stroke="#5E8A45" /><circle cx="-6" cy="4" r="7" fill={c} /><circle cx="6" cy="6" r="7" fill={c} /><circle cx="0" cy="-3" r="6" fill={c} /></g>; break;
    case 'morel': body = <g {...l}><path d="M-4 14 v-10 h8 v10 z" fill="#FBF4E6" /><path d="M-10 4 q0 -20 10 -20 q10 0 10 20 z" fill={c} /><path d="M-4 -6 h8 M-6 0 h12" stroke-width="1.5" /></g>; break;
    case 'cometsnow': body = <g {...l} fill="none" stroke-width="3"><path d="M0 -14 v28 M-12 -7 l24 14 M-12 7 l24 -14" stroke="#5B7DB8" /><circle r="4" fill={c} stroke={INK} stroke-width="2" /></g>; break;
    case 'aurorahoney': body = <g {...l}><path d="M-10 14 q-4 -14 0 -20 h20 q4 6 0 20 z" fill={c} /><rect x="-11" y="-12" width="22" height="7" rx="2" fill="#A99BD6" /><path d="M-6 4 q6 -6 12 0" fill="none" stroke="#FFFFFF" stroke-width="2" /></g>; break;
    case 'cinnamon': body = <g {...l}><rect x="-12" y="-6" width="26" height="7" rx="3.5" transform="rotate(-25)" fill={c} /><rect x="-14" y="2" width="26" height="7" rx="3.5" transform="rotate(-10)" fill="#B07A4A" /></g>; break;
    case 'sundate': body = <g {...l}><ellipse cx="0" cy="2" rx="9" ry="13" fill={c} transform="rotate(20)" /><path d="M2 -12 q4 -4 8 -4" fill="none" stroke="#5E8A45" /></g>; break;
    case 'moonkelp': body = <g {...l} fill="none"><path d="M-6 14 q-8 -10 0 -18 q6 -8 0 -12" stroke={c} stroke-width="5" /><path d="M6 14 q8 -10 0 -16" stroke="#9CC08B" stroke-width="5" /><circle cx="6" cy="-10" r="4" fill="#FFF3B0" stroke={INK} stroke-width="1.5" /></g>; break;
    case 'beaconleaf':
    case 'firstleaf': body = <g {...l}><path d="M0 14 q-16 -6 -12 -24 q14 -2 18 10 q2 8 -6 14 z" fill={c} /><path d="M0 14 q-4 -12 -8 -20" fill="none" stroke-width="1.8" />{item === 'beaconleaf' ? <circle cx="8" cy="-8" r="4" fill="#FFF3B0" /> : <path d="M6 -4 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 z" fill="#FFE08A" stroke-width="1.2" />}</g>; break;
  }
  return <svg class={cls} viewBox="-18 -20 36 36" aria-hidden="true">{body}</svg>;
}

/** Die Szene des Hafens (800 × 420). */
export function HarborArt({ level, life, now, calm }: { level: number; life?: RoomLife; now: number; calm?: boolean }) {
  const light = life?.light ?? 'day';
  const blackHome = ships(game).includes('black') && !shipBusy(game, 'black');
  const pads: (ShipId | null)[] = ['saucer', level >= 3 ? 'jug' : null, level >= 5 ? 'sugar' : null];
  const padX = [400, 280, 520];
  const free = CORE_SPECIES.filter((sp) => hasArrived(game, sp.id) && !crewBusy(game, sp.id)).slice(0, 3);
  const gold = atlasComplete(game);
  const visible = PLANETS.filter((p) => planetVisible(game, p.id));
  return (
    <svg class={`gh-art hb-art lv${level} ${calm ? 'calm' : ''}`} viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <clipPath id="hb-win"><rect x="230" y="34" width="340" height="190" rx="40" /></clipPath>
        <linearGradient id="hb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color={SKY[light][0]} /><stop offset="1" stop-color={SKY[light][1]} /></linearGradient>
      </defs>
      <rect width="800" height="420" fill="#E3D3B8" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${i * 100 + 50} 0 v300`} stroke={INK} stroke-width="1.5" opacity="0.12" />)}
      {[[60, 30], [740, 30], [60, 270], [740, 270]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="#B9A78C" stroke={INK} stroke-width="1.5" />)}

      {/* Großes Fenster ins All */}
      <rect x="220" y="24" width="360" height="210" rx="48" fill="#8A5A3C" stroke={INK} stroke-width="4" />
      <rect x="230" y="34" width="340" height="190" rx="40" fill="url(#hb-sky)" stroke={INK} stroke-width="3" />
      <g clip-path="url(#hb-win)">
        {life && <RoomWeather weather={life.weather} area={[230, 34, 340, 190]} />}
        <g fill="#FFF8D6">{[[260, 60], [330, 90], [420, 56], [500, 80], [540, 150], [300, 170], [470, 190], [380, 130]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 2 : 3} />)}</g>
        <g transform="translate(510 92)"><PlanetArt p={planetDef('aurora')} r={22} /></g>
        <g transform="translate(290 110)"><PlanetArt p={planetDef('candy')} r={12} /></g>
        {/* Schiffe, die unterwegs sind, ziehen als kleine Lichter vorbei */}
        {game.expeditions.trips.filter((t) => !tripDone(t, now)).map((t, i) => (
          <g key={t.id} transform={`translate(${260 + tripProgress(t, now) * 280} ${70 + i * 34}) scale(0.18)`}><ShipArt id={t.ship} gold={gold} /></g>
        ))}
      </g>
      <path d="M400 34 v190 M230 129 h340" stroke="#8A5A3C" stroke-width="6" opacity="0.55" />
      {level >= 4 && <g><circle cx="400" cy="20" r="12" fill="#FFE08A" stroke={INK} stroke-width="3" /><circle class="hb-beacon" cx="400" cy="20" r="26" fill="#FFF3B0" opacity="0.35" /></g>}

      {/* Sternkarte an der Wand */}
      <g transform="translate(26 44)">
        <rect width="170" height="140" rx="10" fill="#2E2F5B" stroke={INK} stroke-width="4" />
        <rect x="6" y="6" width="158" height="128" rx="6" fill="none" stroke="#FFF8D6" stroke-width="1.5" opacity="0.4" />
        {visible.map((p) => <g key={p.id} transform={`translate(${10 + p.x * 1.5} ${14 + p.y * 1.9})`}><circle r="5" fill={p.color} stroke="#FFF8D6" stroke-width="1.5" /></g>)}
        <path d="M76 71 l-60 -40 M76 71 l60 -50 M76 71 l46 30" stroke="#FFF8D6" stroke-width="1.5" stroke-dasharray="3 4" opacity="0.6" fill="none" />
        <circle cx="76" cy="71" r="6" fill="#E9A23B" stroke="#FFF8D6" stroke-width="2" />
      </g>
      {level >= 2 && (
        <g>
          <path d="M20 16 q190 40 380 0 q190 40 380 0" fill="none" stroke={INK} stroke-width="2" />
          {[90, 190, 300, 500, 610, 710].map((x, i) => <g key={x} transform={`translate(${x} ${i < 3 ? 26 + (i % 2) * 6 : 26 + ((i + 1) % 2) * 6})`}><path d="M0 0 v4" stroke={INK} stroke-width="2" /><ellipse cy="14" rx="9" ry="11" fill={['#E9A23B', '#F2B5B0', '#A99BD6'][i % 3]} stroke={INK} stroke-width="2.5" /></g>)}
        </g>
      )}
      {level >= 3 && (
        <g {...ln}>
          <path d="M208 258 v-150 h-40 M190 108 v14" fill="none" stroke="#C8693F" stroke-width="7" />
          <path d="M176 108 v54" fill="none" stroke-width="2" />
          <path d="M168 162 h16 v8 h-16 z" fill="#9AA3B5" />
        </g>
      )}
      {/* Abflugtafel: je Schiff ein Feld mit Ziel und Fortschritt */}
      <g transform="translate(606 44)">
        <rect width="170" height="140" rx="10" fill="#3B2A2F" stroke={INK} stroke-width="4" />
        <rect x="10" y="10" width="150" height="16" rx="4" fill="#E9A23B" />
        <g fill="#3B2A2F">{[0, 1, 2, 3, 4].map((k) => <rect key={k} x={20 + k * 28} y="15" width="18" height="6" rx="2" />)}</g>
        {[0, 1, 2].map((k) => {
          const t = game.expeditions.trips[k];
          return (
            <g key={k} transform={`translate(10 ${38 + k * 33})`}>
              <rect width="150" height="27" rx="5" fill="#2A1F24" stroke="#5B4A4F" stroke-width="1.5" />
              {t ? (<>
                <g transform="translate(16 14) scale(0.16)"><ShipArt id={t.ship} /></g>
                <g transform="translate(130 14)"><PlanetArt p={planetDef(t.planet)} r={9} /></g>
                <rect x="34" y="11" width="80" height="6" rx="3" fill="#5B4A4F" />
                <rect x="34" y="11" width={80 * tripProgress(t, now)} height="6" rx="3" fill={tripDone(t, now) ? '#9CC08B' : '#FFE08A'} />
              </>) : <path d="M20 14 h110" stroke="#5B4A4F" stroke-width="3" stroke-dasharray="6 6" />}
            </g>
          );
        })}
      </g>
      <g {...ln}>
        <path d="M720 300 q-6 -24 6 -36 q14 10 6 36 z" fill="#9CC08B" />
        <path d="M708 300 h36 l-4 -16 h-28 z" fill="#C8693F" />
      </g>

      {/* Landedeck */}
      <rect y="300" width="800" height="120" fill="#B98552" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <path key={i} d={`M${i * 100} 300 v120`} stroke={INK} stroke-width="2" opacity="0.25" />)}
      <path d="M0 300 H800" stroke={INK} stroke-width="4" />
      <path d="M180 300 l-20 -40 h480 l-20 40 z" fill="#9AA3B5" stroke={INK} stroke-width="4" stroke-linejoin="round" />
      {pads.map((sh, i) => sh && (
        <g key={sh} transform={`translate(${padX[i]} 282)`}>
          <ellipse rx="56" ry="11" fill="#7E8798" stroke={INK} stroke-width="3" />
          <ellipse rx="40" ry="7" fill="none" stroke="#FFE08A" stroke-width="2.5" stroke-dasharray="6 6" />
          {!shipBusy(game, sh)
            ? <g class="hb-ship" style={{ animationDelay: `${i * -0.8}s` }}><g transform={`translate(0 ${i === 0 ? -62 : -54}) scale(${i === 0 ? 1.2 : 1})`}><ShipArt id={sh} gold={gold} /></g></g>
            : <g transform="translate(0 -26)">
                <path d="M0 22 v-30" stroke={INK} stroke-width="3" />
                <rect x="-24" y="-30" width="48" height="18" rx="4" fill="#FBF4E6" stroke={INK} stroke-width="2.5" />
                {(() => { const t = game.expeditions.trips.find((x) => x.ship === sh)!; return <rect x="-20" y="-24" width={40 * tripProgress(t, now)} height="6" rx="3" fill={tripDone(t, now) ? '#9CC08B' : '#E9A23B'} />; })()}
              </g>}
        </g>
      ))}
      {blackHome && <g class="hb-ship" style={{ animationDelay: '-1.6s' }}><g transform="translate(116 240) scale(0.75)"><ShipArt id="black" /></g></g>}

      {/* Gepäck und wartende Gäste */}
      <g {...ln}>
        <rect x="636" y="340" width="70" height="50" rx="6" fill="#C8693F" />
        <path d="M656 340 v-8 h30 v8" fill="none" />
        <rect x="712" y="352" width="78" height="40" rx="6" fill="#5B7DB8" />
        <path d="M712 370 h78" stroke="#FFE08A" stroke-width="4" />
        <rect x="660" y="306" width="54" height="34" rx="5" fill="#9CC08B" />
        <circle cx="687" cy="323" r="7" fill="#FFF8D6" />
      </g>
      {free.map((sp, i) => {
        const G = GUESTS[sp.id];
        return <svg key={sp.id} x={14 + i * 64} y={300 + (i % 2) * 8} width="100" height="115"><G /></svg>;
      })}
      {/* Bolzen, der Hafenroboter */}
      <g transform="translate(575 352) scale(1.25)" {...ln}>
        <g class="hb-bolt">
          <path d="M0 -42 v-12" fill="none" />
          <circle cy="-56" r="5" fill={light === 'night' ? '#FFE08A' : '#F2B5B0'} />
          <rect x="-22" y="-42" width="44" height="34" rx="12" fill="#A9D8E0" />
          <circle cx="-8" cy="-26" r="4" fill={INK} stroke="none" /><circle cx="8" cy="-26" r="4" fill={INK} stroke="none" />
          <path d="M-6 -16 q6 4 12 0" fill="none" stroke-width="2.5" />
          <rect x="-16" y="-8" width="32" height="26" rx="6" fill="#9AA3B5" />
          <path d="M-16 0 l-14 10 M16 0 l14 -12" fill="none" />
          <circle cx="0" cy="26" r="9" fill="#5B7DB8" />
        </g>
      </g>
      {life && <RoomCritters light={light} box={[40, 230, 140, 50]} />}
    </svg>
  );
}

// ---------- Ort: Sternenhafen ----------

function TripRow({ t, now }: { t: Trip; now: number }) {
  const { L, fill } = useL();
  const T = L.expe;
  const done = tripDone(t, now);
  const name = T.planets[t.planet].name;
  return (
    <li class={`hb-trip ${done ? 'done' : ''}`}>
      <svg class="hb-trip-ship" viewBox="-60 -60 120 110" aria-hidden="true"><ShipArt id={t.ship} gold={atlasComplete(game)} /></svg>
      <div class="hb-trip-main">
        <strong>{done ? fill(T.back, { planet: name }) : fill(T.shipAway, { planet: name })}</strong>
        <span class="cellar-bar" aria-hidden="true"><i style={{ width: `${tripProgress(t, now) * 100}%` }} /></span>
        <small class="muted">{T.ships[t.ship]} · {t.crew.map((sp) => L.species[sp].regular).join(', ')}{done ? '' : ` · ${fill(T.timeLeft, { t: dur(t.end - now, L, fill) })}`}</small>
      </div>
      {done && <button type="button" class="btn small primary" onClick={() => collect(t.id)}>{T.collect}</button>}
    </li>
  );
}

function collect(id: number) {
  const r = collectTrip(game, id, Date.now(), rng);
  if (!r) return;
  play(r.firstVisit ? 'discover' : 'star');
  checkAchievements(game);
  notify();
  openModal({ kind: 'tripcard', planet: r.planet, card: r.card, result: r });
}

export function HarborScene() {
  const { L, f, fill, pct } = useL();
  const T = L.expe;
  const e = game.expeditions;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, []);
  const next = harborNextCost(game);
  const life = roomLife();
  const upgrade = () => {
    if (upgradeHarbor(game)) {
      play('upgrade');
      toast(fill(T.upgraded, { name: T.levelNames[e.level - 1] }), 'good');
      notify();
    }
  };
  const fleet = ships(game).filter((s) => s !== 'black');
  const anyFree = fleet.some((s) => !shipBusy(game, s)) || (ships(game).includes('black') && !shipBusy(game, 'black') && planetVisible(game, 'garden'));
  const trips = [...e.trips].sort((a, b) => a.end - b.end);
  return (
    <section class={`card greenhouse harbor ${settings.reduceMotion ? 'calm' : ''}`} aria-label={T.title}>
      <RoomStage cls="hb-stage" light={life.light} pages={T.pages}
        art={<HarborArt level={e.level} life={life} now={now} calm={settings.reduceMotion} />}
        pets={[{ x: 528, y: 270, w: 64, h: 110, label: T.dockhand, lines: life.light === 'night' ? [T.dockNight, ...T.dockLines] : T.dockLines }]} />
      <div class="gh-panel">
        <div class="gh-title">
          <strong>{T.levelNames[e.level - 1]}</strong>
          <span class="muted">{fill(T.level, { n: e.level, max: HARBOR_MAX })}</span>
        </div>
        <p class="gh-effects small-text">{fill(T.effects, { ships: fleet.map((s) => T.ships[s]).join(', '), seats: crewSeats(game), p: pct(ATLAS_BONUS * e.planets.length) })}</p>
        {next !== null && <p class="small-text muted gh-next">{fill(T.nextEffect, { what: T.nextWhat[e.level] })}</p>}
        {trips.length > 0 && <ul class="hb-trips">{trips.map((t) => <TripRow key={t.id} t={t} now={now} />)}</ul>}
        <div class="gh-actions">
          <button type="button" class="btn small primary hb-plan" disabled={!anyFree} title={anyFree ? undefined : T.noShip} onClick={() => openModal({ kind: 'expedition' })}>{anyFree ? T.plan : T.noShip}</button>
          {next !== null
            ? <button type="button" class="btn small" disabled={game.coins < next} onClick={upgrade}>{fill(T.upgrade, { n: f(next) })}</button>
            : <span class="chip on">{T.maxed}</span>}
          <button type="button" class="btn small ghost" onClick={() => openModal({ kind: 'atlas' })}>{T.atlas} · {e.planets.length}/{ATLAS_PLANETS}</button>
        </div>
      </div>
    </section>
  );
}

// ---------- Planer ----------

function StarMap({ sel, onPick }: { sel: PlanetId; onPick: (id: PlanetId) => void }) {
  const { L } = useL();
  const T = L.expe;
  const now = Date.now();
  const home = { x: 50, y: 34 };
  return (
    <svg class="hb-map" viewBox="-6 -4 112 70" role="group" aria-label={T.pickPlanet}>
      <rect x="-6" y="-4" width="112" height="70" rx="5" fill="#2E2F5B" />
      <g fill="#FFF8D6" opacity="0.6">{Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 37) % 110 - 4} cy={(i * 23) % 66 - 2} r={i % 4 ? 0.25 : 0.45} />)}</g>
      {PLANETS.filter((p) => planetVisible(game, p.id)).map((p) => <path key={p.id} d={`M${home.x} ${home.y} L${p.x} ${p.y}`} stroke="#FFF8D6" stroke-width="0.35" stroke-dasharray="1 1.2" opacity="0.45" />)}
      <g transform={`translate(${home.x} ${home.y})`}><circle r="2.6" fill="#E9A23B" stroke="#FFF8D6" stroke-width="0.6" /><path d="M-1.2 -0.4 h2.4 v1.6 q-1.2 1 -2.4 0 z" fill="#FFF8D6" /></g>
      {game.expeditions.trips.map((t) => {
        const p = planetDef(t.planet);
        const k = tripDone(t, now) ? 0 : tripProgress(t, now);
        return <g key={t.id} transform={`translate(${home.x + (p.x - home.x) * (tripDone(t, now) ? 0.05 : k)} ${home.y + (p.y - home.y) * (tripDone(t, now) ? 0.05 : k)}) scale(0.06)`}><ShipArt id={t.ship} /></g>;
      })}
      {PLANETS.map((p) => {
        const known = planetVisible(game, p.id);
        if (!known && p.region === 'secret') return null;
        const on = sel === p.id;
        return (
          <g key={p.id} class={`hb-map-planet ${on ? 'on' : ''} ${known ? '' : 'unknown'}`} transform={`translate(${p.x} ${p.y})`}
            role="button" tabIndex={0} aria-pressed={on} aria-label={known ? T.planets[p.id].name : T.unknownPlanet}
            onClick={() => onPick(p.id)} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onPick(p.id); } }}>
            {on && <circle r="7.2" fill="none" stroke="#FFE08A" stroke-width="0.9" stroke-dasharray="2 1.2" />}
            <g transform="scale(0.16)"><PlanetArt p={p} r={30} known={known} /></g>
            {known && game.expeditions.planets.includes(p.id) && <circle cx="4" cy="-4" r="1.4" fill="#9CC08B" stroke="#FFF8D6" stroke-width="0.4" />}
          </g>
        );
      })}
    </svg>
  );
}

function CrewCard({ sp, on, disabled, match, onToggle }: { sp: SpeciesId; on: boolean; disabled: boolean; match: boolean; onToggle: () => void }) {
  const { L, fill } = useL();
  const T = L.expe;
  const G = GUESTS[sp];
  const here = hasArrived(game, sp);
  const busy = crewBusy(game, sp);
  return (
    <button type="button" class={`hb-crew ${on ? 'on' : ''} ${match ? 'match' : ''}`} aria-pressed={on} disabled={disabled && !on} onClick={onToggle}>
      <span class="hb-crew-face">{here ? <G /> : <svg viewBox="0 0 200 230" aria-hidden="true"><circle cx="100" cy="110" r="60" fill="#CFC6B8" /></svg>}</span>
      <span class="hb-crew-text">
        <strong>{here ? L.species[sp].regular : T.notHere}</strong>
        <small>{fill(T.likes, { biome: T.biomes[AFFINITY[sp]] })}{match && <b class="hb-match"> · {T.match}</b>}</small>
        <small class="muted">{busy ? T.busy : T.traits[sp as keyof typeof T.traits]}</small>
      </span>
    </button>
  );
}

export function ExpeditionModal({ planet: initial }: { planet?: PlanetId }) {
  const { L, f, fill, pct } = useL();
  const T = L.expe;
  const firstFree = PLANETS.find((p) => planetVisible(game, p.id) && !game.expeditions.planets.includes(p.id)) ?? PLANETS[0];
  const [sel, setSel] = useState<PlanetId>(initial ?? firstFree.id);
  const [crew, setCrew] = useState<SpeciesId[]>(() => {
    const first = CORE_SPECIES.find((sp) => hasArrived(game, sp.id) && !crewBusy(game, sp.id) && planetDef(initial ?? firstFree.id).biomes.includes(AFFINITY[sp.id]))
      ?? CORE_SPECIES.find((sp) => hasArrived(game, sp.id) && !crewBusy(game, sp.id));
    return first ? [first.id] : [];
  });
  const [herbs, setHerbs] = useState(false);
  const [cookies, setCookies] = useState(false);
  const p = planetDef(sel);
  const known = planetVisible(game, sel);
  const seats = sel === 'garden' ? 3 : crewSeats(game);
  const plan: TripPlan = { planet: sel, crew, herbs, cookies };
  const err = known ? checkPlan(game, plan) : 'planet';
  const ship = freeShip(game, sel);
  const ms = tripDuration(game, plan);
  const finds = tripFinds(game, plan);
  const matches = matchesOf(plan);
  const toggle = (sp: SpeciesId) => setCrew((c) => (c.includes(sp) ? c.filter((x) => x !== sp) : c.length < seats ? [...c, sp] : c));
  const send = () => {
    const t = startTrip(game, plan, Date.now());
    if (!t) return;
    play('buy');
    toast(fill(T.sentToast, { ship: T.ships[t.ship], planet: T.planets[t.planet].name, t: dur(t.end - t.start, L, fill) }), 'good');
    notify();
    closeModal();
  };
  const cards = game.expeditions.cards[sel] ?? 0;
  return (
    <Modal title={T.planTitle} wide>
      <p class="muted small-text">{T.planIntro}</p>
      <div class="hb-plan-top">
        <StarMap sel={sel} onPick={setSel} />
        <div class="hb-detail card">
          <svg class="hb-detail-planet" viewBox="-50 -40 100 80" aria-hidden="true"><PlanetArt p={p} r={30} known={known} /></svg>
          <div>
            <strong class="hb-detail-name">{known ? T.planets[sel].name : T.unknownPlanet}</strong>
            <small class="muted">{T.regions[p.region]}{known && ` · ${game.expeditions.planets.includes(sel) ? fill(T.cardsOf, { n: cards, max: CARDS_PER_PLANET }) : T.newPlanet}`}</small>
            {known ? <p class="small-text">{T.planets[sel].desc}</p>
              : <p class="small-text muted">{p.region === 'secret' ? T.unknownHintSecret : fill(T.unknownHintRegion, { sector: T.regions[p.region] })}</p>}
            {known && <div class="hb-biomes">{p.biomes.map((b) => <span key={b} class={`hb-biome b-${b}`}>{T.biomes[b]}</span>)}</div>}
            {known && sel === 'garden' && <p class="small-text hb-secret">{T.secretHint}</p>}
          </div>
        </div>
      </div>
      {known && (<>
        <h3 class="mm-head">{T.pickCrew} <small class="muted">{fill(T.seats, { n: crew.length, max: seats })}</small></h3>
        <div class="hb-crews">
          {CORE_SPECIES.map((sp) => (
            <CrewCard key={sp.id} sp={sp.id} on={crew.includes(sp.id)} match={p.biomes.includes(AFFINITY[sp.id])}
              disabled={!hasArrived(game, sp.id) || crewBusy(game, sp.id) || crew.length >= seats} onToggle={() => toggle(sp.id)} />
          ))}
        </div>
        <h3 class="mm-head">{T.pickProvisions}</h3>
        <div class="hb-prov">
          <label class="check small-text"><input type="checkbox" checked={herbs} disabled={!herbs && !canProvision(game, 'herbs')} onChange={(ev) => setHerbs((ev.target as HTMLInputElement).checked)} /> {T.provHerbs} <span class="muted">({fill(T.provHave, { n: game.pantry.items.herbs })})</span></label>
          <label class="check small-text"><input type="checkbox" checked={cookies} disabled={!cookies && !canProvision(game, 'cookies')} onChange={(ev) => setCookies((ev.target as HTMLInputElement).checked)} /> {T.provCookies} <span class="muted">({fill(T.provHave, { n: game.pantry.items.bait })})</span></label>
          {crew.includes('pebbles') && (herbs || cookies) && <small class="hb-good">{T.provFree}</small>}
        </div>
        <div class="hb-summary card">
          <div><small class="muted">{T.duration}</small><strong>{dur(ms, L, fill)}</strong></div>
          <div><small class="muted">{T.finds}</small><strong class="hb-finds"><FarIcon item={p.item} class="hb-ico" />{fill(T.findsValue, { n: finds, item: T.items[p.item].name })}</strong></div>
          <div><small class="muted">{T.coins}</small><strong>+{f(tripCoins(game, crew, ms))}</strong></div>
          <p class="small-text muted">{fill(T.luck, { p: pct(luckChance(crew)) })}{matches.length > 0 && ` · ${matches.map((sp) => L.species[sp].regular).join(T.and)} +${matches.length}`}</p>
          {isHome(game, sel) && <p class="small-text hb-good">{T.homeBonus}</p>}
        </div>
      </>)}
      <div class="hb-send">
        {ship && <small class="muted">{fill(T.ship, { ship: T.ships[ship] })}</small>}
        {err && err !== 'planet' && <small class="hb-err">{T.errors[err]}</small>}
        <button type="button" class="btn primary" disabled={!!err} onClick={send}>{T.send}</button>
      </div>
    </Modal>
  );
}

// ---------- Postkarte ----------

export function TripcardModal({ planet, card, result }: { planet: PlanetId; card: number; result?: TripResult }) {
  const { L, f, fill } = useL();
  const T = L.expe;
  const p = planetDef(planet);
  const names = planet === 'garden' ? T.bitterSign : (result?.crew ?? []).map((sp) => L.species[sp].regular).join(T.and) || L.species.crew.regular;
  return (
    <Modal title={fill(T.cardTitle, { planet: T.planets[planet].name })} wide>
      <div class="tripcard">
        <div class="tc-pic">
          <svg viewBox="-80 -60 160 120" aria-hidden="true">
            <rect x="-80" y="-60" width="160" height="120" fill={SKY.night[0]} />
            <g fill="#FFF8D6">{[[-60, -40], [-20, -48], [40, -36], [62, 10], [-66, 30], [20, 44]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.5 : 2.5} />)}</g>
            <PlanetArt p={p} r={38} />
          </svg>
        </div>
        <div class="tc-text">
          <div class="tc-stamp" aria-hidden="true"><svg viewBox="-20 -20 40 40"><PlanetArt p={p} r={12} /></svg></div>
          <small class="tc-n">{fill(T.cardN, { n: card + 1, max: CARDS_PER_PLANET })}</small>
          <p class="tc-body">{T.planets[planet].cards[card]}</p>
          <p class="tc-sign">{fill(T.cardFrom, { names })}</p>
          {result && !result.newCard && <small class="tc-again">{T.cardAgain}</small>}
        </div>
      </div>
      {result && (
        <div class="tc-loot card">
          <strong>{T.broughtBack}{result.lucky && <span class="chip on tc-lucky">{T.lucky}</span>}</strong>
          <ul>
            <li><FarIcon item={result.item} class="hb-ico" /> {fill(T.findsValue, { n: result.n, item: T.items[result.item].name })}</li>
            {result.coins > 0 && <li>+{f(result.coins)} {L.ui.coins}</li>}
            {result.sea && <li>{fill(T.seaGift, { n: result.sea.n, item: L.vorrat.items[result.sea.item].name })}</li>}
            {result.firstVisit && <li class="hb-good">{fill(T.firstVisit, { planet: T.planets[planet].name })}</li>}
          </ul>
        </div>
      )}
      <div class="hb-send"><button type="button" class="btn primary" onClick={closeModal}>{T.close}</button></div>
    </Modal>
  );
}

// ---------- Sternatlas ----------

export function AtlasModal() {
  const { L, fill, pct } = useL();
  const T = L.expe;
  const e = game.expeditions;
  const [open, setOpen] = useState<PlanetId | null>(null);
  if (open) {
    const n = e.cards[open] ?? 0;
    return (
      <Modal title={T.planets[open].name} wide>
        <button type="button" class="link-btn small" onClick={() => setOpen(null)}>← {T.atlasBack}</button>
        {n === 0 && <p class="muted">{T.atlasNoCards}</p>}
        <ol class="atlas-cards">
          {T.planets[open].cards.slice(0, n).map((c, i) => <li key={i} class="tripcard mini"><p class="tc-body">{c}</p></li>)}
        </ol>
      </Modal>
    );
  }
  return (
    <Modal title={T.atlas} wide>
      <p class="muted small-text">{T.atlasIntro}</p>
      <p class="small-text"><strong>{fill(T.atlasPlanets, { n: e.planets.length, max: ATLAS_PLANETS })}</strong> · {fill(T.atlasCards, { n: cardsRead(game), max: ATLAS_CARDS })} · {fill(T.atlasBonus, { p: pct(ATLAS_BONUS * e.planets.length) })}</p>
      {atlasComplete(game) && <p class="hb-good small-text">{T.atlasComplete}</p>}
      <ul class="atlas-grid">
        {PLANETS.map((p) => {
          const found = e.planets.includes(p.id);
          const n = e.cards[p.id] ?? 0;
          return (
            <li key={p.id} class={`atlas-item card ${found ? '' : 'unknown'}`}>
              <svg viewBox="-50 -38 100 76" aria-hidden="true"><PlanetArt p={p} r={28} known={found} /></svg>
              <strong>{found ? T.planets[p.id].name : T.atlasUnknown}</strong>
              <small class="muted">{T.regions[p.region]}</small>
              <span class="atlas-dots" aria-label={fill(T.cardsOf, { n, max: CARDS_PER_PLANET })}>{Array.from({ length: CARDS_PER_PLANET }, (_, i) => <i key={i} class={i < n ? 'on' : ''} />)}</span>
              {found && <small class="atlas-item-far"><FarIcon item={p.item} class="hb-ico" /> {T.items[p.item].name} · {e.stock[p.item]}</small>}
              {n > 0 && <button type="button" class="btn small ghost" onClick={() => setOpen(p.id)}>{T.atlasRead}</button>}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

// ---------- Fernzutaten (Vorratskammer) ----------

export function brewText(item: FarItem, T: Dict['expe'], fill: (t: string, p: Record<string, string | number>) => string, lang: string): string {
  const b = FAR_BREW[item];
  const n = (x: number) => x.toLocaleString(lang);
  if (b.prod > 1 && b.click > 1) return fill(T.brewBoth, { p: n(b.prod), c: n(b.click), m: b.minutes });
  if (b.click > 1) return fill(T.brewClick, { n: n(b.click), m: b.minutes });
  return fill(T.brewProd, { n: n(b.prod), m: b.minutes });
}

export function FarSection() {
  const { L, fill, lang } = useL();
  const T = L.expe;
  const e = game.expeditions;
  const brew = (item: FarItem) => {
    if (!brewFar(game, item)) return;
    play('discover');
    toast(fill(T.brewDone, { item: T.items[item].name, what: brewText(item, T, fill, lang) }), 'good');
    notify();
  };
  const items = FAR_ITEMS.filter((i) => e.found.includes(i));
  return (
    <>
      <h3 class="mm-head">{T.farTitle}</h3>
      <p class="small-text muted">{items.length ? T.farIntro : T.farNone}</p>
      {items.length > 0 && (
        <ul class="pt-list">
          {items.map((it) => (
            <li key={it} class={`pt-item card ${e.stock[it] > 0 ? '' : 'empty'}`}>
              <FarIcon item={it} class="pt-big" />
              <div class="pt-main">
                <strong>{T.items[it].name} <span class="pt-count">{e.stock[it]}</span></strong>
                <small class="muted">{fill(T.farFrom, { planet: T.planets[PLANETS.find((p) => p.item === it)!.id].name })} · {T.items[it].desc}</small>
                <small>{T.buff}: {brewText(it, T, fill, lang)}</small>
              </div>
              <button type="button" class="btn small primary" disabled={e.stock[it] <= 0} title={T.brewReplace} onClick={() => brew(it)}>{T.brew}</button>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && <p class="small-text muted">{T.brewReplace} · {farTotal(game)}</p>}
    </>
  );
}
