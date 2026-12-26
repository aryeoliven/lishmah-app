import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lock, X } from 'lucide-react';
import { HE } from '../i18n/he';
import {
  pearlAnchor,
  projectAtRest,
  stoneCenter,
  SUMMIT,
} from '../mountain/framing';
import { loadMountain } from '../mountain/loadMountain';
import type { Anchor, MountainScene, Week } from '../mountain/MountainScene';
import type { StepCompletionRecord, StepNumber } from '../types';
import { playChestRattle, playClick, playLocked, playNavigate } from '../utils/sound';
import {
  ALL_SEVEN_STEPS,
  areAllSevenAliyotCompleted,
  getBestQuizPearls,
  getLockedAliyahToast,
} from '../utils/storage';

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

/** `loading` and `still` show the picture of the mountain; `live` shows the 3D scene. */
type StageMode = 'loading' | 'live' | 'still';

/** The clouds of the screen change part first, and only then the stone sinks. */
const PRESS_DELAY_MS = 500;

/** Where something sits on the still picture: the picture always fills the stage's width. */
function restingPlace(point: [number, number, number]) {
  const { x, y } = projectAtRest(point);
  return {
    left: `${50 + x * 100}%`,
    top: '50%',
    marginTop: `${y < 0 ? 'max' : 'min'}(${y * 100}vw, ${y * 430}px)`,
    transform: 'translate(-50%, -50%)',
  };
}

function follow(element: HTMLElement | null, anchor: Anchor) {
  if (!element) return;
  element.style.transform = `translate(${anchor.x}px, ${anchor.y}px) translate(-50%, -50%)`;
  element.style.setProperty('--zoom', String(anchor.scale));
  element.style.visibility = anchor.visible ? 'visible' : 'hidden';
}

/**
 * The path screen: Mount Sinai in 3D. Seven stones climb to the tablets, one for each aliyah,
 * and a completed one sinks into the mountain. The 3D scene lives in `src/mountain/`.
 */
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
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<MountainScene | null>(null);
  const markRefs = useRef<(HTMLDivElement | null)[]>([]);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const summitRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [mode, setMode] = useState<StageMode>('loading');
  const [toastText, setToastText] = useState<string | null>(null);
  const [lockedChestPopoverOpen, setLockedChestPopoverOpen] = useState(false);

  const allSevenCompleted = areAllSevenAliyotCompleted(stepRecords);
  const isChestReadyToClaim = allSevenCompleted && !isChestClaimed;
  const isTodayOpen = !stepRecords[primaryActiveStep]?.completed;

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

  const isStepLocked = (stepNumber: StepNumber) =>
    stepNumber > maxUnlockedStep &&
    !stepRecords[stepNumber]?.completed &&
    !unlockAllSteps;

  const handleStoneTap = (stepNumber: StepNumber) => {
    if (isStepLocked(stepNumber)) {
      playLocked();
      sceneRef.current?.nudge(stepNumber - 1);
      showLockedToast(getLockedAliyahToast(stepNumber));
      return;
    }
    playNavigate();
    onSelectStep(stepNumber);
  };

  const handleSummitTap = () => {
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
  };

  // The scene is attached once and always calls the latest handlers
  const tapRef = useRef({ stone: handleStoneTap, summit: handleSummitTap });
  tapRef.current = { stone: handleStoneTap, summit: handleSummitTap };

  const handleFrame = useCallback((stones: Anchor[], summit: Anchor) => {
    stones.forEach((anchor, i) => {
      follow(markRefs.current[i], anchor);
      follow(buttonRefs.current[i], { ...anchor, visible: true });
    });
    follow(summitRef.current, summit);
  }, []);

  useEffect(() => {
    let left = false;
    void loadMountain()
      .then((scene) => {
        if (left || !stageRef.current) return;
        sceneRef.current = scene;
        scene.attach(stageRef.current, {
          onTapStone: (i) => tapRef.current.stone(ALL_SEVEN_STEPS[i]),
          onTapSummit: () => tapRef.current.summit(),
          onFrame: handleFrame,
        });
        setMode('live');
      })
      .catch(() => {
        // No WebGL or no network: the picture and plain buttons do the same job
        if (!left) setMode('still');
      });
    return () => {
      left = true;
      sceneRef.current?.detach();
      sceneRef.current = null;
    };
  }, [handleFrame]);

  const labelsKey = ALL_SEVEN_STEPS.map((s) => HE.steps.aliyot[s].label).join('|');
  const completedKey = ALL_SEVEN_STEPS.map((s) =>
    stepRecords[s]?.completed ? '1' : '0'
  ).join('');
  const week = useMemo<Week>(
    () => ({
      completed: [...completedKey].map((c) => c === '1'),
      todayIndex: isTodayOpen ? primaryActiveStep - 1 : null,
      labels: labelsKey.split('|'),
    }),
    [completedKey, isTodayOpen, primaryActiveStep, labelsKey]
  );

  useEffect(() => {
    if (mode !== 'live') return;
    sceneRef.current?.setWeek(
      week,
      recentlyCompletedStep === null ? null : recentlyCompletedStep - 1,
      PRESS_DELAY_MS
    );
  }, [mode, week, recentlyCompletedStep]);

  // The treasure is ready: back to the front, where the summit is in view
  useEffect(() => {
    if (scrollToSummitSignal > 0) sceneRef.current?.resetView();
  }, [scrollToSummitSignal]);

  const isLive = mode === 'live';

  return (
    <section className="relative flex-1 w-full overflow-hidden bg-kviyus-surface">
      {/* Subtle Airy Toast for Locked Stations or Claimed Status */}
      {toastText && (
        <div className="fixed top-[122px] inset-x-0 z-40 flex justify-center pointer-events-none px-4">
          <div className="bg-kviyus-fg text-kviyus-surface px-4 py-2 rounded-full text-[0.875rem] font-medium shadow-soft-card flex items-center gap-2 animate-stamp-pop">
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

      <div
        ref={stageRef}
        dir="ltr"
        className="relative w-full h-[100dvh] min-h-[560px] select-none overflow-hidden"
      >
        {/* The same mountain as a picture: while the 3D loads, or instead of it */}
        <img
          src="/illustrations/mountain/poster.webp"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className={`pointer-events-none absolute top-1/2 left-0 w-full h-auto -translate-y-1/2 ${
            isLive ? 'invisible' : ''
          }`}
        />

        {ALL_SEVEN_STEPS.map((stepNumber, i) => {
          const { label } = HE.steps.aliyot[stepNumber];
          const isCompleted = Boolean(stepRecords[stepNumber]?.completed);
          const isLocked = isStepLocked(stepNumber);
          const isToday = isTodayOpen && stepNumber === primaryActiveStep;
          const pearlsEarned = getBestQuizPearls(stepRecords[stepNumber]);
          return (
            <div key={stepNumber}>
              {/* On the 3D scene the stones themselves take the taps, and this serves keyboards and screen readers */}
              <button
                ref={(element) => {
                  buttonRefs.current[i] = element;
                }}
                type="button"
                dir="rtl"
                aria-label={label}
                aria-disabled={isLocked}
                aria-current={isToday ? 'date' : undefined}
                onFocus={() => sceneRef.current?.resetView()}
                onClick={() => handleStoneTap(stepNumber)}
                style={isLive ? undefined : restingPlace(stoneCenter(i, 0))}
                className={`absolute z-10 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg ${
                  isLive
                    ? 'top-0 left-0 w-16 h-8 pointer-events-none'
                    : mode === 'still'
                    ? 'inline-flex items-center gap-1 px-3 py-1 kviyus-parasha-pill font-ui text-[0.875rem] text-kviyus-fg'
                    : 'invisible'
                }`}
              >
                {mode === 'still' && (
                  <>
                    {isCompleted && <Check className="w-4 h-4" strokeWidth={1.5} />}
                    {isLocked && <Lock className="w-4 h-4" strokeWidth={1.5} />}
                    <span>{label}</span>
                  </>
                )}
              </button>

              <div
                ref={(element) => {
                  markRefs.current[i] = element;
                }}
                style={isLive ? undefined : restingPlace(pearlAnchor(i, 0))}
                className={`pointer-events-none absolute z-20 ${
                  isLive ? 'top-0 left-0' : 'invisible'
                }`}
              >
                {isCompleted && (
                  <div aria-hidden="true" className="flex items-center">
                    {[0, 1, 2].map((slot) => {
                      const isEarned = slot < pearlsEarned;
                      return (
                        <img
                          key={slot}
                          src="/illustrations/gem.png"
                          alt=""
                          decoding="async"
                          className={`w-4 h-4 object-contain ${
                            isEarned ? '' : 'grayscale opacity-45 brightness-110'
                          } ${
                            isEarned && recentlyCompletedStep === stepNumber
                              ? 'animate-pearl-elastic-snap'
                              : ''
                          }`}
                        />
                      );
                    })}
                  </div>
                )}
                {isToday && !isPastParasha && (
                  // Beside the stone, so it hides no name; it moves away as the stone grows
                  <span
                    dir="rtl"
                    style={{
                      transform:
                        'translate(calc(-50% - 36px * var(--zoom, 1)), calc(-10px * var(--zoom, 1)))',
                    }}
                    className="block bg-kviyus-surface rounded-full px-2 font-ui text-[0.875rem] text-kviyus-fg whitespace-nowrap"
                  >
                    {HE.steps.todayPointer}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* The tablets hold the parasha treasure */}
        <div
          ref={summitRef}
          style={isLive ? undefined : restingPlace(SUMMIT)}
          className={`absolute z-20 ${isLive ? 'top-0 left-0 pointer-events-none' : ''} ${
            mode === 'loading' ? 'invisible' : ''
          }`}
        >
          <button
            type="button"
            dir="rtl"
            aria-label={HE.steps.treasureTitle}
            onFocus={() => sceneRef.current?.resetView()}
            onClick={handleSummitTap}
            className={`min-w-16 min-h-8 flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg ${
              isChestReadyToClaim ? 'pointer-events-auto' : ''
            }`}
          >
            {isChestReadyToClaim && (
              <span className="glow-button !h-[38px] !px-4 !rounded-full !text-[0.875rem] whitespace-nowrap">
                {HE.steps.treasureTapCallout}
              </span>
            )}
            {isChestClaimed && !isChestReadyToClaim && (
              <span className="kviyus-parasha-pill rounded-full px-3 py-1 font-ui text-[0.875rem] text-kviyus-fg whitespace-nowrap">
                {HE.steps.treasureUnlockedStatus}
              </span>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
