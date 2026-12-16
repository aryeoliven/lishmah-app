import type { CSSProperties } from 'react';

interface ConfettiPieceSpec {
  dx: number;
  dy: number;
  rot: number;
  delay: number;
  dur: number;
  color: 'gold' | 'emerald' | 'cyan';
  shape: 'diamond' | 'circle' | 'ribbon';
}

const WAVE_ONE_PIECES: ConfettiPieceSpec[] = [
  { dx: -142, dy: -165, rot: -210, delay: 0, dur: 1320, color: 'gold', shape: 'ribbon' },
  { dx: 146, dy: -158, rot: 230, delay: 20, dur: 1360, color: 'cyan', shape: 'diamond' },
  { dx: -104, dy: -210, rot: -165, delay: 35, dur: 1420, color: 'emerald', shape: 'circle' },
  { dx: 108, dy: -205, rot: 185, delay: 45, dur: 1400, color: 'gold', shape: 'diamond' },
  { dx: -165, dy: -75, rot: -260, delay: 60, dur: 1280, color: 'cyan', shape: 'ribbon' },
  { dx: 168, dy: -82, rot: 250, delay: 70, dur: 1300, color: 'emerald', shape: 'ribbon' },
  { dx: -56, dy: -235, rot: -140, delay: 25, dur: 1460, color: 'gold', shape: 'circle' },
  { dx: 62, dy: -228, rot: 155, delay: 30, dur: 1440, color: 'cyan', shape: 'circle' },
  { dx: -132, dy: 58, rot: -195, delay: 85, dur: 1340, color: 'emerald', shape: 'diamond' },
  { dx: 136, dy: 64, rot: 205, delay: 90, dur: 1350, color: 'gold', shape: 'ribbon' },
  { dx: -84, dy: 125, rot: -175, delay: 105, dur: 1390, color: 'cyan', shape: 'diamond' },
  { dx: 88, dy: 120, rot: 190, delay: 110, dur: 1380, color: 'emerald', shape: 'circle' },
  { dx: -18, dy: -248, rot: -120, delay: 15, dur: 1480, color: 'emerald', shape: 'ribbon' },
  { dx: 24, dy: -190, rot: 145, delay: 55, dur: 1350, color: 'gold', shape: 'diamond' },
  { dx: -152, dy: -12, rot: -220, delay: 75, dur: 1310, color: 'gold', shape: 'circle' },
  { dx: 154, dy: -18, rot: 215, delay: 80, dur: 1320, color: 'cyan', shape: 'ribbon' },
];

const COLOR_MAP: Record<ConfettiPieceSpec['color'], string> = {
  gold: 'bg-gold-bright',
  emerald: 'bg-success',
  cyan: 'bg-shimmer-cyan',
};

const SHAPE_MAP: Record<ConfettiPieceSpec['shape'], string> = {
  diamond: 'w-2.5 h-2.5 rotate-45 rounded-[2px]',
  circle: 'w-2.5 h-2.5 rounded-full',
  ribbon: 'w-3.5 h-1.5 rounded-[2px]',
};

interface GeometricConfettiProps {
  waves?: 1 | 2;
}

/**
 * Pure CSS geometric confetti burst (diamonds, circles, and ribbons
 * in gold, emerald, and cyan — zero emojis).
 */
export function GeometricConfetti({ waves = 1 }: GeometricConfettiProps) {
  const allPieces =
    waves === 2
      ? [
          ...WAVE_ONE_PIECES,
          ...WAVE_ONE_PIECES.map((p) => ({
            ...p,
            dx: Math.round(p.dx * -0.88),
            dy: Math.round(p.dy * 1.08),
            delay: p.delay + 340,
            dur: p.dur + 120,
          })),
        ]
      : WAVE_ONE_PIECES;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
    >
      {allPieces.map((piece, idx) => (
        <span
          key={idx}
          style={
            {
              '--cf-dx': `${piece.dx}px`,
              '--cf-dy': `${piece.dy}px`,
              '--cf-rot': `${piece.rot}deg`,
              '--cf-delay': `${piece.delay}ms`,
              '--cf-dur': `${piece.dur}ms`,
            } as CSSProperties
          }
          className={`absolute ${SHAPE_MAP[piece.shape]} ${COLOR_MAP[piece.color]} animate-confetti-piece`}
        />
      ))}
    </div>
  );
}

/**
 * Subtle slowly rotating 12-ray soft golden sunburst aura behind celebratory cards.
 */
export function GoldenSunburstAura({ className = '' }: { className?: string }) {
  const rayAngles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-center justify-center ${className}`}
    >
      <svg
        width="440"
        height="440"
        viewBox="0 0 440 440"
        fill="none"
        className="w-[440px] h-[440px] shrink-0 animate-sunburst-spin"
      >
        <defs>
          <radialGradient id="sunburst-fade" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--color-gold-light)" stopOpacity="0.42" />
            <stop offset="48%" stopColor="var(--color-gold-bright)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--color-gold)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="220" cy="220" r="205" fill="url(#sunburst-fade)" />

        {rayAngles.map((deg) => (
          <polygon
            key={deg}
            points="220,220 202,16 238,16"
            fill="url(#sunburst-fade)"
            transform={`rotate(${deg} 220 220)`}
          />
        ))}
      </svg>
    </div>
  );
}
