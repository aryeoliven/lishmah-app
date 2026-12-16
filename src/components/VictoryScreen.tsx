import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ChevronLeft } from 'lucide-react';
import { HE } from '../i18n/he';
import type { CompletionEvaluation, StepNumber } from '../types';
import {
  playClick,
  playPearlCollect,
  playPearlPop,
} from '../utils/sound';
import { FlyingPearls, type ViewportPoint } from './FlyingPearls';
import { TopStatsBar } from './TopStatsBar';

interface VictoryScreenProps {
  stepNumber: StepNumber;
  evaluation: CompletionEvaluation;
  pearlsEarnedInQuiz: number;
  streak: number;
  longestStreak: number;
  flamesBalance: number;
  initialTopPearls: number;
  onReturnToPath: (
    completedStep: StepNumber,
    allSevenNowCompleted: boolean
  ) => void;
}

interface BokehDotSpec {
  id: string;
  top: string;
  start: string;
  size: number;
  delayMs: number;
  durSec: number;
}

const WARM_BOKEH_DOTS: BokehDotSpec[] = [
  { id: 'bk-1', top: '6%', start: '48%', size: 6, delayMs: 0, durSec: 2.5 },
  { id: 'bk-2', top: '18%', start: '18%', size: 8, delayMs: 360, durSec: 2.8 },
  { id: 'bk-3', top: '20%', start: '82%', size: 7, delayMs: 620, durSec: 2.4 },
  { id: 'bk-4', top: '44%', start: '8%', size: 6, delayMs: 200, durSec: 2.9 },
  { id: 'bk-5', top: '48%', start: '92%', size: 7, delayMs: 480, durSec: 2.6 },
  { id: 'bk-6', top: '76%', start: '14%', size: 6, delayMs: 740, durSec: 2.7 },
  { id: 'bk-7', top: '78%', start: '86%', size: 8, delayMs: 140, durSec: 2.5 },
];

export function VictoryScreen({
  stepNumber,
  evaluation,
  streak,
  longestStreak,
  flamesBalance,
  initialTopPearls,
  onReturnToPath,
}: VictoryScreenProps) {
  const isReviewOnly = evaluation.outcome === 'replay-review';
  const totalAwarded = evaluation.totalPearlsAwarded;

  const [isCollecting, setIsCollecting] = useState(false);
  const [flyOrigins, setFlyOrigins] = useState<ViewportPoint[]>([]);
  const [impactedCount, setImpactedCount] = useState(0);
  const [counterBumpNonce, setCounterBumpNonce] = useState(0);

  const pearlCounterRef = useRef<HTMLButtonElement>(null);
  const pearlAnchorRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Subtle celebratory pearl chime accents as the centerpiece drops in
  useEffect(() => {
    if (isReviewOnly) return;
    const t1 = window.setTimeout(() => playPearlPop(0), 220);
    const t2 = window.setTimeout(() => playPearlPop(1), 390);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isReviewOnly]);

  const handleReturnClick = () => {
    if (isCollecting) return;

    if (isReviewOnly || totalAwarded <= 0) {
      playClick();
      onReturnToPath(stepNumber, evaluation.allSevenNowCompleted);
      return;
    }

    playClick();

    const anchorPoints: ViewportPoint[] = [];
    for (const el of pearlAnchorRefs.current) {
      if (el) {
        const r = el.getBoundingClientRect();
        anchorPoints.push({
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
        });
      }
    }

    const fallbackCenter: ViewportPoint = anchorPoints[0] ?? {
      x: window.innerWidth / 2,
      y: window.innerHeight * 0.46,
    };

    const points: ViewportPoint[] = [];
    for (let i = 0; i < totalAwarded; i++) {
      const base =
        anchorPoints.length > 0
          ? anchorPoints[i % anchorPoints.length]
          : fallbackCenter;
      points.push({
        x: base.x + ((i % 3) - 1) * 8,
        y: base.y + (i >= 3 ? -6 : 0),
      });
    }

    setFlyOrigins(points);
    setIsCollecting(true);
  };

  const displayedTopPearls = initialTopPearls + impactedCount;
  const aliyahName = HE.steps.aliyot[stepNumber].label;
  const heroCloudSrc = evaluation.earnedFlameToday
    ? '/illustrations/cloud-flame.png'
    : '/illustrations/cloud-gems.png';

  return (
    <div className="relative flex-1 flex flex-col kviyus-victory-canvas min-h-[100dvh] overflow-hidden select-none">
      {/* Soft Ambient Glory Clouds */}
      <img
        src="/illustrations/glory-cloud-1.png"
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="pointer-events-none select-none absolute top-[12%] -start-10 w-44 opacity-70 animate-cloud-drift"
      />
      <img
        src="/illustrations/glory-cloud-2.png"
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="pointer-events-none select-none absolute top-[14%] -end-12 w-48 opacity-65 animate-cloud-drift-reverse"
      />
      <img
        src="/illustrations/glory-cloud-3.png"
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="pointer-events-none select-none absolute bottom-2 -start-6 w-52 opacity-75 animate-cloud-drift-reverse"
      />
      <img
        src="/illustrations/glory-cloud-1.png"
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="pointer-events-none select-none absolute -bottom-3 -end-8 w-48 opacity-70 animate-cloud-drift"
      />

      <TopStatsBar
        streak={streak}
        longestStreak={longestStreak}
        flamesBalance={flamesBalance}
        pearls={displayedTopPearls}
        variant="celebration-light"
        pearlCounterRef={pearlCounterRef}
        impactNonce={counterBumpNonce}
      />

      {!isReviewOnly && totalAwarded > 0 && (
        <FlyingPearls
          active={isCollecting}
          count={totalAwarded}
          sourcePoints={flyOrigins}
          targetRef={pearlCounterRef}
          staggerMs={85}
          onPearlImpact={(idx) => {
            setImpactedCount((c) => c + 1);
            setCounterBumpNonce((n) => n + 1);
            playPearlCollect(idx);
          }}
          onComplete={() => {
            onReturnToPath(stepNumber, evaluation.allSevenNowCompleted);
          }}
        />
      )}

      <main className="relative z-10 flex-1 flex flex-col justify-center px-6 pb-10 pt-14">
        <div className="relative kviyus-victory-card px-6 pt-3 pb-7 flex flex-col items-center text-center animate-card-spring-enter">
          {/* 1. Joyful Cloud Mascot Peeking Over Top of Card */}
          <div className="relative -mt-24 mb-1 flex items-center justify-center">
            <img
              src={heroCloudSrc}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="w-[186px] max-w-[78%] h-auto object-contain pointer-events-none select-none animate-parasha-chest-float"
            />
          </div>

          {/* 2. Clean Display Title (32px / 500) */}
          <h2 className="font-ui font-medium text-[2rem] leading-tight text-kviyus-fg tracking-tight">
            {HE.victory.aliyahCompletedTitle(aliyahName)}
          </h2>

          {/* 3. Centerpiece Trio of Luminous /illustrations/gem.png Gems + Warm Bokeh Dots */}
          <div className="relative my-5 w-full max-w-[300px] h-[176px] flex items-center justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-60 h-60 rounded-full kviyus-orb-today-halo animate-aura-pulse"
            />

            {/* Soft Warm Floating Golden Dots */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-visible"
            >
              {WARM_BOKEH_DOTS.map((dot) => (
                <span
                  key={dot.id}
                  style={
                    {
                      top: dot.top,
                      insetInlineStart: dot.start,
                      width: dot.size,
                      height: dot.size,
                      '--sp-delay': `${dot.delayMs}ms`,
                      '--sp-dur': `${dot.durSec}s`,
                    } as CSSProperties
                  }
                  className="absolute rounded-full bg-[#F2BD78]/75 animate-victory-sparkle-twinkle"
                />
              ))}
            </div>

            {/* 3 Bespoke Prominent Gems (Launch Anchors for FlyingPearls) */}
            <div
              className={`relative z-10 flex items-end justify-center gap-0.5 transition-[transform,opacity] duration-200 ${
                isCollecting ? 'opacity-25 scale-90' : 'opacity-100 scale-100'
              }`}
            >
              {/* Start Flanking Gem */}
              <div
                ref={(el) => {
                  pearlAnchorRefs.current[1] = el;
                }}
                style={{ animationDelay: '160ms' }}
                className="mb-1 animate-pearl-drop-overshoot"
              >
                <div
                  style={{ animationDelay: '350ms' }}
                  className="animate-victory-pearl-breathe"
                >
                  <img
                    src="/illustrations/gem.png"
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="async"
                    className="w-[92px] h-[92px] object-contain drop-shadow-[0_12px_20px_rgba(239,164,140,0.46)]"
                  />
                </div>
              </div>

              {/* Central Hero Gem */}
              <div
                ref={(el) => {
                  pearlAnchorRefs.current[0] = el;
                }}
                style={{ animationDelay: '60ms' }}
                className="relative z-20 mb-3 animate-pearl-drop-overshoot"
              >
                <div className="animate-victory-pearl-breathe">
                  <img
                    src="/illustrations/gem.png"
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="async"
                    className="w-[132px] h-[132px] object-contain drop-shadow-[0_16px_28px_rgba(239,164,140,0.56)]"
                  />
                </div>
              </div>

              {/* End Flanking Gem */}
              <div
                ref={(el) => {
                  pearlAnchorRefs.current[2] = el;
                }}
                style={{ animationDelay: '260ms' }}
                className="mb-1 animate-pearl-drop-overshoot"
              >
                <div
                  style={{ animationDelay: '700ms' }}
                  className="animate-victory-pearl-breathe"
                >
                  <img
                    src="/illustrations/gem.png"
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="async"
                    className="w-[92px] h-[92px] object-contain drop-shadow-[0_12px_20px_rgba(239,164,140,0.46)]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 4. Clean Reward Summary & Optional Daily Streak Pill */}
          <div className="flex flex-col items-center gap-2.5">
            {!isReviewOnly && totalAwarded > 0 ? (
              <p className="text-[1.125rem] font-normal text-kviyus-fg tracking-tight tabular-nums">
                {HE.victory.collectedPearlsLine(totalAwarded)}
              </p>
            ) : (
              <p className="text-[1.125rem] font-medium text-kviyus-fg tracking-tight">
                {HE.victory.blessedReviewTitle}
              </p>
            )}

            {evaluation.earnedFlameToday && (
              <div className="flex flex-col items-center gap-2 animate-pearl-elastic-snap">
                {!isReviewOnly && totalAwarded > 0 && (
                  <p className="text-[1rem] font-medium text-kviyus-fg tracking-tight">
                    {HE.victory.blessedReviewTitle}
                  </p>
                )}
                <div className="inline-flex items-center gap-2 rounded-[14px] bg-kviyus-today px-4 py-1.5 text-kviyus-fg">
                  <span className="text-[15px] font-medium tracking-tight">
                    {HE.victory.streakEarnedPill}
                  </span>
                  <img
                    src="/illustrations/flame.svg"
                    alt=""
                    aria-hidden="true"
                    className="w-[15px] h-[18px] object-contain shrink-0"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 5. Primary .glow-button CTA to Return to Path */}
          <button
            type="button"
            disabled={isCollecting}
            onClick={handleReturnClick}
            className="glow-button mt-7 w-full"
          >
            <span>
              {isCollecting
                ? HE.victory.collectingBtn
                : HE.victory.returnToPathBtn}
            </span>
            {!isCollecting && (
              <ChevronLeft className="w-5 h-5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </main>
    </div>
  );
}
