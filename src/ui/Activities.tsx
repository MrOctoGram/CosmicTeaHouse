// Aktivitäten-Zentrale: alle Minispiele an einem Ort, statt vieler Knöpfe quer über den Laden verteilt.
import { PantryIcon } from './Pantry';
import { PANTRY_ITEMS } from '../game/pantry';
import { harborUnlocked, waitingTrips } from '../game/expeditions';
import { notify } from '../store';
import { ui } from './uistate';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  FISH_UNLOCK_EARNED, PIRATE_UNLOCK_EARNED, WEEDS_UNLOCK_EARNED,
  bakeryAvailable, bakeryCooldownLeft, bakeryUnlocked, cupsAvailable, cupsCooldownLeft, cupsUnlocked,
  FISH, fishingAvailable, fishingCooldownLeft, fishingUnlocked, gardenAvailable, gardenCooldownLeft,
  piratesAlarm, piratesCooldownLeft, piratesUnlocked, weedsAvailable, weedsCooldownLeft, weedsUnlocked,
} from '../game/engine';
import { FishArt } from './Fishing';
import { ShipArt } from './Expeditions';
import { game } from '../store';
import { Modal } from './Modal';
import { useL } from './hooks';
import { clock } from './Minigames';
import { closeModal, openModal } from './uistate';
import { PlaceIntro } from './Intro';
import { ContestCard } from './Contest';
import { contestWaiting } from '../game/contest';

export type ActId = 'cups' | 'garden' | 'weeds' | 'fishing' | 'bakery' | 'pirates';
const ORDER: ActId[] = ['pirates', 'fishing', 'bakery', 'cups', 'garden', 'weeds'];

export interface ActStatus { id: ActId; unlocked: boolean; ready: boolean; wait: number }

export function activities(): ActStatus[] {
  const g = game;
  const st: Record<ActId, ActStatus> = {
    cups: { id: 'cups', unlocked: cupsUnlocked(g), ready: cupsAvailable(g), wait: cupsCooldownLeft(g) },
    garden: { id: 'garden', unlocked: g.buildings.garden > 0, ready: gardenAvailable(g), wait: gardenCooldownLeft(g) },
    weeds: { id: 'weeds', unlocked: weedsUnlocked(g), ready: weedsAvailable(g), wait: weedsCooldownLeft(g) },
    fishing: { id: 'fishing', unlocked: fishingUnlocked(g), ready: fishingAvailable(g), wait: fishingCooldownLeft(g) },
    bakery: { id: 'bakery', unlocked: bakeryUnlocked(g), ready: bakeryAvailable(g), wait: bakeryCooldownLeft(g) },
    pirates: { id: 'pirates', unlocked: piratesUnlocked(g), ready: piratesAlarm(g), wait: piratesCooldownLeft(g) },
  };
  return ORDER.map((id) => st[id]);
}

export function readyActivities(): number {
  return activities().filter((a) => a.unlocked && a.ready).length + (contestWaiting(game) ? 1 : 0);
}

export function openActivity(id: ActId): void {
  openModal({ kind: id });
}

/** Kleine Bilder für die Aktivitäten. */
export function ActIcon({ id, class: cls }: { id: ActId; class?: string }) {
  const s = { stroke: '#3B2A2F', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  return (
    <svg class={cls} viewBox="0 0 64 64" aria-hidden="true">
      <g {...s}>
        {id === 'cups' && (<>
          <path d="M12 26 h26 v12 q0 12 -13 12 q-13 0 -13 -12 z" fill="#A9D8E0" />
          <path d="M38 30 q9 0 8 7 q-1 6 -9 5" fill="none" />
          <path d="M30 18 h22 v9 q0 9 -11 9 q-11 0 -11 -9 z" fill="#F2B5B0" />
          <path d="M8 54 h48" />
        </>)}
        {id === 'garden' && (<>
          <path d="M16 40 h32 l-4 16 h-24 z" fill="#C8693F" />
          <path d="M32 40 v-14" fill="none" stroke="#5E8A45" />
          <path d="M32 30 q-14 -2 -14 -14 q12 0 14 12 z" fill="#9CC08B" />
          <path d="M32 28 q12 -4 14 -14 q-12 0 -14 12 z" fill="#B7D79E" />
          <path d="M46 34 l6 -6 M50 38 l7 -3" stroke="#5B7DB8" />
        </>)}
        {id === 'weeds' && (<>
          <path d="M32 56 q-12 -10 -18 -26 q14 6 18 22" fill="#8DB86F" />
          <path d="M32 56 q12 -10 18 -26 q-14 6 -18 22" fill="#7FA66A" />
          <circle cx="32" cy="22" r="8" fill="#A99BD6" />
          <circle cx="29" cy="21" r="1.4" fill="#3B2A2F" stroke="none" /><circle cx="35" cy="21" r="1.4" fill="#3B2A2F" stroke="none" />
          <path d="M8 58 h48" />
        </>)}
        {id === 'fishing' && (<>
          <path d="M6 50 q8 -5 16 0 t16 0 t16 0 t10 0" fill="none" stroke="#5B7DB8" />
          <path d="M14 34 q12 -14 28 -4 l10 -7 v18 l-10 -7 q-16 10 -28 0 z" fill="#E9A23B" />
          <circle cx="22" cy="31" r="2.6" fill="#3B2A2F" stroke="none" />
          <path d="M28 26 q4 6 0 12" fill="none" stroke-width="2.2" />
          <path d="M44 6 q8 14 -2 22" fill="none" stroke-width="2" />
          <circle cx="40" cy="12" r="2.5" fill="#FFF3B0" stroke-width="1.5" /><circle cx="50" cy="20" r="1.6" fill="#FFF3B0" stroke-width="1.2" />
        </>)}
        {id === 'bakery' && (<>
          <circle cx="30" cy="34" r="20" fill="#E9B872" />
          <circle cx="24" cy="28" r="3" fill="#6B4430" /><circle cx="36" cy="26" r="2.5" fill="#6B4430" /><circle cx="34" cy="40" r="3" fill="#6B4430" /><circle cx="22" cy="40" r="2" fill="#6B4430" />
          <path d="M48 10 l2.5 5 l5.5 .8 l-4 3.8 l1 5.4 l-5 -2.6 l-5 2.6 l1 -5.4 l-4 -3.8 l5.5 -.8 z" fill="#FFE08A" stroke-width="2" />
        </>)}
        {id === 'pirates' && (<>
          <path d="M8 40 h44 l-6 12 h-32 z" fill="#3B2A2F" />
          <path d="M30 40 v-30" />
          <path d="M30 12 l-18 22 h18 z" fill="#E8E2D6" stroke-width="2.5" />
          <path d="M30 12 l16 6 l-16 6" fill="#B23A3A" stroke-width="2.5" />
          <circle cx="21" cy="28" r="3.2" fill="#3B2A2F" stroke="none" />
          <path d="M17 32 q4 3 8 0" fill="none" stroke-width="2" />
          <circle cx="18" cy="46" r="2" fill="#E9A23B" stroke="none" /><circle cx="28" cy="46" r="2" fill="#E9A23B" stroke="none" /><circle cx="38" cy="46" r="2" fill="#E9A23B" stroke="none" />
        </>)}
      </g>
    </svg>
  );
}

export function ActivitiesModal() {
  const { L, f, fill } = useL();
  const list = activities();
  const unlockText = (id: ActId) => {
    const t = L.v1.activities.unlock[id];
    const n = id === 'weeds' ? WEEDS_UNLOCK_EARNED : id === 'fishing' ? FISH_UNLOCK_EARNED : id === 'pirates' ? PIRATE_UNLOCK_EARNED : 0;
    return fill(t, { n: f(n) });
  };
  return (
    <Modal title={L.v1.activities.title} wide>
      <PlaceIntro id="activities" />
      <p class="muted">{L.v1.activities.intro}</p>
      <button type="button" class="btn small pt-open" onClick={() => { closeModal(); openModal({ kind: 'pantry' }); }}>
        <PantryIcon item="herbs" class="pt-ico" /> {L.vorrat.button} · {PANTRY_ITEMS.reduce((a, it) => a + game.pantry.items[it], 0)}
      </button>
      {fishingUnlocked(game) && (
        <button type="button" class="btn small pt-open dex-open" onClick={() => { closeModal(); openModal({ kind: 'fishdex' }); }}>
          <FishArt id="carp" class="pt-ico" /> {L.vorrat.lexicon.title} · {Object.keys(game.fishing.caught).length}/{FISH.length}
        </button>
      )}
      {harborUnlocked(game) && (
        <button type="button" class="btn small pt-open dex-open" onClick={() => { closeModal(); ui.place = 'harbor'; notify(); }}>
          <svg class="pt-ico" viewBox="-60 -50 120 100" aria-hidden="true"><ShipArt id="saucer" /></svg> {L.expe.title}{waitingTrips(game, Date.now()) > 0 ? ` · ${fill(L.expe.returnedBadge, { n: waitingTrips(game, Date.now()) })}` : ''}
        </button>
      )}
      <ContestCard />
      <ul class="act-grid">
        {list.map((a) => (
          <li key={a.id} class={`act-card card ${a.unlocked ? '' : 'locked'} ${a.unlocked && a.ready ? 'ready' : ''} act-${a.id}`}>
            <ActIcon id={a.id} class="act-icon" />
            <div class="act-main">
              <strong>{L.v1.activities.names[a.id]}</strong>
              <span class="act-blurb">{a.unlocked ? L.v1.activities.blurbs[a.id] : unlockText(a.id)}</span>
              <span class="act-state">
                {!a.unlocked ? L.v1.activities.locked : a.id === 'pirates' && game.pirates.off ? L.v1.activities.alarmOff : a.ready ? (a.id === 'pirates' ? L.v1.activities.alarm : L.v1.activities.ready) : fill(L.v1.activities.rest, { t: clock(a.wait) })}
              </span>
            </div>
            {a.unlocked && (
              <button type="button" class={`btn ${a.ready ? (a.id === 'pirates' ? 'danger' : 'primary') : 'ghost'}`} onClick={() => { closeModal(); openActivity(a.id); }}>
                {a.ready ? L.v1.activities.play : L.v1.activities.look}
              </button>
            )}
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/** Knopf in der Ladenleiste: zeigt, wie viele Aktivitäten bereit sind (rot bei Piratenalarm). */
export function ActivitiesButton() {
  const { L, fill } = useL();
  const n = readyActivities();
  const alarm = piratesAlarm(game);
  return (
    <button type="button" class={`scene-btn act-btn ${n ? 'has-ready' : ''} ${alarm ? 'alarm' : ''}`} onClick={() => openModal({ kind: 'activities' })}
      aria-label={n ? `${L.v1.activities.button} · ${fill(L.v1.activities.readyN, { n })}` : L.v1.activities.button}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="7" width="18" height="12" rx="5" /><path d="M8 11 v4 M6 13 h4" /><circle cx="15.5" cy="12" r="1" fill="currentColor" /><circle cx="17.5" cy="14.5" r="1" fill="currentColor" />
      </svg>
      <span class="act-label">{alarm ? L.v1.activities.alarm : L.v1.activities.button}</span>
      {n > 0 && <span class="act-badge">{n}</span>}
    </button>
  );
}

/** „Gestalten“: Außenansicht, Inventar, Laden und Kanne in einem kleinen Menü. */
export function DesignMenu() {
  const { L } = useL();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); window.removeEventListener('keydown', esc); };
  }, [open]);
  const pick = (kind: 'outside' | 'inventory' | 'shop' | 'teapot') => () => { setOpen(false); openModal({ kind }); };
  const ico = { viewBox: '0 0 24 24', width: 20, height: 20, 'aria-hidden': true, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;
  return (
    <div class="more design" ref={ref}>
      <button type="button" class="scene-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} aria-label={L.v1.activities.designTitle} title={L.v1.activities.designTitle}>
        <svg {...ico}><path d="M4 20 l4 -1 l11 -11 l-3 -3 l-11 11 z" /><path d="M14 7 l3 3" /><circle cx="18" cy="18" r="2.5" /></svg>
        <span class="act-label">{L.v1.activities.design}</span>
      </button>
      {open && (
        <div class="more-menu card up" role="menu">
          <button type="button" role="menuitem" onClick={pick('shop')}><svg {...ico}><path d="M4 20 l4 -1 l11 -11 l-3 -3 l-11 11 z" /><path d="M14 7 l3 3" /></svg>{L.shop.open}</button>
          <button type="button" role="menuitem" onClick={pick('inventory')}><svg {...ico}><path d="M3 8 l9 -4 l9 4 v9 l-9 4 l-9 -4 z" /><path d="M3 8 l9 4 l9 -4 M12 12 v9" /></svg>{L.inventory.open}</button>
          <button type="button" role="menuitem" onClick={pick('teapot')}><svg {...ico}><path d="M14 4 l6 6 l-9 9 h-6 v-6 z" /><path d="M12 6 l6 6" /></svg>{L.pot.open}</button>
          <button type="button" role="menuitem" onClick={pick('outside')}><svg {...ico}><path d="M3 11 l9 -7 l9 7" /><path d="M5 10 v10 h14 v-10" /><path d="M10 20 v-6 h4 v6" /></svg>{L.shop.outsideView}</button>
        </div>
      )}
    </div>
  );
}
