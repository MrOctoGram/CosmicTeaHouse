// Inventar der Einrichtung: jedes Stück ein- und ausblenden und eine Variante wählen.
// Rein kosmetisch: Die Boni der gekauften Upgrades gelten immer, auch wenn ein Stück versteckt ist.
import { useEffect } from 'preact/hooks';
import { MISC_UPGRADES } from '../game/data';
import {
  AnyDecor, DECOR_VARIANTS, EXTRA_DECOR, ExtraDecor, SOUVENIRS, SectorId, decorVariant, extraDecorUnlocked, inventoryDecor, setDecorVariant, toggleDecorHidden,
} from '../game/engine';
import { game, notify, settings } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { UpgradeIcon } from './art';

/** Ungefähre waagerechte Lage jedes Stücks im Laden (Prozent der Ladenbreite), damit das Handy dorthin schwenkt. */
const DECOR_X: Record<AnyDecor, number> = {
  bunting: 50, plants: 3, fairy: 50, clock: 32, neon: 85, chandelier: 50, starmap: 10, mosaic: 50,
  aquarium: 4, tipjar: 37, cakestand: 63, robocat: 70, jukebox: 96, globe: 11, cupTower: 30, moonLamp: 77,
  nebulaJar: 15, frostCrystal: 33, emberLantern: 67, quietBell: 82,
};

/** Laden ins Bild holen: Seite so scrollen, dass die Szene oben steht, und auf dem Handy zum Stück schwenken. */
function showInShop(id?: AnyDecor) {
  const wrap = document.querySelector<HTMLElement>('.scene-wrap');
  const scroller = document.querySelector<HTMLElement>('.scene-scroll');
  const smooth: ScrollBehavior = settings.reduceMotion ? 'auto' : 'smooth';
  if (wrap) {
    const top = wrap.getBoundingClientRect().top;
    if (Math.abs(top) > 8) window.scrollTo({ top: window.scrollY + top - 4, behavior: smooth });
  }
  if (id && scroller && scroller.scrollWidth > scroller.clientWidth) {
    const x = (DECOR_X[id] / 100) * scroller.scrollWidth - scroller.clientWidth / 2;
    scroller.scrollTo({ left: Math.max(0, Math.min(scroller.scrollWidth - scroller.clientWidth, x)), behavior: smooth });
  }
}

/** Hauptfarbe jeder Variante, für die Farbknöpfe. */
const SWATCHES: Record<AnyDecor, string[]> = {
  bunting: ['#F2B5B0', '#E9A23B', '#2E2F5B'],
  tipjar: ['#C8693F', '#5B7DB8', '#9CC08B'],
  plants: ['#C8693F', '#5B7DB8', '#A99BD6'],
  fairy: ['#F2B5B0', '#FFF3B0', '#5BE1E6'],
  clock: ['#FBF4E6', '#C9E8D2', '#F9D6D2'],
  neon: ['#FF6FB5', '#3FD3E0', '#F4C542'],
  cakestand: ['#F2B5B0', '#9A5A34', '#A9D8E0'],
  starmap: ['#2E2F5B', '#4A3B6E', '#3F4A44'],
  jukebox: ['#C8693F', '#5B7DB8', '#3B3F5C'],
  aquarium: ['#A9D8E0', '#9CC08B', '#2E2F5B'],
  robocat: ['#C9CED6', '#E9A23B', '#3B3F5C'],
  mosaic: ['#E9A23B', '#C48D58', '#F1D9A2'],
  chandelier: ['#E9A23B', '#C9CED6', '#E8A0A0'],
  cupTower: ['#F2B5B0', '#FFFFFF', '#5B7DB8'],
  moonLamp: ['#FFF0B3', '#E6F7FA', '#FFD1E8'],
  globe: ['#5B7DB8', '#A99BD6', '#2E2F5B'],
  nebulaJar: ['#A99BD6', '#5B7DB8', '#3E8E8A'],
  frostCrystal: ['#A9D8E0', '#C9D7F2', '#E6F7FA'],
  emberLantern: ['#C8693F', '#8A3B3B', '#E9A23B'],
  quietBell: ['#F4C542', '#C9CED6', '#E8A0A0'],
};

const DECOR_UPGRADES = MISC_UPGRADES.filter((u) => u.decor);

function DecorRow({ id, owned, hint }: { id: AnyDecor; owned: boolean; hint?: string }) {
  const { L, fill } = useL();
  const isExtra = EXTRA_DECOR.some((d) => d.id === id) || Object.values(SOUVENIRS).includes(id as ExtraDecor);
  const name = isExtra ? L.inventory.extras[id as ExtraDecor] : (L.upgrades as Record<string, { name: string }>)[id]?.name ?? id;
  const hidden = game.shopDecor.hidden.includes(id);
  const v = decorVariant(game, id);
  return (
    <li class={`inv-row ${owned ? '' : 'locked'} ${hidden ? 'off' : ''}`}>
      {!isExtra && <UpgradeIcon kind="" decor={id} class="inv-icon" />}
      <div class="inv-name">
        <strong>{name}</strong>
        <span class="small-text muted">{owned ? (isExtra ? L.inventory.noBonus : L.inventory.bonus) : hint}</span>
      </div>
      {owned && (
        <div class="inv-controls">
          <div class="chips" role="radiogroup" aria-label={fill(L.inventory.variantsOf, { name })}>
            {Array.from({ length: DECOR_VARIANTS[id] }, (_, i) => (
              <button key={i} type="button" role="radio" aria-checked={v === i} class={`swatch ${v === i ? 'on' : ''}`} style={{ background: SWATCHES[id][i] }}
                aria-label={fill(L.inventory.variant, { n: i + 1 })} title={fill(L.inventory.variant, { n: i + 1 })}
                onClick={() => { if (setDecorVariant(game, id, i)) { play('page'); notify(); showInShop(id); } }} />
            ))}
          </div>
          <button type="button" class={`chip ${hidden ? '' : 'on'}`} aria-pressed={!hidden}
            onClick={() => { if (toggleDecorHidden(game, id)) { play('page'); notify(); showInShop(id); } }}>
            {hidden ? L.inventory.hidden : L.inventory.shown}
          </button>
        </div>
      )}
    </li>
  );
}

export function Inventory() {
  const { L, fill } = useL();
  const owned = new Set(inventoryDecor(game));
  const upgradeName = (id: string) => (L.upgrades as Record<string, { name: string }>)[id]?.name ?? id;
  useEffect(() => {
    // Platz unter der Seite schaffen, damit der Laden auf dem Handy über der Inventar-Leiste stehen kann.
    document.documentElement.classList.add('has-dock');
    showInShop();
    return () => document.documentElement.classList.remove('has-dock');
  }, []);
  return (
    <Modal title={L.inventory.title} dock>
      <p class="muted small-text">{L.inventory.intro}</p>
      <ul class="inv-list">
        {DECOR_UPGRADES.map((u) => (
          <DecorRow key={u.id} id={u.decor!} owned={owned.has(u.decor!)} hint={fill(L.inventory.lockUpgrade, { name: upgradeName(u.id) })} />
        ))}
        {EXTRA_DECOR.map((d) => (
          <DecorRow key={d.id} id={d.id} owned={extraDecorUnlocked(game, d.id)} hint={fill(L.inventory.lockAch, { n: d.achievements })} />
        ))}
        {(Object.entries(SOUVENIRS) as [SectorId, ExtraDecor][]).map(([sector, d]) => (
          <DecorRow key={d} id={d} owned={extraDecorUnlocked(game, d)} hint={fill(L.inventory.lockSouvenir, { sector: L.journey.sectors[sector].name })} />
        ))}
      </ul>
    </Modal>
  );
}
