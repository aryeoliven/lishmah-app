import { useId } from 'react';

interface CloudSilhouetteProps {
  className?: string;
  opacity?: number;
  flip?: boolean;
  withShadow?: boolean;
}

/**
 * Soft pastel-cream & lavender daytime SVG cloud matching the airy Kviyus sky palette.
 */
export function CloudSilhouette({
  className = '',
  opacity = 0.95,
  flip = false,
  withShadow = true,
}: CloudSilhouetteProps) {
  const uid = useId();
  const domeGradId = `cloud-dome-${uid}`;

  return (
    <svg
      viewBox="0 0 240 84"
      fill="none"
      aria-hidden="true"
      style={{ opacity, transform: flip ? 'scaleX(-1)' : undefined }}
      className={`pointer-events-none select-none ${
        withShadow ? 'cloud-ambient-shadow' : ''
      } ${className}`}
    >
      <defs>
        <linearGradient
          id={domeGradId}
          x1="120"
          y1="2"
          x2="120"
          y2="74"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--color-cloud-white)" />
          <stop offset="68%" stopColor="var(--color-cloud-cream)" />
          <stop offset="100%" stopColor="var(--color-cloud-tint)" />
        </linearGradient>
      </defs>

      <path
        d="M24 75H212C225.25 75 236 64.25 236 51C236 38.42 226.32 28.1 213.98 27.08C208.35 12.92 194.52 3 178.3 3C163.75 3 151.07 11.12 144.6 23.07C138.72 18.04 131.1 15 122.75 15C106.11 15 92.29 27.08 89.62 42.95C85.18 40.46 80.07 39 74.62 39C58.5 39 45.32 51.6 44.32 67.47C33.8 68.1 24 71.1 24 75Z"
        fill="var(--color-cloud-tint)"
        transform="translate(0, 3.5)"
      />
      <path
        d="M24 73H212C225.25 73 236 62.25 236 49C236 36.42 226.32 26.1 213.98 25.08C208.35 10.92 194.52 1 178.3 1C163.75 1 151.07 9.12 144.6 21.07C138.72 16.04 131.1 13 122.75 13C106.11 13 92.29 25.08 89.62 40.95C85.18 38.46 80.07 37 74.62 37C58.5 37 45.32 49.6 44.32 65.47C33.8 66.1 24 69.1 24 73Z"
        fill={`url(#${domeGradId})`}
      />
    </svg>
  );
}

export type CloudTransitionPhase = 'idle' | 'closing' | 'covered' | 'parting';

interface CloudTransitionProps {
  phase: CloudTransitionPhase;
}

/**
 * Cohesive, non-blocking, GPU-composited cloud sweep (~500ms total) matching Shira's
 * soft pastel-indigo/cream visual language: layers `/illustrations/glory-cloud-1.png`,
 * `/illustrations/glory-cloud-2.png`, and `/illustrations/glory-cloud-3.png` over a
 * soft `#ECEEF8` / `#FFFAEF` veil with natural sculpted edges and zero harsh seams.
 */
export function CloudTransition({ phase }: CloudTransitionProps) {
  if (phase === 'idle') return null;

  const veilAnimClass =
    phase === 'closing'
      ? 'animate-cloud-veil-in'
      : phase === 'parting'
      ? 'animate-cloud-veil-out'
      : 'opacity-100';

  const rightLayerClass =
    phase === 'closing'
      ? 'animate-cloud-layer-in-right'
      : phase === 'parting'
      ? 'animate-cloud-layer-out-right'
      : 'opacity-100';

  const leftLayerClass =
    phase === 'closing'
      ? 'animate-cloud-layer-in-left'
      : phase === 'parting'
      ? 'animate-cloud-layer-out-left'
      : 'opacity-100';

  const centerLayerClass =
    phase === 'closing'
      ? 'animate-cloud-layer-in-up'
      : phase === 'parting'
      ? 'animate-cloud-layer-out-down'
      : 'opacity-100';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-50 flex justify-center overflow-hidden pointer-events-none select-none"
    >
      <div className="relative w-full max-w-[430px] h-full overflow-hidden">
        {/* Soft Pastel-Indigo & Warm Cream Mist Veil (#ECEEF8 -> #FFFAEF) */}
        <div
          className={`absolute inset-0 cloud-transition-veil ${veilAnimClass}`}
        />

        {/* Upper-Start Sculpted Glory Cloud Layer */}
        <div
          className={`absolute top-[4%] -start-[20%] w-[92%] ${rightLayerClass}`}
        >
          <img
            src="/illustrations/glory-cloud-1.png"
            alt=""
            loading="eager"
            decoding="async"
            className="w-full h-auto object-contain opacity-95 drop-shadow-[0_14px_28px_rgba(58,60,102,0.1)]"
          />
        </div>

        {/* Upper-End Sculpted Glory Cloud Layer */}
        <div
          className={`absolute top-[16%] -end-[22%] w-[96%] ${leftLayerClass}`}
        >
          <img
            src="/illustrations/glory-cloud-2.png"
            alt=""
            loading="eager"
            decoding="async"
            className="w-full h-auto object-contain opacity-95 drop-shadow-[0_14px_28px_rgba(58,60,102,0.1)]"
          />
        </div>

        {/* Center Sculpted Cloud Canopy */}
        <div
          className={`absolute top-[36%] -inset-x-[16%] flex justify-center ${centerLayerClass}`}
        >
          <img
            src="/illustrations/glory-cloud-3.png"
            alt=""
            loading="eager"
            decoding="async"
            className="w-[128%] max-w-none h-auto object-contain opacity-95 drop-shadow-[0_18px_36px_rgba(58,60,102,0.12)]"
          />
        </div>

        {/* Lower-Start & Lower-End Overlapping Sculpted Cloud Banks */}
        <div
          className={`absolute bottom-[8%] -start-[18%] w-[92%] ${rightLayerClass}`}
        >
          <img
            src="/illustrations/glory-cloud-2.png"
            alt=""
            loading="eager"
            decoding="async"
            className="w-full h-auto object-contain opacity-90"
          />
        </div>

        <div
          className={`absolute -bottom-[2%] -end-[18%] w-[96%] ${leftLayerClass}`}
        >
          <img
            src="/illustrations/glory-cloud-1.png"
            alt=""
            loading="eager"
            decoding="async"
            className="w-full h-auto object-contain opacity-90"
          />
        </div>
      </div>
    </div>
  );
}
