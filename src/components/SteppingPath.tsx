import { useEffect, useRef, useState } from 'react';
import { Check, Lock, X } from 'lucide-react';
import { HE } from '../i18n/he';
import type { StepCompletionRecord, StepNumber } from '../types';
import { playChestRattle, playClick, playLocked, playNavigate } from '../utils/sound';
import {
  areAllSevenAliyotCompleted,
  getBestQuizPearls,
  getLockedAliyahToast,
} from '../utils/storage';
import { RadialLightBurst } from './RadialLightBurst';

interface SteppingPathProps {
  stepRecords: Record<number, StepCompletionRecord>;
  maxUnlockedStep: StepNumber;
  primaryActiveStep: StepNumber;
  unlockAllSteps: boolean;
  isPastParasha?: boolean;
  isChestClaimed: boolean;
  chestBonusPearls: number;
  recentlyCompletedStep: StepNumber | null;
  scrollToSummitSignal: number;
  onSelectStep: (stepNumber: StepNumber) => void;
  onOpenParashaChest: () => void;
}

interface MountainStationCoord {
  stepNumber: StepNumber;
  /** Physical X percentage along the 1170x2532 illustrated mountain canvas */
  xPct: number;
  /** Physical Y percentage along the 1170x2532 illustrated mountain canvas */
  yPct: number;
}

/**
 * 7 Aliyah stations mapped smoothly along the winding cream road of
 * `/illustrations/mountain-path.webp` (from summit step 7 down to base step 1).
 */
const MOUNTAIN_STATIONS_TOP_TO_BOTTOM: MountainStationCoord[] = [
  { stepNumber: 7, xPct: 62.5, yPct: 40.5 },
  { stepNumber: 6, xPct: 46.5, yPct: 47.0 },
  { stepNumber: 5, xPct: 30.5, yPct: 53.8 },
  { stepNumber: 4, xPct: 51.5, yPct: 60.8 },
  { stepNumber: 3, xPct: 68.5, yPct: 69.2 },
  { stepNumber: 2, xPct: 48.0, yPct: 75.5 },
  { stepNumber: 1, xPct: 29.0, yPct: 82.6 },
];

export function SteppingPath({
  stepRecords,
  maxUnlockedStep,
  primaryActiveStep,
  unlockAllSteps,
  isPastParasha = false,
  isChestClaimed,
  chestBonusPearls,
  recentlyCompletedStep,
  scrollToSummitSignal,
  onSelectStep,
  onOpenParashaChest,
}: SteppingPathProps) {
  const summitRef = useRef<HTMLDivElement | null>(null);
  const focusNodeRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [shakeStep, setShakeStep] = useState<{
    step: number;
    nonce: number;
  } | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [lockedChestPopoverOpen, setLockedChestPopoverOpen] = useState(false);

  const allSevenCompleted = areAllSevenAliyotCompleted(stepRecords);
  const isChestReadyToClaim = allSevenCompleted && !isChestClaimed;

  const scrollFocusStep = recentlyCompletedStep ?? primaryActiveStep;

  // Smoothly auto-scroll to summit when Parasha Treasure unlocks,
  // or keep the active / recently completed station comfortably visible on smaller viewports
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (scrollToSummitSignal > 0 || isChestReadyToClaim) {
        summitRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      } else {
        // Scroll only as much as needed: the station's scroll margins keep it
        // clear of the sticky header/banner above and the fixed bottom nav below
        focusNodeRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }
    }, 95);
    return () => window.clearTimeout(timer);
  }, [scrollFocusStep, scrollToSummitSignal, isChestReadyToClaim]);

  useEffect(() => {
    if (!lockedChestPopoverOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLockedChestPopoverOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lockedChestPopoverOpen]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showLockedToast = (message: string) => {
    setToastText(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, 2200);
  };

  const handleTileTap = (stepNumber: StepNumber, isLocked: boolean) => {
    if (isLocked) {
      playLocked();
      setShakeStep((prev) => ({
        step: stepNumber,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
      showLockedToast(getLockedAliyahToast(stepNumber));
      return;
    }

    playNavigate();
    onSelectStep(stepNumber);
  };

  return (
    <section className="relative flex-1 w-full overflow-hidden">
      {/* Subtle Airy Toast for Locked Stations or Claimed Status */}
      {toastText && (
        <div className="fixed top-[122px] inset-x-0 z-40 flex justify-center pointer-events-none px-4">
          <div className="bg-kviyus-fg/95 text-kviyus-surface backdrop-blur-md px-4 py-2 rounded-full text-xs font-medium shadow-soft-card flex items-center gap-2 animate-stamp-pop">
            <Lock className="w-3.5 h-3.5 text-kviyus-today" strokeWidth={1.75} />
            <span>{toastText}</span>
          </div>
        </div>
      )}

      {/* Bespoke Locked Parasha Treasure Modal (matching main-screen-treasure.png) */}
      {lockedChestPopoverOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center kviyus-modal-scrim px-5 animate-modal-scrim-in"
          onClick={() => {
            playClick();
            setLockedChestPopoverOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={HE.steps.treasureTitle}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[342px] kviyus-modal-card px-6 pb-6 pt-3 mt-16 text-center flex flex-col items-center animate-card-spring-enter"
          >
            <button
              type="button"
              onClick={() => {
                playClick();
                setLockedChestPopoverOpen(false);
              }}
              aria-label={HE.steps.treasurePopoverCloseAria}
              className="absolute top-4 end-4 z-20 w-10 h-10 rounded-full bg-kviyus-sky/60 hover:bg-kviyus-sky text-kviyus-fg flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/50"
            >
              <X className="w-4 h-4" strokeWidth={1.85} />
            </button>

            <img
              src="/illustrations/cloud-ark.png"
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="-mt-28 mb-1 w-[264px] max-w-[88%] h-auto object-contain select-none pointer-events-none relative z-10"
            />

            <h3 className="font-ui font-medium text-[1.5rem] leading-snug text-kviyus-fg">
              {HE.steps.treasureTitle}
            </h3>

            <p className="mt-2.5 w-full text-start text-[1rem] font-normal leading-relaxed text-kviyus-fg/85">
              {HE.steps.treasureLockedPopoverBody(chestBonusPearls)}
            </p>

            <button
              type="button"
              onClick={() => {
                playClick();
                setLockedChestPopoverOpen(false);
              }}
              className="glow-button mt-6 w-full"
            >
              {HE.steps.treasurePopoverCloseBtn}
            </button>
          </div>
        </div>
      )}

      {/* Full-Bleed Illustrated Mountain Path Stage (fixed 1170:2532 coordinate lock) */}
      <div className="relative w-full aspect-[1170/2532] select-none overflow-hidden">
        {/* Bespoke Mountain Path Backdrop */}
        <img
          src="/illustrations/mountain-path.webp"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />

        {/* Soft Drifting Glory Clouds Framing Sky & Mountain Flanks */}
        <img
          src="/illustrations/glory-cloud-1.png"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="pointer-events-none select-none absolute top-[23.5%] -start-[10%] w-[42%] opacity-85 animate-cloud-drift z-10"
        />
        <img
          src="/illustrations/glory-cloud-2.png"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="pointer-events-none select-none absolute top-[21.5%] -end-[10%] w-[44%] opacity-90 animate-cloud-drift-reverse z-10"
        />
        <img
          src="/illustrations/glory-cloud-1.png"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="pointer-events-none select-none absolute top-[57%] -end-[14%] w-[40%] opacity-80 animate-cloud-drift z-10"
        />
        <img
          src="/illustrations/glory-cloud-2.png"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="pointer-events-none select-none absolute top-[61%] -start-[14%] w-[42%] opacity-78 animate-cloud-drift-reverse z-10"
        />

        {/* Blend the bottom edge of the illustration into the space below it */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-[9%] z-[15] bg-gradient-to-b from-transparent to-[var(--color-bg-mountain-base)]"
        />

        {/* Summit: Parasha Treasure Ark Nestled in Soft Glory Clouds */}
        <div
          ref={summitRef}
          className="absolute top-[19.5%] inset-x-0 z-20 flex flex-col items-center pointer-events-none"
        >
          {/* Warm Radiant Halo Behind Ark */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 rounded-full kviyus-ark-halo ${
              isChestReadyToClaim
                ? 'w-56 h-56 animate-chest-beacon'
                : 'w-44 h-44 animate-aura-pulse'
            }`}
          />

          <button
            type="button"
            aria-label={HE.steps.treasureTitle}
            onClick={() => {
              if (isChestReadyToClaim) {
                playClick();
                onOpenParashaChest();
              } else if (isChestClaimed) {
                playClick();
                showLockedToast(HE.steps.treasureUnlockedStatus);
              } else {
                playChestRattle();
                setLockedChestPopoverOpen(true);
              }
            }}
            className="pointer-events-auto relative flex flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/50 rounded-3xl group transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97]"
          >
            <div
              className={
                isChestReadyToClaim
                  ? 'animate-chest-invite-bounce'
                  : 'animate-parasha-chest-float'
              }
            >
              <img
                src="/illustrations/ark.png"
                alt={HE.steps.treasureTitle}
                loading="eager"
                decoding="async"
                className="relative z-10 w-[148px] sm:w-[162px] h-auto object-contain select-none drop-shadow-[0_10px_22px_rgba(248,217,168,0.45)]"
              />
            </div>

            {/* Soft Glory Cloud Cradle Overlapping the Base of the Ark */}
            <img
              src="/illustrations/glory-cloud-3.png"
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="pointer-events-none select-none relative z-20 -mt-10 w-[224px] sm:w-[244px] h-auto object-contain opacity-95"
            />

            {isChestReadyToClaim && (
              <span className="glow-button relative z-30 -mt-3 !h-[38px] !px-4 !rounded-full !text-xs whitespace-nowrap">
                {HE.steps.treasureTapCallout}
              </span>
            )}

            {isChestClaimed && !isChestReadyToClaim && (
              <span className="relative z-30 -mt-3 px-3.5 py-1 rounded-full bg-kviyus-surface/90 border border-kviyus-success/45 text-kviyus-fg text-xs font-medium shadow-sm whitespace-nowrap">
                {HE.steps.treasureUnlockedStatus}
              </span>
            )}
          </button>
        </div>

        {/* 7 Aliyah Orb Stations Positioned Along the Winding Mountain Road */}
        <div
          dir="ltr"
          className="absolute inset-0 z-20 pointer-events-none"
        >
          {MOUNTAIN_STATIONS_TOP_TO_BOTTOM.map((station) => {
            const { stepNumber, xPct, yPct } = station;
            const meta = HE.steps.aliyot[stepNumber];
            const record = stepRecords[stepNumber];
            const isCompleted = Boolean(record?.completed);
            const pearlsEarned = getBestQuizPearls(record);

            const isPrimaryToday = stepNumber === primaryActiveStep;
            const isLocked =
              stepNumber > maxUnlockedStep && !isCompleted && !unlockAllSteps;
            const isActiveTarget = isPrimaryToday && !isCompleted;
            const isMissedPast = !isCompleted && !isLocked && !isActiveTarget;

            const isShaking = shakeStep?.step === stepNumber;
            const isJustCompleted = recentlyCompletedStep === stepNumber;

            const orbAsset = isActiveTarget
              ? '/illustrations/orb-today.png'
              : isCompleted
              ? '/illustrations/orb-done.png'
              : '/illustrations/orb-locked.png';

            const orbSizeClass = isActiveTarget
              ? 'w-[98px] h-[98px] sm:w-[106px] sm:h-[106px]'
              : isCompleted
              ? 'w-[70px] h-[70px] sm:w-[76px] sm:h-[76px]'
              : isMissedPast
              ? 'w-[68px] h-[68px] sm:w-[74px] sm:h-[74px]'
              : 'w-[64px] h-[64px] sm:w-[70px] sm:h-[70px]';

            const floatClass =
              isShaking || isJustCompleted
                ? ''
                : isActiveTarget
                ? 'animate-circle-active-float'
                : isCompleted
                ? 'animate-circle-idle-float'
                : '';

            const floatStyle =
              isCompleted && !isShaking && !isJustCompleted
                ? { animationDelay: `${(stepNumber - 1) * 320}ms` }
                : undefined;

            return (
              <div
                key={stepNumber}
                ref={stepNumber === scrollFocusStep ? focusNodeRef : undefined}
                style={{
                  left: `${xPct}%`,
                  top: `${yPct}%`,
                  scrollMarginTop: '9rem',
                  scrollMarginBottom:
                    'calc(7rem + env(safe-area-inset-bottom, 0px))',
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto ${
                  isActiveTarget ? 'z-30' : 'z-20'
                }`}
              >
                <div
                  key={
                    isShaking
                      ? `shake-${shakeStep.nonce}`
                      : isJustCompleted
                      ? `triumph-${stepNumber}`
                      : `idle-${stepNumber}`
                  }
                  dir="rtl"
                  className={`relative flex flex-col items-center ${
                    isShaking
                      ? 'animate-locked-shake'
                      : isJustCompleted
                      ? 'animate-tile-triumph'
                      : ''
                  }`}
                >
                  <div
                    style={floatStyle}
                    className={`relative flex items-center justify-center ${floatClass}`}
                  >
                    {/* Triumph Burst When Returning After Completing This Aliyah */}
                    {isJustCompleted && (
                      <>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -inset-3 rounded-full border-2 border-kviyus-today animate-shockwave-ring"
                        />
                        <RadialLightBurst variant="gold" />
                      </>
                    )}

                    {/* Warm #F8D9A8 Breathing Halo Behind Today's Active Orb */}
                    {isActiveTarget && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-6 rounded-full kviyus-orb-today-halo animate-circle-ring-pulse"
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => handleTileTap(stepNumber, isLocked)}
                      aria-label={meta.label}
                      className={`relative z-10 rounded-full ${orbSizeClass} flex flex-col items-center justify-center transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/60 ${
                        isLocked
                          ? 'cursor-default'
                          : 'cursor-pointer hover:scale-[1.05] active:scale-[0.95]'
                      } ${isCompleted ? 'ring-1 ring-kviyus-success/45' : ''} ${
                        isMissedPast ? 'kviyus-orb-missed-ring' : ''
                      }`}
                    >
                      <img
                        src={orbAsset}
                        alt=""
                        aria-hidden="true"
                        loading="eager"
                        decoding="async"
                        className={`pointer-events-none select-none absolute inset-0 w-full h-full object-contain ${
                          isActiveTarget
                            ? 'drop-shadow-[0_8px_20px_rgba(248,217,168,0.6)]'
                            : isCompleted
                            ? 'kviyus-orb-done-shadow'
                            : 'kviyus-orb-soft-shadow'
                        }`}
                      />

                      {isCompleted && (
                        <Check
                          className="relative z-10 w-3.5 h-3.5 text-kviyus-fg mb-0.5 shrink-0"
                          strokeWidth={2.2}
                        />
                      )}

                      {isLocked && (
                        <Lock
                          className="relative z-10 w-3.5 h-3.5 text-kviyus-fg/75 mb-0.5 shrink-0"
                          strokeWidth={1.75}
                        />
                      )}

                      <span
                        className={`relative z-10 font-ui font-medium tracking-tight select-none whitespace-nowrap leading-tight ${
                          isActiveTarget
                            ? 'text-[1.125rem] text-kviyus-fg'
                            : isLocked
                            ? 'text-[0.875rem] text-kviyus-fg/90'
                            : isMissedPast
                            ? 'text-[0.95rem] text-kviyus-fg'
                            : 'text-[0.9rem] text-kviyus-fg'
                        }`}
                      >
                        {meta.label}
                      </span>

                      {isActiveTarget && !isPastParasha && (
                        <span className="relative z-10 mt-0.5 text-[11px] font-normal leading-tight text-kviyus-muted whitespace-nowrap">
                          {HE.steps.todayPointer}
                        </span>
                      )}
                    </button>

                    {/* Curved 3-Gem Quiz Performance Arc Along Bottom Edge of Completed Orbs */}
                    {isCompleted && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-[9px] inset-x-0 z-20 flex items-end justify-center gap-0.5"
                      >
                        {[0, 1, 2].map((slotIdx) => {
                          const isEarned = slotIdx < pearlsEarned;
                          const arcOffsetClass =
                            slotIdx === 1
                              ? 'translate-y-[4px]'
                              : '-translate-y-[3px]';
                          return (
                            <img
                              key={slotIdx}
                              src="/illustrations/gem.png"
                              alt=""
                              loading="eager"
                              decoding="async"
                              className={`w-[22px] h-[22px] object-contain ${arcOffsetClass} ${
                                isEarned
                                  ? 'drop-shadow-[0_3px_6px_rgba(239,164,140,0.58)]'
                                  : 'grayscale opacity-45 brightness-110'
                              } ${
                                isEarned && isJustCompleted
                                  ? 'animate-pearl-elastic-snap'
                                  : ''
                              }`}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Room for the fixed bottom nav: lets the lowest stations (Sunday) scroll above it */}
      <div
        aria-hidden="true"
        className="w-full bg-[var(--color-bg-mountain-base)]"
        style={{ height: 'calc(7.5rem + env(safe-area-inset-bottom, 0px))' }}
      />
    </section>
  );
}
