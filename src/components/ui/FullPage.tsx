import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDialog } from './useDialog';

interface FullPageProps {
  onClose: () => void;
  /** The id of the title inside, for screen readers */
  labelledBy: string;
  children: ReactNode;
}

/** One thing over the whole screen, with its own way back. The screen under it stays as it was. */
export function FullPage({ onClose, labelledBy, children }: FullPageProps) {
  const ref = useDialog<HTMLDivElement>(onClose);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      tabIndex={-1}
      className="paper fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] animate-fade-in flex-col outline-none"
    >
      {children}
    </div>,
    document.body
  );
}
