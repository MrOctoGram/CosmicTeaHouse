import { useState } from 'preact/hooks';
import { BASE_IDS, BaseTea, IngredientId, Recipe, SIGNATURES, SPECIES, TEMP_IDS, Temp } from '../game/data';
import {
  bestMatch, brew, criticSatisfiedBy, hasArrived, ingredientSlotCount, matchScore, menuMultiplier, menuSlotCount,
  recipeKey, setMenuSlot, speciesDef, signatureFor, speciesShares, unlockedIngredients,
  Dough, PAIR_BONUS, PAIR_BONUS_BEST, isBestPair, jarFor, pairBonus, pairingMultiplier, setMenuCookie,
} from '../game/engine';
import { game, notify } from '../store';
import { play, unlockAudio } from '../audio';
import { Critic as CriticArt } from './art';
import { Modal } from './Modal';
import { useL } from './hooks';
import { closeModal, openModal, toast } from './uistate';
import { recipeName, recipeTags, sigText } from './text';
import { DecorCup } from './Minigames';
import { OrdersStrip } from './Orders';
import { CookieArt, JarStatus } from './Bakery';
import { DayBoard, TeaFactLine } from './Life';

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

export function Brewing({ slot }: { slot?: number }) {
  const { L, fill, pct } = useL();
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

  const openHints = SIGNATURES.filter((sg) => hasArrived(game, sg.species) && !game.discovered.includes(sg.id));
  const pinnedSig = openHints.find((sg) => sg.id === pinned);

  return (
    <Modal title={L.ui.brewing} wide>
      {/* Rezept-Hinweise direkt beim Brühen: angetippter Hinweis bleibt oben stehen (wichtig auf dem Handy). */}
      <div class="brew-hints">
        {pinnedSig ? (
          <button type="button" class="hint-pinned" onClick={() => setPinned(null)} style={{ borderColor: speciesDef(pinnedSig.species).color }}>
            <span class="hint-dot" style={{ background: speciesDef(pinnedSig.species).color }} />
            <span><strong>{L.species[pinnedSig.species].name}:</strong> {sigText(pinnedSig.id, L).hint}</span>
            <span class="hint-x" aria-label={L.brewHints.unpin}>×</span>
          </button>
        ) : (
          <details class="hint-list" open>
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
      <h3>{L.ui.myRecipes}</h3>
      {game.myRecipes.length === 0 ? <p class="muted">{L.ui.noRecipes}</p> : (
        <div class="chips">
          {game.myRecipes.map((r) => (
            <button key={recipeKey(r)} type="button" class="chip recipe-chip" onClick={() => { setBase(r.base); setTemp(r.temp); setIngs(r.ingredients); }}>
              {recipeName(r, L)}
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}

export function RecipeBook() {
  const { L, fill } = useL();
  return (
    <Modal title={L.ui.recipeBook} wide>
      <p>{L.ui.recipeBookBonus} <strong>{game.discovered.length}/{SIGNATURES.length}</strong></p>
      {SPECIES.map((sp) => (
        <div key={sp.id} class="book-group">
          <h3 style={{ color: sp.color }}>{hasArrived(game, sp.id) ? L.species[sp.id].name : '???'}</h3>
          <ul class="book">
            {SIGNATURES.filter((s) => s.species === sp.id).map((s) => {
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
    </Modal>
  );
}
