import { useId } from 'react';
import type { CSSProperties } from 'react';

interface StarSpec {
  id: number;
  x: string;
  y: string;
  size: number;
  color: string;
  dur: string;
  delay: string;
  minOp: number;
  maxOp: number;
  diamond?: boolean;
}

const NIGHT_STARS: StarSpec[] = [
  { id: 1, x: '8%', y: '4%', size: 2, color: '#FEF9C3', dur: '3.4s', delay: '0.1s', minOp: 0.25, maxOp: 0.95 },
  { id: 2, x: '22%', y: '7%', size: 1.5, color: '#FFFFFF', dur: '2.8s', delay: '0.8s', minOp: 0.2, maxOp: 0.8 },
  { id: 3, x: '37%', y: '3.5%', size: 2.5, color: '#BAE6FD', dur: '4.1s', delay: '0.4s', minOp: 0.22, maxOp: 0.9, diamond: true },
  { id: 4, x: '54%', y: '6%', size: 1.5, color: '#FFFFFF', dur: '3.0s', delay: '1.3s', minOp: 0.18, maxOp: 0.85 },
  { id: 5, x: '71%', y: '4.5%', size: 2, color: '#FEF08A', dur: '3.7s', delay: '0.6s', minOp: 0.24, maxOp: 0.96 },
  { id: 6, x: '88%', y: '7.5%', size: 2.5, color: '#FFFFFF', dur: '4.4s', delay: '1.7s', minOp: 0.2, maxOp: 0.92, diamond: true },
  { id: 7, x: '14%', y: '13%', size: 1.5, color: '#BAE6FD', dur: '2.9s', delay: '1.1s', minOp: 0.18, maxOp: 0.78 },
  { id: 8, x: '31%', y: '15%', size: 2, color: '#FFFFFF', dur: '3.6s', delay: '2.1s', minOp: 0.2, maxOp: 0.88 },
  { id: 9, x: '48%', y: '12%', size: 1.5, color: '#FEF9C3', dur: '3.1s', delay: '0.5s', minOp: 0.2, maxOp: 0.84 },
  { id: 10, x: '66%', y: '14.5%', size: 2.5, color: '#FEF08A', dur: '4.0s', delay: '1.5s', minOp: 0.25, maxOp: 0.95, diamond: true },
  { id: 11, x: '83%', y: '13%', size: 1.5, color: '#FFFFFF', dur: '2.7s', delay: '0.2s', minOp: 0.18, maxOp: 0.82 },
  { id: 12, x: '93%', y: '18%', size: 2, color: '#BAE6FD', dur: '3.9s', delay: '1.8s', minOp: 0.2, maxOp: 0.86 },
  { id: 13, x: '6%', y: '22%', size: 2.5, color: '#FEF9C3', dur: '4.2s', delay: '0.9s', minOp: 0.24, maxOp: 0.94, diamond: true },
  { id: 14, x: '19%', y: '25%', size: 1.5, color: '#FFFFFF', dur: '3.2s', delay: '2.4s', minOp: 0.16, maxOp: 0.76 },
  { id: 15, x: '77%', y: '23%', size: 2, color: '#FFFFFF', dur: '3.5s', delay: '0.3s', minOp: 0.22, maxOp: 0.9 },
  { id: 16, x: '90%', y: '27%', size: 1.5, color: '#FEF08A', dur: '2.8s', delay: '1.2s', minOp: 0.2, maxOp: 0.82 },
  { id: 17, x: '11%', y: '34%', size: 1.5, color: '#BAE6FD', dur: '3.6s', delay: '1.9s', minOp: 0.18, maxOp: 0.78 },
  { id: 18, x: '27%', y: '31%', size: 2, color: '#FFFFFF', dur: '4.3s', delay: '0.7s', minOp: 0.2, maxOp: 0.86 },
  { id: 19, x: '74%', y: '33%', size: 1.5, color: '#FEF9C3', dur: '3.0s', delay: '2.2s', minOp: 0.18, maxOp: 0.82 },
  { id: 20, x: '87%', y: '37%', size: 2, color: '#FFFFFF', dur: '3.8s', delay: '0.5s', minOp: 0.22, maxOp: 0.88 },
  { id: 21, x: '5%', y: '46%', size: 2, color: '#FFFFFF', dur: '3.3s', delay: '1.4s', minOp: 0.18, maxOp: 0.8 },
  { id: 22, x: '94%', y: '48%', size: 2.5, color: '#BAE6FD', dur: '4.1s', delay: '0.8s', minOp: 0.2, maxOp: 0.86, diamond: true },
  { id: 23, x: '16%', y: '56%', size: 1.5, color: '#FEF08A', dur: '3.1s', delay: '2.0s', minOp: 0.16, maxOp: 0.74 },
  { id: 24, x: '84%', y: '58%', size: 2, color: '#FFFFFF', dur: '3.7s', delay: '1.0s', minOp: 0.18, maxOp: 0.8 },
  { id: 25, x: '9%', y: '68%', size: 2, color: '#FEF9C3', dur: '3.9s', delay: '0.4s', minOp: 0.18, maxOp: 0.82 },
  { id: 26, x: '35%', y: '66%', size: 1.5, color: '#FFFFFF', dur: '2.9s', delay: '1.6s', minOp: 0.16, maxOp: 0.74 },
  { id: 27, x: '68%', y: '70%', size: 2, color: '#BAE6FD', dur: '4.0s', delay: '0.2s', minOp: 0.2, maxOp: 0.84 },
  { id: 28, x: '91%', y: '72%', size: 1.5, color: '#FFFFFF', dur: '3.3s', delay: '2.3s', minOp: 0.16, maxOp: 0.76 },
  { id: 29, x: '13%', y: '82%', size: 2.5, color: '#FEF08A', dur: '4.2s', delay: '1.1s', minOp: 0.2, maxOp: 0.88, diamond: true },
  { id: 30, x: '44%', y: '80%', size: 1.5, color: '#FFFFFF', dur: '3.0s', delay: '0.6s', minOp: 0.16, maxOp: 0.72 },
  { id: 31, x: '78%', y: '84%', size: 2, color: '#FEF9C3', dur: '3.5s', delay: '1.7s', minOp: 0.18, maxOp: 0.82 },
  { id: 32, x: '28%', y: '92%', size: 1.5, color: '#BAE6FD', dur: '3.2s', delay: '0.9s', minOp: 0.16, maxOp: 0.74 },
  { id: 33, x: '61%', y: '93%', size: 2, color: '#FFFFFF', dur: '3.8s', delay: '2.1s', minOp: 0.18, maxOp: 0.78 },
  { id: 34, x: '89%', y: '91%', size: 1.5, color: '#FEF08A', dur: '2.9s', delay: '0.3s', minOp: 0.16, maxOp: 0.75 },
];

/**
 * Serene moonlit night cloud with deep twilight indigo-blue shading (#2A3B6E)
 * and a delicate cool silver-blue moonlight rim light.
 */
export function NightCloudVector({
  className = '',
  opacity = 0.55,
  flip = false,
}: {
  className?: string;
  opacity?: number;
  flip?: boolean;
}) {
  const uid = useId();
  const bodyGradId = `night-cloud-body-${uid}`;
  const rimGradId = `night-cloud-rim-${uid}`;

  return (
    <svg
      viewBox="0 0 220 74"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{
        opacity,
        transform: flip ? 'scaleX(-1)' : undefined,
      }}
    >
      <defs>
        <linearGradient
          id={bodyGradId}
          x1="110"
          y1="2"
          x2="110"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3B508E" />
          <stop offset="45%" stopColor="var(--color-night-cloud-base)" />
          <stop offset="100%" stopColor="var(--color-night-cloud-deep)" />
        </linearGradient>
        <linearGradient
          id={rimGradId}
          x1="110"
          y1="2"
          x2="110"
          y2="42"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#D6E4FF" stopOpacity="0.45" />
          <stop offset="55%" stopColor="var(--color-night-cloud-rim)" stopOpacity="0.14" />
          <stop offset="100%" stopColor="var(--color-night-cloud-base)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Main serene moonlit cloud silhouette */}
      <path
        d="M28 62H190C203.255 62 214 52.8 214 41.5C214 31.4 205.5 23 194.2 21.4C191.1 10.6 180.1 2.5 167 2.5C156.9 2.5 148 7.5 143 15.1C137.4 9.5 129.2 6 120 6C104.2 6 91.2 16.4 88.2 30.1C84.7 28.4 80.7 27.5 76.4 27.5C63.5 27.5 52.8 36.1 50.8 47.2C48.1 45.7 44.8 44.8 41.2 44.8C30.6 44.8 22 51.6 22 60C22 60.7 22.1 61.4 22.2 62H28Z"
        fill={`url(#${bodyGradId})`}
      />

      {/* Soft silvery-blue moonlight rim sheen along the upper crest */}
      <path
        d="M28 62H190C203.255 62 214 52.8 214 41.5C214 31.4 205.5 23 194.2 21.4C191.1 10.6 180.1 2.5 167 2.5C156.9 2.5 148 7.5 143 15.1C137.4 9.5 129.2 6 120 6C104.2 6 91.2 16.4 88.2 30.1C84.7 28.4 80.7 27.5 76.4 27.5C63.5 27.5 52.8 36.1 50.8 47.2C48.1 45.7 44.8 44.8 41.2 44.8C30.6 44.8 22 51.6 22 60C22 60.7 22.1 61.4 22.2 62H28Z"
        fill={`url(#${rimGradId})`}
        stroke="var(--color-night-cloud-rim)"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
    </svg>
  );
}

/**
 * Strictly clipped ambient starry night sky backdrop for the Chavura tab.
 * Isolated inside `absolute inset-0 overflow-hidden pointer-events-none` so
 * drifting clouds can never trigger horizontal viewport overflow or shift.
 */
export function ChavuraNightSkyBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
    >
      {/* Pure serene silvery-blue lunar mist high in the night sky */}
      <div
        className="absolute -top-12 start-1/2 -translate-x-1/2 w-[360px] h-[240px] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(165, 204, 255, 0.13) 0%, rgba(147, 197, 253, 0.05) 48%, transparent 74%)',
        }}
      />

      {/* Delicate twinkling stars */}
      {NIGHT_STARS.map((star) => (
        <span
          key={star.id}
          style={
            {
              left: star.x,
              top: star.y,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.color,
              boxShadow: `0 0 ${star.size * 3}px ${star.color}`,
              '--star-dur': star.dur,
              '--star-delay': star.delay,
              '--star-min': star.minOp,
              '--star-max': star.maxOp,
            } as CSSProperties
          }
          className={`absolute animate-star-twinkle ${
            star.diamond ? 'rotate-45 rounded-[1px]' : 'rounded-full'
          }`}
        />
      ))}

      {/* Soft moonlit drifting night clouds strictly clipped within backdrop */}
      <div className="absolute top-[7%] -start-10 w-[195px] animate-night-cloud-a">
        <NightCloudVector opacity={0.42} />
      </div>

      <div className="absolute top-[22%] -end-12 w-[225px] animate-night-cloud-b">
        <NightCloudVector opacity={0.46} flip />
      </div>

      <div className="absolute top-[47%] -start-14 w-[210px] animate-night-cloud-b">
        <NightCloudVector opacity={0.34} />
      </div>

      <div className="absolute top-[74%] -end-10 w-[230px] animate-night-cloud-a">
        <NightCloudVector opacity={0.36} flip />
      </div>
    </div>
  );
}
