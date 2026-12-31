import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { HE } from '../i18n/he';
import { projectAtRest, SCENE_HEIGHT, stoneCenter, SUMMIT, FRAME } from '../mountain/framing';
import { isMountainReady, loadMountain } from '../mountain/loadMountain';
import type { Anchor, Mood, MountainScene, Week } from '../mountain/MountainScene';
import { chooseOpening } from '../mountain/opening';
import type { StepCompletionRecord, StepNumber } from '../types';
import { playChestRattle, playClick, playLocked, playNavigate } from '../utils/sound';
import {
  ALL_SEVEN_STEPS,
  areAllSevenAliyotCompleted,
  getBestQuizPearls,
  getLockedAliyahToast,
} from '../utils/storage';
import { MountainOpening } from './MountainOpening';
import { ZoomTest } from './ZoomTest';
import { Button, HitArea, Icon, InlineLink, Kicker, Modal, Toast } from './ui';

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
  /** Known once this week's parasha is done, and null when there is nothing to go on to */
  nextParashaName: string | null;
  onOpenNextParasha: () => void;
  /** The stone was pressed, and the study opens in a moment: time to fetch its text */
  onPrepareStep: (stepNumber: StepNumber) => void;
  onSelectStep: (stepNumber: StepNumber) => void;
  onOpenParashaChest: () => void;
  /** Left out when reminders are already on, or cannot be offered */
  onOfferReminder?: () => void;
  /** Before the very first study, without an account: one line that invites to begin */
  isFirstTime?: boolean;
}

/** `loading` shows the opening, `still` a picture, and `live` the 3D scene. */
type StageMode = 'loading' | 'live' | 'still';

/** The mountain is seen first, and only then the stone sinks. */
const PRESS_DELAY_MS = 500;

/** Pixels for one unit of the scene, the same as the camera of `framing.ts` gives */
const UNIT = `min(100cqh / ${SCENE_HEIGHT.toFixed(3)}, 100cqw / ${FRAME.width})`;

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
  nextParashaName,
  onOpenNextParasha,
  onPrepareStep,
  onSelectStep,
  onOpenParashaChest,
  onOfferReminder,
  isFirstTime = false,
}: SteppingPathProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<MountainScene | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const summitRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [mode, setMode] = useState<StageMode>('loading');
  // The scene waits under the opening until everyone is in place
  const [isAttached, setAttached] = useState(false);
  const [opening] = useState(() => chooseOpening(isMountainReady(), recentlyCompletedStep !== null));
  const [toast, setToast] = useState<string | null>(null);
  const [treasureOpen, setTreasureOpen] = useState(false);

  const isChestReady = areAllSevenAliyotCompleted(stepRecords) && !isChestClaimed;
  const isActiveOpen = !stepRecords[primaryActiveStep]?.completed;
  const enteringRef = useRef(false);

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

  // The one stone to learn now, yellow on the mountain and on the button: today's, and after it a
  // day of this week that was missed
  const nextStep: StepNumber | null = isActiveOpen
    ? primaryActiveStep
    : isPastParasha
    ? null
    : ALL_SEVEN_STEPS.find((s) => !stepRecords[s]?.completed && !isStepLocked(s)) ?? null;

  const isWeekDone = !isPastParasha && !isChestReady && areAllSevenAliyotCompleted(stepRecords);

  /** The one yellow button: the study that waits now, or the next parasha when this one is done */
  const nextLabel = () => {
    if (nextStep === null) {
      return isWeekDone && nextParashaName ? HE.steps.nextParashaBtn(nextParashaName) : null;
    }
    const { label } = HE.steps.aliyot[nextStep];
    if (!isActiveOpen) return HE.steps.catchUpBtn(label);
    if (isPastParasha) return HE.steps.studyDayBtn(label);
    return isFirstTime ? HE.steps.firstStudyBtn : HE.steps.studyTodayBtn;
  };

  /** After today's study: what opens tomorrow, or a good word when the whole parasha is done */
  const doneText = () => {
    if (isFirstTime && isActiveOpen && !isPastParasha) return HE.steps.firstStudyLine;
    if (isWeekDone) return HE.steps.doneWithParasha;
    if (isActiveOpen || isPastParasha || maxUnlockedStep === 7) return null;
    const opens = HE.steps.dayOpensTomorrow(
      HE.steps.aliyot[(maxUnlockedStep + 1) as StepNumber].label
    );
    return nextStep === null ? `${HE.steps.doneForToday} ${opens}` : opens;
  };

  /** `closeUp`: the button also shows which stone it means. On the stone itself it is clear. */
  const handleEnter = (stepNumber: StepNumber, closeUp: boolean) => {
    if (enteringRef.current) return;
    playNavigate();
    const scene = sceneRef.current;
    if (mode !== 'live' || !scene) {
      onSelectStep(stepNumber);
      return;
    }
    enteringRef.current = true;
    onPrepareStep(stepNumber);
    scene.enter(stepNumber - 1, closeUp, () => onSelectStep(stepNumber));
  };

  const handleStoneTap = (stepNumber: StepNumber) => {
    if (isStepLocked(stepNumber)) {
      playLocked();
      sceneRef.current?.nudge(stepNumber - 1);
      showToast(getLockedAliyahToast(stepNumber));
      return;
    }
    handleEnter(stepNumber, false);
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
        setAttached(true);
        if (opening === null) setMode('live');
      })
      .catch(() => {
        // No WebGL or no network: the picture and plain buttons do the same job
        if (!left) setMode('still');
      });
    return () => {
      left = true;
      sceneRef.current?.detach();
      sceneRef.current = null;
      enteringRef.current = false;
      setAttached(false);
      showMood('calm');
    };
  }, [handleFrame, opening]);

  const handleLanded = useCallback(() => setMode('live'), []);

  const labelsKey = ALL_SEVEN_STEPS.map((s) => HE.steps.aliyot[s].label).join('|');
  const completedKey = ALL_SEVEN_STEPS.map((s) => (stepRecords[s]?.completed ? '1' : '0')).join('');
  const week = useMemo<Week>(
    () => ({
      completed: [...completedKey].map((c) => c === '1'),
      todayIndex: nextStep === null ? null : nextStep - 1,
      labels: labelsKey.split('|'),
    }),
    [completedKey, nextStep, labelsKey]
  );

  useEffect(() => {
    // Under the opening the stones already get their names, but an aliyah that was just completed
    // waits, so its storm is not missed
    if (!isAttached || (mode !== 'live' && recentlyCompletedStep !== null)) return;
    sceneRef.current?.setWeek(
      week,
      recentlyCompletedStep === null ? null : recentlyCompletedStep - 1,
      PRESS_DELAY_MS
    );
  }, [isAttached, mode, week, recentlyCompletedStep]);

  // The treasure is ready: back to the front, where the summit is in view
  useEffect(() => {
    if (scrollToSummitSignal > 0) sceneRef.current?.resetView();
  }, [scrollToSummitSignal]);

  const isLive = mode === 'live';
  const buttonLabel = nextLabel();
  const doneLine = doneText();

  const stoneName = (stepNumber: StepNumber, isActive: boolean) => {
    const { label } = HE.steps.aliyot[stepNumber];
    const record = stepRecords[stepNumber];
    if (record?.completed) return HE.steps.completedAria(label, getBestQuizPearls(record));
    if (isStepLocked(stepNumber)) return `${label}, ${getLockedAliyahToast(stepNumber)}`;
    return isActive && isActiveOpen && !isPastParasha
      ? `${label}, ${HE.steps.todayPointer}`
      : label;
  };

  return (
    <main>
      <div className="mountain-screen">
        <div ref={stageRef} dir="ltr" className="absolute inset-0 select-none overflow-hidden">
          {mode === 'still' && <MountainOpening unit={UNIT} />}
          {mode === 'loading' && opening !== null && (
            <MountainOpening unit={UNIT} play={opening} isReady={isAttached} onLanded={handleLanded} />
          )}

          {ALL_SEVEN_STEPS.map((stepNumber, i) => {
            const isActive = stepNumber === nextStep;
            const isCompleted = Boolean(stepRecords[stepNumber]?.completed);
            return (
              // On the 3D scene the stones themselves take the taps, and this serves keyboards and
              // screen readers
              <HitArea
                key={stepNumber}
                ref={(element) => {
                  buttonRefs.current[i] = element;
                }}
                dir="rtl"
                aria-label={stoneName(stepNumber, isActive)}
                aria-disabled={isStepLocked(stepNumber)}
                aria-current={isActive ? 'step' : undefined}
                onFocus={() => sceneRef.current?.resetView()}
                onClick={() => handleStoneTap(stepNumber)}
                style={isLive ? undefined : restingPlace(stoneCenter(i))}
                className={`absolute z-10 ${
                  isLive
                    ? 'pointer-events-none left-0 top-0 h-8 w-16'
                    : mode === 'still'
                    ? `flex h-[34px] min-w-[72px] items-center justify-center gap-1 px-2 text-16 leading-none ${
                        isCompleted ? 'bg-ink text-white' : isActive ? 'bg-today text-ink' : 'bg-white'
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
              </HitArea>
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
            <HitArea
              dir="rtl"
              aria-label={isChestReady ? HE.steps.treasureTapCallout : HE.steps.treasureTitle}
              onFocus={() => sceneRef.current?.resetView()}
              onClick={handleSummitTap}
              className={`flex h-16 w-20 items-center justify-center ${
                isChestReady ? 'pointer-events-auto' : ''
              }`}
            >
              {isChestReady && (
                <span className="blue-grain flex h-11 shrink-0 translate-y-11 items-center gap-2 whitespace-nowrap rounded-control px-4 text-16 leading-none shadow-soft">
                  <Icon name="gem" size={22} />
                  {HE.steps.treasureTapCallout}
                </span>
              )}
            </HitArea>
          </div>
        </div>

        <ZoomTest />

        <div
          // In the film the tablets come down through this place, and the title follows them
          className={`mountain-title pointer-events-none absolute inset-x-0 z-20 [&_button]:pointer-events-auto ${
            opening === 'film' ? 'animate-fade-in' : ''
          }`}
          style={{
            top: 'calc(13.74% - 28px + var(--safe-top))',
            animationDelay: opening === 'film' ? '1500ms' : undefined,
          }}
        >
          {header}
        </div>

        {(doneLine || buttonLabel) && (
          <div
            className={`mountain-next pointer-events-none absolute inset-x-0 z-20 mx-auto flex max-w-[430px] flex-col px-7 ${
              opening === 'film' ? 'animate-fade-in' : ''
            }`}
            style={{ animationDelay: opening === 'film' ? '2100ms' : undefined }}
          >
            {doneLine && (
              // Over the button the offer shares the line, so on a short phone both stay below the
              // mountain. The link's padding is its touch area, and takes no room.
              <p className="-mx-5 text-center text-20">
                {doneLine}{' '}
                {onOfferReminder && (
                  <InlineLink
                    className={`pointer-events-auto -my-3 whitespace-nowrap px-1 py-3 ${
                      buttonLabel ? '' : 'mx-auto block'
                    }`}
                    onClick={() => {
                      playClick();
                      onOfferReminder();
                    }}
                  >
                    {HE.reminders.offerBtn}
                  </InlineLink>
                )}
              </p>
            )}
            {buttonLabel && (
              <Button
                variant="today"
                className="pointer-events-auto"
                onClick={() => {
                  if (nextStep !== null) {
                    handleEnter(nextStep, true);
                  } else {
                    playNavigate();
                    onOpenNextParasha();
                  }
                }}
              >
                {buttonLabel}
              </Button>
            )}
          </div>
        )}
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
