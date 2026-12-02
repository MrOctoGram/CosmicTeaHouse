// Bestellungen: Gäste wünschen sich ab und zu etwas Bestimmtes. Erfüllt man den Wunsch, gibt es Trinkgeld und Freundschaft.
import { COOKIE_ORDER_COST, Order, dismissOrder, orderReward, orderSatisfied, serveOrder } from '../game/engine';
import type { SpeciesId } from '../game/data';
import { game, notify } from '../store';
import { buzz, play, unlockAudio } from '../audio';
import { GUESTS } from './art';
import { Modal } from './Modal';
import { useL } from './hooks';
import { clock } from './Minigames';
import { closeModal, openModal, toast } from './uistate';
import { sigText } from './text';
import { CookieArt } from './Bakery';
import type { Dict } from '../i18n';
import { potReact } from './PotMind';

export function orderText(o: Order, L: Dict, fill: (t: string, p: Record<string, string | number>) => string): { want: string; missing: string } {
  const w = o.want;
  if (w.kind === 'sig') return { want: fill(L.v1.orders.wantSig, { tea: sigText(w.sig, L).name }), missing: L.v1.orders.missingSig };
  if (w.kind === 'cookie') {
    const dough = L.v1.bakery.doughs[w.dough].name;
    return { want: fill(L.v1.orders.wantCookie, { n: COOKIE_ORDER_COST, dough }), missing: fill(L.v1.orders.missingCookie, { dough }) };
  }
  const p = { aroma: L.aromas[w.aroma], temp: L.temps[w.temp] };
  return { want: fill(L.v1.orders.wantWish, p), missing: fill(L.v1.orders.missingWish, p) };
}

/** Sprechblase über dem Stammgast mit Tasse oder Keks. */
export function OrderBubble({ species }: { species: SpeciesId }) {
  const { L, fill } = useL();
  const o = game.orders.list.find((x) => x.species === species);
  if (!o) return null;
  const ok = orderSatisfied(game, o);
  return (
    <button type="button" class={`bubble order-bubble ${ok ? 'ok' : ''}`} onClick={() => openModal({ kind: 'orders' })}
      aria-label={fill(L.v1.orders.bubble, { name: L.species[species].regular })} title={fill(L.v1.orders.bubble, { name: L.species[species].regular })}>
      <svg viewBox="0 0 44 34" width="44" height="34" aria-hidden="true">
        <path d="M4 4 h36 v19 h-22 l-8 7 v-7 h-6 z" fill={ok ? '#DDF3D2' : '#FFF3B0'} stroke="#3B2A2F" stroke-width="3" stroke-linejoin="round" />
        {o.want.kind === 'cookie'
          ? <g transform="translate(22 13)"><circle r="7" fill="#E9B872" stroke="#3B2A2F" stroke-width="2" /><circle cx="-2" cy="-2" r="1.4" fill="#6B4430" /><circle cx="3" cy="1" r="1.4" fill="#6B4430" /></g>
          : <g stroke="#3B2A2F" stroke-width="2" stroke-linejoin="round"><path d="M14 9 h14 v5 q0 6 -7 6 q-7 0 -7 -6 z" fill="#F2B5B0" /><path d="M28 11 q4 0 3 3 q-1 3 -4 2" fill="none" /></g>}
        {ok && <path d="M32 6 l3 3 l6 -7" fill="none" stroke="#3E7A2E" stroke-width="3" stroke-linecap="round" />}
      </svg>
    </button>
  );
}

function OrderCard({ o }: { o: Order }) {
  const { L, f, fill } = useL();
  const G = GUESTS[o.species];
  const ok = orderSatisfied(game, o);
  const t = orderText(o, L, fill);
  const name = L.species[o.species].regular;
  return (
    <li class={`order-card card ${ok ? 'ok' : ''}`}>
      <span class="order-face" aria-hidden="true"><G class="order-guest" /></span>
      <div class="order-main">
        <span class="muted">{fill(L.v1.orders.wants, { name })}</span>
        <strong class="order-want">
          {o.want.kind === 'cookie' && <CookieArt dough={o.want.dough} shape="star" class="order-cookie" />}
          {t.want}
        </strong>
        <span class={`order-status ${ok ? 'good' : ''}`}>{ok ? (o.want.kind === 'cookie' ? L.v1.orders.okCookie : L.v1.orders.ok) : `${L.v1.orders.missing}: ${t.missing}`}</span>
        <span class="muted small">{fill(L.v1.orders.reward, { c: f(orderReward(game, o)) })} · {fill(L.v1.orders.left, { t: clock(o.until - game.time) })}</span>
      </div>
      <div class="order-btns">
        {!ok && o.want.kind !== 'cookie' && (
          <button type="button" class="btn primary" onClick={() => { unlockAudio(); play('page'); closeModal(); openModal({ kind: 'brewing', serve: { kind: 'order', id: o.id } }); }}>{L.kritik.toBrew}</button>
        )}
        {(ok || o.want.kind === 'cookie') && <button type="button" class={`btn ${ok ? 'primary' : ''}`} disabled={!ok}
          onClick={() => {
            unlockAudio();
            const c = serveOrder(game, o.id);
            if (c !== null) { potReact('served'); play('serve'); buzz([20, 40, 20]); toast(fill(L.v1.orders.served, { name, c: f(c) }), 'good'); notify(); }
          }}>{L.v1.orders.serve}</button>}
        <button type="button" class="link-btn small" onClick={() => { dismissOrder(game, o.id); play('page'); notify(); }}>{L.v1.orders.later}</button>
      </div>
    </li>
  );
}

export function OrdersModal() {
  const { L, fill } = useL();
  const list = game.orders.list;
  const wait = Math.max(0, game.orders.nextAt - game.time);
  return (
    <Modal title={L.v1.orders.title} dock>
      {list.length === 0 ? (<>
        <p class="muted">{L.v1.orders.none}</p>
        <p class="small-text">{wait > 5 ? fill(L.v1.orders.noneNext, { t: clock(wait) }) : L.v1.orders.noneSoon}</p>
      </>) : (
        <ul class="order-list">{list.map((o) => <OrderCard key={o.id} o={o} />)}</ul>
      )}
    </Modal>
  );
}

/** Kurze Liste auf der Tageskarte, damit man sieht, was gerade gewünscht wird. */
export function OrdersStrip() {
  const list = game.orders.list;
  if (!list.length) return null;
  return <ul class="order-list strip">{list.map((o) => <OrderCard key={o.id} o={o} />)}</ul>;
}
