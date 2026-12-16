import type { CSSProperties } from 'react';

interface RadialLightBurstProps {
  variant?: 'emerald' | 'gold';
}

const ANGLES = [0, 40, 80, 120, 160, 200, 240, 280, 320];

/**
 * Pure CSS/SVG geometric particle burst (zero emojis) fired around
 * a newly earned translation stamp or newly socketed 3D Pearl.
 */
export function RadialLightBurst({ variant = 'emerald' }: RadialLightBurstProps) {
  const isGold = variant === 'gold';

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
    >
      {ANGLES.map((angle, idx) => {
        const isAccent = idx % 2 === 0;
        const colorClass = isGold
          ? isAccent
            ? 'bg-gold-bright'
            : 'bg-surface'
          : isAccent
          ? 'bg-success'
          : 'bg-gold-bright';

        const shapeClass =
          idx % 3 === 0 ? 'w-1.5 h-1.5 rotate-45' : 'w-1.5 h-1.5 rounded-full';

        return (
          <span
            key={angle}
            style={{ '--p-angle': `${angle}deg` } as CSSProperties}
            className={`absolute ${shapeClass} ${colorClass} animate-particle-burst`}
          />
        );
      })}
    </span>
  );
}
