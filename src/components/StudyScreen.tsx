import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { HE } from '../i18n/he';
import type {
  StepNumber,
  TranslationMode,
  VerseData,
  VerseFontSizeStep,
} from '../types';
import {
  playLocked,
  playPageTurn,
  playRoundMilestone,
  playStamp,
  playTap,
} from '../utils/sound';
import { FlameProgress } from './FlameProgress';
import { RadialLightBurst } from './RadialLightBurst';

interface StudyScreenProps {
  stepNumber: StepNumber;
  verses: VerseData[];
  loading: boolean;
  showTaamim: boolean;
  fontSizeStep: VerseFontSizeStep;
  onToggleTaamim: () => void;
  onChangeFontSize: (nextStep: VerseFontSizeStep) => void;
  onExit: () => void;
  onFinishRounds: (studiedVerses: VerseData[]) => void;
}

const TRANSLATION_MODES: TranslationMode[] = ['onkelos', 'rashi', 'en'];

const VERSE_FONT_SIZE_CLASSES: Record<VerseFontSizeStep, string> = {
  0: 'text-[1.5rem] leading-[2.15]',
  1: 'text-[1.75rem] leading-[2.18]',
  2: 'text-[1.95rem] leading-[2.18]',
  3: 'text-[2.15rem] leading-[2.18]',
};

const TRANSLATION_FONT_SIZE_CLASSES: Record<VerseFontSizeStep, string> = {
  0: 'text-[1.2rem] leading-[1.95]',
  1: 'text-[1.375rem] leading-[1.95]',
  2: 'text-[1.5rem] leading-[1.95]',
  3: 'text-[1.65rem] leading-[1.95]',
};

type CardExitDir = 'left' | 'right' | null;
type CardEnterDir = 'initial' | 'next' | 'prev';

export function StudyScreen({
  stepNumber,
  verses,
  loading,
  showTaamim,
  fontSizeStep,
  onToggleTaamim,
  onChangeFontSize,
  onExit,
  onFinishRounds,
}: StudyScreenProps) {
  const [round, setRound] = useState<1 | 2>(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showRoundBurst, setShowRoundBurst] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [translationMode, setTranslationMode] =
    useState<TranslationMode>('onkelos');
  const [translatedIds, setTranslatedIds] = useState<Set<string>>(
    () => new Set()
  );
  const [stampBurst, setStampBurst] = useState<{
    verseId: string;
    nonce: number;
  } | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [highlightTranslateBtn, setHighlightTranslateBtn] = useState(false);

  // Silky RTL Card Physics State (GPU translate3d + spring snap-back)
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isSnappingBack, setIsSnappingBack] = useState(false);
  const [exitDir, setExitDir] = useState<CardExitDir>(null);
  const [enterDir, setEnterDir] = useState<CardEnterDir>('initial');

  const exitTimerRef = useRef<number | null>(null);
  const scrollAreaRef = useRef<HTMLElement | null>(null);
  const snapTimerRef = useRef<number | null>(null);
  const roundBurstTimerRef = useRef<number | null>(null);

  const pointerStartRef = useRef<{
    x: number;
    y: number;
    startTime: number;
    pointerId: number;
    active: boolean;
    axis: 'none' | 'horizontal' | 'vertical';
  }>({
    x: 0,
    y: 0,
    startTime: 0,
    pointerId: -1,
    active: false,
    axis: 'none',
  });

  // Enable Screen Wake Lock API while studying
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    let active = true;

    async function requestWakeLock() {
      if (
        !active ||
        typeof navigator === 'undefined' ||
        !('wakeLock' in navigator)
      ) {
        return;
      }
      try {
        wakeLock = await navigator.wakeLock.request('screen');
      } catch {
        // Gracefully ignore if denied or unsupported
      }
    }

    void requestWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (wakeLock) {
        void wakeLock.release().catch(() => undefined);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
      }
      if (roundBurstTimerRef.current !== null) {
        window.clearTimeout(roundBurstTimerRef.current);
      }
    };
  }, []);

  const currentVerse = verses[currentIndex];
  const totalVerses = verses.length;

  // Every new card (and the start of round 2) begins at the top of the verse
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = 0;
    }
  }, [currentIndex, round]);

  // Automatically expand Onkelos & mark translated during Round 2 (Targum step of SMVET)
  // so users never miss reading Onkelos, while still allowing manual toggle anytime.
  useEffect(() => {
    if (round !== 2 || showRoundBurst || !currentVerse) return;
    setDrawerOpen(true);
    setHighlightTranslateBtn(false);
    setTranslatedIds((prev) => {
      if (prev.has(currentVerse.id)) return prev;
      const next = new Set(prev);
      next.add(currentVerse.id);
      return next;
    });
  }, [round, currentIndex, showRoundBurst, currentVerse]);

  const isCurrentTranslated = currentVerse
    ? translatedIds.has(currentVerse.id)
    : false;
  const isAdvanceLocked = round === 2 && !isCurrentTranslated;

  const stampAndOpenTranslation = useCallback(() => {
    if (!currentVerse) return;
    setDrawerOpen(true);
    setHighlightTranslateBtn(false);

    setTranslatedIds((prev) => {
      if (prev.has(currentVerse.id)) {
        playTap();
        return prev;
      }
      const next = new Set(prev);
      next.add(currentVerse.id);
      playStamp();
      setStampBurst((b) => ({
        verseId: currentVerse.id,
        nonce: (b?.nonce ?? 0) + 1,
      }));
      return next;
    });
  }, [currentVerse]);

  const toggleTranslationDrawer = useCallback(() => {
    if (!currentVerse) return;
    if (!drawerOpen) {
      stampAndOpenTranslation();
    } else {
      playTap();
      setDrawerOpen(false);
    }
  }, [currentVerse, drawerOpen, stampAndOpenTranslation]);

  const triggerLockedFeedback = useCallback(() => {
    playLocked();
    setShakeKey((k) => k + 1);
    setHighlightTranslateBtn(true);
  }, []);

  const triggerSnapBack = useCallback(() => {
    setIsDragging(false);
    setIsSnappingBack(true);
    setDragX(0);
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
    }
    snapTimerRef.current = window.setTimeout(() => {
      setIsSnappingBack(false);
    }, 260);
  }, []);

  const performAnimatedTransition = useCallback(
    (direction: 'left' | 'right', afterExit: () => void) => {
      if (exitDir !== null) return;
      setIsDragging(false);
      setIsSnappingBack(false);
      setExitDir(direction);
      setDragX(0);

      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }

      exitTimerRef.current = window.setTimeout(() => {
        setExitDir(null);
        afterExit();
      }, 185);
    },
    [exitDir]
  );

  const launchFastRound2Burst = useCallback(() => {
    playRoundMilestone();
    setShowRoundBurst(true);
    setDrawerOpen(false);
    setHighlightTranslateBtn(false);

    if (roundBurstTimerRef.current !== null) {
      window.clearTimeout(roundBurstTimerRef.current);
    }

    roundBurstTimerRef.current = window.setTimeout(() => {
      setShowRoundBurst(false);
      setRound(2);
      setCurrentIndex(0);
      setEnterDir('next');
      setShakeKey(0);
    }, 900);
  }, []);

  // Direction rule (fixed): forward = card leaves to the right, back = card leaves to the left
  const handleAdvance = useCallback(
    () => {
      if (!currentVerse || exitDir !== null || showRoundBurst) return;

      if (round === 2 && !translatedIds.has(currentVerse.id)) {
        triggerSnapBack();
        triggerLockedFeedback();
        return;
      }

      if (currentIndex < totalVerses - 1) {
        playPageTurn();
        performAnimatedTransition('right', () => {
          setEnterDir('next');
          setCurrentIndex((idx) => idx + 1);
          if (round === 1) {
            setDrawerOpen(false);
          }
          setHighlightTranslateBtn(false);
          setShakeKey(0);
        });
        return;
      }

      if (round === 1) {
        playPageTurn();
        performAnimatedTransition('right', () => {
          launchFastRound2Burst();
        });
      } else {
        playPageTurn();
        performAnimatedTransition('right', () => {
          onFinishRounds(verses);
        });
      }
    },
    [
      currentVerse,
      exitDir,
      showRoundBurst,
      round,
      translatedIds,
      currentIndex,
      totalVerses,
      triggerSnapBack,
      triggerLockedFeedback,
      performAnimatedTransition,
      launchFastRound2Burst,
      onFinishRounds,
      verses,
    ]
  );

  const handlePrevious = useCallback(() => {
    if (currentIndex > 0 && exitDir === null && !showRoundBurst) {
      playPageTurn();
      performAnimatedTransition('left', () => {
        setEnterDir('prev');
        setCurrentIndex((idx) => idx - 1);
        if (round === 1) {
          setDrawerOpen(false);
        }
        setHighlightTranslateBtn(false);
        setShakeKey(0);
      });
    }
  }, [currentIndex, exitDir, showRoundBurst, round, performAnimatedTransition]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (loading || showRoundBurst) return;
      if (e.key === 'Escape' && settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleAdvance();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handlePrevious();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!drawerOpen) stampAndOpenTranslation();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (drawerOpen) setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    loading,
    settingsOpen,
    showRoundBurst,
    drawerOpen,
    handleAdvance,
    handlePrevious,
    stampAndOpenTranslation,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (exitDir !== null || showRoundBurst) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;

    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
      setIsSnappingBack(false);
    }

    // A second finger never hijacks a gesture already in progress
    if (pointerStartRef.current.active) return;

    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startTime: performance.now(),
      pointerId: e.pointerId,
      active: true,
      axis: 'none',
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = pointerStartRef.current;
    if (!state.active || e.pointerId !== state.pointerId) return;
    if (exitDir !== null || showRoundBurst) return;

    const dx = e.clientX - state.x;
    const dy = e.clientY - state.y;

    if (state.axis === 'vertical') return;

    if (state.axis === 'none') {
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      if (absY > 9 && absY > absX * 1.05) {
        state.axis = 'vertical';
        return;
      }
      if (absX > 8 && absX > absY * 1.08) {
        state.axis = 'horizontal';
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic events
        }
      } else {
        return;
      }
    }

    // Hebrew book page-turn gesture:
    // dx > 0 (left-to-right drag) -> advance to NEXT verse
    // dx < 0 (right-to-left drag) -> return to PREVIOUS verse
    const isForwardBlocked = dx > 0 && isAdvanceLocked;
    const isBackwardBlocked = dx < 0 && currentIndex === 0;
    const damping = isForwardBlocked ? 0.18 : isBackwardBlocked ? 0.22 : 0.9;
    const clamped = Math.max(-210, Math.min(210, dx * damping));
    setDragX(clamped);
  };

  const releaseCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore capture release errors
    }
  };

  // The browser took over the touch (scroll, system gesture). Its coordinates can be
  // 0,0 on some devices, which used to read as a long swipe the other way and flip
  // the page in the wrong direction. A cancelled gesture never turns a page.
  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = pointerStartRef.current;
    if (!state.active || e.pointerId !== state.pointerId) return;
    const wasHorizontal = state.axis === 'horizontal';
    state.active = false;
    state.axis = 'none';
    releaseCapture(e);
    if (wasHorizontal) {
      triggerSnapBack();
    } else {
      setIsDragging(false);
      setDragX(0);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = pointerStartRef.current;
    if (!state.active || e.pointerId !== state.pointerId) return;

    const dx = e.clientX - state.x;
    const dy = e.clientY - state.y;
    const dt = Math.max(16, performance.now() - state.startTime);
    const velocity = dx / dt; // px per ms
    const wasHorizontal = state.axis === 'horizontal';

    state.active = false;
    state.axis = 'none';

    if (wasHorizontal) {
      releaseCapture(e);

      // Swipe Left-to-Right (dx > 0) -> Advance cleanly to NEXT card/verse (Hebrew book page turn)
      const commitForward = dx > 54 || (dx > 26 && velocity > 0.35);
      // Swipe Right-to-Left (dx < 0) -> Return to PREVIOUS card
      const commitBackward = dx < -54 || (dx < -26 && velocity < -0.35);

      if (commitForward) {
        handleAdvance();
      } else if (commitBackward && currentIndex > 0) {
        handlePrevious();
      } else {
        triggerSnapBack();
      }
      return;
    }

    setIsDragging(false);
    setDragX(0);

    // Gentle upward swipe opens the translation drawer
    if (dy < -44 && Math.abs(dy) > Math.abs(dx) * 1.25 && !drawerOpen) {
      stampAndOpenTranslation();
    }
  };

  const getTranslationContent = (verse: VerseData): string => {
    if (translationMode === 'onkelos') {
      const txt = showTaamim ? verse.onkelosWithTaamim : verse.onkelosClean;
      return txt || HE.study.noOnkelos;
    }
    if (translationMode === 'rashi') {
      return verse.rashi || HE.study.noRashi;
    }
    return verse.english || HE.study.noEnglish;
  };

  if (loading || !currentVerse) {
    return (
      <div className="flex-1 flex flex-col kviyus-study-canvas h-[100dvh]">
        <header className="px-4 pt-4 pb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              playTap();
              onExit();
            }}
            aria-label={HE.study.exitAria}
            className="w-11 h-11 rounded-full kviyus-icon-circle flex items-center justify-center"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>
          <span className="text-sm font-medium text-kviyus-fg">
            {HE.steps.aliyot[stepNumber].label}
          </span>
          <div className="w-11" />
        </header>

        <main className="flex-1 flex items-center justify-center px-6">
          <div className="kviyus-verse-card px-8 py-10 text-center w-full max-w-[300px]">
            <p className="text-base font-medium text-kviyus-fg">
              {HE.study.loadingStep}
            </p>
          </div>
        </main>
      </div>
    );
  }

  const safeTotal = Math.max(1, totalVerses);

  const verseBadgeText = HE.study.chapterVerseBadge(
    currentVerse.chapter,
    currentVerse.verseNumber
  );

  const displayedHebrew = showTaamim
    ? currentVerse.hebrewWithTaamim
    : currentVerse.hebrewClean;

  const nextButtonLabel =
    currentIndex < totalVerses - 1 || round === 1
      ? HE.study.nextBtn
      : HE.study.toQuizBtn;

  // Dynamic GPU-accelerated card physics inline style (translate3d + subtle tilt + clean spring)
  let cardInlineTransform = 'translate3d(0, 0, 0) rotate(0deg)';
  let cardInlineOpacity = 1;
  let cardTransitionClass = 'transition-none';

  if (exitDir === 'left') {
    cardInlineTransform = 'translate3d(-115%, -10px, 0) rotate(-6.5deg)';
    cardInlineOpacity = 0;
    cardTransitionClass =
      'transition-[transform,opacity] duration-[185ms] ease-out';
  } else if (exitDir === 'right') {
    cardInlineTransform = 'translate3d(115%, -10px, 0) rotate(6.5deg)';
    cardInlineOpacity = 0;
    cardTransitionClass =
      'transition-[transform,opacity] duration-[185ms] ease-out';
  } else if (isDragging) {
    const yLift = Math.abs(dragX) * -0.035;
    const tiltDeg = dragX * 0.032;
    cardInlineTransform = `translate3d(${dragX}px, ${yLift}px, 0) rotate(${tiltDeg}deg)`;
    cardInlineOpacity = Math.max(0.62, 1 - Math.abs(dragX) / 340);
    cardTransitionClass = 'transition-none';
  } else if (isSnappingBack) {
    cardInlineTransform = 'translate3d(0, 0, 0) rotate(0deg)';
    cardInlineOpacity = 1;
    cardTransitionClass =
      'transition-[transform,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1.28,0.36,1)]';
  }

  const entranceAnimClass =
    exitDir === null && !isDragging && !isSnappingBack && shakeKey === 0
      ? enterDir === 'next'
        ? 'animate-card-enter-rtl-next'
        : enterDir === 'prev'
        ? 'animate-card-enter-rtl-prev'
        : 'animate-card-spring-enter'
      : '';

  return (
    <div className="relative flex-1 flex flex-col kviyus-study-canvas h-[100dvh] max-h-[100dvh] overflow-hidden select-none">
      {/* Click-away backdrop when Settings Popover is open */}
      {settingsOpen && (
        <div
          aria-hidden="true"
          onClick={() => {
            playTap();
            setSettingsOpen(false);
          }}
          className="fixed inset-0 z-30"
        />
      )}

      {/* Serene Top Bar: Exit Circle, Live WebGL FlameProgress + Verse Counter, Settings Circle */}
      <header className="relative z-40 shrink-0 px-4 pt-4 pb-2 overflow-visible">
        <div className="flex items-start gap-3">
          {/* Exit Button */}
          <button
            type="button"
            onClick={() => {
              playTap();
              onExit();
            }}
            aria-label={HE.study.exitAria}
            className="w-11 h-11 rounded-full kviyus-icon-circle flex items-center justify-center shrink-0"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>

          {/* Center Column: WebGL FlameProgress + Clean Verse Counter */}
          <div className="flex-1 min-w-0 pt-2.5 flex flex-col items-center overflow-visible">
            <div className="w-full overflow-visible">
              <FlameProgress
                round={showRoundBurst ? 2 : round}
                value={showRoundBurst ? 1 : currentIndex + 1}
                total={safeTotal}
                gemSrc="/illustrations/gem.png"
              />
            </div>

            <span className="mt-1.5 text-[15px] font-medium text-kviyus-fg tabular-nums tracking-tight leading-none">
              {HE.study.verseProgressCounter(
                showRoundBurst ? totalVerses : currentIndex + 1,
                totalVerses
              )}
            </span>
          </div>

          {/* Settings Trigger Circle */}
          <button
            type="button"
            onClick={() => {
              playTap();
              setSettingsOpen((o) => !o);
            }}
            aria-label={HE.study.settingsAria}
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all ${
              settingsOpen
                ? 'bg-kviyus-fg text-kviyus-surface shadow-[0_6px_18px_rgba(58,60,102,0.22)]'
                : 'kviyus-icon-circle'
            }`}
          >
            <SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>
        </div>

        {/* Serene Cream Settings Popover Card */}
        {settingsOpen && (
          <div className="absolute top-[calc(100%+6px)] end-4 z-50 w-[276px] kviyus-popover p-4 text-kviyus-fg animate-stamp-pop">
            <p className="text-xs font-medium text-kviyus-muted mb-3">
              {HE.study.settings.title}
            </p>

            {/* 1. Translation Commentary Selector */}
            <div className="mb-3.5">
              <span className="block text-[11px] font-medium text-kviyus-muted mb-1.5">
                {HE.study.settings.translationLabel}
              </span>
              <div className="grid grid-cols-3 gap-1 bg-kviyus-bg p-1 rounded-2xl border border-kviyus-sky/80">
                {TRANSLATION_MODES.map((mode) => {
                  const active = translationMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        playTap();
                        setTranslationMode(mode);
                      }}
                      className={`py-1.5 rounded-xl text-xs font-medium transition-colors ${
                        active
                          ? 'bg-kviyus-fg text-kviyus-surface shadow-sm'
                          : 'text-kviyus-muted hover:text-kviyus-fg'
                      }`}
                    >
                      {HE.study.translations[mode]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. 4-Step Verse Font Size Control */}
            <div className="mb-3.5">
              <span className="block text-[11px] font-medium text-kviyus-muted mb-1.5">
                {HE.study.settings.fontSizeLabel}
              </span>
              <div className="flex items-center justify-between gap-2 bg-kviyus-bg p-1.5 rounded-2xl border border-kviyus-sky/80">
                <button
                  type="button"
                  disabled={fontSizeStep === 0}
                  onClick={() => {
                    if (fontSizeStep > 0) {
                      playTap();
                      onChangeFontSize((fontSizeStep - 1) as VerseFontSizeStep);
                    }
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-medium transition-colors ${
                    fontSizeStep === 0
                      ? 'text-kviyus-muted/45 cursor-not-allowed'
                      : 'bg-kviyus-surface text-kviyus-fg shadow-sm hover:bg-white'
                  }`}
                >
                  {HE.study.settings.fontSmaller}
                </button>

                <div className="flex items-center gap-1.5">
                  {([0, 1, 2, 3] as const).map((step) => (
                    <span
                      key={step}
                      className={`w-2 h-2 rounded-full transition-colors ${
                        step <= fontSizeStep
                          ? 'bg-kviyus-fg'
                          : 'bg-kviyus-sky'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  disabled={fontSizeStep === 3}
                  onClick={() => {
                    if (fontSizeStep < 3) {
                      playTap();
                      onChangeFontSize((fontSizeStep + 1) as VerseFontSizeStep);
                    }
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-medium transition-colors ${
                    fontSizeStep === 3
                      ? 'text-kviyus-muted/45 cursor-not-allowed'
                      : 'bg-kviyus-surface text-kviyus-fg shadow-sm hover:bg-white'
                  }`}
                >
                  {HE.study.settings.fontLarger}
                </button>
              </div>
            </div>

            {/* 3. Taamim Toggle */}
            <div className="flex items-center justify-between pt-2.5 border-t border-kviyus-sky/80">
              <span className="text-xs font-medium text-kviyus-fg">
                {HE.study.settings.taamimLabel}
              </span>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onToggleTaamim();
                }}
                className={`px-3.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  showTaamim
                    ? 'bg-kviyus-fg text-kviyus-surface'
                    : 'bg-kviyus-bg text-kviyus-muted border border-kviyus-sky'
                }`}
              >
                {showTaamim ? HE.study.settings.on : HE.study.settings.off}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Fast, Punchy ~0.9s Round 1 -> Round 2 Celebratory Burst (Synced with FlameProgress crossing Gem) */}
      {showRoundBurst ? (
        <main className="flex-1 flex flex-col items-center justify-center px-6 pb-12 overflow-hidden">
          <div className="relative flex flex-col items-center justify-center animate-round-burst-pop">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-60 h-60 rounded-full kviyus-orb-today-halo"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute w-28 h-28 rounded-full border-2 border-kviyus-today animate-shockwave-ring"
            />
            <RadialLightBurst variant="gold" />

            <img
              src="/illustrations/gem.png"
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="relative z-10 w-20 h-20 object-contain mb-3 drop-shadow-[0_12px_26px_rgba(239,164,140,0.58)]"
            />

            <div className="relative z-10 px-8 py-3.5 rounded-full bg-kviyus-surface/95 border border-white shadow-[0_14px_34px_rgba(58,60,102,0.12)] flex items-center justify-center">
              <span className="font-ui font-medium text-[1.75rem] leading-none text-kviyus-fg tracking-tight">
                {HE.study.round2BurstTitle}
              </span>
            </div>
          </div>
        </main>
      ) : (
        <>
          {/* Scroll area between header and footer. The card is centred with my-auto
              (not justify-center), so a tall card starts at its top and scrolls down
              instead of being clipped above the header. */}
          <main
            ref={scrollAreaRef}
            className="flex-1 min-h-0 flex flex-col px-5 py-3 overflow-y-auto overscroll-contain torah-scroll"
          >
            <div
              key={`${currentVerse.id}-r${round}`}
              className={`my-auto ${entranceAnimClass}`}
            >
              <div
                key={`shake-${shakeKey}`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerCancel}
                style={{
                  transform: cardInlineTransform,
                  opacity: cardInlineOpacity,
                  touchAction: 'pan-y',
                }}
                className={`kviyus-verse-card flex flex-col justify-between will-change-transform touch-pan-y ${cardTransitionClass} ${
                  shakeKey > 0 && isAdvanceLocked ? 'animate-locked-shake' : ''
                }`}
              >
                {/* Card Header: Verse Reference Pill (Start) + Translation Check Badge (End) */}
                <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-1">
                  <span className="bg-[#EFF0F8] rounded-full px-3.5 py-1.5 text-[14px] font-normal text-kviyus-muted leading-none">
                    {verseBadgeText}
                  </span>

                  {isCurrentTranslated && (
                    <div className="relative flex items-center justify-center">
                      {stampBurst?.verseId === currentVerse.id && (
                        <RadialLightBurst
                          key={stampBurst.nonce}
                          variant="gold"
                        />
                      )}
                      <span className="relative z-10 bg-kviyus-sky/75 text-kviyus-fg rounded-full px-3.5 py-1.5 text-[14px] font-medium leading-none inline-flex items-center gap-1.5 animate-stamp-pop">
                        <span>{HE.study.stampedBadge.replace(' ✓', '')}</span>
                        <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      </span>
                    </div>
                  )}
                </div>

                {/* Torah Verse Text in KeterYG (#17182B) with Generous Padding for Nikud & Ta'amim */}
                <div className="px-6 py-7 flex items-center">
                  <p
                    className={`w-full torah-verse-text ${VERSE_FONT_SIZE_CLASSES[fontSizeStep]} font-normal text-kviyus-reading text-start`}
                  >
                    {displayedHebrew}
                  </p>
                </div>

                {/* Expandable Onkelos / Commentary Drawer + Tactile Toggle Button */}
                <div className="px-5 pb-5">
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      drawerOpen
                        ? 'grid-rows-[1fr] opacity-100 mb-3.5'
                        : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="kviyus-onkelos-box px-5 py-4">
                        <p className="text-[13px] font-normal text-kviyus-muted mb-1.5 text-start">
                          {HE.study.drawerHeadingByMode[translationMode]}
                        </p>

                        {translationMode === 'en' ? (
                          <p
                            dir="ltr"
                            className="text-start font-ui text-[0.98rem] leading-[1.68] text-kviyus-reading select-text"
                          >
                            {getTranslationContent(currentVerse)}
                          </p>
                        ) : (
                          <p
                            className={`text-start torah-verse-text ${TRANSLATION_FONT_SIZE_CLASSES[fontSizeStep]} text-kviyus-reading select-text`}
                          >
                            {getTranslationContent(currentVerse)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Tactile Onkelos Toggle Bar */}
                  <button
                    type="button"
                    onClick={toggleTranslationDrawer}
                    className={`w-full py-3.5 px-4 text-[15px] font-medium flex items-center justify-between ${
                      highlightTranslateBtn
                        ? 'rounded-2xl bg-kviyus-today/85 text-kviyus-fg ring-4 ring-kviyus-today/55 transition-all'
                        : 'kviyus-onkelos-toggle'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <BookOpen
                        className="w-[18px] h-[18px] shrink-0 text-kviyus-muted"
                        strokeWidth={1.65}
                      />
                      <span>
                        {drawerOpen
                          ? HE.study.hideTranslationByMode[translationMode]
                          : HE.study.showTranslationByMode[translationMode]}
                      </span>
                    </span>

                    <span className="flex items-center gap-1.5 text-kviyus-muted">
                      {highlightTranslateBtn && !drawerOpen && (
                        <span className="text-[12px] font-medium text-kviyus-fg">
                          {HE.study.lockedHint}
                        </span>
                      )}
                      {drawerOpen ? (
                        <ChevronUp className="w-[18px] h-[18px]" strokeWidth={1.75} />
                      ) : (
                        <ChevronDown className="w-[18px] h-[18px]" strokeWidth={1.75} />
                      )}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </main>

          {/* Bottom Action Bar: Secondary Previous Circle/Square + Primary .glow-button */}
          <footer className="shrink-0 px-5 pb-6 pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={currentIndex === 0 || exitDir !== null}
              aria-label={HE.study.prevAria}
              className={`w-[54px] h-[54px] kviyus-secondary-btn flex items-center justify-center shrink-0 ${
                currentIndex === 0
                  ? 'opacity-40 cursor-not-allowed shadow-none'
                  : ''
              }`}
            >
              <ChevronRight className="w-5 h-5" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => handleAdvance()}
              className="glow-button flex-1"
            >
              <span>{nextButtonLabel}</span>
              <ChevronLeft className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </footer>
        </>
      )}
    </div>
  );
}
