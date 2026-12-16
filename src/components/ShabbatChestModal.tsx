import { useEffect, useRef, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { HE } from '../i18n/he';
import {
  playChestBuildup,
  playClick,
  playPearlCollect,
  playPearlPop,
  playShabbatFanfare,
} from '../utils/sound';
import { PARASHA_CHEST_BONUS_PEARLS } from '../utils/storage';
import { FlyingPearls, type ViewportPoint } from './FlyingPearls';
import { GeometricConfetti } from './GeometricConfetti';
import { RadialLightBurst } from './RadialLightBurst';
import { TopStatsBar } from './TopStatsBar';

interface ShabbatChestModalProps {
  streak: number;
  longestStreak: number;
  flamesBalance: number;
  initialPearls: number;
  bonusPearls?: number;
  chestKind?: 'parasha' | 'chavura';
  onCommitClaim: () => void;
  onFinishClose: () => void;
}

type ChestRevealStage = 'buildup' | 'open';

export function ShabbatChestModal({
  streak,
  longestStreak,
  flamesBalance,
  initialPearls,
  bonusPearls = PARASHA_CHEST_BONUS_PEARLS,
  chestKind = 'parasha',
  onCommitClaim,
  onFinishClose,
}: ShabbatChestModalProps) {
  const chestStrings =
    chestKind === 'chavura' ? HE.chavuraChest : HE.parashaChest;
  const [stage, setStage] = useState<ChestRevealStage>('buildup');
  const [revealedClusterCount, setRevealedClusterCount] = useState(0);
  const [isCollecting, setIsCollecting] = useState(false);
  const [flyOrigins, setFlyOrigins] = useState<ViewportPoint[]>([]);
  const [impactedCount, setImpactedCount] = useState(0);
  const [counterBumpNonce, setCounterBumpNonce] = useState(0);

  const pearlCounterRef = useRef<HTMLButtonElement>(null);
  const clusterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const chestOriginRef = useRef<HTMLDivElement>(null);
  const committedRef = useRef(false);

  useEffect(() => {
    playChestBuildup();

    const timers: number[] = [];

    const openTimer = window.setTimeout(() => {
      setStage('open');
      playShabbatFanfare();

      for (let i = 0; i < 5; i++) {
        const tPop = window.setTimeout(() => {
          setRevealedClusterCount(i + 1);
          playPearlPop(Math.min(4, i));
        }, 180 + i * 110);
        timers.push(tPop);
      }
    }, 450);

    timers.push(openTimer);

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, []);

  const handleCollectParashaTreasure = () => {
    if (isCollecting || stage !== 'open') return;
    playClick();

    if (!committedRef.current) {
      committedRef.current = true;
      onCommitClaim();
    }

    const origins: ViewportPoint[] = [];
    for (let i = 0; i < 5; i++) {
      const el = clusterRefs.current[i];
      if (el) {
        const r = el.getBoundingClientRect();
        origins.push({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }
    }

    const chestRect = chestOriginRef.current?.getBoundingClientRect();
    const chestCenter: ViewportPoint = chestRect
      ? {
          x: chestRect.left + chestRect.width / 2,
          y: chestRect.top + chestRect.height * 0.48,
        }
      : { x: window.innerWidth / 2, y: window.innerHeight * 0.42 };

    while (origins.length < bonusPearls) {
      const idx = origins.length;
      origins.push({
        x: chestCenter.x + ((idx % 5) - 2) * 16,
        y: chestCenter.y + (idx % 2 === 0 ? -8 : 8),
      });
    }

    setFlyOrigins(origins);
    setIsCollecting(true);
  };

  const displayedPearls = initialPearls + impactedCount;

  return (
    <div className="fixed inset-0 z-50 flex justify-center kviyus-victory-canvas select-none overflow-hidden">
      <div className="relative w-full max-w-[430px] min-h-[100dvh] flex flex-col overflow-hidden">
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

        <TopStatsBar
          streak={streak}
          longestStreak={longestStreak}
          flamesBalance={flamesBalance}
          pearls={displayedPearls}
          variant="celebration-light"
          pearlCounterRef={pearlCounterRef}
          impactNonce={counterBumpNonce}
        />

        <FlyingPearls
          active={isCollecting}
          count={bonusPearls}
          sourcePoints={flyOrigins}
          targetRef={pearlCounterRef}
          staggerMs={68}
          flightDurationMs={450}
          postLandingDelayMs={450}
          onPearlImpact={(idx) => {
            setImpactedCount((c) => c + 1);
            setCounterBumpNonce((n) => n + 1);
            playPearlCollect(idx);
          }}
          onComplete={onFinishClose}
        />

        {stage === 'open' && <GeometricConfetti waves={2} />}

        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pb-8">
          <div
            ref={chestOriginRef}
            className="relative flex flex-col items-center justify-center mb-3"
          >
            <div
              className={`absolute rounded-full kviyus-ark-halo pointer-events-none transition-all duration-300 ${
                stage === 'open'
                  ? 'w-72 h-72 opacity-100 animate-chest-beacon'
                  : 'w-52 h-52 opacity-80 animate-aura-pulse'
              }`}
            />

            <div
              className={
                stage === 'buildup'
                  ? 'relative z-10 animate-chest-wobble'
                  : 'relative z-10 animate-chest-burst'
              }
            >
              {stage === 'open' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-3 rounded-full border-2 border-kviyus-today animate-shockwave-ring"
                />
              )}
              <img
                src={
                  stage === 'open'
                    ? '/illustrations/cloud-ark.png'
                    : '/illustrations/ark.png'
                }
                alt={chestStrings.title}
                loading="eager"
                decoding="async"
                className={`h-auto object-contain select-none drop-shadow-[0_14px_26px_rgba(248,217,168,0.65)] ${
                  stage === 'open' ? 'w-[228px]' : 'w-[176px]'
                }`}
              />
            </div>
          </div>

          {stage === 'buildup' ? (
            <p className="mt-5 text-base font-medium text-kviyus-fg tracking-tight">
              {chestStrings.buildupLabel}
            </p>
          ) : (
            <div className="w-full kviyus-victory-card p-6 flex flex-col items-center text-center animate-card-spring-enter mt-1">
              <h2 className="font-ui font-medium text-[1.75rem] leading-tight text-kviyus-fg">
                {chestStrings.title}
              </h2>
              <p className="text-sm font-normal text-kviyus-muted mt-1">
                {chestStrings.subtitle}
              </p>

              <div className="relative mt-5 w-full bg-kviyus-bg/85 border border-kviyus-today/60 rounded-2xl py-4 px-3 flex flex-col items-center overflow-hidden">
                <div className="absolute w-52 h-52 rounded-full kviyus-orb-today-halo pointer-events-none" />

                <div className="relative z-10 flex items-center justify-center gap-1.5 min-h-[66px]">
                  {[0, 1, 2, 3, 4].map((idx) => {
                    const visible = idx < revealedClusterCount;
                    const isCenter = idx === 2;
                    return (
                      <div
                        key={idx}
                        ref={(node) => {
                          clusterRefs.current[idx] = node;
                        }}
                        className={`relative flex items-center justify-center transition-[transform,opacity] duration-150 ${
                          isCollecting ? 'opacity-20 scale-75' : 'opacity-100'
                        } ${isCenter ? '-translate-y-1.5' : ''}`}
                      >
                        {visible && (
                          <>
                            <RadialLightBurst variant="gold" />
                            <img
                              src="/illustrations/gem.png"
                              alt=""
                              aria-hidden="true"
                              loading="eager"
                              decoding="async"
                              className={`object-contain animate-pearl-drop-overshoot drop-shadow-[0_8px_16px_rgba(239,164,140,0.52)] ${
                                isCenter ? 'w-[60px] h-[60px]' : 'w-[46px] h-[46px]'
                              }`}
                            />
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="relative z-10 mt-3 bg-kviyus-surface border border-kviyus-today/80 rounded-full px-4 py-1.5 shadow-sm flex items-center gap-2">
                  <img
                    src="/illustrations/gem.png"
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="async"
                    className="w-6 h-6 object-contain gem-subtle-glow"
                  />
                  <span className="text-base font-medium text-kviyus-fg tabular-nums">
                    {chestStrings.bonusTally(bonusPearls)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={isCollecting}
                onClick={handleCollectParashaTreasure}
                className="glow-button mt-6 w-full"
              >
                <img
                  src="/illustrations/gem.png"
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className="w-6 h-6 object-contain shrink-0 gem-subtle-glow"
                />
                <span>
                  {isCollecting
                    ? chestStrings.collectingBtn
                    : chestStrings.collectBtn}
                </span>
                {!isCollecting && (
                  <ChevronLeft className="w-5 h-5" strokeWidth={1.75} />
                )}
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
