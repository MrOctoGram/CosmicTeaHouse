// v1.19 Vorratskammer: zeigt, wie die Minispiele ineinandergreifen, und den Meeresaufguss.
import { PANTRY_ITEMS, PantryItem, SEA_ITEMS, SeaItem, brewSea } from '../game/pantry';
import { FishId, fishDef } from '../game/engine';
import { fishIngredient } from '../game/pantry';
import { game, notify } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { toast } from './uistate';

const INK = '#3B2A2F';

/** Kleine Bilder für die Vorräte. */
export function PantryIcon({ item, class: cls }: { item: PantryItem; class?: string }) {
  const ln = { stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  let body;
  switch (item) {
    case 'herbs': body = <g {...ln}><path d="M0 14 v-16" fill="none" stroke="#5E8A45" stroke-width="3" /><path d="M0 2 q-14 -2 -14 -14 q12 0 14 12 z" fill="#9CC08B" /><path d="M0 -4 q12 -4 14 -16 q-12 0 -14 14 z" fill="#B5CF8E" /><path d="M-8 14 h16" stroke-width="3" /></g>; break;
    case 'compost': body = <g {...ln}><path d="M-14 14 l3 -18 h22 l3 18 z" fill="#8A5A3C" /><path d="M-12 -4 q12 -10 24 0" fill="#5C3B2B" /><path d="M-2 -8 q2 -8 8 -10" fill="none" stroke="#6B8F4E" stroke-width="3" /></g>; break;
    case 'bait': body = <g {...ln}><path d="M0 -14 v8" fill="none" stroke-width="2" /><path d="M0 -6 q-3 18 6 18 q6 0 6 -6" fill="none" stroke="#9AA3B5" stroke-width="3" /><circle cx="-2" cy="2" r="9" fill="#E9A23B" /><circle cx="-5" cy="0" r="1.6" fill={INK} stroke="none" /><circle cx="1" cy="4" r="1.6" fill={INK} stroke="none" /></g>; break;
    case 'seasalt': body = <g {...ln}><path d="M-10 14 h20 l-2 -18 h-16 z" fill="#E6F7FA" /><rect x="-9" y="-10" width="18" height="6" rx="2" fill="#5B7DB8" /><path d="M0 4 l2 3 l3 0 l-2 2 l1 3 l-4 -2 l-4 2 l1 -3 l-2 -2 l3 0 z" fill="#FFE08A" stroke-width="1.2" /></g>; break;
    case 'pearl': body = <g {...ln}><path d="M0 14 L-14 -2 q14 -20 28 0 Z" fill="#F2E6F5" /><circle cx="0" cy="2" r="5" fill="#FFFFFF" /><path d="M-2 0 q1 -2 3 -2" fill="none" stroke="#A99BD6" stroke-width="1.5" /></g>; break;
    case 'koigold': body = <g {...ln}><circle cy="0" r="13" fill="#FFE08A" /><circle cy="0" r="9" fill="none" stroke="#E9A23B" stroke-width="2" /><path d="M-6 0 q6 -6 12 0 q-6 6 -12 0 z M6 0 l4 -3 v6 z" fill="#E9A23B" stroke-width="1.5" /></g>; break;
  }
  return <svg class={cls} viewBox="-18 -20 36 36" aria-hidden="true">{body}</svg>;
}

/** Der Kreislauf als kleine Kette: Garten → Kräuter → Backstube → Köder → Angeln → Zutaten → Teehaus; Unkraut → Kompost → Garten. */
function Flow() {
  const { L } = useL();
  const A = L.v1.activities.names;
  const T = L.vorrat.items;
  const step = (label: string, item?: PantryItem) => (
    <span class={`pt-step ${item ? 'item' : 'game'}`}>{item && <PantryIcon item={item} class="pt-ico" />}{label}</span>
  );
  const arrow = <span class="pt-arrow" aria-hidden="true">→</span>;
  return (
    <div class="pt-flow" aria-label={L.vorrat.flow}>
      <div>{step(A.weeds)}{arrow}{step(T.compost.name, 'compost')}{arrow}{step(A.garden)}{arrow}{step(T.herbs.name, 'herbs')}{arrow}{step(A.bakery)}</div>
      <div>{step(A.bakery)}{arrow}{step(T.bait.name, 'bait')}{arrow}{step(A.fishing)}{arrow}{step(`${T.seasalt.name} · ${T.pearl.name} · ${T.koigold.name}`, 'pearl')}{arrow}{step(L.ui.tabShop)}</div>
    </div>
  );
}

export function PantryModal() {
  const { L, fill } = useL();
  const T = L.vorrat;
  const p = game.pantry;
  const brew = (item: SeaItem) => {
    if (!brewSea(game, item)) return;
    play('discover');
    toast(fill(T.brewDone, { item: T.items[item].name, what: T.items[item].use.replace(/^[^:]*:\s*/, '') }), 'good');
    notify();
  };
  return (
    <Modal title={T.title} wide>
      <p class="muted">{T.intro}</p>
      <h3 class="mm-head">{T.flow}</h3>
      <Flow />
      <ul class="pt-list">
        {PANTRY_ITEMS.map((it) => {
          const sea = (SEA_ITEMS as readonly string[]).includes(it);
          return (
            <li key={it} class={`pt-item card ${p.items[it] > 0 ? '' : 'empty'}`}>
              <PantryIcon item={it} class="pt-big" />
              <div class="pt-main">
                <strong>{T.items[it].name} <span class="pt-count">{p.items[it]}</span></strong>
                <small class="muted">{T.items[it].from}</small>
                <small>{T.items[it].use}</small>
                {it === 'herbs' && <label class="check small-text"><input type="checkbox" checked={p.herbsOn} onChange={(e) => { p.herbsOn = (e.target as HTMLInputElement).checked; notify(); }} /> {T.herbsOn}</label>}
                {it === 'bait' && <label class="check small-text"><input type="checkbox" checked={p.baitOn} onChange={(e) => { p.baitOn = (e.target as HTMLInputElement).checked; notify(); }} /> {T.baitOn}</label>}
              </div>
              {sea && <button type="button" class="btn small primary" disabled={p.items[it] <= 0} title={T.brewReplace} onClick={() => brew(it as SeaItem)}>{T.brew}</button>}
            </li>
          );
        })}
      </ul>
      <p class="small-text muted">{T.brewReplace} {fill(L.vorrat.have, { n: SEA_ITEMS.reduce((a, s) => a + p.items[s], 0) })}</p>
    </Modal>
  );
}

/** Angel-Lexikon: wo und wie man jeden Fisch findet (auch für noch unbekannte Fische). */
export function FishLexicon({ id, known }: { id: FishId; known: boolean }) {
  const { L, fill } = useL();
  const X = L.vorrat.lexicon;
  const d = fishDef(id);
  const where = d.depth < 0.35 ? X.near : d.depth < 0.75 ? X.mid : X.far;
  const how = d.pull < 0.4 ? X.gentle : d.pull < 0.7 ? X.strong : X.wild;
  const ing = fishIngredient(id);
  return (
    <div class="fish-lex small-text">
      <span><strong>{X.where}:</strong> {where}{d.sector && <> {fill(X.sector, { name: L.journey.sectors[d.sector].name })}</>}</span>
      <span><strong>{X.how}:</strong> {how}</span>
      {d.rarity >= 3 && <span class="muted">{X.nearRare}</span>}
      {known && <em class="fish-tip">{X.tips[id]}</em>}
      {ing && <span class="fish-gives"><PantryIcon item={ing} class="pt-ico" /> {fill(X.gives, { item: L.vorrat.items[ing].name })}</span>}
    </div>
  );
}

