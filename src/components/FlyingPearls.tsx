import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

export interface ViewportPoint {
  x: number;
  y: number;
}

interface FlyingPearlsProps {
  active: boolean;
  count: number;
  sourcePoints: ViewportPoint[];
  targetRef: RefObject<HTMLElement>;
  staggerMs?: number;
  flightDurationMs?: number;
  postLandingDelayMs?: number;
  onPearlImpact: (index: number) => void;
  onComplete: () => void;
}

/**
 * Launches individual glossy 3D SVG pearls along smooth quadratic-Bezier
 * curved arc trajectories straight into the live bounding box of the top-bar Pearl counter.
 */
export function FlyingPearls({
  active,
  count,
  sourcePoints,
  targetRef,
  staggerMs = 90,
  flightDurationMs = 470,
  postLandingDelayMs = 450,
  onPearlImpact,
  onComplete,
}: FlyingPearlsProps) {
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const onImpactRef = useRef(onPearlImpact);
  const onCompleteRef = useRef(onComplete);

  onImpactRef.current = onPearlImpact;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active || count <= 0) return;

    const fallbackOrigin: ViewportPoint = {
      x: window.innerWidth / 2,
      y: window.innerHeight * 0.52,
    };

    const origins: ViewportPoint[] = Array.from({ length: count }, (_, idx) => {
      if (sourcePoints.length === 0) return fallbackOrigin;
      const base = sourcePoints[idx % sourcePoints.length] ?? fallbackOrigin;
      return base;
    });

    const impacted = new Array<boolean>(count).fill(false);
    const startPerf = performance.now();
    let rafId = 0;
    let completionTimer: number | null = null;
    let finishedAllImpacts = false;

    const tick = (now: number) => {
      const targetEl = targetRef.current;
      const rect = targetEl?.getBoundingClientRect();
      const tx = rect ? rect.left + rect.width / 2 : window.innerWidth * 0.22;
      const ty = rect ? rect.top + rect.height / 2 : 34;

      let landedCount = 0;

      for (let i = 0; i < count; i++) {
        const el = itemRefs.current[i];
        const elapsed = now - (startPerf + i * staggerMs);

        if (elapsed < 0) {
          if (el) {
            el.style.opacity = '0';
          }
          continue;
        }

        const rawT = Math.min(1, elapsed / flightDurationMs);

        if (rawT >= 1) {
          landedCount++;
          if (el) {
            el.style.opacity = '0';
          }
          if (!impacted[i]) {
            impacted[i] = true;
            onImpactRef.current(i);
          }
          continue;
        }

        // Smooth magnetic acceleration curve along curved quadratic Bezier arc
        const u = 0.22 * rawT + 0.78 * rawT * rawT;
        const sx = origins[i].x;
        const sy = origins[i].y;

        const sideSign = i % 2 === 0 ? 1 : -1;
        const spread = sideSign * (44 + (i % 3) * 18);
        const cx = (sx + tx) / 2 + spread;
        const cy = Math.min(sy, ty) + Math.abs(sy - ty) * 0.28 - 42;

        const oneMinusU = 1 - u;
        const x =
          oneMinusU * oneMinusU * sx +
          2 * oneMinusU * u * cx +
          u * u * tx;
        const y =
          oneMinusU * oneMinusU * sy +
          2 * oneMinusU * u * cy +
          u * u * ty;

        const scale = 1.22 - 0.38 * u;

        if (el) {
          el.style.opacity = '1';
          el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale})`;
        }
      }

      if (landedCount < count) {
        rafId = window.requestAnimationFrame(tick);
      } else if (!finishedAllImpacts) {
        finishedAllImpacts = true;
        completionTimer = window.setTimeout(() => {
          onCompleteRef.current();
        }, postLandingDelayMs);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (completionTimer !== null) {
        window.clearTimeout(completionTimer);
      }
    };
  }, [
    active,
    count,
    sourcePoints,
    targetRef,
    staggerMs,
    flightDurationMs,
    postLandingDelayMs,
  ]);

  if (!active || count <= 0) return null;

  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="fixed inset-0 z-[70] pointer-events-none overflow-hidden"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          ref={(node) => {
            itemRefs.current[idx] = node;
          }}
          style={{ opacity: 0 }}
          className="absolute start-0 top-0 will-change-transform"
        >
          <img
            src="/illustrations/gem.png"
            alt=""
            loading="eager"
            decoding="async"
            className="w-[36px] h-[36px] object-contain drop-shadow-[0_6px_14px_rgba(239,164,140,0.62)]"
          />
        </div>
      ))}
    </div>
  );
}
