// Sammlung: Gästealbum, Fangbuch, Keksrezepte und Erfolge in einem Fenster.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { CORE_SPECIES, SPECIES, STORY_CHAPTERS } from '../game/data';
import { befriended, farHeard } from '../game/far';
import { ACHIEVEMENTS, DOUGHS, FISH, SECTORS, SHAPES, SectorId, favorLevel, hasArrived } from '../game/engine';
import { game } from '../store';
import { play } from '../audio';
import { GUESTS, setGuestGear } from './art';
import { Modal } from './Modal';
import { useL } from './hooks';
import { AchievementList } from './Extras';
import { CookieArt } from './Bakery';
import { FishDex } from './FishDex';
import { MementoAlbum } from './Mementos';
import { PlaceIntro } from './Intro';
import { ALBUM_KEYS, albumNews, collectionCounts, markSeen, newIn } from './collections';
import { closeModal, openModal } from './uistate';
import { CELLAR_BOOK_SIZE, cellarLegends, cellarUnlocked } from '../game/cellar';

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
  return { n: fish + cookies + gear + game.achievements.length, total: FISH.length + DOUGHS.length * SHAPES.length + CORE_SPECIES.length * SECTORS.length + ACHIEVEMENTS.length };
}

function Guests() {
  const { L, fill } = useL();
  return (
    <ul class="album-guests">
      {SPECIES.filter((sp) => farHeard(game, sp.id)).map((sp) => {
        const G = GUESTS[sp.id];
        const met = hasArrived(game, sp.id) || game.far.met.includes(sp.id) || game.album.gear.some((k) => k.startsWith(`${sp.id}:`));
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
                {sp.sector ? (
                  <span class="muted">{befriended(game, sp.id) ? `${L.ferne.wanderer} · ` : ''}{fill(L.ferne.farFrom, { sector: L.journey.sectors[sp.sector].name })}</span>
                ) : (<>
                <span class="album-sectors-label muted">{L.v1.album.sectors}</span>
                <span class="album-sectors">
                  {SECTORS.map((x) => (
                    <span key={x} class={`album-sector ${sectors.includes(x) ? 'on' : ''}`} title={L.journey.sectors[x].name}>
                      {sectors.includes(x) ? <GearScope sector={x}><G class="album-mini" /></GearScope> : <span class="album-q">?</span>}
                      <small>{L.journey.sectors[x].name}</small>
                    </span>
                  ))}
                </span>
                </>)}
              </>) : <span class="muted">{sp.sector ? fill(L.ferne.farFrom, { sector: L.journey.sectors[sp.sector].name }) : L.v1.album.unknown}</span>}
            </div>
          </li>
        );
      })}
      {/* Ausrüstung danach wieder auf den aktuellen Sektor stellen. */}
      <GearScope sector={game.journey.sector} />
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
  const counts = collectionCounts();
  // Ohne Wunsch-Reiter öffnet die Sammlung dort, wo es Neues gibt.
  const [tab, setTab] = useState<Tab>(initial ?? (ALBUM_KEYS.find((k) => newIn(k, counts) > 0) as Tab | undefined) ?? 'guests');
  // Der offene Reiter gilt als gesehen (auch wenn währenddessen Neues dazukommt).
  useEffect(() => { markSeen(tab); }, [tab, counts[tab][0]]);
  const news = albumNews(counts);
  const hub = (kind: 'book' | 'storybook' | 'cellar') => () => { play('page'); closeModal(); openModal({ kind }); };
  return (
    <Modal title={L.v1.album.title} wide>
      <PlaceIntro id="album" help={false} />
      <div class="hub-row">
        <span class="hub-label">{L.orient.hub}:</span>
        <button type="button" class="btn small ghost" onClick={hub('book')}>{L.orient.recipes} <small>{counts.recipes[0]}/{counts.recipes[1]}</small>{newIn('recipes', counts) > 0 && <span class="new-dot" aria-label={L.orient.newTag} />}</button>
        <button type="button" class="btn small ghost" onClick={hub('storybook')}>{L.orient.stories}</button>
        {cellarUnlocked(game) && <button type="button" class="btn small ghost" onClick={hub('cellar')}>{L.orient.cellarBook} <small>{cellarLegends(game)}/{CELLAR_BOOK_SIZE}</small></button>}
        <span class="spacer" />
        {news > 0 && <button type="button" class="btn small" onClick={() => { play('page'); markSeen(...ALBUM_KEYS); }}>{L.orient.allSeen}</button>}
      </div>
      <div class="chips album-tabs" role="tablist">
        {ALBUM_KEYS.map((k) => k as Tab).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} class={`chip ${tab === t ? 'on' : ''}`} onClick={() => { setTab(t); play('page'); }}>
            {t === 'fish' ? L.vorrat.lexicon.title : t === 'memories' ? L.memories.tab : L.v1.album.tabs[t]} <small>{counts[t][0]}/{counts[t][1]}</small>
            {tab !== t && newIn(t, counts) > 0 && <span class="new-tag">{fill(L.orient.newCount, { n: newIn(t, counts) })}</span>}
          </button>
        ))}
      </div>
      {tab !== 'ach' && tab !== 'memories' && <p class="muted">{fill(L.v1.album.progress, { n: counts[tab][0], total: counts[tab][1] })}</p>}
      {tab === 'guests' && <Guests />}
      {tab === 'memories' && <MementoAlbum />}
      {tab === 'fish' && <FishDex />}
      {tab === 'cookies' && <Cookies />}
      {tab === 'ach' && <AchievementList />}
    </Modal>
  );
}
