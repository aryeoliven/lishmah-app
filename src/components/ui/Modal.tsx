import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { HE } from '../../i18n/he';
import { IconButton } from './Button';
import { CHARACTERS, characterSrc, type CharacterName } from './Character';
import { useDialog } from './useDialog';

interface ModalProps {
  /** Left out when the person has to choose: then there is no X and no closing by tapping outside */
  onClose?: () => void;
  /** False while a tap outside would throw away what was written */
  closeOutside?: boolean;
  /** Read by screen readers */
  label: string;
  closeLabel?: string;
  /** Stands on the top edge, half in and half out */
  character?: CharacterName;
  characterWidth?: number;
  /** Stays above the scrolling content */
  header?: ReactNode;
  align?: 'center' | 'start';
  children: ReactNode;
}

export function Modal({
  onClose,
  closeOutside = true,
  label,
  closeLabel = HE.ui.closeAria,
  character,
  characterWidth = 200,
  header,
  align = 'center',
  children,
}: ModalProps) {
  const ref = useDialog<HTMLDivElement>(onClose);
  const drawing = character && CHARACTERS[character];
  const heroHeight = drawing ? (characterWidth * drawing[1]) / drawing[0] : 0;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-center justify-center bg-scrim px-7 py-6 backdrop-blur-[7px]"
      style={{ '--hero': `min(${Math.round(heroHeight)}px, ${Math.round((heroHeight / 390) * 100)}vw, 27dvh)` } as CSSProperties}
      onPointerDown={(event) => closeOutside && event.target === event.currentTarget && onClose?.()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="relative flex max-h-full w-full max-w-[374px] animate-rise-in flex-col outline-none"
        style={drawing && { paddingTop: 'calc(var(--hero) / 2)' }}
      >
        {character && (
          <img
            src={characterSrc(character)}
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto w-auto select-none"
            style={{ height: 'var(--hero)' }}
          />
        )}
        <div className="on-white relative flex min-h-0 flex-col overflow-hidden rounded-card bg-white shadow-soft">
          {onClose && (
            <IconButton
              name="close"
              label={closeLabel}
              onClick={onClose}
              className="absolute right-2 top-2 z-20"
            />
          )}
          <div
            aria-hidden="true"
            className="shrink-0"
            style={{ height: drawing ? 'calc(var(--hero) / 2 + 8px)' : onClose ? 56 : 28 }}
          />
          {header}
          <div
            className={`no-scrollbar min-h-0 overflow-y-auto overscroll-contain px-7 pb-7 ${
              align === 'center' ? 'text-center' : ''
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
