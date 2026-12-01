// v1.19.1 Angel-Lexikon, seit v1.20 eines der vier Sammelbücher (gemeinsames Fenster in Dex.tsx).
// Hier steht die Seite eines Fischs mit Fundort, Seekarte und Tipps.
import { FISH, FishId, fishDef } from '../game/engine';
import { fishIngredient } from '../game/pantry';
import { game } from '../store';
import { useL } from './hooks';
import { FishArt } from './Fishing';
import { PantryIcon } from './Pantry';
import { DexBook, DexModal } from './Dex';

const num = (i: number) => String(i + 1).padStart(3, '0');

/** Tiefe als kleine Seekarte: Steg links, weit draußen rechts. */
function DepthMeter({ depth }: { depth: number }) {
  const x = 14 + depth * 132;
  return (
    <svg class="dex-depth" viewBox="0 0 160 34" aria-hidden="true">
      <path d="M4 22 q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t16 0" fill="none" stroke="#5B7DB8" stroke-width="2.4" stroke-linecap="round" />
      <rect x="2" y="16" width="14" height="5" rx="1.5" fill="#B9855A" stroke="#3B2A2F" stroke-width="2" />
      <circle cx={x} cy="20" r="5" fill="#E9A23B" stroke="#3B2A2F" stroke-width="2" />
      <path d={`M${x} 15 v-9`} stroke="#3B2A2F" stroke-width="2" stroke-linecap="round" />
    </svg>
  );
}

/** Aufgeschlagene Seite eines Fischs (Teil des gemeinsamen Buch-Fensters). */
export function FishPage({ id: sel, gold, goldHow }: { id: FishId; gold?: boolean; goldHow?: string }) {
  const { L, fill } = useL();
  const X = L.vorrat.lexicon;
  const caught = game.fishing.caught;
  const d = fishDef(sel);
  const i = FISH.findIndex((f) => f.id === sel);
  const c = caught[sel];
  const where = d.depth < 0.35 ? X.near : d.depth < 0.75 ? X.mid : X.far;
  const how = d.pull < 0.4 ? X.gentle : d.pull < 0.7 ? X.strong : X.wild;
  const ing = fishIngredient(sel);
  return (
    <article class={`dex-page card r${d.rarity} ${c ? 'got' : 'unknown'}`} aria-live="polite">
      <div class="dex-pic">
        <FishArt id={sel} silhouette={!c} class="dex-big" />
      </div>
      <div class="dex-title">
        <span class="dex-no">{fill(X.no, { n: num(i) })}</span>
        <h3>{c ? L.v1.fishing.fish[sel].name : X.unknownName}</h3>
        <span class="stars" title={X.rarity[d.rarity]}>{'★'.repeat(d.rarity)}<small> {X.rarity[d.rarity]}</small></span>
      </div>
      {c ? <p class="dex-desc">{L.v1.fishing.fish[sel].desc}</p> : <p class="muted">{X.notYet}</p>}
      {c && (
        <p class="dex-stats small-text">
          <span>{fill(X.caught, { n: c.n })}</span>
          <span>{fill(X.record, { n: c.best })}</span>
          <span>{fill(X.size, { min: d.min, max: d.max })}</span>
        </p>
      )}
      {!c && <p class="dex-stats small-text"><span>{X.sizeUnknown}</span></p>}
      <dl class="dex-facts small-text">
        <dt>{X.where}</dt>
        <dd><DepthMeter depth={d.depth} />{where}{d.sector && <> {fill(X.sector, { name: L.journey.sectors[d.sector].name })}</>}</dd>
        <dt>{X.how}</dt>
        <dd>{how}</dd>
        {d.rarity >= 3 && <><dt /><dd class="muted">{X.nearRare}</dd></>}
        {c && <><dt>{X.tip}</dt><dd><em>{X.tips[sel]}</em></dd></>}
        {ing && <><dt /><dd class="fish-gives"><PantryIcon item={ing} class="pt-ico" /> {fill(X.gives, { item: L.vorrat.items[ing].name })}</dd></>}
      </dl>
      {c && goldHow && <p class={`dex-gold small-text ${gold ? 'on' : ''}`}><span class={`dex-gold-dot ${gold ? 'on' : ''}`} aria-hidden="true">★</span><span>{gold ? L.dex.goldDone : fill(L.dex.goldHow, { how: goldHow })}</span></p>}
    </article>
  );
}

/** Das Angel-Lexikon als Buch (gleiches Fenster wie die anderen Sammelbücher). */
export function FishDex({ initial }: { initial?: FishId }) {
  return <DexBook book="fish" initial={initial ? `fish:${initial}` : undefined} />;
}

export function FishDexModal({ id }: { id?: FishId }) {
  return <DexModal book="fish" id={id ? `fish:${id}` : undefined} />;
}
