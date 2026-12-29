import type { RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './ui';

/** The balance, above a moment of winning: the pearls fly into it */
export function PearlCounter({
  value,
  impactNonce,
  counterRef,
}: {
  value: number;
  impactNonce: number;
  counterRef: RefObject<HTMLDivElement>;
}) {
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] mx-auto max-w-[430px] px-6 pt-safe-3">
      <div
        ref={counterRef}
        className="ms-auto flex h-11 w-fit items-center gap-1.5 text-24 leading-none"
      >
        <Icon name="gem" size={26} />
        <span key={impactNonce} className={impactNonce > 0 ? 'animate-pop' : ''}>
          {value}
        </span>
      </div>
    </div>,
    document.body
  );
}
