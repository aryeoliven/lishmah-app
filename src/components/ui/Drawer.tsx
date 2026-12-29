import { useRef, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { HE } from '../../i18n/he';
import { useDialog } from './useDialog';

interface DrawerProps {
  onClose: () => void;
  label: string;
  closeLabel?: string;
  children: ReactNode;
}

const DRAG_TO_CLOSE = 70;

/** Settings and lists rise from the bottom. Closes by the handle, by dragging it down, or outside. */
export function Drawer({ onClose, label, closeLabel = HE.ui.closeAria, children }: DrawerProps) {
  const ref = useDialog<HTMLDivElement>(onClose);
  const dragFrom = useRef<number | null>(null);

  const move = (offset: number) => {
    if (ref.current) ref.current.style.transform = offset > 0 ? `translateY(${offset}px)` : '';
  };
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    dragFrom.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
    // The entrance would otherwise hold the transform
    if (ref.current) ref.current.style.animation = 'none';
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (dragFrom.current !== null) move(event.clientY - dragFrom.current);
  };
  const onPointerEnd = (event: PointerEvent<HTMLElement>) => {
    if (dragFrom.current === null) return;
    const dragged = event.clientY - dragFrom.current;
    dragFrom.current = null;
    if (dragged > DRAG_TO_CLOSE) onClose();
    else move(0);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-scrim backdrop-blur-[7px]"
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="on-white flex max-h-[90dvh] w-full max-w-[430px] animate-drawer-in flex-col rounded-t-drawer bg-white shadow-soft outline-none"
      >
        <button
          type="button"
          aria-label={closeLabel}
          onClick={onClose}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          className="flex h-9 w-full shrink-0 touch-none justify-center pt-3"
        >
          <span aria-hidden="true" className="h-1 w-11 bg-ink" />
        </button>
        <div className="no-scrollbar pb-safe min-h-0 overflow-y-auto overscroll-contain px-6">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
