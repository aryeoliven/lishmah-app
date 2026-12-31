import { useCallback, useEffect, useRef, useState } from 'react';
import { HE } from '../i18n/he';
import type {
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
import type { ReadingPlace } from '../utils/studyPlace';
import { StudySettings } from './StudySettings';
import { Button, Character, Icon, IconButton, LinkButton, ProgressBar, Row } from './ui';

interface StudyScreenProps {
  verses: VerseData[];
  loading: boolean;
  /** The text did not load */
  failed: boolean;
  onRetry: () => void;
  /** Where the user stopped last time. Read once, when the verses are here. */
  startAt: ReadingPlace | null;
  /** Called on every verse; `null` at the very beginning */
  onPlace: (place: ReadingPlace | null) => void;
  showTaamim: boolean;
  fontSizeStep: VerseFontSizeStep;
  onToggleTaamim: () => void;
  onChangeFontSize: (nextStep: VerseFontSizeStep) => void;
  onOpenFeedback?: () => void;
  onExit: () => void;
  onFinishRounds: (studiedVerses: VerseData[]) => void;
}

/** The size the user chose. Level 1 is the design's: 28px for a verse, 20px for its translation. */
const VERSE_SIZE: Record<VerseFontSizeStep, string> = {
  0: 'text-24 !leading-[1.38]',
  1: 'text-verse',
  2: 'text-verse-32',
  3: 'text-verse-36',
};
const TRANSLATION_SIZE: Record<VerseFontSizeStep, string> = {
  0: 'text-18 !leading-loose',
  1: 'text-onkelos',
  2: 'text-22 !leading-loose',
  3: 'text-24 !leading-loose',
};

type CardExitDir = 'left' | 'right' | null;
type CardEnterDir = 'initial' | 'next' | 'prev';

export function StudyScreen({
  verses,
  loading,
  failed,
  onRetry,
  startAt,
  onPlace,
  showTaamim,
  fontSizeStep,
  onToggleTaamim,
  onChangeFontSize,
  onOpenFeedback,
  onExit,
  onFinishRounds,
}: StudyScreenProps) {
  const [round, setRound] = useState<1 | 2>(() =>
    startAt && verses.some((v) => v.id === startAt.verseId) ? startAt.round : 1
  );
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.max(0, verses.findIndex((v) => v.id === startAt?.verseId))
  );
  const [showRoundBurst, setShowRoundBurst] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [translationMode, setTranslationMode] =
    useState<TranslationMode>('onkelos');
  const [translatedIds, setTranslatedIds] = useState<Set<string>>(
    () => new Set()
  );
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

  // Remember the place, so leaving in the middle loses nothing
  const placeRound = showRoundBurst ? 2 : round;
  const placeVerseId = verses[showRoundBurst ? 0 : currentIndex]?.id;
  const firstVerseId = verses[0]?.id;
  useEffect(() => {
    if (!placeVerseId) return;
    onPlace(
      placeRound === 1 && placeVerseId === firstVerseId
        ? null
        : { stage: 'reading', round: placeRound, verseId: placeVerseId }
    );
  }, [placeRound, placeVerseId, firstVerseId, onPlace]);

  const handleRestart = () => {
    playPageTurn();
    setSettingsOpen(false);
    setRound(1);
    setCurrentIndex(0);
    setTranslatedIds(new Set());
    setDrawerOpen(false);
    setHighlightTranslateBtn(false);
    setEnterDir('prev');
    setShakeKey(0);
  };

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
    }, 300);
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
      }, 150);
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
      if (loading || showRoundBurst || settingsOpen) return;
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
      return verse.rashi || (verse.rashiMissing ? HE.study.rashiNotLoaded : HE.study.noRashi);
    }
    return verse.english || HE.study.noEnglish;
  };

  const exitButton = (
    <IconButton
      name="close"
      label={HE.study.exitAria}
      onClick={() => {
        playTap();
        onExit();
      }}
    />
  );

  if (failed) {
    return (
      <div className="paper flex min-h-[100dvh] flex-1 flex-col">
        <header className="pt-safe-3 px-3.5">{exitButton}</header>
        <main className="pb-safe flex flex-1 flex-col px-7 text-center">
          <div className="flex flex-1 items-center justify-center py-4">
            <Character name="thanks" width={200} />
          </div>
          <div role="alert">
            <h1 className="text-30">{HE.study.failedTitle}</h1>
            <p className="mb-8 mt-3.5 text-20">{HE.study.failedBody}</p>
          </div>
          <Button onClick={onRetry}>{HE.offline.retryBtn}</Button>
          <LinkButton className="mt-1 self-center" onClick={onExit}>
            {HE.victory.returnToPathBtn}
          </LinkButton>
        </main>
      </div>
    );
  }

  if (loading || !currentVerse) {
    return (
      <div className="paper flex h-[100dvh] flex-1 flex-col">
        <header className="pt-safe-3 px-3.5">{exitButton}</header>
        <main className="flex flex-1 items-center justify-center px-7 pb-24">
          <p role="status" className="text-20">
            {HE.study.loadingStep}
          </p>
        </main>
      </div>
    );
  }

  const shownRound = showRoundBurst ? 2 : round;
  const shownVerse = showRoundBurst ? 0 : currentIndex + 1;
  const isLastVerse = round === 2 && currentIndex === totalVerses - 1;

  // The card follows the finger, leaves to its side, or springs back
  let cardTransform = 'none';
  let cardOpacity = 1;
  let cardTransition = 'transition-none';
  if (exitDir !== null) {
    cardTransform = `translate3d(${exitDir === 'left' ? -115 : 115}%, -10px, 0) rotate(${
      exitDir === 'left' ? -6 : 6
    }deg)`;
    cardOpacity = 0;
    cardTransition = 'transition-[transform,opacity] duration-150 ease-out';
  } else if (isDragging) {
    cardTransform = `translate3d(${dragX}px, ${Math.abs(dragX) * -0.035}px, 0) rotate(${
      dragX * 0.032
    }deg)`;
  } else if (isSnappingBack) {
    cardTransition = 'transition-[transform,opacity] duration-300 ease-out';
  }

  const entrance =
    exitDir === null && !isDragging && !isSnappingBack && shakeKey === 0
      ? enterDir === 'next'
        ? 'animate-card-next'
        : enterDir === 'prev'
        ? 'animate-card-prev'
        : 'animate-rise-in'
      : '';

  const isBiblical = translationMode === 'onkelos';

  return (
    <div className="paper relative flex h-[100dvh] max-h-[100dvh] flex-1 select-none flex-col overflow-hidden">
      <header className="pt-safe-3 flex shrink-0 items-center gap-1 px-3.5">
        {exitButton}
        {/* Two rounds of verses, one bar for each */}
        <ProgressBar
          className="flex-1"
          label={HE.study.progressAria}
          valueText={HE.study.progressValue(shownRound, shownVerse, totalVerses)}
          value={
            shownRound === 2 ? [1, shownVerse / totalVerses] : [shownVerse / totalVerses, 0]
          }
        />
        <IconButton
          name="sliders"
          size={26}
          label={HE.study.settingsAria}
          onClick={() => {
            playTap();
            setSettingsOpen(true);
          }}
        />
      </header>

      {showRoundBurst ? (
        <main className="flex flex-1 flex-col items-center justify-center px-7 pb-20">
          <Character name="thumbs-up" width={200} className="animate-pop" />
          <p role="status" className="mt-5 text-30">
            {HE.study.round2BurstTitle}
          </p>
        </main>
      ) : (
        <>
          {/* The card is centred with my-auto, so a tall one starts at its top and scrolls */}
          <main
            ref={scrollAreaRef}
            className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain px-[31px] py-6"
          >
            <div key={`${currentVerse.id}-r${round}`} className={`my-auto ${entrance}`}>
              <div
                key={`shake-${shakeKey}`}
                className={`relative ${shakeKey > 0 && isAdvanceLocked ? 'animate-shake' : ''}`}
              >
                {/* The next page, waiting underneath */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 -translate-x-4 translate-y-1.5 -rotate-3 rounded-card bg-white opacity-55"
                />
                <article
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerCancel}
                  style={{ transform: cardTransform, opacity: cardOpacity, touchAction: 'pan-y' }}
                  className={`relative flex min-h-[min(372px,52dvh)] flex-col rounded-card bg-white px-6 pb-3 pt-6 shadow-soft will-change-transform ${cardTransition}`}
                >
                  <h1 className="text-15 leading-snug">
                    {HE.study.chapterVerseBadge(currentVerse.chapter, currentVerse.verseNumber)}
                  </h1>
                  <p
                    className={`torah-text flex flex-1 items-center pt-3.5 ${VERSE_SIZE[fontSizeStep]}`}
                  >
                    {showTaamim ? currentVerse.hebrewWithTaamim : currentVerse.hebrewClean}
                  </p>

                  <Row
                    small
                    className="mt-[18px]"
                    onClick={toggleTranslationDrawer}
                    aria-expanded={drawerOpen}
                    aria-controls="verse-translation"
                    label={
                      highlightTranslateBtn && !drawerOpen ? (
                        <span className="text-blue">{HE.study.lockedHint}</span>
                      ) : (
                        HE.study.drawerHeadingByMode[translationMode]
                      )
                    }
                    end={<Icon name={drawerOpen ? 'chevron-up' : 'chevron-down'} />}
                  />
                  <div
                    id="verse-translation"
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      drawerOpen ? 'grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <p
                      dir={translationMode === 'en' ? 'ltr' : undefined}
                      className={`select-text overflow-hidden text-start ${
                        TRANSLATION_SIZE[fontSizeStep]
                      } ${isBiblical ? 'torah-text' : ''}`}
                    >
                      <span className="block pb-3 pt-1.5">{getTranslationContent(currentVerse)}</span>
                    </p>
                  </div>
                </article>
              </div>
            </div>
          </main>

          <footer className="pb-safe flex shrink-0 items-center gap-4 px-[31px] pt-2">
            <LinkButton
              onClick={handlePrevious}
              disabled={currentIndex === 0 || exitDir !== null}
            >
              {HE.study.prevBtn}
            </LinkButton>
            <Button onClick={() => handleAdvance()}>
              {isLastVerse ? HE.study.toQuizBtn : HE.study.nextBtn}
            </Button>
          </footer>
        </>
      )}

      {settingsOpen && (
        <StudySettings
          translationMode={translationMode}
          onChangeTranslation={setTranslationMode}
          fontSizeStep={fontSizeStep}
          onChangeFontSize={onChangeFontSize}
          showTaamim={showTaamim}
          onToggleTaamim={onToggleTaamim}
          onRestart={round === 2 || currentIndex > 0 ? handleRestart : undefined}
          onOpenFeedback={onOpenFeedback}
          onClose={() => {
            playTap();
            setSettingsOpen(false);
          }}
        />
      )}
    </div>
  );
}
