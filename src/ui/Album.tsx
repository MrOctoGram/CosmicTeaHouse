// Sammlung: Gästealbum, Fangbuch, Keksrezepte und Erfolge in einem Fenster.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { SPECIES, STORY_CHAPTERS } from '../game/data';
import { ACHIEVEMENTS, DOUGHS, FISH, SECTORS, SHAPES, SectorId, favorLevel, hasArrived } from '../game/engine';
import { game } from '../store';
import { play } from '../audio';
import { GUESTS, setGuestGear } from './art';
import { Modal } from './Modal';
import { useL } from './hooks';
import { AchievementList } from './Extras';
import { FishArt } from './Fishing';
import { CookieArt } from './Bakery';
import { MementoAlbum } from './Mementos';
import { GIFT_COUNT, PHOTO_COUNT, giftsOwned, photosOwned } from '../game/mementos';

type Tab = 'guests' | 'memories' | 'fish' | 'cookies' | 'ach';

/** Rendert die Kinder mit der Ausrüstung eines bestimmten Sektors (Preact rendert der Reihe nach, Tiefe zuerst). */
function GearScope({ sector, children }: { sector: SectorId; children?: ComponentChildren }) {
  setGuestGear(sector);
  return <>{children}</>;
}

/** Zählt alle Sammelstücke für die Anzeige im Kopf. */
export function collectionCount(): { n: number; total: number } {
  const fish = Object.keys(game.fishing.caught).length;
  const cookies = game.bakery.baked.length;
  const gear = game.album.gear.length;
  return { n: fish + cookies + gear + game.achievements.length, total: FISH.length + DOUGHS.length * SHAPES.length + SPECIES.length * SECTORS.length + ACHIEVEMENTS.length };
}

function Guests() {
  const { L, fill } = useL();
  return (
    <ul class="album-guests">
      {SPECIES.map((sp) => {
        const G = GUESTS[sp.id];
        const met = hasArrived(game, sp.id) || game.album.gear.some((k) => k.startsWith(`${sp.id}:`));
        const sectors = SECTORS.filter((x) => game.album.gear.includes(`${sp.id}:${x}`));
        return (
          <li key={sp.id} class={`album-guest card ${met ? '' : 'unknown'}`} style={{ '--tint': sp.tint } as Record<string, string>}>
            <div class="album-portrait"><GearScope sector={game.journey.sector}><G class="album-guest-art" /></GearScope></div>
            <div class="album-info">
              <strong>{met ? L.species[sp.id].name : '???'}</strong>
              {met ? (<>
                <span class="muted">{L.species[sp.id].regular}</span>
                <span>{fill(L.v1.album.level, { n: favorLevel(game, sp.id) })} · {fill(L.v1.album.chapters, { n: Math.min(STORY_CHAPTERS, game.readChapters[sp.id]), total: STORY_CHAPTERS })}</span>
                <span>{fill(L.v1.album.likes, { list: sp.likes.map((a) => L.aromas[a]).join(', ') })} · {fill(L.v1.album.temp, { temp: L.temps[sp.temp] })}</span>
                <span>{fill(L.v1.album.orders, { n: game.orders.bySpecies[sp.id] ?? 0 })}</span>
                <span class="album-sectors-label muted">{L.v1.album.sectors}</span>
                <span class="album-sectors">
                  {SECTORS.map((x) => (
                    <span key={x} class={`album-sector ${sectors.includes(x) ? 'on' : ''}`} title={L.journey.sectors[x].name}>
                      {sectors.includes(x) ? <GearScope sector={x}><G class="album-mini" /></GearScope> : <span class="album-q">?</span>}
                      <small>{L.journey.sectors[x].name}</small>
                    </span>
                  ))}
                </span>
              </>) : <span class="muted">{L.v1.album.unknown}</span>}
            </div>
          </li>
        );
      })}
      {/* Ausrüstung danach wieder auf den aktuellen Sektor stellen. */}
      <GearScope sector={game.journey.sector} />
    </ul>
  );
}

function Fish() {
  const { L, fill } = useL();
  return (
    <ul class="album-grid">
      {FISH.map((fd) => {
        const c = game.fishing.caught[fd.id];
        return (
          <li key={fd.id} class={`album-item card ${c ? '' : 'unknown'} r${fd.rarity}`}>
            <FishArt id={fd.id} unknown={!c} class="album-fish" />
            <strong>{c ? L.v1.fishing.fish[fd.id].name : L.v1.album.fishUnknown}</strong>
            <span class="stars" aria-hidden="true">{'★'.repeat(fd.rarity)}</span>
            {c && <span class="small-text muted">{L.v1.fishing.fish[fd.id].desc}</span>}
            {c && <span class="small-text">{fill(L.v1.album.fishBest, { n: c.best, c: c.n })}</span>}
            {fd.sector && <span class="small-text good">{fill(L.v1.album.fishSector, { name: L.journey.sectors[fd.sector].name })}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function Cookies() {
  const { L } = useL();
  return (
    <ul class="album-grid cookies">
      {DOUGHS.flatMap((d) => SHAPES.map((sh) => {
        const id = `${d}-${sh}`;
        const got = game.bakery.baked.includes(id);
        return (
          <li key={id} class={`album-item card ${got ? '' : 'unknown'}`}>
            <span class={got ? '' : 'ghosted'}><CookieArt dough={d} shape={sh} class="album-cookie" p={got ? 0.85 : 0} /></span>
            <strong>{got ? L.v1.bakery.cookies[id as keyof typeof L.v1.bakery.cookies] : '???'}</strong>
            <span class="small-text muted">{got ? `${L.v1.bakery.doughs[d].effect} · ${L.v1.bakery.shapes[sh].effect}` : L.v1.album.cookieUnknown}</span>
          </li>
        );
      }))}
    </ul>
  );
}

export function AlbumModal({ tab: initial }: { tab?: Tab }) {
  const { L, fill } = useL();
  const [tab, setTab] = useState<Tab>(initial ?? 'guests');
  const counts: Record<Tab, [number, number]> = {
    guests: [game.album.gear.length, SPECIES.length * SECTORS.length],
    memories: [giftsOwned(game) + photosOwned(game), GIFT_COUNT + PHOTO_COUNT],
    fish: [Object.keys(game.fishing.caught).length, FISH.length],
    cookies: [game.bakery.baked.length, DOUGHS.length * SHAPES.length],
    ach: [game.achievements.length, ACHIEVEMENTS.length],
  };
  return (
    <Modal title={L.v1.album.title} wide>
      <div class="chips album-tabs" role="tablist">
        {(['guests', 'memories', 'fish', 'cookies', 'ach'] as Tab[]).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} class={`chip ${tab === t ? 'on' : ''}`} onClick={() => { setTab(t); play('page'); }}>
            {t === 'memories' ? L.memories.tab : L.v1.album.tabs[t]} <small>{counts[t][0]}/{counts[t][1]}</small>
          </button>
        ))}
      </div>
      {tab !== 'ach' && tab !== 'memories' && <p class="muted">{fill(L.v1.album.progress, { n: counts[tab][0], total: counts[tab][1] })}</p>}
      {tab === 'guests' && <Guests />}
      {tab === 'memories' && <MementoAlbum />}
      {tab === 'fish' && <Fish />}
      {tab === 'cookies' && <Cookies />}
      {tab === 'ach' && <AchievementList />}
    </Modal>
  );
}
