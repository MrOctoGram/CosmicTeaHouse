// v1.21 Komfort: Postkarten, Rückkehr-Zusammenfassung mit „Alles einsammeln“, Tastenkürzel, „Als Nächstes“ und genaue Zahlen.
import { useEffect, useState } from 'preact/hooks';
import { BUILDINGS, SPECIES, SpeciesId } from '../game/data';
import { buildingCost, buildingUnlocked, fishingUnlocked, journeyVisible, kitchenUnlocked, greenhouseUnlocked, regularPresent, speciesDef, tps } from '../game/engine';
import { CELLAR_MAX_STAGE, cellarNews, cellarStage, cellarUnlocked, openTea } from '../game/cellar';
import { TALENT_TREES, talentFree } from '../game/talents';
import { postcardMessage, postcardReady, readPostcard } from '../game/postcards';
import { daySeed } from '../life';
import { game, notify, settings } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { GUESTS } from './art';
import { Postcard } from './Life';
import { readyActivities } from './Activities';
import { albumNews } from './collections';
import { harborUnlocked, waitingTrips } from '../game/expeditions';
import { ModalState, closeModal, openModal, toast, ui } from './uistate';
import { fmtDecimal } from '../i18n/numbers';

const today = () => daySeed(new Date());

/** Stammgäste, deren Postkarte am Tresen hängt (wie in CounterTraces). */
export function postcardSpecies(): SpeciesId[] {
  return SPECIES.filter((sp) => regularPresent(game, sp.id) && game.readChapters[sp.id] >= 1).map((sp) => sp.id);
}
export const freshPostcards = () => postcardSpecies().filter((sp) => postcardReady(game, sp, today()));

export function PostcardModal({ species }: { species: SpeciesId }) {
  const { L, f, fill } = useL();
  const K = L.komfort.postcard;
  const day = today();
  // Beim Öffnen einmal am Tag das Trinkgeld gutschreiben (genau einmal je geöffnetem Fenster).
  const [tip] = useState(() => readPostcard(game, species, day));
  useEffect(() => { if (tip > 0) { play('star'); notify(); } }, []);
  const G = GUESTS[species];
  const sp = speciesDef(species);
  const name = L.species[species].regular;
  const msg = K.messages[species][postcardMessage(game.readChapters[species] ?? 1, day)];
  return (
    <Modal title={fill(K.title, { name })}>
      <div class="pc-card" style={{ '--tint': sp.tint, '--sp': sp.color }}>
        <div class="pc-front" aria-hidden="true"><G class="pc-guest" /><Postcard sp={species} tilt={-4} /></div>
        <div class="pc-back">
          <p class="pc-msg">{msg}</p>
          <p class="pc-from">{fill(K.from, { name })}</p>
        </div>
      </div>
      <p class={tip > 0 ? 'good' : 'muted'}><strong>{tip > 0 ? fill(K.tip, { n: f(tip) }) : K.tipDone}</strong></p>
      <button type="button" class="btn primary" onClick={closeModal}>{L.ui.continue}</button>
    </Modal>
  );
}

/** Alles, was sich während der Abwesenheit angesammelt hat, mit Knopf zum Hingehen. */
export function WelcomeSummary() {
  const { L, f, fill } = useL();
  const W = L.komfort.welcome;
  const now = Date.now();
  const cards = freshPostcards();
  const legends = cellarUnlocked(game) ? game.cellar.slots.filter((x) => x && cellarStage(x, now) >= CELLAR_MAX_STAGE).length : 0;
  const matured = cellarUnlocked(game) ? cellarNews(game, now) : 0;
  const games = readyActivities();
  const talents = TALENT_TREES.reduce((a, t) => a + Math.max(0, talentFree(game, t)), 0);
  const news = albumNews();
  const trips = waitingTrips(game, now);
  const rows: [string, ModalState | 'harbor' | null][] = [];
  if (legends > 0) rows.push([fill(W.cellarLegend, { n: legends }), { kind: 'cellar' }]);
  else if (matured > 0) rows.push([fill(W.cellar, { n: matured }), { kind: 'cellar' }]);
  if (trips > 0) rows.push([fill(L.expe.welcomeBack, { n: trips }), 'harbor']);
  if (cards.length > 0) rows.push([fill(W.postcards, { n: cards.length }), { kind: 'postcard', species: cards[0] }]);
  if (games > 0) rows.push([fill(W.games, { n: games }), { kind: 'activities' }]);
  if (talents > 0) rows.push([fill(W.talents, { n: talents }), { kind: 'talents' }]);
  if (news > 0) rows.push([fill(W.collection, { n: news }), { kind: 'album' }]);
  if (!rows.length) return null;
  const collect = () => {
    let coins = 0;
    for (const sp of cards) coins += readPostcard(game, sp, today());
    game.cellar.slots.forEach((x, i) => { if (x && cellarStage(x, Date.now()) >= CELLAR_MAX_STAGE) coins += Math.max(0, openTea(game, i, Date.now())); });
    play('star');
    toast(fill(W.collected, { coins: f(coins) }), 'good', 'collect');
    notify();
  };
  return (
    <section class="welcome-sum">
      <h3>{W.meanwhile}</h3>
      <ul>
        {rows.map(([t, m]) => (
          <li key={t}><span>{t}</span>{m && <button type="button" class="btn small ghost" onClick={() => { closeModal(); if (m === 'harbor') { ui.place = 'harbor'; notify(); } else openModal(m); }}>{W.go}</button>}</li>
        ))}
      </ul>
      {(cards.length > 0 || legends > 0) && <button type="button" class="btn small" onClick={collect}>{W.collectAll}</button>}
    </section>
  );
}

/** Günstigstes Gebäude, das man noch nicht bezahlen kann, oder eins, das gerade bezahlbar wurde. */
export function NextBuy() {
  const { L, ft, fill } = useL();
  const rate = tps(game);
  let best: { name: string; wait: number } | null = null;
  BUILDINGS.forEach((b, i) => {
    if (!buildingUnlocked(game, i)) return;
    const cost = buildingCost(game, b.id, 1);
    const wait = cost <= game.coins ? 0 : rate > 0 ? (cost - game.coins) / rate : Infinity;
    if (wait > 0 && Number.isFinite(wait) && (!best || wait < best.wait)) best = { name: L.buildings[b.id].name, wait };
  });
  const b = best as { name: string; wait: number } | null;
  if (!b) return null;
  return <p class="next-buy small-text"><strong>{L.komfort.next.label}:</strong> {fill(L.komfort.next.in, { name: b.name, time: ft(b.wait) })}</p>;
}

export function KeysModal() {
  const { L } = useL();
  const K = L.komfort.keys;
  return (
    <Modal title={K.title}>
      <p class="muted">{K.intro}</p>
      <dl class="keys-list">
        {K.list.map(([k, v]) => <><dt key={`k${k}`}>{k.split(' / ').map((x, i) => <>{i > 0 && ' / '}<kbd>{x}</kbd></>)}</dt><dd key={`v${k}`}>{v}</dd></>)}
      </dl>
      <button type="button" class="btn primary" onClick={closeModal}>{L.ui.continue}</button>
    </Modal>
  );
}

/** Globale Tastenkürzel am PC. Wirken nur, wenn kein Textfeld aktiv ist und (außer ? und Leertaste) kein Fenster offen ist. */
export function useShortcuts(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const open = ui.modal.kind !== 'none';
      if (e.key === '?') { e.preventDefault(); openModal({ kind: 'keys' }); return; }
      if (open) return;
      const k = e.key.toLowerCase();
      const place = (p: 'shop' | 'kitchen' | 'greenhouse' | 'harbor') => { ui.place = p; notify(); };
      const map: Record<string, () => void> = {
        '1': () => place('shop'),
        '2': () => kitchenUnlocked(game) && place('kitchen'),
        '3': () => greenhouseUnlocked(game) && place('greenhouse'),
        '4': () => harborUnlocked(game) && place('harbor'),
        b: () => openModal({ kind: 'book' }),
        s: () => openModal({ kind: 'album' }),
        t: () => openModal({ kind: 'talents' }),
        g: () => openModal({ kind: 'activities' }),
        v: () => openModal({ kind: 'pantry' }),
        l: () => fishingUnlocked(game) && openModal({ kind: 'fishdex' }),
        k: () => cellarUnlocked(game) && openModal({ kind: 'cellar' }),
        r: () => journeyVisible(game) && openModal({ kind: 'journey' }),
        a: () => openModal({ kind: 'tasks' }),
        e: () => openModal({ kind: 'settings' }),
      };
      if (k === ' ' && (ui.place ?? 'shop') === 'shop' && !(t && t.tagName === 'BUTTON')) {
        const pot = document.querySelector<HTMLButtonElement>('.teapot');
        if (pot) { e.preventDefault(); pot.click(); }
        return;
      }
      const fn = map[k];
      if (fn) { e.preventDefault(); play('page'); fn(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** Genaue Zahl für Tooltips (mit Tausenderpunkten, ohne Kurzform). */
export function exactNumber(n: number): string {
  return fmtDecimal(Math.floor(n), settings.lang, 0);
}
