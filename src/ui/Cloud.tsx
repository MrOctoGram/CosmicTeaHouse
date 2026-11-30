// Oberfläche für den optionalen Cloud-Speicher.
import { useEffect, useRef, useState } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import {
  AccountInfo, CloudError, NAME_RE, accountInfo, addPasskey, cleanName, cloud, connectKey, createAccountPasskey,
  createAccountPassword, cs, deleteAccount, deleteKeyCopy, disconnect, groupKey, importRemote, loginPasskey, loginPassword,
  newKeyString, normalizeKey, passkeySupported, recommend, recoverAccount, removePasskey, resolveConflict, setPassword,
  shareLink, summarize, sync,
} from '../cloud';
import { game, notify } from '../store';
import { Modal } from './Modal';
import { useL } from './hooks';
import { closeModal, openModal, toast } from './uistate';

type View = 'main' | 'create' | 'password' | 'recover' | 'enterKey' | 'link';
type T = ReturnType<typeof useL>['L']['cloud'];

function errText(T: T, e: unknown): string {
  const code = e instanceof CloudError ? e.code : 'server';
  return (T.errors as Record<string, string>)[code] ?? T.errors.server;
}

function copy(text: string, done: () => void): void {
  navigator.clipboard?.writeText(text).then(done, () => undefined);
}

export function QrCode({ text, label }: { text: string; label: string }) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
  return (
    <svg class="cloud-qr" viewBox={`0 0 ${n + 4} ${n + 4}`} role="img" aria-label={label} shape-rendering="crispEdges">
      <rect width={n + 4} height={n + 4} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}

export function cloudStatusLine(T: T, fill: (s: string, v: Record<string, string | number>) => string): string {
  if (cs.mode === 'off') return T.off;
  return cs.mode === 'key' ? T.onKey : fill(T.onAccount, { name: cs.name ?? '' });
}

/** Kleiner Kasten in den Einstellungen. */
export function CloudBox() {
  const { L, fill } = useL();
  const T = L.cloud;
  return (
    <div class="cloud-box">
      <p>{cloudStatusLine(T, fill)}</p>
      <button type="button" class="btn small primary" onClick={() => { closeModal(); openModal({ kind: 'cloud' }); }}>{T.button}</button>
    </div>
  );
}

function SyncLine({ T }: { T: T }) {
  const { fill, lang } = useL();
  const time = cs.syncedAt ? new Date(cs.syncedAt).toLocaleTimeString(lang === 'de' ? 'de-DE' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
  const text = cloud.status === 'syncing' ? T.syncing : cloud.status === 'error' ? (T.errors as Record<string, string>)[cloud.error] ?? T.errors.server
    : time ? fill(T.synced, { time }) : T.neverSynced;
  return (
    <div class="row cloud-sync">
      <span role="status" class={`muted ${cloud.status === 'error' ? 'cloud-err' : ''}`}>{text}</span>
      <button type="button" class="btn small" disabled={cloud.status === 'syncing'} onClick={() => void sync()}>{T.syncNow}</button>
    </div>
  );
}

function NameField({ T, value, onInput }: { T: T; value: string; onInput: (v: string) => void }) {
  return (
    <label>
      <span>{T.name}</span>
      <input type="text" autocomplete="username" autocapitalize="none" spellcheck={false} maxLength={24} value={value} onInput={(e) => onInput((e.target as HTMLInputElement).value)} />
    </label>
  );
}

function PwField({ label, value, onInput, isNew }: { label: string; value: string; onInput: (v: string) => void; isNew?: boolean }) {
  return (
    <label>
      <span>{label}</span>
      <input type="password" autocomplete={isNew ? 'new-password' : 'current-password'} value={value} onInput={(e) => onInput((e.target as HTMLInputElement).value)} />
    </label>
  );
}

/** Führt eine Aktion aus, zeigt Fehler an und sperrt Knöpfe solange. */
function useAction(T: T) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    setMsg('');
    try {
      await fn();
      if (ok) setMsg(ok);
    } catch (e) {
      setMsg(errText(T, e));
    } finally {
      setBusy(false);
      notify();
    }
  };
  return { busy, msg, setMsg, run };
}

export function CloudModal({ link }: { link?: string }) {
  const { L } = useL();
  const T = L.cloud;
  const [view, setView] = useState<View>(link ? 'link' : 'main');
  const [name, setName] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [code, setCode] = useState('');
  const [withPassword, setWithPassword] = useState(!passkeySupported());
  const a = useAction(T);
  const go = (v: View) => { setView(v); a.setMsg(''); setPw(''); setPw2(''); };
  const top = useRef<HTMLDivElement>(null);
  // Beim Wechsel der Ansicht oben anfangen, sonst bleibt die alte Scrollposition stehen.
  useEffect(() => { top.current?.closest('.modal-body')?.scrollTo(0, 0); }, [view, cs.mode]);

  const checkPw = (needRepeat: boolean) => {
    if (pw.length < 8) { a.setMsg(T.passwordShort); return false; }
    if (needRepeat && pw !== pw2) { a.setMsg(T.passwordMismatch); return false; }
    return true;
  };
  const checkName = () => {
    if (!NAME_RE.test(cleanName(name))) { a.setMsg(T.errors.bad_name); return false; }
    return true;
  };
  const after = () => go('main');

  let body;
  if (view === 'link' && link) {
    body = (
      <div class="form">
        <p>{T.linkAsk}</p>
        <code class="cloud-key">{groupKey(link)}</code>
        <p class="muted">{T.transferNote}</p>
        <div class="row">
          <button type="button" class="btn primary" onClick={() => { connectKey(link); go('main'); }}>{T.connect}</button>
          <button type="button" class="btn ghost" onClick={closeModal}>{T.back}</button>
        </div>
      </div>
    );
  } else if (view === 'create') {
    body = (
      <form class="form" onSubmit={(e) => {
        e.preventDefault();
        if (!checkName()) return;
        if (withPassword) { if (checkPw(true)) void a.run(() => createAccountPassword(name, pw).then(after)); }
        else void a.run(() => createAccountPasskey(name).then(after));
      }}>
        <NameField T={T} value={name} onInput={setName} />
        <p class="muted small-text">{T.nameHint}</p>
        {withPassword && <PwField label={T.password} value={pw} onInput={setPw} isNew />}
        {withPassword && <PwField label={T.password2} value={pw2} onInput={setPw2} isNew />}
        {withPassword && <p class="muted small-text">{T.passwordHint}</p>}
        {!passkeySupported() && <p class="muted">{T.passkeyMissing}</p>}
        <p class="muted small-text">{cs.mode === 'key' ? T.upgradeNote : T.transferNote}</p>
        <button type="submit" class="btn primary" disabled={a.busy}>{withPassword ? T.createWithPassword : T.createWithPasskey}</button>
        {!withPassword && <button type="button" class="link-btn" onClick={() => setWithPassword(true)}>{T.noPasskey}</button>}
        <Msg text={a.msg} />
        <button type="button" class="btn ghost" onClick={() => go('main')}>{T.back}</button>
      </form>
    );
  } else if (view === 'password') {
    body = (
      <form class="form" onSubmit={(e) => { e.preventDefault(); if (checkName() && checkPw(false)) void a.run(() => loginPassword(name, pw).then(after)); }}>
        <NameField T={T} value={name} onInput={setName} />
        <PwField label={T.password} value={pw} onInput={setPw} />
        <p class="muted small-text">{T.transferNote}</p>
        <button type="submit" class="btn primary" disabled={a.busy}>{T.login}</button>
        <Msg text={a.msg} />
        <button type="button" class="link-btn" onClick={() => go('recover')}>{T.forgot}</button>
        <button type="button" class="btn ghost" onClick={() => go('main')}>{T.back}</button>
      </form>
    );
  } else if (view === 'recover') {
    body = (
      <form class="form" onSubmit={(e) => { e.preventDefault(); if (checkName() && checkPw(true)) void a.run(() => recoverAccount(name, code, pw).then(after)); }}>
        <NameField T={T} value={name} onInput={setName} />
        <label>
          <span>{T.recoveryCode}</span>
          <input type="text" autocapitalize="characters" autocomplete="off" spellcheck={false} value={code} onInput={(e) => setCode((e.target as HTMLInputElement).value)} />
        </label>
        <PwField label={T.newPassword} value={pw} onInput={setPw} isNew />
        <PwField label={T.password2} value={pw2} onInput={setPw2} isNew />
        <button type="submit" class="btn primary" disabled={a.busy}>{T.recover}</button>
        <Msg text={a.msg} />
        <button type="button" class="btn ghost" onClick={() => go('password')}>{T.back}</button>
      </form>
    );
  } else if (view === 'enterKey') {
    body = (
      <form class="form" onSubmit={(e) => {
        e.preventDefault();
        const k = normalizeKey(code);
        if (!k) { a.setMsg(T.keyBad); return; }
        connectKey(k);
        go('main');
      }}>
        <label>
          <span>{T.keyInput}</span>
          <input type="text" autocapitalize="characters" autocomplete="off" spellcheck={false} value={code} onInput={(e) => setCode((e.target as HTMLInputElement).value)} />
        </label>
        <p class="muted small-text">{T.transferNote}</p>
        <button type="submit" class="btn primary">{T.connect}</button>
        <Msg text={a.msg} />
        <button type="button" class="btn ghost" onClick={() => go('main')}>{T.back}</button>
      </form>
    );
  } else if (cs.mode === 'key' && cs.key) {
    body = <KeyView T={T} onUpgrade={() => go('create')} />;
  } else if (cs.mode === 'account') {
    body = <AccountView T={T} />;
  } else {
    body = (
      <div class="form">
        <p>{T.intro}</p>
        {passkeySupported() && (
          <button type="button" class="btn primary" disabled={a.busy} onClick={() => void a.run(loginPasskey)}>{T.passkeyLogin}</button>
        )}
        {passkeySupported() && <p class="muted small-text">{T.passkeyHint}</p>}
        <button type="button" class="btn" onClick={() => go('create')}>{T.createAccount}</button>
        <button type="button" class="link-btn" onClick={() => go('password')}>{T.emergency}</button>
        <Msg text={a.msg} />
        <h3>{T.anonTitle}</h3>
        <p class="muted">{T.anonText}</p>
        <div class="row">
          <button type="button" class="btn" onClick={() => connectKey(newKeyString())}>{T.anonCreate}</button>
          <button type="button" class="btn" onClick={() => go('enterKey')}>{T.anonEnter}</button>
        </div>
      </div>
    );
  }
  return <Modal title={T.title}><div ref={top}>{body}</div></Modal>;
}

function Msg({ text }: { text: string }) {
  return text ? <p role="status" class="cloud-msg">{text}</p> : null;
}

function KeyView({ T, onUpgrade }: { T: T; onUpgrade: () => void }) {
  const [msg, setMsg] = useState('');
  const key = cs.key!;
  const url = shareLink(key);
  return (
    <div class="form">
      <SyncLine T={T} />
      <span class="muted">{T.yourKey}</span>
      <code class="cloud-key">{groupKey(key)}</code>
      <p class="muted small-text">{T.keyShare}</p>
      <QrCode text={url} label={T.qrAlt} />
      <div class="row">
        <button type="button" class="btn small" onClick={() => copy(url, () => setMsg(T.copied))}>{T.copyLink}</button>
        <button type="button" class="btn small" onClick={() => copy(groupKey(key), () => setMsg(T.copied))}>{T.copyKey}</button>
        <Msg text={msg} />
      </div>
      <button type="button" class="btn primary" onClick={onUpgrade}>{T.upgrade}</button>
      <p class="muted small-text">{T.disconnectNote}</p>
      <div class="row">
        <button type="button" class="btn ghost" onClick={disconnect}>{T.disconnect}</button>
        <button type="button" class="btn ghost" onClick={() => void deleteKeyCopy().catch(() => setMsg(T.errors.network))}>{T.deleteKeyCopy}</button>
      </div>
    </div>
  );
}

function AccountView({ T }: { T: T }) {
  const { fill, lang } = useL();
  const [info, setInfo] = useState<AccountInfo | null>(null);
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const a = useAction(T);
  const reload = () => accountInfo().then(setInfo, () => undefined);
  useEffect(() => { void reload(); }, []);
  const day = (t: number) => new Date(t).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB');
  const nudge = info && passkeySupported() && cloud.viaHybrid;
  return (
    <div class="form">
      <p><strong>{fill(T.signedInAs, { name: cs.name ?? '' })}</strong></p>
      <SyncLine T={T} />
      {nudge && <p class="cloud-tip">{T.addPasskeyNudge}</p>}

      <h3>{T.passkeys}</h3>
      {info?.passkeys.map((p, i) => (
        <div class="row cloud-pk" key={p.id}>
          <span>🔑 {i + 1}. <span class="muted small-text">{fill(T.passkeyAdded, { date: day(p.created), used: day(p.used) })}</span></span>
          <button type="button" class="btn small ghost" disabled={a.busy} onClick={() => void a.run(() => removePasskey(p.id).then(reload))}>{T.remove}</button>
        </div>
      ))}
      {passkeySupported() && (
        <button type="button" class="btn" disabled={a.busy} onClick={() => void a.run(() => addPasskey().then(() => { cloud.viaHybrid = false; return reload(); }), T.addPasskeyDone)}>{T.addPasskey}</button>
      )}

      <p class="muted">{info ? (info.password ? T.passwordOn : T.passwordNone) : ''}</p>
      {!pwOpen && <button type="button" class="btn" onClick={() => setPwOpen(true)}>{info?.password ? T.passwordChange : T.passwordSet}</button>}
      {pwOpen && (
        <form class="form" onSubmit={(e) => {
          e.preventDefault();
          if (pw.length < 8) { a.setMsg(T.passwordShort); return; }
          if (pw !== pw2) { a.setMsg(T.passwordMismatch); return; }
          void a.run(() => setPassword(pw).then(() => { setPwOpen(false); setPw(''); setPw2(''); return reload(); }), T.passwordSaved);
        }}>
          <input type="text" autocomplete="username" value={cs.name} readOnly hidden />
          <PwField label={T.newPassword} value={pw} onInput={setPw} isNew />
          <PwField label={T.password2} value={pw2} onInput={setPw2} isNew />
          <button type="submit" class="btn primary" disabled={a.busy}>{T.save}</button>
        </form>
      )}
      <Msg text={a.msg} />

      <div class="row">
        <button type="button" class="btn ghost" onClick={disconnect}>{T.logout}</button>
        <button type="button" class={`btn ${confirmDelete ? 'danger' : 'ghost'}`} disabled={a.busy} onClick={() => {
          if (!confirmDelete) { setConfirmDelete(true); return; }
          void a.run(deleteAccount);
        }}>{confirmDelete ? T.deleteYes : T.deleteAccount}</button>
      </div>
      {confirmDelete && <p class="muted small-text">{T.deleteConfirm}</p>}
      <p class="muted small-text">{T.disconnectNote}</p>
    </div>
  );
}

/** Wird im App-Rahmen gezeigt, sobald ein Konflikt oder ein neuer Wiederherstellungscode wartet. */
export function CloudOverlay() {
  const { L } = useL();
  const T = L.cloud;
  if (cloud.recovery) return <RecoveryCode T={T} />;
  if (cloud.conflict) return <Conflict T={T} />;
  return null;
}

function RecoveryCode({ T }: { T: T }) {
  const [msg, setMsg] = useState('');
  const code = groupKey(cloud.recovery);
  const close = () => { cloud.recovery = ''; notify(); };
  return (
    <Modal title={T.recoveryTitle} onClose={close}>
      <div class="form">
        <p>{T.recoveryText}</p>
        <code class="cloud-key">{code}</code>
        <div class="row">
          <button type="button" class="btn small" onClick={() => copy(code, () => setMsg(T.copied))}>{T.copyCode}</button>
          <Msg text={msg} />
        </div>
        <button type="button" class="btn primary" onClick={close}>{T.recoveryOk}</button>
      </div>
    </Modal>
  );
}

function Conflict({ T }: { T: T }) {
  const { f, lang } = useL();
  let remote;
  try {
    remote = summarize(importRemote(cloud.conflict!.data));
  } catch {
    remote = null;
  }
  const local = summarize(game);
  const best = remote ? recommend(local, remote) : 'local';
  const when = (t: number) => new Date(t).toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' });
  const col = (title: string, s: typeof local | null, which: 'local' | 'remote') => (
    <div class={`cloud-side ${best === which ? 'best' : ''}`}>
      <h3>{title}</h3>
      {best === which && <span class="cloud-badge">{T.recommended}</span>}
      {s && (
        <dl>
          <dt>{T.earned}</dt><dd>{f(s.earned)}</dd>
          <dt>{T.journeys}</dt><dd>{s.journeys}</dd>
          <dt>{T.achievements}</dt><dd>{s.achievements}</dd>
          <dt>{T.savedAt}</dt><dd>{when(s.saved)}</dd>
        </dl>
      )}
      <button type="button" class={`btn ${best === which ? 'primary' : ''}`} disabled={!s} onClick={() => {
        void resolveConflict(which).then(() => { if (which === 'remote') toast(T.loaded, 'good'); });
      }}>{T.useThis}</button>
    </div>
  );
  return (
    <Modal title={T.conflictTitle} onClose={() => { cloud.conflict = null; notify(); }}>
      <p>{T.conflictText}</p>
      <div class="cloud-compare">
        {col(T.thisDevice, local, 'local')}
        {col(T.inCloud, remote, 'remote')}
      </div>
    </Modal>
  );
}
