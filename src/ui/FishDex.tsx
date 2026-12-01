// v1.19.1 Angel-Lexikon: ein eigenes Nachschlagewerk wie ein Sammelbuch.
// Raster aller Fische (Silhouetten für noch nicht gefangene) und eine Detailseite mit Fundort und Tipps.
import { useState } from 'preact/hooks';
import { FISH, FishId, fishDef, fishingAvailable } from '../game/engine';
import { fishIngredient } from '../game/pantry';
import { game } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { FishArt } from './Fishing';
import { PantryIcon } from './Pantry';
import { closeModal } from './uistate';
import { openActivity } from './Activities';
import { PlaceIntro } from './Intro';
import { matches } from './collections';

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

export function FishDex({ initial }: { initial?: FishId }) {
  const { L, fill } = useL();
  const X = L.vorrat.lexicon;
  const caught = game.fishing.caught;
  const found = FISH.filter((f) => caught[f.id]).length;
  const [sel, setSel] = useState<FishId>(initial ?? (FISH.find((f) => caught[f.id]) ?? FISH[0]).id);
  const d = fishDef(sel);
  const i = FISH.findIndex((f) => f.id === sel);
  const c = caught[sel];
  const where = d.depth < 0.35 ? X.near : d.depth < 0.75 ? X.mid : X.far;
  const how = d.pull < 0.4 ? X.gentle : d.pull < 0.7 ? X.strong : X.wild;
  const ing = fishIngredient(sel);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'got' | 'missing'>('all');
  const shown = FISH.filter((f) => {
    const got = !!caught[f.id];
    if (filter === 'got' && !got) return false;
    if (filter === 'missing' && got) return false;
    return matches(q, got ? L.v1.fishing.fish[f.id].name : undefined, got ? L.v1.fishing.fish[f.id].desc : undefined, X.rarity[f.rarity], f.sector && L.journey.sectors[f.sector].name);
  });
  return (
    <div class="dex">
      <div class="dex-head">
        <strong>{fill(X.found, { n: found, total: FISH.length })}</strong>
        <span class="dex-bar" aria-hidden="true"><i style={{ width: `${(100 * found) / FISH.length}%` }} /></span>
        {found === FISH.length && <span class="good small-text">{X.complete}</span>}
      </div>
      <div class="search-row">
        <input type="search" class="search-input" value={q} placeholder={L.orient.searchFish} aria-label={L.orient.searchFish} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        <div class="chips" role="radiogroup">
          {(['all', 'got', 'missing'] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={filter === k} class={`chip ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>
              {k === 'all' ? L.orient.filterAll : k === 'got' ? L.orient.filterGot : L.orient.filterMissing}
            </button>
          ))}
        </div>
      </div>
      <div class="dex-body">
        <ul class="dex-grid" role="listbox" aria-label={X.title}>
          {shown.length === 0 && <li class="muted dex-none">{L.orient.noHits}</li>}
          {shown.map((f) => {
            const k = FISH.indexOf(f);
            const got = !!caught[f.id];
            return (
              <li key={f.id}>
                <button type="button" role="option" aria-selected={sel === f.id} class={`dex-cell r${f.rarity} ${got ? 'got' : 'unknown'} ${sel === f.id ? 'on' : ''}`}
                  onClick={() => { play('page'); setSel(f.id); }}>
                  <span class="dex-no">{num(k)}</span>
                  <FishArt id={f.id} silhouette={!got} class="dex-fish" />
                  <span class="dex-name">{got ? L.v1.fishing.fish[f.id].name : X.unknownName}</span>
                </button>
              </li>
            );
          })}
        </ul>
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
        </article>
      </div>
    </div>
  );
}

export function FishDexModal({ id }: { id?: FishId }) {
  const { L } = useL();
  const ready = fishingAvailable(game);
  return (
    <Modal title={L.vorrat.lexicon.title} wide>
      <PlaceIntro id="fishdex" help={false} />
      <FishDex initial={id} />
      <div class="row dex-foot">
        {ready && <button type="button" class="btn primary" onClick={() => { closeModal(); openActivity('fishing'); }}>{L.vorrat.lexicon.goFish}</button>}
        <button type="button" class="btn ghost" onClick={closeModal}>{L.ui.close}</button>
      </div>
    </Modal>
  );
}
