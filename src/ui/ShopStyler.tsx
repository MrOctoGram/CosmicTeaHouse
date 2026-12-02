// Laden gestalten (innen, außen, Musik) und die Außenansicht. Rein kosmetisch, gilt sofort.
import { useState, useEffect } from 'preact/hooks';
import { SPECIES } from '../game/data';
import {
  AWNING_COLORS, COUNTER_COLORS, CURTAIN_STYLES, RUNNER_STYLES, DEFAULT_SHOP, FACADE_COLORS, MUSIC_TRACKS, MusicTrack, OUTSIDE_DECOR, OutsideDecor,
  SHOP_LIGHTS, SHOP_LOCKS, effectiveLight, NEON_TEXT_MAX, SIGN_TEXT_MAX, SIGN_STYLES, ShopLock, ShopStyle, WALL_COLORS, WALL_PATTERNS, WINDOW_VIEWS,
  hasArrived, setShop, shopUnlocked, trackUnlocked, weedsAvailable, weedsCooldownLeft, weedsUnlocked,
} from '../game/engine';
import { game, notify, saveSettings, settings } from '../store';
import { applyVolumes, play, unlockAudio } from '../audio';
import { Teapot } from './art';
import { Modal } from './Modal';
import { useL } from './hooks';
import { Curtains, OutsideView, RunnerArt, WallDefs, WallFill, WindowPlanet, WindowSky } from './shopArt';
import { closeModal, openModal } from './uistate';
import { clock } from './Minigames';

type Texts = ReturnType<typeof useL>['L'];
type Fill = ReturnType<typeof useL>['fill'];

/** Freischalt-Hinweis in Worten. */
export function lockText(lock: ShopLock | undefined, L: Texts, fill: Fill): string {
  if (!lock) return '';
  let how = '';
  if (lock.upgrade) how = fill(L.shop.lockUpgrade, { name: (L.upgrades as Record<string, { name: string }>)[lock.upgrade]?.name ?? lock.upgrade });
  else if (lock.species) how = fill(L.shop.lockSpecies, { name: L.species[lock.species].name });
  else if (lock.building) how = fill(L.shop.lockBuilding, { name: L.buildings[lock.building].name });
  else if (lock.achievements) how = fill(L.shop.lockAchievements, { n: lock.achievements });
  else if (lock.stars) how = fill(L.shop.lockStars, { n: lock.stars });
  else if (lock.aufguss) how = fill(L.fest.lockAufguss, { n: lock.aufguss });
  else if (lock.fest) how = L.fest.lockFest;
  return fill(L.shop.locked, { how });
}

function LockIcon() {
  return <svg class="lock-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="2" fill="currentColor" /><path d="M5 7 V5 a3 3 0 0 1 6 0 V7" fill="none" stroke="currentColor" stroke-width="2" /></svg>;
}

// Eigene Komponenten auf oberster Ebene (nicht innerhalb anderer Komponenten), damit die
// Knöpfe beim Spiel-Tick nicht neu eingehängt werden und Klicks nicht verloren gehen.
function Swatches({ colors, value, lockPrefix, label, onPick }: { colors: string[]; value: number; lockPrefix?: string; label: string; onPick: (i: number) => void }) {
  const { L, fill } = useL();
  return (
    <div class="chips">
      {colors.map((c, i) => {
        const key = lockPrefix ? `${lockPrefix}-${i}` : '';
        const open = !lockPrefix || shopUnlocked(game, key);
        const hint = open ? '' : lockText(SHOP_LOCKS[key], L, fill);
        return (
          <button key={c} type="button" class={`swatch ${value === i ? 'on' : ''} ${open ? '' : 'locked-swatch'}`} style={{ background: c }}
            aria-pressed={value === i} disabled={!open} title={hint || undefined}
            aria-label={`${label}: ${fill(L.shop.color, { n: i + 1 })}${hint ? ` · ${hint}` : ''}`} onClick={() => onPick(i)}>
            {!open && <LockIcon />}
          </button>
        );
      })}
    </div>
  );
}

function Choices<T extends string>({ ids, value, names, lockKey, onPick, multi }: { ids: T[]; value: T | T[]; names: Record<string, string>; lockKey?: (id: T) => string; onPick: (id: T) => void; multi?: boolean }) {
  const { L, fill } = useL();
  return (
    <div class="chips">
      {ids.map((id) => {
        const key = lockKey ? lockKey(id) : id;
        const open = shopUnlocked(game, key);
        const on = multi ? (value as T[]).includes(id) : value === id;
        const hint = open ? '' : lockText(SHOP_LOCKS[key], L, fill);
        return (
          <button key={id} type="button" class={`chip ${on ? 'on' : ''} ${open ? '' : 'locked-chip'}`} aria-pressed={on} disabled={!open}
            title={hint || undefined} onClick={() => onPick(id)}>
            {!open && <LockIcon />}{names[id]}
            {!open && <span class="sr-only"> · {hint}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Kleine Vorschau des Innenraums. */
function InsidePreview({ shop }: { shop: ShopStyle }) {
  return (
    <svg class={`inside-preview light-${effectiveLight(shop.light)}`} viewBox="0 0 800 420" aria-hidden="true">
      <defs><WallDefs shop={shop} prefix="pv" /><clipPath id="pv-hole"><circle cx="400" cy="150" r="104" /></clipPath></defs>
      <WallFill shop={shop} prefix="pv" />
      <circle cx="400" cy="150" r="126" fill="#C8693F" stroke="#3B2A2F" stroke-width="5" />
      <WindowSky view={shop.view} />
      <g clip-path="url(#pv-hole)"><WindowPlanet view={shop.view} /></g>
      <rect x="0" y="310" width="800" height="110" fill={COUNTER_COLORS[shop.counter]} stroke="#3B2A2F" stroke-width="5" />
      <rect x="0" y="300" width="800" height="14" fill="#E9A23B" stroke="#3B2A2F" stroke-width="4" />
      <Curtains kind={shop.curtain ?? 'none'} />
      <RunnerArt kind={shop.runner ?? 'none'} color={AWNING_COLORS[shop.awning] ?? AWNING_COLORS[0]} y={314} />
      <Teapot look={game.teapot} x="300" y="150" width="200" height="200" />
      {effectiveLight(shop.light) === 'dusk' && <rect width="800" height="420" fill="#F4A15D" opacity="0.22" />}
      {effectiveLight(shop.light) === 'night' && <rect width="800" height="420" fill="#1E2050" opacity="0.32" />}
    </svg>
  );
}

function arrivedGuests() {
  return SPECIES.filter((sp) => hasArrived(game, sp.id)).map((sp) => sp.id);
}

export function ShopStyler({ tab: initial }: { tab?: 'inside' | 'outside' | 'music' }) {
  const { L } = useL();
  const [tab, setTab] = useState<'inside' | 'outside' | 'music'>(initial ?? 'inside');
  useEffect(() => { if (initial) setTab(initial); }, [initial]);
  const s = game.shop;
  const apply = (change: Partial<ShopStyle>) => {
    if (setShop(game, { ...s, ...change })) {
      play('page');
      notify();
    }
  };
  // Texte ohne Klickgeräusch bei jedem Tastendruck übernehmen.
  const applyText = (change: Partial<ShopStyle>) => { if (setShop(game, { ...s, ...change })) notify(); };
  const toggleOutside = (id: OutsideDecor) => apply({ outside: s.outside.includes(id) ? s.outside.filter((d) => d !== id) : [...s.outside, id] });
  const pickTrack = (id: MusicTrack) => {
    if (!trackUnlocked(game, id)) return;
    unlockAudio();
    settings.track = id;
    saveSettings();
    applyVolumes();
    play('page');
    notify();
  };
  const current = settings.track && trackUnlocked(game, settings.track) ? settings.track : 'teatime';

  return (
    <Modal title={L.shop.title} wide>
      <p class="muted">{L.shop.intro}</p>
      <div class="chips tabbar" role="tablist">
        {(['inside', 'outside', 'music'] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} class={`chip ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>{L.shop.tabs[t]}</button>
        ))}
      </div>
      <div class="styler">
        <div class="styler-preview">
          {tab === 'outside'
            ? <OutsideView house={game.house ?? 1} shop={s} name={s.signText?.trim() || L.meta.title} guests={arrivedGuests()} buildings={game.buildings} teapot={<Teapot look={game.teapot} width="200" height="200" />} />
            : <InsidePreview shop={s} />}
        </div>
        <div class="styler-options">
          {tab === 'inside' && (<>
            <fieldset><legend>{L.shop.wall}</legend><Swatches colors={WALL_COLORS} value={s.wall} lockPrefix="wall" label={L.shop.wall} onPick={(wall) => apply({ wall })} /></fieldset>
            <fieldset><legend>{L.shop.pattern}</legend><Choices ids={WALL_PATTERNS} value={s.pattern} names={L.shop.patterns} onPick={(pattern) => apply({ pattern })} /></fieldset>
            <fieldset><legend>{L.shop.counter}</legend><Swatches colors={COUNTER_COLORS} value={s.counter} lockPrefix="counter" label={L.shop.counter} onPick={(counter) => apply({ counter })} /></fieldset>
            <fieldset><legend>{L.shop.view}</legend><Choices ids={WINDOW_VIEWS} value={s.view} names={L.shop.views} onPick={(view) => apply({ view })} /></fieldset>
            <fieldset><legend>{L.shop.light}</legend><Choices ids={SHOP_LIGHTS} value={s.light} names={L.shop.lights} onPick={(light) => apply({ light })} /></fieldset>
            <fieldset><legend>{L.meins.curtain}</legend><Choices ids={CURTAIN_STYLES} value={s.curtain ?? 'none'} names={L.meins.curtains} lockKey={(id) => `curtain-${id}`} onPick={(curtain) => apply({ curtain })} /></fieldset>
            <fieldset><legend>{L.meins.runner}</legend><Choices ids={RUNNER_STYLES} value={s.runner ?? 'none'} names={L.meins.runners} lockKey={(id) => `runner-${id}`} onPick={(runner) => apply({ runner })} /></fieldset>
            {game.upgrades.includes('neon') && (
              <fieldset><legend>{L.shop.neonLabel}</legend>
                <input class="text-input" type="text" maxLength={NEON_TEXT_MAX} value={s.neonText ?? ''} placeholder={L.shop.neonText}
                  onInput={(e) => applyText({ neonText: (e.target as HTMLInputElement).value })} />
              </fieldset>
            )}
          </>)}
          {tab === 'outside' && (<>
            <fieldset><legend>{L.shop.facade}</legend><Swatches colors={FACADE_COLORS} value={s.facade} lockPrefix="facade" label={L.shop.facade} onPick={(facade) => apply({ facade })} /></fieldset>
            <fieldset><legend>{L.shop.awning}</legend><Swatches colors={AWNING_COLORS} value={s.awning} lockPrefix="awning" label={L.shop.awning} onPick={(awning) => apply({ awning })} /></fieldset>
            <fieldset><legend>{L.shop.sign}</legend><Choices ids={SIGN_STYLES} value={s.sign} names={L.shop.signs} lockKey={(id) => (id === 'stars' ? 'sign-stars' : id)} onPick={(sign) => apply({ sign })} />
              <label class="text-label">{L.shop.signLabel}
                <input class="text-input" type="text" maxLength={SIGN_TEXT_MAX} value={s.signText ?? ''} placeholder={L.meta.title}
                  onInput={(e) => applyText({ signText: (e.target as HTMLInputElement).value })} />
              </label>
            </fieldset>
            <fieldset><legend>{L.shop.outside}</legend><Choices ids={OUTSIDE_DECOR} value={s.outside} names={L.shop.outsideItems} multi onPick={toggleOutside} /></fieldset>
          </>)}
          {tab === 'music' && (<>
            <fieldset><legend>{L.shop.music}</legend><Choices ids={MUSIC_TRACKS} value={current} names={L.shop.tracks} onPick={pickTrack} /></fieldset>
            <p class="muted small-text">{L.shop.trackHint}</p>
          </>)}
          {tab === 'inside' && <button type="button" class="btn" onClick={() => { closeModal(); openModal({ kind: 'inventory' }); }}>{L.inventory.open}</button>}
          {tab !== 'music' && (
            <button type="button" class="btn ghost" onClick={() => apply(tab === 'inside'
              ? { wall: DEFAULT_SHOP.wall, pattern: DEFAULT_SHOP.pattern, counter: DEFAULT_SHOP.counter, view: DEFAULT_SHOP.view, light: DEFAULT_SHOP.light }
              : { facade: DEFAULT_SHOP.facade, awning: DEFAULT_SHOP.awning, sign: DEFAULT_SHOP.sign, outside: [...DEFAULT_SHOP.outside] })}>{L.shop.reset}</button>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function OutsideModal() {
  const { L, fill } = useL();
  return (
    <Modal title={L.shop.outsideTitle} wide>
      <p class="muted">{L.shop.outsideIntro}</p>
      <div class={`outside-frame ${settings.reduceMotion ? 'calm' : ''}`}>
        <OutsideView house={game.house ?? 1} shop={game.shop} name={game.shop.signText?.trim() || L.meta.title} guests={arrivedGuests()} buildings={game.buildings} teapot={<Teapot look={game.teapot} width="200" height="200" />} weeds={weedsAvailable(game)} />
      </div>
      <div class="modal-actions">
        {weedsUnlocked(game) && (weedsAvailable(game)
          ? <button type="button" class="btn weed-go" onClick={() => { closeModal(); openModal({ kind: 'weeds' }); }}>{L.weeds.open}</button>
          : <button type="button" class="btn ghost" onClick={() => { closeModal(); openModal({ kind: 'weeds' }); }}>{fill(L.weeds.rest, { t: clock(weedsCooldownLeft(game)) })}</button>)}
        <button type="button" class="btn primary" onClick={() => { closeModal(); openModal({ kind: 'shop', tab: 'outside' }); }}>{L.shop.decorate}</button>
      </div>
    </Modal>
  );
}
