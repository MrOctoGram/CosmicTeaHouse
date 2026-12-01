// Sammlung: die vier Sammelbücher (v1.20), Erinnerungen und Erfolge in einem Fenster.
import { useState } from 'preact/hooks';
import { SPECIES } from '../game/data';
import { ACHIEVEMENTS, DOUGHS, FISH, SECTORS, SHAPES } from '../game/engine';
import { BookId, bookNews, bookProgress } from '../game/dex';
import { game } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { AchievementList } from './Extras';
import { DexBook } from './Dex';
import { MementoAlbum } from './Mementos';
import { GIFT_COUNT, PHOTO_COUNT, giftsOwned, photosOwned } from '../game/mementos';

type Tab = 'guests' | 'cookies' | 'plants' | 'fish' | 'memories' | 'ach';

/** Zählt alle Sammelstücke für die Anzeige im Kopf. */
export function collectionCount(): { n: number; total: number } {
  const fish = Object.keys(game.fishing.caught).length;
  const cookies = game.bakery.baked.length;
  const gear = game.album.gear.length;
  return { n: fish + cookies + gear + game.achievements.length, total: FISH.length + DOUGHS.length * SHAPES.length + SPECIES.length * SECTORS.length + ACHIEVEMENTS.length };
}

export function AlbumModal({ tab: initial }: { tab?: Tab }) {
  const { L } = useL();
  const [tab, setTab] = useState<Tab>(initial ?? 'guests');
  const bp = (b: BookId): [number, number] => { const p = bookProgress(game, b); return [p.got, p.total]; };
  const counts: Record<Tab, [number, number]> = {
    guests: bp('guests'), cookies: bp('cookies'), plants: bp('plants'), fish: bp('fish'),
    memories: [giftsOwned(game) + photosOwned(game), GIFT_COUNT + PHOTO_COUNT],
    ach: [game.achievements.length, ACHIEVEMENTS.length],
  };
  return (
    <Modal title={L.v1.album.title} wide>
      <div class="chips album-tabs" role="tablist">
        {(['guests', 'cookies', 'plants', 'fish', 'memories', 'ach'] as Tab[]).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} class={`chip ${tab === t ? 'on' : ''}`} onClick={() => { setTab(t); play('page'); }}>
            {t === 'memories' ? L.memories.tab : t === 'ach' ? L.v1.album.tabs.ach : L.dex.books[t].title} <small>{counts[t][0]}/{counts[t][1]}</small>{t !== 'memories' && t !== 'ach' && bookNews(game, t) > 0 && <span class="news-tag">{bookNews(game, t)}</span>}
          </button>
        ))}
      </div>
      {tab !== 'memories' && tab !== 'ach' && <DexBook key={tab} book={tab} />}
      {tab === 'memories' && <MementoAlbum />}
      {tab === 'ach' && <AchievementList />}
    </Modal>
  );
}
