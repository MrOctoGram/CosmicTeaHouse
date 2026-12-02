// v1.20 Sammelbücher: ein gemeinsames Buch-Fenster für Gäste, Kekse, Pflanzen und Fische.
// Links das Raster mit Nummern (Silhouetten, Neu-Marker, Goldstempel), rechts die aufgeschlagene Seite.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import {
  BOOKS, BookId, DexEntry, MASTER_TRAYS, COAL_TRAYS, MILESTONES, bookComplete, bookEntries, bookNews, bookProgress, entryGold, entryNew, entryState, markBookViewed, markViewed,
} from '../game/dex';
import { PlantId, plantDef, seedCount, plantsUnlocked } from '../game/herbarium';
import { SIGNATURES, SPECIES, STORY_CHAPTERS, SpeciesId } from '../game/data';
import { Dough, FISH, FishId, Shape, doughUnlocked, favorLevel, DOUGH_AROMAS, DOUGH_UNLOCK, SectorId, SECTORS, fishingAvailable } from '../game/engine';
import { HERB_UNLOCK } from '../game/pantry';
import { game, notify } from '../store';
import { play } from '../audio';
import { GUESTS, Critic, setGuestGear } from './art';
import { Bitterblatt, Kruemel, OpaOolong } from './characters';
import { CookieArt } from './Bakery';
import { FishArt } from './Fishing';
import { FishPage } from './FishDex';
import { PlantArt } from './PlantArt';
import { Modal } from './Modal';
import { useL } from './hooks';
import { closeModal, openModal } from './uistate';
import { openActivity } from './Activities';
import { starPath } from './stageArt';
import { clock } from './Minigames';

const INK = '#3B2A2F';
const num = (i: number) => String(i + 1).padStart(3, '0');
type L = ReturnType<typeof useL>['L'];

/** Rendert Gäste mit der Ausrüstung eines Sektors (Preact rendert der Reihe nach). */
function Gear({ sector, children }: { sector: SectorId; children?: ComponentChildren }) {
  setGuestGear(sector);
  return <>{children}</>;
}

// ---------- Kleine Zeichnungen ----------

function Unknown({ class: cls }: { class?: string }) {
  return (
    <svg class={cls} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="52" r="30" fill={INK} opacity="0.16" />
      <text x="50" y="64" text-anchor="middle" font-size="34" font-weight="800" fill={INK} opacity="0.35" font-family="Fredoka, sans-serif">?</text>
    </svg>
  );
}

/** Earl, die Gewächshausschnecke (gleiche Linien wie in der Szene). */
export function EarlArt({ class: cls }: { class?: string }) {
  return (
    <svg class={cls} viewBox="-12 -50 76 56" aria-hidden="true">
      <g stroke={INK} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
        <path d="M-4 0 q-4 -10 6 -12 h38 q8 0 10 -8 l3 -12 M48 -20 l7 -10" fill="#B5CF8E" />
        <circle cx="50" cy="-33" r="2.5" fill={INK} stroke="none" /><circle cx="56" cy="-31" r="2.5" fill={INK} stroke="none" />
        <path d="M-6 0 h52 q4 0 4 -4" fill="none" />
        <circle cx="16" cy="-20" r="18" fill="#E9A23B" />
        <path d="M16 -20 m-10 0 a10 10 0 1 1 10 10 a6 6 0 1 1 -6 -6" fill="none" stroke-width="2" />
        <circle cx="42" cy="-14" r="1.6" fill={INK} stroke="none" />
      </g>
    </svg>
  );
}

function Sparkles() {
  return (
    <g fill="#FFF3B0" stroke={INK} stroke-width="2" stroke-linejoin="round">
      <path d={starPath(18, 22, 9)} /><path d={starPath(84, 34, 7)} /><path d={starPath(76, 12, 5)} />
    </g>
  );
}

/** Sternstaub-Gast: der Gast in einem goldenen Schein mit Funkeln. */
function ShinyGuest({ sp, class: cls }: { sp: SpeciesId; class?: string }) {
  const G = GUESTS[sp];
  return (
    <span class={`dex-shiny ${cls ?? ''}`}>
      <svg class="dex-shiny-glow" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="46" fill="#FFE08A" fill-opacity="0.55" /><Sparkles /></svg>
      <Gear sector="home"><G class="dex-shiny-art" v={2} /></Gear>
    </span>
  );
}

/** Besondere Kekse. */
function SpecialCookie({ kind: k, class: cls }: { kind: string; class?: string }) {
  if (k === 'coal') return <CookieArt dough="choco" shape="planet" p={1.3} class={cls} />;
  return (
    <svg class={cls} viewBox="-26 -24 52 48" aria-hidden="true">
      {k === 'lucky' && (<g stroke={INK} stroke-width="2.4" stroke-linejoin="round">
        <path d="M-20 6 q2 -22 20 -22 q18 0 20 22 q-10 -8 -20 -2 q-10 -6 -20 2 z" fill="#E3A857" />
        <path d="M-4 -2 l20 -14 l4 6 l-20 12 z" fill="#FFFFFF" /><path d="M2 -6 l10 -7" stroke="#C8693F" stroke-width="1.6" />
      </g>)}
      {k === 'gold' && (<g stroke={INK} stroke-width="2.4" stroke-linejoin="round">
        <circle r="17" fill="#FFD34D" /><circle r="11" fill="none" stroke="#E9A23B" stroke-width="2" />
        <path d={starPath(0, 0, 7)} fill="#FFF3B0" stroke-width="1.6" />
        <path d={starPath(18, -16, 5)} fill="#FFF3B0" stroke-width="1.4" />
      </g>)}
      {k === 'wish' && (<g stroke={INK} stroke-width="2.4" stroke-linejoin="round">
        <circle cx="-4" cy="6" r="15" fill="#E3A857" />
        <circle cx="-9" cy="2" r="1.8" fill="#F2B5B0" stroke="none" /><circle cx="0" cy="8" r="1.8" fill="#F2B5B0" stroke="none" /><circle cx="-6" cy="12" r="1.6" fill="#F2B5B0" stroke="none" />
        <path d="M8 -16 h16 v12 h-8 l-4 4 v-4 h-4 z" fill="#FFFFFF" />
        <path d="M16 -7 q-5 -3 -4 -6 q2 -2 4 1 q2 -3 4 -1 q1 3 -4 6 z" fill="#E86A3A" stroke-width="1.2" />
      </g>)}
    </svg>
  );
}

/** Bild eines Eintrags; `big` für die aufgeschlagene Seite. */
export function EntryArt({ e, state, big }: { e: DexEntry; state: 'unknown' | 'seen' | 'got'; big?: boolean }) {
  const cls = big ? 'dex-big' : 'dex-art';
  const gold = entryGold(game, e);
  if (e.book === 'fish') return <FishArt id={e.key as FishId} silhouette={state !== 'got'} class={big ? 'dex-big' : 'dex-fish'} />;
  if (e.book === 'plants') return <PlantArt id={e.key as PlantId} silhouette={state !== 'got'} gold={big && gold} class={cls} />;
  if (state === 'unknown') return <Unknown class={cls} />;
  const faded = state === 'seen' ? ' dex-faded' : '';
  if (e.book === 'cookies') {
    if (e.key.includes('-')) {
      const [d, sh] = e.key.split('-') as [Dough, Shape];
      return <span class={`dex-cookie${faded}`}><CookieArt dough={d} shape={sh} p={0.85} class={cls} /></span>;
    }
    return <span class={`dex-cookie${faded}`}><SpecialCookie kind={e.key} class={cls} /></span>;
  }
  // Gäste
  if (e.key.startsWith('shiny-')) return <span class={faded}><ShinyGuest sp={e.key.slice(6) as SpeciesId} class={cls} /></span>;
  const sp = SPECIES.find((x) => x.id === e.key);
  if (sp) { const G = GUESTS[sp.id]; return <span class={`dex-guest${faded}`}><Gear sector="home"><G class={cls} /></Gear></span>; }
  const art = e.key === 'critic' ? <Critic class={cls} /> : e.key === 'bitter' ? <Bitterblatt class={cls} mood={bookStateSoft()} />
    : e.key === 'kruemel' ? <Kruemel class={cls} /> : e.key === 'opa' ? <OpaOolong class={cls} /> : <EarlArt class={cls} />;
  return <span class={`dex-guest${faded}`}>{art}</span>;
}
const bookStateSoft = () => (game.story.main >= 8 ? 'soft' : 'grim');

/** Name eines Eintrags (auch für Hinweise). */
export function entryName(L: L, fill: (t: string, p: Record<string, string | number>) => string, e: DexEntry): string {
  const D = L.dex;
  if (e.book === 'fish') return L.v1.fishing.fish[e.key as FishId].name;
  if (e.book === 'plants') return D.plants.list[e.key as PlantId].name;
  if (e.book === 'cookies') return e.key.includes('-') ? L.v1.bakery.cookies[e.key as keyof typeof L.v1.bakery.cookies] : D.cookies.special[e.key as keyof typeof D.cookies.special].name;
  if (e.key.startsWith('shiny-')) return fill(D.guests.shinyName, { name: L.species[e.key.slice(6) as SpeciesId].name });
  if (SPECIES.some((x) => x.id === e.key)) return L.species[e.key as SpeciesId].name;
  return D.guests.special[e.key as keyof typeof D.guests.special].name;
}

// ---------- Seiten ----------

function Facts({ children }: { children?: ComponentChildren }) {
  return <dl class="dex-facts small-text">{children}</dl>;
}

function GoldRow({ e, how }: { e: DexEntry; how: string }) {
  const { L, fill } = useL();
  const gold = entryGold(game, e);
  return (
    <p class={`dex-gold small-text ${gold ? 'on' : ''}`}>
      <GoldStamp on={gold} />
      <span>{gold ? L.dex.goldDone : fill(L.dex.goldHow, { how })}</span>
    </p>
  );
}

function GoldStamp({ on }: { on: boolean }) {
  return (
    <svg class={`dex-stamp ${on ? 'on' : ''}`} viewBox="-12 -12 24 24" aria-hidden="true">
      <circle r="10" fill={on ? '#FFD34D' : 'none'} stroke={on ? INK : 'currentColor'} stroke-width="2" stroke-dasharray={on ? undefined : '3 3'} />
      {on && <path d={starPath(0, 0, 6)} fill="#FFF3B0" stroke={INK} stroke-width="1.4" stroke-linejoin="round" />}
    </svg>
  );
}

function GuestPage({ e, state }: { e: DexEntry; state: string }) {
  const { L, fill, f } = useL();
  const D = L.dex.guests;
  const sp = SPECIES.find((x) => x.id === e.key);
  if (sp) {
    const got = state === 'got';
    const sigs = SIGNATURES.filter((g) => g.species === sp.id);
    return (<>
      <p class="dex-desc">{D.species.desc[sp.id]}</p>
      {state === 'unknown' ? <p class="muted small-text">{sp.sector ? fill(L.ferne.rumorFar, { sector: L.journey.sectors[sp.sector].name, marks: sp.marks ?? 0 }) : fill(D.species.hint, { n: f(sp.threshold) })}</p> : (
        <Facts>
          <dt>{D.home}</dt><dd>{L.temps[sp.temp]}</dd>
          <dt>{D.likes}</dt><dd>{got ? sp.likes.map((a) => L.aromas[a]).join(', ') : <span class="muted">{D.secret}</span>}</dd>
          <dt>{D.dislikes}</dt><dd>{got ? sp.dislikes.map((a) => L.aromas[a]).join(', ') : <span class="muted">{D.secret}</span>}</dd>
          <dt>{D.teas}</dt>
          <dd class="dex-teas">{sigs.map((g) => { const k = game.discovered.includes(g.id); return <span key={g.id} class={k ? 'on' : ''}>{k ? '✓ ' : '· '}{k ? L.signatures[g.id as keyof typeof L.signatures].name : '???'}</span>; })}</dd>
        </Facts>
      )}
      {got && (
        <p class="dex-stats small-text">
          <span>{fill(D.favor, { n: favorLevel(game, sp.id) })}</span>
          <span>{fill(D.served, { n: f(Math.floor(game.cups[sp.id])) })}</span>
          <span>{fill(D.orders, { n: game.orders.bySpecies[sp.id] ?? 0 })}</span>
          <span>{fill(D.chapters, { n: Math.min(STORY_CHAPTERS, game.readChapters[sp.id]), total: STORY_CHAPTERS })}</span>
        </p>
      )}
      {state !== 'unknown' && (
        <div class="dex-wardrobe">
          <span class="small-text muted">{D.wardrobe}</span>
          <span class="album-sectors">
            {SECTORS.map((x) => {
              const on = game.album.gear.includes(`${sp.id}:${x}`);
              const G = GUESTS[sp.id];
              return (
                <span key={x} class={`album-sector ${on ? 'on' : ''}`} title={L.journey.sectors[x].name}>
                  {on ? <Gear sector={x}><G class="album-mini" /></Gear> : <span class="album-q">?</span>}
                  <small>{L.journey.sectors[x].name}</small>
                </span>
              );
            })}
            <Gear sector={game.journey.sector} />
          </span>
        </div>
      )}
      {state !== 'unknown' && <GoldRow e={e} how={D.species.gold} />}
    </>);
  }
  if (e.key.startsWith('shiny-')) {
    const n = game.dex.shiny[e.key.slice(6) as SpeciesId] ?? 0;
    return (<>
      <p class="dex-desc">{D.shinyDesc}</p>
      {state === 'got' ? <p class="dex-stats small-text"><span>{fill(D.sketched, { n })}</span></p> : <p class="muted small-text">{D.shinyHint}</p>}
      {state === 'got' && <GoldRow e={e} how={D.shinyGold} />}
    </>);
  }
  const S = D.special[e.key as keyof typeof D.special];
  return (<>
    {state === 'got' ? <p class="dex-desc">{S.desc}</p> : <p class="muted small-text">{S.hint}</p>}
    {state === 'got' && <GoldRow e={e} how={S.gold} />}
  </>);
}

function CookiePage({ e, state }: { e: DexEntry; state: string }) {
  const { L, fill } = useL();
  const D = L.dex.cookies;
  if (e.key.includes('-')) {
    const [d, sh] = e.key.split('-') as [Dough, Shape];
    const st = game.dex.cookies[e.key];
    const by = game.dex.wishBy[d] ?? [];
    const open = doughUnlocked(game, d);
    return (<>
      <Facts>
        <dt>{D.effect}</dt><dd>{L.v1.bakery.doughs[d].effect} · {L.v1.bakery.shapes[sh].effect}</dd>
        <dt>{D.pair}</dt><dd>{DOUGH_AROMAS[d].map((a) => L.aromas[a]).join(', ')}</dd>
        {state === 'got' && <><dt>{D.orderedBy}</dt><dd>{by.length ? by.map((s) => L.species[s].regular).join(', ') : <span class="muted">{D.nobody}</span>}</dd></>}
      </Facts>
      {state === 'got' && st && <p class="dex-stats small-text"><span>{fill(D.baked, { n: st.n })}</span><span>{fill(D.biggest, { n: st.best })}</span></p>}
      {state !== 'got' && <p class="muted small-text">{open ? fill(D.hintDough, { dough: L.v1.bakery.doughs[d].name, shape: L.v1.bakery.shapes[sh].name }) : fill(D.hintLocked, { how: fill(L.vorrat.doughHerbs, { n: DOUGH_UNLOCK[d], h: HERB_UNLOCK[d] }) })}</p>}
      {state === 'got' && <GoldRow e={e} how={fill(D.gold, { n: MASTER_TRAYS })} />}
    </>);
  }
  const S = D.special[e.key as keyof typeof D.special];
  return (<>
    {state === 'got' ? <p class="dex-desc">{S.desc}</p> : <p class="muted small-text">{fill(S.hint, { n: e.key === 'coal' ? COAL_TRAYS : MASTER_TRAYS })}</p>}
    {state === 'got' && <GoldRow e={e} how={S.gold} />}
  </>);
}

function plantOrigin(L: L, fill: (t: string, p: Record<string, string | number>) => string, id: PlantId): string {
  const d = plantDef(id);
  const S = L.dex.plants.src;
  if (d.src === 'guest' && d.species) return fill(S.guest, { name: L.species[d.species].regular });
  if (d.src === 'journey' && d.sector) return fill(S.journey, { name: L.journey.sectors[d.sector].name });
  if (d.src === 'cross' && d.parents) {
    const known = d.parents.every((p) => game.dex.got.includes(`plants:${p}`));
    return known ? fill(S.cross, { a: L.dex.plants.list[d.parents[0]].name, b: L.dex.plants.list[d.parents[1]].name }) : L.dex.plants.parentsUnknown;
  }
  return S[d.src as 'garden' | 'weeds' | 'story'];
}

function PlantPage({ e, state }: { e: DexEntry; state: string }) {
  const { L, fill } = useL();
  const D = L.dex.plants;
  const id = e.key as PlantId;
  const d = plantDef(id);
  const g = game.plants.grown[id];
  return (<>
    {state === 'got' ? <p class="dex-desc">{D.list[id].desc}</p> : null}
    <Facts>
      <dt>{d.src === 'cross' ? D.parents : D.origin}</dt><dd>{plantOrigin(L, fill, id)}</dd>
      {state !== 'unknown' && <><dt /><dd>{fill(D.minutes, { t: clock(d.minutes * 60) })}</dd></>}
      {seedCount(game, id) > 0 && <><dt /><dd>{fill(D.have, { n: seedCount(game, id) })}</dd></>}
    </Facts>
    {state === 'got' && g && <p class="dex-stats small-text"><span>{fill(D.grown, { n: g.n })}</span>{g.gold > 0 && <span>{fill(D.goldBlooms, { n: g.gold })}</span>}</p>}
    {state === 'got' && <GoldRow e={e} how={D.gold} />}
  </>);
}

function Page({ e, idx }: { e: DexEntry; idx: number }) {
  const { L, fill } = useL();
  const state = entryState(game, e);
  const name = state === 'unknown' ? L.dex.unknownName : entryName(L, fill, e);
  if (e.book === 'fish') return <FishPage id={e.key as FishId} gold={entryGold(game, e)} goldHow={L.dex.fish.gold} />;
  const rarity = e.book === 'plants' ? plantDef(e.key as PlantId).tier : 0;
  return (
    <article class={`dex-page card book-${e.book} ${state}`} aria-live="polite">
      <div class="dex-pic">
        <EntryArt e={e} state={state} big />
        {entryGold(game, e) && <span class="dex-pic-stamp"><GoldStamp on /></span>}
      </div>
      <div class="dex-title">
        <span class="dex-no">{fill(L.dex.no, { n: num(idx) })} · {L.dex.state[state]}</span>
        <h3>{name}</h3>
        {rarity > 0 && <span class="stars" title={L.vorrat.lexicon.rarity[rarity as 1 | 2 | 3 | 4]}>{'★'.repeat(rarity)}<small> {L.vorrat.lexicon.rarity[rarity as 1 | 2 | 3 | 4]}</small></span>}
      </div>
      {e.book === 'guests' && <GuestPage e={e} state={state} />}
      {e.book === 'cookies' && <CookiePage e={e} state={state} />}
      {e.book === 'plants' && <PlantPage e={e} state={state} />}
    </article>
  );
}

// ---------- Kopf: Fortschritt, Meilensteine, Belohnung ----------

function BookHead({ book }: { book: BookId }) {
  const { L, fill } = useL();
  const p = bookProgress(game, book);
  const done = bookComplete(game, book);
  return (
    <div class={`dex-head book-${book}`}>
      <div class="dex-head-row">
        <strong>{fill(L.dex.progress, { n: p.got, total: p.total })}</strong>
        <span class="dex-bar" aria-hidden="true"><i style={{ width: `${(100 * p.got) / p.total}%` }} />{MILESTONES.slice(0, 3).map((m) => <b key={m} style={{ left: `${m}%` }} />)}</span>
        <span class="dex-goldcount small-text"><GoldStamp on={p.gold > 0} /> {fill(L.dex.goldCount, { n: p.gold })}</span>
      </div>
      <ol class="dex-ms" aria-label={L.dex.milestones}>
        {MILESTONES.map((m) => {
          const on = game.dex.ms.includes(`${book}:${m}`);
          return (
            <li key={m} class={`${on ? 'on' : ''} ${m === 100 ? 'last' : ''}`}>
              <span class="dex-ms-pct">{fill(L.dex.milestone, { pct: m })}</span>
              <span class="small-text">{m === 100 ? L.dex.milestoneReward : L.dex.milestoneBonus}</span>
            </li>
          );
        })}
      </ol>
      <p class={`dex-reward small-text ${done ? 'on' : ''}`}><strong>{done ? L.dex.rewardDone : L.dex.rewardTitle}:</strong> {L.dex.rewards[book]}</p>
    </div>
  );
}

type Filter = 'all' | 'missing' | 'gold';

/** Ein Sammelbuch: Kopf, Filter, Raster und Seite. */
export function DexBook({ book, initial }: { book: BookId; initial?: string }) {
  const { L, fill } = useL();
  const all = bookEntries(book);
  const [filter, setFilter] = useState<Filter>('all');
  const firstGot = all.find((e) => entryState(game, e) === 'got') ?? all[0];
  const [sel, setSel] = useState<string>(initial && all.some((e) => e.id === initial) ? initial : firstGot.id);
  useEffect(() => { if (!all.some((e) => e.id === sel)) setSel(firstGot.id); }, [book]);
  const cur = all.find((e) => e.id === sel) ?? all[0];
  useEffect(() => { markViewed(game, cur.id); }, [cur.id]);
  const list = all.filter((e) => filter === 'all' || (filter === 'missing' ? entryState(game, e) !== 'got' : entryState(game, e) === 'got' && !entryGold(game, e)));
  const news = bookNews(game, book);
  const go = (dir: number) => {
    const i = all.indexOf(cur);
    const n = all[(i + dir + all.length) % all.length];
    play('page');
    setSel(n.id);
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') { ev.preventDefault(); go(1); }
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') { ev.preventDefault(); go(-1); }
  };
  return (
    <div class={`dex book-${book}`}>
      <BookHead book={book} />
      <div class="dex-tools">
        <div class="chips" role="group">
          {(['all', 'missing', 'gold'] as Filter[]).map((k) => (
            <button key={k} type="button" class={`chip small ${filter === k ? 'on' : ''}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {k === 'all' ? L.dex.filterAll : k === 'missing' ? L.dex.filterMissing : L.dex.filterGold}
            </button>
          ))}
        </div>
        {news > 0 && <button type="button" class="btn small ghost" onClick={() => { markBookViewed(game, book); notify(); }}>{L.dex.allSeen} <span class="news-tag">{news}</span></button>}
      </div>
      <div class="dex-body">
        <ul class="dex-grid" role="listbox" aria-label={L.dex.books[book].title} tabIndex={0} onKeyDown={onKey}>
          {list.map((e) => {
            const k = all.indexOf(e);
            const state = entryState(game, e);
            const gold = entryGold(game, e);
            const rare = e.book === 'fish' ? FISH.find((x) => x.id === e.key)!.rarity : e.book === 'plants' ? plantDef(e.key as PlantId).tier : 1;
            return (
              <li key={e.id}>
                <button type="button" role="option" aria-selected={sel === e.id} class={`dex-cell r${rare} ${state === 'got' ? 'got' : state} ${sel === e.id ? 'on' : ''} ${gold ? 'gold' : ''} ${e.key.startsWith('shiny-') ? 'shiny' : ''}`}
                  onClick={() => { play('page'); setSel(e.id); }}>
                  <span class="dex-no">{num(k)}</span>
                  {entryNew(game, e) && <span class="dex-new">{L.dex.newTag}</span>}
                  {gold && <span class="dex-cell-stamp"><GoldStamp on /></span>}
                  <span class="dex-plate"><EntryArt e={e} state={state} /></span>
                  <span class="dex-name">{state === 'unknown' ? L.dex.unknownName : entryName(L, fill, e)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div class="dex-side">
          <Page e={cur} idx={all.indexOf(cur)} />
          <div class="dex-flip">
            <button type="button" class="btn small ghost" aria-label={L.dex.prev} onClick={() => go(-1)}>‹</button>
            <span class="small-text muted">{fill(L.dex.no, { n: num(all.indexOf(cur)) })} / {num(all.length - 1)}</span>
            <button type="button" class="btn small ghost" aria-label={L.dex.next} onClick={() => go(1)}>›</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Buchrücken im Regal (Tabs). */
export function BookSpines({ book, onPick }: { book: BookId; onPick: (b: BookId) => void }) {
  const { L } = useL();
  return (
    <div class="dex-spines" role="tablist" aria-label={L.dex.shelf}>
      {BOOKS.map((b) => {
        const p = bookProgress(game, b);
        const news = bookNews(game, b);
        return (
          <button key={b} type="button" role="tab" aria-selected={book === b} class={`dex-spine book-${b} ${book === b ? 'on' : ''} ${bookComplete(game, b) ? 'done' : ''} ${p.gold === p.total ? 'gilded' : ''}`}
            onClick={() => { play('page'); onPick(b); }}>
            <span class="dex-spine-title">{L.dex.books[b].title}</span>
            <small>{p.got}/{p.total}</small>
            {news > 0 && <span class="news-tag">{news}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function DexModal({ book: initial, id }: { book?: BookId; id?: string }) {
  const { L } = useL();
  const [book, setBook] = useState<BookId>(initial ?? 'guests');
  useEffect(() => { if (initial) setBook(initial); }, [initial]);
  return (
    <Modal title={L.dex.shelf} wide>
      <BookSpines book={book} onPick={setBook} />
      <DexBook key={book} book={book} initial={book === initial ? id : undefined} />
      <div class="row dex-foot">
        {book === 'plants' && plantsUnlocked(game) && <button type="button" class="btn primary" onClick={() => { closeModal(); openModal({ kind: 'planter' }); }}>{L.dex.plants.open}</button>}
        {book === 'fish' && fishingAvailable(game) && <button type="button" class="btn primary" onClick={() => { closeModal(); openActivity('fishing'); }}>{L.vorrat.lexicon.goFish}</button>}
        <button type="button" class="btn ghost" onClick={closeModal}>{L.ui.close}</button>
      </div>
    </Modal>
  );
}

/** Für andere Stellen: Zahl aller frischen Einträge (Neu-Marker am Knopf). */
export function dexNewsTotal(): number {
  return BOOKS.reduce((a, b) => a + bookNews(game, b), 0);
}
