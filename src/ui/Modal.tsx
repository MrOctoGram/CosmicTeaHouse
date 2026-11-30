import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { closeModal } from './uistate';
import { useL } from './hooks';

/** `dock`: Seitenleiste (Handy: untere Hälfte) ohne Abdunkeln, damit man den Laden dahinter live sieht. */
export function Modal({ title, children, wide, full, dock, onClose }: { title: string; children: ComponentChildren; wide?: boolean; full?: boolean; dock?: boolean; onClose?: () => void }) {
  const { L } = useL();
  const ref = useRef<HTMLDivElement>(null);
  const close = onClose ?? closeModal;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('button, [href], input, select, textarea')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, []);
  return (
    <div class={`backdrop ${full ? 'full' : ''} ${dock ? 'dock' : ''}`} onClick={(e) => e.target === e.currentTarget && close()}>
      <div class={`modal card ${wide ? 'wide' : ''} ${full ? 'full' : ''} ${dock ? 'dock' : ''}`} role="dialog" aria-modal={dock ? 'false' : 'true'} aria-label={title} ref={ref}>
        <div class="modal-head">
          <h2>{title}</h2>
          <button type="button" class="icon-btn" aria-label={L.ui.close} onClick={close}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round" /></svg>
          </button>
        </div>
        <div class="modal-body">{children}</div>
      </div>
    </div>
  );
}
