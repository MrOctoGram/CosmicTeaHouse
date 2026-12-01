// v1.22 „Ferne Gäste“: Oberfläche für Sektorgäste, Dreierkanne, Meisterrezepte, Traumpaare und Reisepass.
import { FAR_SPECIES, SPECIES, SpeciesId } from '../game/data';
import { hasArrived, speciesDef } from '../game/engine';
import {
  MASTERS, MasterDef, PAIRS, STAMPS, STAMP_SECTORS, farRumors, hasTrioPot, masterHintOpen, masterOnMenu, pairSpecies,
  sectorTreasure,
} from '../game/far';
import { game } from '../store';
import { GUESTS } from './art';
import { Modal } from './Modal';
import { useL } from './hooks';
import { closeModal } from './uistate';
import { CookieArt } from './Bakery';
import { DecorCup } from './Minigames';
import type { Dict } from '../i18n';

const INK = '#3B2A2F';

/** Kanne mit drei Tüllen. */
export function TrioPotArt({ class: cls }: { class?: string }) {
  const s = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  return (
    <svg class={cls} viewBox="0 0 120 100" aria-hidden="true">
      <path d="M30 52 q-18 -14 -24 -30 q8 0 12 6 q8 10 18 14" fill="#9CC08B" {...s} />
      <path d="M90 52 q18 -14 24 -30 q-8 0 -12 6 q-8 10 -18 14" fill="#F2B5B0" {...s} />
      <path d="M52 34 q-4 -18 8 -28 q12 10 8 28" fill="#A99BD6" {...s} />
      <ellipse cx="60" cy="62" rx="34" ry="28" fill="#FFF4CF" {...s} />
      <path d="M32 58 q28 10 56 0" fill="none" {...s} stroke-width="2" />
      <ellipse cx="60" cy="36" rx="16" ry="5" fill="#E9A23B" {...s} />
      <circle cx="60" cy="29" r="4" fill="#E9A23B" {...s} />
      <g fill="#E9A23B" stroke="none">
        <circle cx="48" cy="72" r="2.5" /><circle cx="60" cy="76" r="2.5" /><circle cx="72" cy="72" r="2.5" />
      </g>
      <path d="M8 14 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 z M108 12 l1.5 -4 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 z" fill="#E9A23B" {...s} stroke-width="1.5" />
    </svg>
  );
}

/** Erster Sektorgast, dessen erstes Kapitel gelesen ist (schenkt die Kanne). */
function trioGiver(): SpeciesId {
  return FAR_SPECIES.find((sp) => (game.readChapters[sp.id] ?? 0) >= 1)?.id ?? 'moths';
}

export function TrioModal() {
  const { L, fill } = useL();
  const F = L.ferne;
  return (
    <Modal title={F.trioTitle}>
      <div class="story trio-story" style={{ background: speciesDef(trioGiver()).tint }}>
        <TrioPotArt class="story-art trio-art" />
        <div>
          <p>{fill(F.trioText, { name: L.species[trioGiver()].regular })}</p>
          <p><strong>{F.trioMore}</strong></p>
        </div>
      </div>
      <button type="button" class="btn primary" onClick={closeModal}>{L.ui.continue}</button>
    </Modal>
  );
}

function masterRecipeLine(m: MasterDef, L: Dict): string {
  return [L.bases[m.base], L.temps[m.temp], ...m.ingredients.map((i) => L.ingredients[i])].join(' · ');
}

/** Meisterrezepte: entdeckt, als Rätselzettel oder noch verschlossen. */
export function MastersPage() {
  const { L, fill } = useL();
  const F = L.ferne;
  const found = game.far.found;
  return (
    <div class="far-page">
      <p>{F.masterIntro} <strong>{found.length}/{MASTERS.length}</strong></p>
      {!hasTrioPot(game) && <p class="far-note muted">{F.masterNeedsTrio} {F.masterHow.trio}</p>}
      <ul class="book">
        {MASTERS.map((m) => {
          const t = F.masters[m.id];
          const known = found.includes(m.id);
          const note = !known && masterHintOpen(game, m);
          return (
            <li key={m.id} class={`book-item master-item ${known ? 'known' : 'unknown'}`} style={known ? { background: '#FFF4CF', '--mc': m.color } : undefined}>
              <span class="master-head">
                <span class="master-dot" style={{ background: m.color }} aria-hidden="true" />
                <strong>{known || note ? t.name : L.ui.unknownRecipe}</strong>
                {known && masterOnMenu(game, m.id) && <span class="far-badge">{F.masterOn}</span>}
              </span>
              {known ? (<>
                <span class="muted">{masterRecipeLine(m, L)}</span>
                <span class="far-effect">{t.effect}</span>
                <span>{t.blurb}</span>
              </>) : note ? (<>
                <span class="far-riddle">{t.riddle}</span>
                <span class="muted">{t.effect}</span>
              </>) : (
                <span class="muted">{fill(F.masterLocked, { how: F.masterHow[m.hint as keyof typeof F.masterHow] })}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Traumpaare: Signatur plus Keksteig auf einem Platz der Tageskarte. */
export function PairsPage() {
  const { L, fill } = useL();
  const F = L.ferne;
  const got = game.far.pairs;
  return (
    <div class="far-page">
      <p>{F.pairsIntro} <strong>{got.length}/{PAIRS.length}</strong></p>
      <ul class="book">
        {PAIRS.map((p) => {
          const known = got.includes(p.id);
          const spId = pairSpecies(p);
          const sp = speciesDef(spId);
          const t = F.pairs[p.id as keyof typeof F.pairs];
          const metSp = hasArrived(game, spId) || game.far.met.includes(spId) || (game.readChapters[spId] ?? 0) > 0;
          return (
            <li key={p.id} class={`book-item pair-item ${known ? 'known' : 'unknown'}`} style={{ background: known ? sp.tint : undefined }}>
              <span class="pair-art" aria-hidden="true">
                {known && <DecorCup sigId={p.sig} class="pair-cup" />}
                <CookieArt dough={p.dough} shape="star" class={`pair-cookie ${known ? '' : 'dim'}`} />
              </span>
              <strong>{known ? t.name : L.ui.unknownRecipe}</strong>
              <span>{known ? t.desc : fill(F.pairUnknown, { species: metSp ? L.species[spId].name : '???', dough: L.v1.bakery.doughs[p.dough].name })}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Gerüchte aus der Ferne: wo die Sektorgäste leben und wie weit der Laden bekannt ist. */
export function RumorsSection() {
  const { L, fill } = useL();
  const F = L.ferne;
  return (
    <section class="far-section">
      <h3>{F.rumorsTitle}</h3>
      <p class="muted small-text">{F.rumorsIntro}</p>
      <ul class="rumor-list">
        {farRumors(game).map((r) => {
          const sp = SPECIES.find((x) => x.id === r.id)!;
          const G = GUESTS[r.id];
          const known = r.state === 'met' || r.state === 'friend';
          const sector = L.journey.sectors[r.sector].name;
          const text = r.state === 'far' ? fill(F.rumorFar, { sector, marks: r.marks })
            : r.state === 'near' ? fill(F.rumorNear, { sector })
            : r.state === 'met' ? fill(F.rumorMet, { n: Math.min(3, game.readChapters[r.id] ?? 0) })
            : F.rumorFriend;
          return (
            <li key={r.id} class={`rumor ${r.state}`}>
              <span class="rumor-art" style={{ background: known ? sp.tint : undefined }} aria-hidden="true">
                {known ? <G class="rumor-guest" /> : <span class="rumor-q">?</span>}
              </span>
              <div>
                <strong>{known ? `${L.species[r.id].regular} · ${L.species[r.id].name}` : fill(F.farFrom, { sector })}</strong>
                <span class="small-text">{text}</span>
                {r.state === 'friend' && <span class="small-text good-text">{fill(F.wandererHint, { ing: L.ingredients[sp.ingredients[0]] })}</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Reisepass: drei Stempel je Sektor, voller Sektor ergibt einen Schatz. */
export function PassportSection() {
  const { L, f } = useL();
  const F = L.ferne;
  const here = game.journey.sector;
  const stamps = game.far.stamps;
  return (
    <section class="far-section">
      <h3>{F.passTitle} <span class="muted small-text">{stamps.length}/{STAMPS.length}</span></h3>
      <p class="muted small-text">{F.passIntro}</p>
      <div class="pass-grid">
        {STAMP_SECTORS.map((sec) => {
          const treasure = sectorTreasure(game, sec);
          return (
            <div key={sec} class={`pass-page ${sec === here ? 'here' : ''} ${treasure ? 'full' : ''}`}>
              <div class="pass-head">
                <strong>{L.journey.sectors[sec].name}</strong>
                {sec === here && <span class="far-badge">{F.passHere}</span>}
              </div>
              <ul class="pass-stamps">
                {STAMPS.filter((st) => st.sector === sec).map((st) => {
                  const done = stamps.includes(st.id);
                  const [a, b] = st.progress(game);
                  return (
                    <li key={st.id} class={done ? 'done' : ''}>
                      <span class="stamp-mark" aria-hidden="true">{done ? '★' : ''}</span>
                      <span>
                        {F.stamps[st.id as keyof typeof F.stamps]}
                        {!done && sec === here && b > 1 && <span class="muted small-text"> ({f(a)}/{f(b)})</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p class={`pass-treasure small-text ${treasure ? 'good-text' : 'muted'}`}>
                <strong>{F.passTreasure}:</strong> {F.treasures[sec]} {treasure ? '✓' : ''}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function FarTab() {
  return (
    <div class="far-tab">
      <RumorsSection />
      <PassportSection />
    </div>
  );
}
