// Sammlung: die vier Sammelbücher (v1.20), Erinnerungen und Erfolge in einem Fenster.
import { ATLAS_PLANETS, harborUnlocked } from '../game/expeditions';
import { useEffect, useState } from 'preact/hooks';
import { CORE_SPECIES } from '../game/data';
import { ACHIEVEMENTS, DOUGHS, FISH, SECTORS, SHAPES } from '../game/engine';
import { BOOKS, BookId } from '../game/dex';
import { game } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { AchievementList } from './Extras';
import { DexBook } from './Dex';
import { MementoAlbum } from './Mementos';
import { PlaceIntro } from './Intro';
import { ALBUM_KEYS, albumNews, collectionCounts, markSeen, newIn } from './collections';
import { closeModal, openModal } from './uistate';
import { CELLAR_BOOK_SIZE, cellarLegends, cellarUnlocked } from '../game/cellar';

type Tab = 'guests' | 'cookies' | 'plants' | 'fish' | 'memories' | 'ach';
const isBook = (t: Tab): t is BookId => (BOOKS as string[]).includes(t);

/** Zählt alle Sammelstücke für die Anzeige im Kopf. */
export function collectionCount(): { n: number; total: number } {
  const fish = Object.keys(game.fishing.caught).length;
  const cookies = game.bakery.baked.length;
  const gear = game.album.gear.length;
  return { n: fish + cookies + gear + game.achievements.length, total: FISH.length + DOUGHS.length * SHAPES.length + CORE_SPECIES.length * SECTORS.length + ACHIEVEMENTS.length };
}

export function AlbumModal({ tab: initial, id }: { tab?: Tab; id?: string }) {
  const { L, fill } = useL();
  const counts = collectionCounts();
  // Ohne Wunsch-Reiter öffnet die Sammlung dort, wo es Neues gibt.
  const [tab, setTab] = useState<Tab>(initial ?? (ALBUM_KEYS.find((k) => newIn(k, counts) > 0) as Tab | undefined) ?? 'guests');
  // Neuer Wunsch-Reiter bei schon offener Sammlung (z. B. aus einem Hinweis): dorthin wechseln.
  useEffect(() => { if (initial) setTab(initial); }, [initial]);
  // Der offene Reiter gilt als gesehen (auch wenn währenddessen Neues dazukommt).
  useEffect(() => { if (!isBook(tab)) markSeen(tab); }, [tab, counts[tab][0]]);
  const news = albumNews(counts);
  const hub = (kind: 'book' | 'storybook' | 'cellar' | 'atlas') => () => { play('page'); closeModal(); openModal({ kind }); };
  return (
    <Modal title={L.v1.album.title} wide>
      <PlaceIntro id="album" help={false} />
      <div class="hub-row">
        <span class="hub-label">{L.orient.hub}:</span>
        <button type="button" class="btn small ghost" onClick={hub('book')}>{L.orient.recipes} <small>{counts.recipes[0]}/{counts.recipes[1]}</small>{newIn('recipes', counts) > 0 && <span class="new-dot" aria-label={L.orient.newTag} />}</button>
        <button type="button" class="btn small ghost" onClick={hub('storybook')}>{L.orient.stories}</button>
        {cellarUnlocked(game) && <button type="button" class="btn small ghost" onClick={hub('cellar')}>{L.orient.cellarBook} <small>{cellarLegends(game)}/{CELLAR_BOOK_SIZE}</small></button>}
        {harborUnlocked(game) && <button type="button" class="btn small ghost" onClick={hub('atlas')}>{L.expe.atlas} <small>{game.expeditions.planets.length}/{ATLAS_PLANETS}</small></button>}
        <span class="spacer" />
        {news > 0 && <button type="button" class="btn small" onClick={() => { play('page'); markSeen(...ALBUM_KEYS); }}>{L.orient.allSeen}</button>}
      </div>
      <div class="chips album-tabs" role="tablist">
        {ALBUM_KEYS.map((k) => k as Tab).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} class={`chip ${tab === t ? 'on' : ''}`} onClick={() => { setTab(t); play('page'); }}>
            {isBook(t) ? L.dex.books[t].title : t === 'memories' ? L.memories.tab : L.v1.album.tabs[t]} <small>{counts[t][0]}/{counts[t][1]}</small>
            {tab !== t && newIn(t, counts) > 0 && <span class="new-tag">{fill(L.orient.newCount, { n: newIn(t, counts) })}</span>}
          </button>
        ))}
      </div>
      {tab === 'fish' && <PlaceIntro id="fishdex" help={false} />}
      {isBook(tab) && <DexBook key={tab} book={tab} initial={tab === initial ? id : undefined} />}
      {tab === 'memories' && <MementoAlbum />}
      {tab === 'ach' && <AchievementList />}
    </Modal>
  );
}
