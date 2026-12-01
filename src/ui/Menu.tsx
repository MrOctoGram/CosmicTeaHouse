import { useEffect, useState } from 'preact/hooks';
import { BASE_IDS, BaseTea, IngredientId, Recipe, SIGNATURES, SPECIES, TEMP_IDS, Temp } from '../game/data';
import {
  bestMatch, brew, criticSatisfiedBy, hasArrived, ingredientSlotCount, matchScore, menuMultiplier, menuSlotCount,
  recipeKey, setMenuSlot, speciesDef, signatureFor, speciesShares, unlockedIngredients,
  Dough, PAIR_BONUS, PAIR_BONUS_BEST, isBestPair, jarFor, pairBonus, pairingMultiplier, setMenuCookie,
  normalizeRecipe, recipeMeetsWant, serveCritic, serveOrderWith,
} from '../game/engine';
import { game, notify } from '../store';
import { buzz, play, unlockAudio } from '../audio';
import { GUESTS } from './art';
import { Critic as CriticArt } from './art';
import { Modal } from './Modal';
import { useL } from './hooks';
import { ServeTarget, closeModal, criticLeaves, openModal, toast } from './uistate';
import { recipeName, recipeTags, sigText } from './text';
import { DecorCup } from './Minigames';
import { OrdersStrip, orderText } from './Orders';
import { CookieArt, JarStatus } from './Bakery';
import { DayBoard, TeaFactLine } from './Life';
import { markSeen, matches } from './collections';
import { potReact } from './PotMind';
import { MasterId, farHeard, hasTrioPot } from '../game/far';
import { MastersPage, PairsPage } from './Far';
import type { Dict } from '../i18n';

export function MenuPanel() {
  const { L, ft, fill, pct, lang } = useL();
  const slots = menuSlotCount(game);
  if (slots === 0) {
    return (
      <section class="card panel menu-panel" aria-labelledby="menu-title">
        <div class="panel-head"><h2 id="menu-title">{L.ui.menu}</h2></div>
        <DayBoard />
        <p class="muted">{L.ui.menuLocked}</p>
      </section>
    );
  }
  const shares = speciesShares(game);
  const k = menuMultiplier(game);
  const critic = game.critic;
  return (
    <section class="card panel menu-panel" aria-labelledby="menu-title">
      <div class="panel-head">
        <h2 id="menu-title">{L.ui.menu}</h2>
        <span class="good-text">{fill(L.ui.menuBonus, { n: k.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: 2, minimumFractionDigits: 2 }) })}</span>
        {pairingMultiplier(game) > 1 && <span class="good-text">{fill(L.kekse.pairTotal, { pct: pct(pairingMultiplier(game) - 1) })}</span>}
        <button type="button" class="btn small" onClick={() => openModal({ kind: 'brewing' })}>{L.ui.toBrewing}</button>
      </div>

      <DayBoard />
      <OrdersStrip />
      <JarStatus compact />

      {critic && (
        <div class="critic" role="status">
          <CriticArt width="44" height="44" />
          <div>
            <strong>{L.ui.critic}</strong>
            <span>{fill(L.ui.criticWants, { temp: L.temps[critic.temp], aroma: L.aromas[critic.aroma] })}</span>
            <span class="muted">{fill(L.ui.criticTime, { time: ft(critic.until - game.time) })}</span>
          </div>
          {!game.menu.some((r) => r && criticSatisfiedBy(critic, r)) && (
            <button type="button" class="btn small primary" onClick={() => openModal({ kind: 'brewing', serve: { kind: 'critic' } })}>{L.kritik.toBrew}</button>
          )}
        </div>
      )}

      <div class="slots">
        {game.menu.map((r, i) => (
          <div key={i} class={`slot ${r ? 'filled' : 'empty'}`}>
            {r ? (
              <>
                <button type="button" class="slot-main" onClick={() => openModal({ kind: 'brewing', slot: i })}>
                  <span class="slot-name">{recipeName(r, L)}</span>
                  <span class="slot-tags">{recipeTags(r, L)}</span>
                  <span class="slot-fit">
                    {SPECIES.filter((sp) => hasArrived(game, sp.id)).map((sp) => {
                      const m = matchScore(r, sp.id);
                      const isBest = bestMatch(game, sp.id).slot === i;
                      return (
                        <span key={sp.id} class={`fit ${isBest ? 'used' : ''}`} style={{ '--c': sp.color } as Record<string, string>}>
                          {fill(L.ui.likesBest, { name: L.species[sp.id].name, pct: pct(m) })}
                        </span>
                      );
                    })}
                  </span>
                  {critic && criticSatisfiedBy(critic, r) && <span class="good-text">★ {L.ui.critic}</span>}
                </button>
                <CookiePair slot={i} recipe={r} />
                <span class="slot-links">
                  {(() => {
                    const sig = signatureFor(r);
                    if (!sig || !game.discovered.includes(sig.id)) return null;
                    return <button type="button" class="link-btn" onClick={() => openModal({ kind: 'decorate', sig: sig.id })}>{game.decor[sig.id] ? L.mini.redecorate : L.mini.decorate}</button>;
                  })()}
                  <button type="button" class="link-btn" onClick={() => { setMenuSlot(game, i, null); notify(); }}>{L.ui.remove}</button>
                </span>
              </>
            ) : (
              <button type="button" class="slot-main" onClick={() => openModal({ kind: 'brewing', slot: i })}>
                <span class="slot-name">{L.ui.emptySlot}</span>
                <span class="slot-tags">{L.ui.toBrewing}</span>
              </button>
            )}
          </div>
        ))}
      </div>
      {game.bakery.jars.length > 0 && <p class="muted small-text">{L.kekse.pairHint}</p>}
      <p class="muted small-text">
        {SPECIES.filter((sp) => hasArrived(game, sp.id)).map((sp) => `${L.species[sp.id].name} ${pct(shares[sp.id])}`).join(' · ')}
      </p>
    </section>
  );
}

/** Keks zum Tee: Auswahl aus den Dosen im Keksregal. */
function CookiePair({ slot, recipe }: { slot: number; recipe: Recipe }) {
  const { L, fill, pct } = useL();
  const chosen = game.menuCookies?.[slot] ?? null;
  const options = [...new Set([...game.bakery.jars.map((j) => j.dough), ...(chosen ? [chosen] : [])])] as Dough[];
  if (!options.length) return null;
  const pick = (d: Dough | null) => { setMenuCookie(game, slot, d); play('page'); notify(); };
  const bonus = pairBonus(game, slot);
  return (
    <div class="pair-row" role="radiogroup" aria-label={L.kekse.pairPick}>
      <span class="pair-label">{L.kekse.pairTitle}</span>
      <button type="button" role="radio" aria-checked={!chosen} class={`chip pair-chip none ${!chosen ? 'on' : ''}`} onClick={() => pick(null)}>{L.kekse.pairNone}</button>
      {options.map((d) => {
        const j = jarFor(game, d);
        const best = isBestPair(recipe, d);
        return (
          <button key={d} type="button" role="radio" aria-checked={chosen === d} class={`chip pair-chip ${chosen === d ? 'on' : ''} ${best ? 'best' : ''}`} onClick={() => pick(d)}
            aria-label={L.v1.bakery.doughs[d].name}
            title={`${L.v1.bakery.doughs[d].name}: ${best ? fill(L.kekse.pairBest, { pct: pct(PAIR_BONUS_BEST) }) : fill(L.kekse.pairOk, { pct: pct(PAIR_BONUS) })}`}>
            <CookieArt dough={d} shape={j?.shape ?? 'star'} />{best && <span aria-hidden="true">♥</span>}
          </button>
        );
      })}
      {chosen && (bonus > 0
        ? <span class="pair-tag">{fill(bonus >= PAIR_BONUS_BEST ? L.kekse.pairBest : L.kekse.pairOk, { pct: pct(bonus) })}</span>
        : <span class="pair-tag empty">{L.kekse.pairEmpty}</span>)}
    </div>
  );
}

/** Alle Rezepte, die man schon kennt: entdeckte Signaturtees und „Meine Rezepte“, ohne Doppelte. */
function knownRecipes(): { recipe: Recipe; sig?: string }[] {
  const out: { recipe: Recipe; sig?: string }[] = [];
  const seen = new Set<string>();
  for (const sg of SIGNATURES) {
    if (!game.discovered.includes(sg.id)) continue;
    const r = normalizeRecipe({ base: sg.base, temp: sg.temp, ingredients: [...sg.ingredients] });
    seen.add(recipeKey(r));
    out.push({ recipe: r, sig: sg.id });
  }
  for (const r of game.myRecipes) {
    const k = recipeKey(r);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ recipe: r });
  }
  return out;
}

/** v1.13: Rezeptliste mit Eigenschaften (Temperatur, Aromen) und Markierung, ob es zum Wunsch passt. */
function RecipeList({ items, fits, onPick }: { items: { recipe: Recipe; sig?: string }[]; fits?: (r: Recipe) => boolean; onPick: (r: Recipe) => void }) {
  const { L } = useL();
  return (
    <ul class="recipe-list">
      {items.map(({ recipe, sig }) => {
        const ok = fits?.(recipe);
        return (
          <li key={recipeKey(recipe)}>
            <button type="button" class={`recipe-card ${ok ? 'fits' : ''}`} onClick={() => onPick(recipe)}>
              {sig && <DecorCup sigId={sig} class="recipe-cup" />}
              <span class="recipe-text">
                <strong>{sig ? sigText(sig, L).name : recipeName(recipe, L)}</strong>
                <small>{recipeTags(recipe, L)}</small>
              </span>
              {ok && <span class="fit-mark">✓ {L.kritik.fitMark}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** v1.13: Wunsch-Banner oben am Brühtisch: für wen, was, und ob der aktuelle Tee passt. */
function ServeBanner({ target, recipe, onServe }: { target: ServeTarget; recipe: Recipe; onServe: () => void }) {
  const { L, fill } = useL();
  if (target.kind === 'critic') {
    const c = game.critic;
    if (!c) return null;
    const ok = criticSatisfiedBy(c, normalizeRecipe(recipe));
    const p = { temp: L.temps[c.temp], aroma: L.aromas[c.aroma] };
    return (
      <div class={`serve-banner ${ok ? 'ok' : ''}`}>
        <CriticArt class="serve-face" mood={ok ? 'happy' : 'neutral'} />
        <div class="serve-text">
          <strong>{fill(L.kritik.serveFor, { name: L.kritik.criticName })}</strong>
          <span>{fill(L.kritik.wantsLine, { want: fill(L.kritik.criticWish, p) })}</span>
          <span class={ok ? 'good-text' : 'muted'}>{ok ? L.kritik.fits : fill(L.kritik.notYet, { missing: fill(L.kritik.criticMissing, p) })}</span>
        </div>
        <button type="button" class="btn primary" disabled={!ok} onClick={onServe}>{L.kritik.serveCritic}</button>
      </div>
    );
  }
  const o = game.orders.list.find((x) => x.id === target.id);
  if (!o) return null;
  const G = GUESTS[o.species];
  const ok = recipeMeetsWant(o.want, normalizeRecipe(recipe));
  const t = orderText(o, L, fill);
  return (
    <div class={`serve-banner ${ok ? 'ok' : ''}`}>
      <G class="serve-face" />
      <div class="serve-text">
        <strong>{fill(L.kritik.serveFor, { name: L.species[o.species].regular })}</strong>
        <span>{fill(L.kritik.wantsLine, { want: t.want })}</span>
        <span class={ok ? 'good-text' : 'muted'}>{ok ? L.kritik.fits : fill(L.kritik.notYet, { missing: t.missing })}</span>
      </div>
      <button type="button" class="btn primary" disabled={!ok} onClick={onServe}>{L.kritik.serve}</button>
    </div>
  );
}

/** Neues Meisterrezept: kurzes Fest mit Wirkung. */
function celebrateMaster(id: MasterId, L: Dict, fill: (t: string, v: Record<string, string | number>) => string) {
  play('discover');
  buzz([30, 50, 30]);
  toast(fill(L.ferne.masterToast, { name: L.ferne.masters[id].name, effect: L.ferne.masters[id].effect }), 'good', `master-${id}`);
}

export function Brewing({ slot, serve }: { slot?: number; serve?: ServeTarget }) {
  const { L, f, fill, pct } = useL();
  const initial: Recipe = (slot !== undefined && game.menu[slot]) || { base: 'white', temp: 'hot', ingredients: [] };
  const [base, setBase] = useState<BaseTea>(initial.base);
  const [temp, setTemp] = useState<Temp>(initial.temp);
  const [ings, setIngs] = useState<IngredientId[]>(initial.ingredients);
  const [pinned, setPinned] = useState<string | null>(null);
  const max = ingredientSlotCount(game);
  const recipe: Recipe = { base, temp, ingredients: ings };
  const available = unlockedIngredients(game);
  const slots = menuSlotCount(game);

  const toggle = (id: IngredientId) => {
    play('page');
    setIngs((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-max)));
  };

  const commit = (toSlot?: number) => {
    unlockAudio();
    const res = brew(game, recipe);
    if (toSlot !== undefined) setMenuSlot(game, toSlot, res.recipe);
    if (res.master) celebrateMaster(res.master, L, fill);
    if (res.newDiscovery && res.signature) {
      play('discover');
      toast(fill(L.ui.newSignature, { name: sigText(res.signature.id, L).name }), 'good');
      notify();
      closeModal();
      openModal({ kind: 'decorate', sig: res.signature.id });
      return;
    }
    play('buy');
    notify();
    if (toSlot !== undefined) closeModal();
  };

  // v1.13: Wunsch direkt servieren (Bestellung eines Stammgasts oder Monsieur Infusé).
  const target = serve && (serve.kind === 'critic' ? (game.critic ? serve : undefined) : (game.orders.list.some((o) => o.id === serve.id) ? serve : undefined));
  const fitsTarget = (r: Recipe): boolean => {
    if (!target) return false;
    const n = normalizeRecipe(r);
    if (target.kind === 'critic') return !!game.critic && criticSatisfiedBy(game.critic, n);
    const o = game.orders.list.find((x) => x.id === target.id);
    return !!o && recipeMeetsWant(o.want, n);
  };
  const load = (r: Recipe) => { play('page'); setBase(r.base); setTemp(r.temp); setIngs([...r.ingredients].slice(0, max)); };
  const doServe = () => {
    if (!target) return;
    unlockAudio();
    let brewed;
    if (target.kind === 'critic') {
      brewed = serveCritic(game, recipe);
      if (!brewed) { toast(L.kritik.wrongCritic); return; }
      criticLeaves('happy');
      play('discover');
      toast(L.kritik.servedCritic, 'good');
    } else {
      const o = game.orders.list.find((x) => x.id === target.id);
      const res = serveOrderWith(game, target.id, recipe);
      if (!res || !o) return;
      brewed = res.brewed;
      play('serve');
      potReact('served');
      buzz([20, 40, 20]);
      toast(fill(L.v1.orders.served, { name: L.species[o.species].regular, c: f(res.coins) }), 'good');
    }
    notify();
    closeModal();
    if (brewed.master) celebrateMaster(brewed.master, L, fill);
    if (brewed.newDiscovery && brewed.signature) {
      toast(fill(L.ui.newSignature, { name: sigText(brewed.signature.id, L).name }), 'good');
      openModal({ kind: 'decorate', sig: brewed.signature.id });
    }
  };
  const known = knownRecipes();
  const fitting = target ? known.filter((k) => fitsTarget(k.recipe)) : [];

  const openHints = SIGNATURES.filter((sg) => hasArrived(game, sg.species) && !game.discovered.includes(sg.id));
  const pinnedSig = openHints.find((sg) => sg.id === pinned);

  return (
    <Modal title={L.ui.brewing} wide>
      {target && (
        <>
          <ServeBanner target={target} recipe={recipe} onServe={doServe} />
          <div class="serve-book">
            <h4>{L.kritik.fromBook}</h4>
            {fitting.length ? <RecipeList items={fitting} fits={fitsTarget} onPick={load} /> : <p class="muted small-text">{L.kritik.noneFit}</p>}
          </div>
        </>
      )}
      {/* Rezept-Hinweise direkt beim Brühen: angetippter Hinweis bleibt oben stehen (wichtig auf dem Handy). */}
      <div class="brew-hints">
        {pinnedSig ? (
          <button type="button" class="hint-pinned" onClick={() => setPinned(null)} style={{ borderColor: speciesDef(pinnedSig.species).color }}>
            <span class="hint-dot" style={{ background: speciesDef(pinnedSig.species).color }} />
            <span><strong>{L.species[pinnedSig.species].name}:</strong> {sigText(pinnedSig.id, L).hint}</span>
            <span class="hint-x" aria-label={L.brewHints.unpin}>×</span>
          </button>
        ) : (
          <details class="hint-list" open={!target}>
            <summary>{openHints.length ? fill(L.brewHints.title, { n: openHints.length }) : L.brewHints.none}</summary>
            {openHints.length > 0 && <p class="small-text muted">{L.brewHints.pinHelp}</p>}
            <ul>
              {openHints.map((sg) => (
                <li key={sg.id}>
                  <button type="button" class="hint-chip" onClick={() => setPinned(sg.id)}>
                    <span class="hint-dot" style={{ background: speciesDef(sg.species).color }} />
                    <span><strong>{L.species[sg.species].name}:</strong> {sigText(sg.id, L).hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div class="brew">
        <div class="brew-pick">
          <fieldset>
            <legend>{L.ui.base}</legend>
            <div class="chips">
              {BASE_IDS.map((b) => (
                <button key={b} type="button" class={`chip ${base === b ? 'on' : ''}`} aria-pressed={base === b} onClick={() => { play('page'); setBase(b); }}>{L.bases[b]}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{L.ui.temp}</legend>
            <div class="chips">
              {TEMP_IDS.map((t) => (
                <button key={t} type="button" class={`chip ${temp === t ? 'on' : ''}`} aria-pressed={temp === t} onClick={() => { play('page'); setTemp(t); }}>{L.temps[t]}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{fill(L.ui.ingredients, { n: max })}</legend>
            <div class="chips">
              {available.map((i) => (
                <button key={i} type="button" class={`chip ${ings.includes(i) ? 'on' : ''}`} aria-pressed={ings.includes(i)} onClick={() => toggle(i)}>{L.ingredients[i]}</button>
              ))}
            </div>
          </fieldset>
        </div>
        <div class="brew-preview">
          <h3>{recipeName(recipe, L)}</h3>
          <p class="muted">{recipeTags(recipe, L)}</p>
          <h4>{L.ui.preview}</h4>
          <ul class="bars">
            {SPECIES.filter((sp) => hasArrived(game, sp.id)).map((sp) => {
              const m = matchScore(recipe, sp.id);
              return (
                <li key={sp.id}>
                  <span>{L.species[sp.id].name}</span>
                  <span class="bar"><span style={{ width: `${m * 100}%`, background: sp.color }} /></span>
                  <span class="bar-val">{pct(m)}</span>
                </li>
              );
            })}
          </ul>
          <div class="brew-actions">
            {Array.from({ length: slots }, (_, i) => (
              <button key={i} type="button" class={`btn ${slot === i ? 'primary' : ''}`} onClick={() => commit(i)}>{fill(L.ui.putOnSlot, { n: i + 1 })}</button>
            ))}
            <button type="button" class="btn ghost" onClick={() => commit()}>{L.ui.saveRecipe}</button>
            {(() => {
              const sig = signatureFor(recipe);
              if (!sig || !game.discovered.includes(sig.id)) return null;
              return <button type="button" class="btn pink" onClick={() => { closeModal(); openModal({ kind: 'decorate', sig: sig.id }); }}>{game.decor[sig.id] ? L.mini.redecorate : L.mini.decorate}</button>;
            })()}
          </div>
        </div>
      </div>
      <h3>{target ? L.kritik.allRecipes : L.ui.myRecipes}</h3>
      {known.length === 0 ? <p class="muted">{L.ui.noRecipes}</p> : <RecipeList items={known} fits={target ? fitsTarget : undefined} onPick={load} />}
    </Modal>
  );
}

export function RecipeBook({ page: start }: { page?: 'sigs' | 'masters' | 'pairs' }) {
  const { L } = useL();
  const [page, setPage] = useState<'sigs' | 'masters' | 'pairs'>(start ?? 'sigs');
  const showMasters = hasTrioPot(game) || game.far.found.length > 0;
  const pages = showMasters ? (['sigs', 'masters', 'pairs'] as const) : (['sigs', 'pairs'] as const);
  const names = { sigs: L.ferne.pageSigs, masters: L.ferne.pageMasters, pairs: L.ferne.pagePairs };
  return (
    <Modal title={L.ui.recipeBook} wide>
      <div class="chips tabbar" role="tablist">
        {pages.map((p) => (
          <button key={p} type="button" role="tab" aria-selected={page === p} class={`chip ${page === p ? 'on' : ''}`} onClick={() => setPage(p)}>{names[p]}</button>
        ))}
      </div>
      {page === 'sigs' ? <SignaturePage /> : page === 'masters' ? <MastersPage /> : <PairsPage />}
    </Modal>
  );
}

function SignaturePage() {
  const { L, fill } = useL();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'got' | 'missing'>('all');
  useEffect(() => { markSeen('recipes'); }, [game.discovered.length]);
  const visible = (sigId: string, spId: typeof SPECIES[number]['id']) => {
    const known = game.discovered.includes(sigId);
    if (filter === 'got' && !known) return false;
    if (filter === 'missing' && known) return false;
    if (!q.trim()) return true;
    const s = SIGNATURES.find((x) => x.id === sigId)!;
    const t = sigText(sigId, L);
    const arrived = hasArrived(game, spId);
    return matches(q, arrived ? L.species[spId].name : undefined, known ? t.name : undefined, known ? t.blurb : undefined, known ? recipeTags(s, L) : undefined, arrived && !known ? t.hint : undefined);
  };
  const groups = SPECIES.filter((sp) => farHeard(game, sp.id) && SIGNATURES.some((s) => s.species === sp.id && visible(s.id, sp.id)));
  return (
    <>
      <p>{L.ui.recipeBookBonus} <strong>{game.discovered.length}/{SIGNATURES.length}</strong></p>
      <div class="search-row">
        <input type="search" class="search-input" value={q} placeholder={L.orient.searchRecipes} aria-label={L.orient.searchRecipes} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        <div class="chips" role="radiogroup">
          {(['all', 'got', 'missing'] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={filter === k} class={`chip ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>
              {k === 'all' ? L.orient.filterAll : k === 'got' ? L.orient.filterGot : L.orient.filterMissing}
            </button>
          ))}
        </div>
      </div>
      {groups.length === 0 && <p class="muted">{L.orient.noHits}</p>}
      {groups.map((sp) => (
        <div key={sp.id} class="book-group">
          <h3 class="sp-head" style={{ '--sp': sp.color }}>
            {hasArrived(game, sp.id) || game.far.met.includes(sp.id) ? L.species[sp.id].name : '???'}
            {sp.sector && <span class="muted small-text sp-sub">{fill(L.ferne.farFrom, { sector: L.journey.sectors[sp.sector].name })}</span>}
          </h3>
          <ul class="book">
            {SIGNATURES.filter((s) => s.species === sp.id && visible(s.id, sp.id)).map((s) => {
              const known = game.discovered.includes(s.id);
              const t = sigText(s.id, L);
              return (
                <li key={s.id} class={`book-item ${known ? 'known' : 'unknown'}`} style={{ background: known ? sp.tint : undefined }}>
                  {known && <DecorCup sigId={s.id} class="book-cup" />}
                  <strong>{known ? t.name : L.ui.unknownRecipe}</strong>
                  {known ? (
                    <>
                      <span class="muted">{recipeTags(s, L)}</span>
                      <span>{t.blurb}</span>
                      <TeaFactLine sig={s.id} />
                      <button type="button" class={`btn small ${game.decor[s.id] ? 'ghost' : 'primary'}`} onClick={() => { closeModal(); openModal({ kind: 'decorate', sig: s.id }); }}>{game.decor[s.id] ? L.mini.redecorate : L.mini.decorate}</button>
                    </>
                  ) : hasArrived(game, sp.id) ? (
                    <span><em>{L.ui.hintLabel}:</em> {t.hint}</span>
                  ) : (
                    <span class="muted">{fill(L.ui.forSpecies, { name: '???' })}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}
