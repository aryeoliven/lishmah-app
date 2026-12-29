import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { HE } from '../i18n/he';
import { projectAtRest, SCENE_HEIGHT, stoneCenter, SUMMIT, FRAME } from '../mountain/framing';
import { loadMountain } from '../mountain/loadMountain';
import type { Anchor, Mood, MountainScene, Week } from '../mountain/MountainScene';
import type { StepCompletionRecord, StepNumber } from '../types';
import { playChestRattle, playClick, playLocked, playNavigate } from '../utils/sound';
import {
  ALL_SEVEN_STEPS,
  areAllSevenAliyotCompleted,
  getBestQuizPearls,
  getLockedAliyahToast,
} from '../utils/storage';
import { Button, Icon, Kicker, Modal, Toast } from './ui';

interface SteppingPathProps {
  /** The parasha title, over the sky */
  header: ReactNode;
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

/** The mountain is seen first, and only then the stone sinks. */
const PRESS_DELAY_MS = 500;
/** The picture shows a little more than the stage, to fill phones of every length. */
const POSTER_HEIGHT = 17;

/** Pixels for one unit of the scene, the same as the camera of `framing.ts` gives */
const UNIT = `min(100dvh / ${SCENE_HEIGHT.toFixed(3)}, min(100vw, 430px) / ${FRAME.width})`;

/** Where something sits on the still picture */
function restingPlace(point: [number, number, number]) {
  const { x, y } = projectAtRest(point);
  return {
    left: `calc(50% + ${UNIT} * ${x.toFixed(3)})`,
    top: `calc(50% + ${UNIT} * ${y.toFixed(3)})`,
    transform: 'translate(-50%, -50%)',
  };
}

function follow(element: HTMLElement | null, anchor: Anchor) {
  if (element) {
    element.style.transform = `translate(${anchor.x}px, ${anchor.y}px) translate(-50%, -50%)`;
  }
}

/** The logo, title and menu lie over the scene: `[data-mountain]` in theme.css hides or tints them */
function showMood(mood: Mood) {
  if (mood === 'calm') delete document.documentElement.dataset.mountain;
  else document.documentElement.dataset.mountain = mood;
}

/**
 * The path screen: Mount Sinai in 3D. Seven stones climb to the tablets, one for each aliyah,
 * and a completed one sinks into the mountain. The 3D scene lives in `src/mountain/`.
 */
export function SteppingPath({
  header,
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
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const summitRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [mode, setMode] = useState<StageMode>('loading');
  const [toast, setToast] = useState<string | null>(null);
  const [treasureOpen, setTreasureOpen] = useState(false);

  const isChestReady = areAllSevenAliyotCompleted(stepRecords) && !isChestClaimed;
  const isActiveOpen = !stepRecords[primaryActiveStep]?.completed;

  useEffect(
    () => () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    },
    []
  );

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

  const isStepLocked = (stepNumber: StepNumber) =>
    stepNumber > maxUnlockedStep && !stepRecords[stepNumber]?.completed && !unlockAllSteps;

  const handleStoneTap = (stepNumber: StepNumber) => {
    if (isStepLocked(stepNumber)) {
      playLocked();
      sceneRef.current?.nudge(stepNumber - 1);
      showToast(getLockedAliyahToast(stepNumber));
      return;
    }
    playNavigate();
    onSelectStep(stepNumber);
  };

  const handleSummitTap = () => {
    if (isChestReady) {
      playClick();
      onOpenParashaChest();
    } else if (isChestClaimed) {
      playClick();
      showToast(HE.steps.treasureUnlockedStatus);
    } else {
      playChestRattle();
      setTreasureOpen(true);
    }
  };

  // The scene is attached once and always calls the latest handlers
  const tapRef = useRef({ stone: handleStoneTap, summit: handleSummitTap });
  tapRef.current = { stone: handleStoneTap, summit: handleSummitTap };

  const handleFrame = useCallback((stones: Anchor[], summit: Anchor) => {
    stones.forEach((anchor, i) => follow(buttonRefs.current[i], anchor));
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
          onMood: showMood,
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
      showMood('calm');
    };
  }, [handleFrame]);

  const labelsKey = ALL_SEVEN_STEPS.map((s) => HE.steps.aliyot[s].label).join('|');
  const completedKey = ALL_SEVEN_STEPS.map((s) => (stepRecords[s]?.completed ? '1' : '0')).join('');
  const week = useMemo<Week>(
    () => ({
      completed: [...completedKey].map((c) => c === '1'),
      todayIndex: isActiveOpen ? primaryActiveStep - 1 : null,
      labels: labelsKey.split('|'),
    }),
    [completedKey, isActiveOpen, primaryActiveStep, labelsKey]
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

  const stoneName = (stepNumber: StepNumber, isActive: boolean) => {
    const { label } = HE.steps.aliyot[stepNumber];
    const record = stepRecords[stepNumber];
    if (record?.completed) return HE.steps.completedAria(label, getBestQuizPearls(record));
    if (isStepLocked(stepNumber)) return `${label}, ${getLockedAliyahToast(stepNumber)}`;
    return isActive && !isPastParasha ? `${label}, ${HE.steps.todayPointer}` : label;
  };

  return (
    <main className="absolute inset-0 h-[100dvh] min-h-[480px] overflow-hidden">
      <div ref={stageRef} dir="ltr" className="absolute inset-0 select-none overflow-hidden">
        {/* The same mountain as a picture: while the 3D loads, or instead of it */}
        <img
          src="/illustrations/mountain/poster.webp"
          alt=""
          draggable={false}
          className={`pointer-events-none absolute left-1/2 top-1/2 w-auto max-w-none -translate-x-1/2 -translate-y-1/2 ${
            isLive ? 'invisible' : ''
          }`}
          style={{ height: `calc(${UNIT} * ${POSTER_HEIGHT})` }}
        />

        {ALL_SEVEN_STEPS.map((stepNumber, i) => {
          const isActive = isActiveOpen && stepNumber === primaryActiveStep;
          const isCompleted = Boolean(stepRecords[stepNumber]?.completed);
          return (
            // On the 3D scene the stones themselves take the taps, and this serves keyboards and
            // screen readers
            <button
              key={stepNumber}
              ref={(element) => {
                buttonRefs.current[i] = element;
              }}
              type="button"
              dir="rtl"
              aria-label={stoneName(stepNumber, isActive)}
              aria-disabled={isStepLocked(stepNumber)}
              aria-current={isActive ? 'step' : undefined}
              onFocus={() => sceneRef.current?.resetView()}
              onClick={() => handleStoneTap(stepNumber)}
              style={isLive ? undefined : restingPlace(stoneCenter(i))}
              className={`absolute z-10 rounded-control ${
                isLive
                  ? 'pointer-events-none left-0 top-0 h-8 w-16'
                  : mode === 'still'
                  ? `flex h-[34px] min-w-[72px] items-center justify-center gap-1 px-2 text-16 leading-none ${
                      isCompleted ? 'bg-ink text-white' : isActive ? 'bg-blue text-white' : 'bg-white'
                    }`
                  : 'invisible'
              }`}
            >
              {mode === 'still' && (
                <>
                  {isCompleted && <Icon name="check" size={18} />}
                  {isStepLocked(stepNumber) && <Icon name="lock" size={18} />}
                  {HE.steps.aliyot[stepNumber].label}
                </>
              )}
            </button>
          );
        })}

        {/* The tablets hold the parasha treasure */}
        <div
          ref={summitRef}
          style={isLive ? undefined : restingPlace(SUMMIT)}
          className={`absolute z-20 ${isLive ? 'pointer-events-none left-0 top-0' : ''} ${
            mode === 'loading' ? 'invisible' : ''
          }`}
        >
          <button
            type="button"
            dir="rtl"
            aria-label={isChestReady ? HE.steps.treasureTapCallout : HE.steps.treasureTitle}
            onFocus={() => sceneRef.current?.resetView()}
            onClick={handleSummitTap}
            className={`flex h-16 w-20 items-center justify-center rounded-control ${
              isChestReady ? 'pointer-events-auto' : ''
            }`}
          >
            {isChestReady && (
              <span className="blue-grain flex h-11 shrink-0 -translate-y-14 items-center gap-2 whitespace-nowrap rounded-control px-4 text-16 leading-none shadow-soft">
                <Icon name="gem" size={22} />
                {HE.steps.treasureTapCallout}
              </span>
            )}
          </button>
        </div>
      </div>

      <div
        className="mountain-title pointer-events-none absolute inset-x-0 z-20 [&_button]:pointer-events-auto"
        style={{ top: 'calc(13.74dvh - 28px + var(--safe-top))' }}
      >
        {header}
      </div>

      {toast && <Toast onClose={() => setToast(null)}>{toast}</Toast>}

      {treasureOpen && (
        <Modal
          onClose={() => {
            playClick();
            setTreasureOpen(false);
          }}
          label={HE.steps.treasureTitle}
          closeLabel={HE.steps.treasurePopoverCloseAria}
          character="chest"
          characterWidth={250}
        >
          <Kicker as="p">{HE.steps.treasureTitle}</Kicker>
          <h2 className="mt-4 text-30">{HE.steps.treasureLockedHeading}</h2>
          <p className="mt-3.5 text-20">{HE.steps.treasureLockedPopoverBody(chestBonusPearls)}</p>
          <Button
            className="mt-6"
            onClick={() => {
              playClick();
              setTreasureOpen(false);
            }}
          >
            {HE.steps.treasurePopoverCloseBtn}
          </Button>
        </Modal>
      )}
    </main>
  );
}
