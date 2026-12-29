import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { HE } from '../../i18n/he';
import { IconButton } from './Button';

interface ToastProps {
  onClose: () => void;
  /** Before the text: an avatar or a small illustration */
  start?: ReactNode;
  /** Over the study and quiz screens there is no nav to stand above */
  aboveNav?: boolean;
  children: ReactNode;
}

/** A short message that leaves by itself. The caller owns the clock. */
export function Toast({ onClose, start, aboveNav = true, children }: ToastProps) {
  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-6"
      style={{ bottom: `calc(${aboveNav ? 88 : 104}px + var(--safe-bottom))` }}
    >
      <div className="pointer-events-auto flex min-h-[56px] w-full max-w-[374px] animate-rise-in items-center gap-3 rounded-card bg-white py-1.5 pe-1.5 ps-4 shadow-soft">
        {start}
        <p role="status" className="flex-1 text-16 leading-snug">
          {children}
        </p>
        <IconButton name="close" size={20} label={HE.ui.closeAria} onClick={onClose} />
      </div>
    </div>,
    document.body
  );
}
