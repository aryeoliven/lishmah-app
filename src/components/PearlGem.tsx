import { useId } from 'react';

interface PearlGemProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'hero';
  variant?: 'lit' | 'debossed-tile' | 'socket-dark' | 'socket-light';
  glowing?: boolean;
  className?: string;
}

const SIZE_PX: Record<NonNullable<PearlGemProps['size']>, number> = {
  xs: 16,
  sm: 21,
  md: 25,
  lg: 34,
  xl: 46,
  '2xl': 64,
  hero: 84,
};

/**
 * Custom glossy 3D faceted SVG Pearl/Gem with bright inner specular shine,
 * plus a debossed inner-shadow socket variant for unearned slots on completed tiles.
 */
export function PearlGem({
  size = 'md',
  variant = 'lit',
  glowing = true,
  className = '',
}: PearlGemProps) {
  const uid = useId().replace(/:/g, '');
  const px = SIZE_PX[size];

  if (variant === 'debossed-tile') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        {/* Outer bottom catch-light rim of recessed socket */}
        <polygon
          points="16,3.2 26.2,9 28.2,19.8 21.4,28.8 10.6,28.8 3.8,19.8 5.8,9"
          fill="var(--color-pearl-deboss-fill)"
          stroke="var(--color-pearl-deboss-rim)"
          strokeOpacity="0.45"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Upper inner-shadow crescent giving deep debossed cavity feel */}
        <polygon
          points="16,3.2 26.2,9 24.4,13.4 16,8.4 7.6,13.4 5.8,9"
          fill="var(--color-pearl-deboss-inner)"
          opacity="0.88"
        />
        {/* Subtle inner gem silhouette depression */}
        <polygon
          points="16,8.8 21.6,12 22.8,18.4 19,23.2 13,23.2 9.2,18.4 10.4,12"
          fill="var(--color-pearl-deboss-inner)"
          opacity="0.45"
        />
      </svg>
    );
  }

  if (variant === 'socket-dark' || variant === 'socket-light') {
    const isDark = variant === 'socket-dark';
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <polygon
          points="16,2.5 26.5,8.5 28.5,19.5 21.5,28.5 10.5,28.5 3.5,19.5 5.5,8.5"
          fill={
            isDark
              ? 'var(--color-pearl-socket)'
              : 'var(--color-pearl-socket-light)'
          }
          stroke={
            isDark ? 'var(--color-header-border)' : 'var(--color-border-subtle)'
          }
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <polygon
          points="16,3.2 25.8,8.8 23.6,12.2 16,7.6 8.4,12.2 6.2,8.8"
          fill="var(--color-ink-primary)"
          opacity={isDark ? '0.45' : '0.1'}
        />
        <polygon
          points="16,8.2 22.2,11.6 23.4,18.2 19.2,23.5 12.8,23.5 8.6,18.2 9.8,11.6"
          stroke={
            isDark ? 'var(--color-header-border)' : 'var(--color-border-subtle)'
          }
          strokeWidth="1"
          strokeDasharray="2 2"
          opacity="0.65"
        />
      </svg>
    );
  }

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${glowing ? 'pearl-glow' : ''} ${className}`}
    >
      <defs>
        <linearGradient
          id={`core-${uid}`}
          x1="8"
          y1="5"
          x2="24"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--color-pearl-top)" />
          <stop offset="45%" stopColor="var(--color-pearl-core)" />
          <stop offset="100%" stopColor="var(--color-pearl-mid)" />
        </linearGradient>
        <linearGradient
          id={`top-${uid}`}
          x1="10"
          y1="3"
          x2="20"
          y2="14"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--color-pearl-highlight)" />
          <stop offset="55%" stopColor="var(--color-pearl-cyan)" />
          <stop offset="100%" stopColor="var(--color-pearl-top)" />
        </linearGradient>
        <linearGradient
          id={`base-${uid}`}
          x1="16"
          y1="18"
          x2="16"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--color-pearl-mid)" />
          <stop offset="100%" stopColor="var(--color-pearl-deep)" />
        </linearGradient>
      </defs>

      {/* Outer 3D Gem Silhouette */}
      <polygon
        points="16,2 27,8.2 29,19.8 21.8,29 10.2,29 3,19.8 5,8.2"
        fill={`url(#core-${uid})`}
        stroke="var(--color-pearl-rim)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Upper Cyan-Gold Iridescent Crown Facets */}
      <polygon
        points="16,2 27,8.2 22.2,11.6 16,8.2 9.8,11.6 5,8.2"
        fill={`url(#top-${uid})`}
        opacity="0.94"
      />

      {/* Side Bevel Facets */}
      <polygon
        points="5,8.2 9.8,11.6 8.6,18.8 3,19.8"
        fill="var(--color-pearl-top)"
        opacity="0.75"
      />
      <polygon
        points="27,8.2 29,19.8 23.4,18.8 22.2,11.6"
        fill="var(--color-pearl-mid)"
        opacity="0.68"
      />

      {/* Lower Deep Amber Shadow Facets */}
      <polygon
        points="3,19.8 8.6,18.8 12.2,23.6 10.2,29"
        fill={`url(#base-${uid})`}
        opacity="0.88"
      />
      <polygon
        points="29,19.8 21.8,29 19.8,23.6 23.4,18.8"
        fill="var(--color-pearl-deep)"
        opacity="0.84"
      />
      <polygon
        points="10.2,29 12.2,23.6 19.8,23.6 21.8,29"
        fill="var(--color-pearl-deep)"
        opacity="0.92"
      />

      {/* Central Table Facet */}
      <polygon
        points="16,8.2 22.2,11.6 23.4,18.8 19.8,23.6 12.2,23.6 8.6,18.8 9.8,11.6"
        fill={`url(#core-${uid})`}
        stroke="var(--color-pearl-highlight)"
        strokeOpacity="0.6"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />

      {/* Bright Inner Specular Highlight */}
      <polygon
        points="15.6,9.4 19.6,11.6 16.5,13.7 11.2,12.2"
        fill="var(--color-pearl-highlight)"
        opacity="0.95"
      />
      <circle
        cx="11.4"
        cy="7.1"
        r="1.35"
        fill="var(--color-pearl-highlight)"
        opacity="0.98"
      />
    </svg>
  );
}
