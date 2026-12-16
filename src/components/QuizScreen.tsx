import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, X } from 'lucide-react';
import { HE } from '../i18n/he';
import { fetchHybridQuizQuestions } from '../services/questionService';
import type {
  CompletionEvaluation,
  QuizQuestion,
  StepNumber,
  VerseData,
} from '../types';
import { generateAliyahQuiz } from '../utils/quizGenerator';
import {
  playClick,
  playQuizCorrect,
  playQuizWrong,
  playRoundMilestone,
  playVictoryFanfare,
  setMusicContext,
} from '../utils/sound';
import { RadialLightBurst } from './RadialLightBurst';
import { VictoryScreen } from './VictoryScreen';

interface QuizScreenProps {
  parashaKey: string;
  stepNumber: StepNumber;
  verses: VerseData[];
  streak: number;
  longestStreak: number;
  flamesBalance: number;
  totalPearls: number;
  onRecordCompletion: (earnedPearls: number) => CompletionEvaluation;
  onRunCloudTransition: (onMidpointSwap: () => void) => void;
  onReturnToPath: (
    completedStep: StepNumber,
    allSevenNowCompleted: boolean
  ) => void;
  onExit: () => void;
}

function hasHebrewNikud(text: string): boolean {
  return /[\u0591-\u05C7]/.test(text);
}

export function QuizScreen({
  parashaKey,
  stepNumber,
  verses,
  streak,
  longestStreak,
  flamesBalance,
  totalPearls,
  onRecordCompletion,
  onRunCloudTransition,
  onReturnToPath,
  onExit,
}: QuizScreenProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoadingQuestions(true);

    void fetchHybridQuizQuestions(parashaKey, stepNumber, verses)
      .then((hybrid) => {
        if (cancelled) return;
        setQuestions(
          hybrid.length > 0 ? hybrid : generateAliyahQuiz(verses)
        );
      })
      .catch(() => {
        if (cancelled) return;
        setQuestions(generateAliyahQuiz(verses));
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingQuestions(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [parashaKey, stepNumber, verses]);

  const [qIndex, setQIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [pearlsEarned, setPearlsEarned] = useState(0);
  const [correctCombo, setCorrectCombo] = useState(0);
  const [pearlResults, setPearlResults] = useState<
    ('pending' | 'won' | 'missed')[]
  >(['pending', 'pending', 'pending']);
  const [socketBurstIndex, setSocketBurstIndex] = useState<number | null>(null);
  const [showVictory, setShowVictory] = useState(false);

  // Victory Evaluation State
  const [evaluation, setEvaluation] = useState<CompletionEvaluation | null>(
    null
  );

  const recordedRef = useRef(false);
  const preVictoryPearlsRef = useRef(totalPearls);

  const currentQuestion = questions[qIndex];

  useEffect(() => {
    if (!showVictory) return;

    // Smoothly restore ambient background music upon Victory
    setMusicContext('ambient');

    if (!recordedRef.current) {
      recordedRef.current = true;
      preVictoryPearlsRef.current = totalPearls;
      const evalResult = onRecordCompletion(pearlsEarned);
      setEvaluation(evalResult);

      if (evalResult.outcome === 'replay-review') {
        playRoundMilestone();
      } else {
        playVictoryFanfare(evalResult.newBestQuizPearls === 3);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showVictory]);

  const handleSelectOption = (optionId: string) => {
    if (selectedOptionId !== null || !currentQuestion) return;

    setSelectedOptionId(optionId);
    const isCorrect = optionId === currentQuestion.correctOptionId;

    if (isCorrect) {
      playQuizCorrect(correctCombo);
      setCorrectCombo((c) => c + 1);
      setPearlsEarned((p) => p + 1);
      setSocketBurstIndex(qIndex);
      setPearlResults((prev) => {
        const next = [...prev];
        next[qIndex] = 'won';
        return next;
      });
    } else {
      playQuizWrong();
      setCorrectCombo(0);
      setPearlResults((prev) => {
        const next = [...prev];
        next[qIndex] = 'missed';
        return next;
      });
    }
  };

  const handleNextQuestion = () => {
    playClick();
    if (qIndex < questions.length - 1) {
      setQIndex((idx) => idx + 1);
      setSelectedOptionId(null);
      setSocketBurstIndex(null);
    } else {
      onRunCloudTransition(() => {
        setShowVictory(true);
      });
    }
  };

  if (showVictory && evaluation) {
    return (
      <VictoryScreen
        stepNumber={stepNumber}
        evaluation={evaluation}
        pearlsEarnedInQuiz={pearlsEarned}
        streak={streak}
        longestStreak={longestStreak}
        flamesBalance={flamesBalance}
        initialTopPearls={preVictoryPearlsRef.current}
        onReturnToPath={onReturnToPath}
      />
    );
  }

  if (loadingQuestions) {
    return (
      <div className="flex-1 flex flex-col kviyus-study-canvas min-h-[100dvh] select-none">
        <header className="px-4 pt-4 pb-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              onExit();
            }}
            aria-label={HE.study.exitAria}
            className="w-11 h-11 rounded-full kviyus-icon-circle flex items-center justify-center shrink-0"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>

          <span className="px-5 py-2.5 rounded-full bg-white/90 border border-white shadow-[0_4px_14px_rgba(58,60,102,0.07)] text-[14px] font-medium text-kviyus-fg">
            {HE.quiz.loadingQuiz}
          </span>

          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="w-8 h-8 flex items-center justify-center"
              >
                <img
                  src="/illustrations/gem.png"
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className="w-[29px] h-[29px] object-contain grayscale opacity-35 brightness-110"
                />
              </div>
            ))}
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-6 py-6">
          <div className="kviyus-verse-card px-6 py-8 w-full max-w-[300px] text-center">
            <p className="text-base font-medium text-kviyus-muted">
              {HE.quiz.loadingQuiz}
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const isAnswered = selectedOptionId !== null;
  const isSelectedCorrect =
    isAnswered && selectedOptionId === currentQuestion.correctOptionId;

  const companionCloudSrc = !isAnswered
    ? '/illustrations/cloud.png'
    : isSelectedCorrect
    ? '/illustrations/cloud-success.png'
    : '/illustrations/cloud-sad.png';

  const correctWordText =
    currentQuestion.options.find(
      (o) => o.id === currentQuestion.correctOptionId
    )?.text ?? '';

  const renderFillBlankVerse = (contextText: string) => {
    const parts = contextText.split(HE.quiz.blankToken);
    if (parts.length < 2) {
      return <span>{contextText}</span>;
    }

    return (
      <>
        <span>{parts[0]}</span>
        <span
          className={`inline-block mx-1 px-3 py-0.5 rounded-xl border align-baseline font-medium transition-colors ${
            isAnswered
              ? 'bg-kviyus-success/20 border-kviyus-success/55 text-kviyus-fg'
              : 'bg-kviyus-sky/60 border-kviyus-success/40 text-kviyus-fg'
          }`}
        >
          {isAnswered ? correctWordText : '••••'}
        </span>
        <span>{parts[1]}</span>
      </>
    );
  };

  return (
    <div className="flex-1 flex flex-col kviyus-study-canvas min-h-[100dvh] select-none">
      {/* Airy Top Header: Close Circle, Question Counter Pill, 3 Gem Progress Indicators */}
      <header className="px-4 pt-4 pb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            playClick();
            onExit();
          }}
          aria-label={HE.study.exitAria}
          className="w-11 h-11 rounded-full kviyus-icon-circle flex items-center justify-center shrink-0"
        >
          <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
        </button>

        <span className="px-5 py-2.5 rounded-full bg-white/90 border border-white shadow-[0_4px_14px_rgba(58,60,102,0.07)] text-[15px] font-medium text-kviyus-fg tabular-nums leading-none">
          {HE.quiz.headerCounter(qIndex + 1, questions.length)}
        </span>

        <div className="flex items-center gap-1.5">
          {pearlResults.slice(0, questions.length).map((status, idx) => (
            <div
              key={idx}
              className="relative w-8 h-8 flex items-center justify-center"
            >
              {status === 'won' ? (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 rounded-full kviyus-orb-today-halo"
                  />
                  {socketBurstIndex === idx && (
                    <>
                      <span
                        key={`ring-${idx}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1 rounded-full border-2 border-kviyus-today animate-socket-ring"
                      />
                      <RadialLightBurst key={`burst-${idx}`} variant="gold" />
                    </>
                  )}
                  <img
                    src="/illustrations/gem.png"
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="async"
                    className="relative z-10 w-[29px] h-[29px] object-contain animate-pearl-elastic-snap gem-subtle-glow"
                  />
                </>
              ) : (
                <img
                  src="/illustrations/gem.png"
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className={`w-[29px] h-[29px] object-contain grayscale brightness-110 transition-opacity ${
                    status === 'missed' ? 'opacity-20' : 'opacity-35'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </header>

      <main className="flex-1 flex flex-col justify-center px-5 py-2 gap-4">
        {/* Companion Cloud Mascot — Peeks Joyfully on Correct, Empathetically on Wrong */}
        <div className="relative flex items-center justify-center py-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-44 h-44 rounded-full kviyus-cloud-halo"
          />
          <img
            key={`${currentQuestion.id}-${
              isAnswered ? (isSelectedCorrect ? 'ok' : 'no') : 'idle'
            }`}
            src={companionCloudSrc}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            className={`relative z-10 object-contain pointer-events-none select-none ${
              currentQuestion.verseContext ? 'w-[126px]' : 'w-[152px]'
            } h-auto ${isAnswered ? 'animate-stamp-pop' : 'animate-card-spring-enter'}`}
          />
        </div>

        {/* Question Heading: 22px / 500 (#3A3C66) */}
        <div className="text-start px-0.5">
          <h2 className="font-ui text-[1.375rem] font-medium leading-[1.45] text-kviyus-fg">
            {currentQuestion.promptLabel}
          </h2>
        </div>

        {/* Optional Verse Context Card (for Fill-Blank / Verse-Based Questions) */}
        {currentQuestion.verseContext && (
          <div
            key={currentQuestion.id}
            className="kviyus-verse-card p-5 animate-card-spring-enter"
          >
            {currentQuestion.verseRefBadge && (
              <div className="mb-2.5 flex items-center justify-start">
                <span className="bg-[#EFF0F8] rounded-full px-3 py-1 text-[13px] font-normal text-kviyus-muted leading-none">
                  {currentQuestion.verseRefBadge}
                </span>
              </div>
            )}

            <p className="torah-verse-text text-[1.45rem] text-kviyus-reading text-start">
              {currentQuestion.type === 'fill-blank'
                ? renderFillBlankVerse(currentQuestion.verseContext)
                : currentQuestion.verseContext}
            </p>
          </div>
        )}

        {/* Answer Options — Fill Blank (3 compact cards) */}
        {currentQuestion.type === 'fill-blank' && (
          <div className="grid grid-cols-3 gap-2.5">
            {currentQuestion.options.map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              const isCorrect = opt.id === currentQuestion.correctOptionId;

              let cardClass = 'kviyus-quiz-card';
              if (isAnswered) {
                if (isCorrect) {
                  cardClass = 'kviyus-quiz-card-correct';
                } else if (isSelected) {
                  cardClass = 'kviyus-quiz-card-wrong';
                } else {
                  cardClass = 'kviyus-quiz-card-dim';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`py-4 px-2 font-torah text-[1.25rem] font-normal text-center flex flex-col items-center justify-center gap-1.5 ${cardClass}`}
                >
                  <span>{opt.text}</span>
                  {isAnswered && isCorrect && (
                    <span className="w-6 h-6 rounded-full bg-kviyus-fg text-kviyus-surface flex items-center justify-center animate-stamp-pop">
                      <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                    </span>
                  )}
                  {isAnswered && isSelected && !isCorrect && (
                    <span className="w-6 h-6 rounded-full bg-kviyus-coral text-kviyus-fg flex items-center justify-center animate-stamp-pop">
                      <X className="w-3.5 h-3.5" strokeWidth={2.2} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Answer Options — Multiple Choice (#FFFAEF surface, 18px / 400) */}
        {currentQuestion.type === 'multiple-choice' && (
          <div className="flex flex-col gap-3">
            {currentQuestion.options.map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              const isCorrect = opt.id === currentQuestion.correctOptionId;
              const useTorahFont = hasHebrewNikud(opt.text);

              let cardClass = 'kviyus-quiz-card';
              if (isAnswered) {
                if (isCorrect) {
                  cardClass = 'kviyus-quiz-card-correct';
                } else if (isSelected) {
                  cardClass = 'kviyus-quiz-card-wrong';
                } else {
                  cardClass = 'kviyus-quiz-card-dim';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`w-full px-5 py-4 min-h-[62px] text-start flex items-center justify-between gap-3 ${cardClass}`}
                >
                  <span
                    className={
                      useTorahFont
                        ? 'torah-verse-text text-[1.25rem] leading-[1.75] font-normal'
                        : 'font-ui text-[1.125rem] leading-[1.45] font-normal'
                    }
                  >
                    {opt.text}
                  </span>

                  {isAnswered && isCorrect && (
                    <span className="w-7 h-7 rounded-full bg-kviyus-fg text-kviyus-surface flex items-center justify-center shrink-0 animate-stamp-pop">
                      <Check className="w-4 h-4" strokeWidth={2.2} />
                    </span>
                  )}

                  {isAnswered && isSelected && !isCorrect && (
                    <span className="w-7 h-7 rounded-full bg-kviyus-coral text-kviyus-fg flex items-center justify-center shrink-0 animate-stamp-pop">
                      <X className="w-4 h-4" strokeWidth={2.2} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Answer Options — Binary Order (2 cards side-by-side) */}
        {currentQuestion.type === 'binary-order' && (
          <div className="grid grid-cols-2 gap-3">
            {currentQuestion.options.map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              const isCorrect = opt.id === currentQuestion.correctOptionId;
              const useTorahFont = hasHebrewNikud(opt.text);

              let cardClass = 'kviyus-quiz-card';
              if (isAnswered) {
                if (isCorrect) {
                  cardClass = 'kviyus-quiz-card-correct';
                } else if (isSelected) {
                  cardClass = 'kviyus-quiz-card-wrong';
                } else {
                  cardClass = 'kviyus-quiz-card-dim';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`p-4 flex flex-col justify-between text-start min-h-[176px] ${cardClass}`}
                >
                  <div className="flex items-center justify-between w-full mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFF0F8] text-[12px] font-medium text-kviyus-muted">
                      {opt.subBadge}
                    </span>

                    {isAnswered && isCorrect && (
                      <span className="w-6 h-6 rounded-full bg-kviyus-fg text-kviyus-surface flex items-center justify-center shrink-0 animate-stamp-pop">
                        <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                      </span>
                    )}

                    {isAnswered && isSelected && !isCorrect && (
                      <span className="w-6 h-6 rounded-full bg-kviyus-coral text-kviyus-fg flex items-center justify-center shrink-0 animate-stamp-pop">
                        <X className="w-3.5 h-3.5" strokeWidth={2.2} />
                      </span>
                    )}
                  </div>

                  <p
                    className={
                      useTorahFont
                        ? 'torah-verse-text text-[1.2rem] leading-[1.75] font-normal'
                        : 'font-ui text-[1.125rem] leading-[1.5] font-normal'
                    }
                  >
                    {opt.text}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {/* Bottom Continue Button — Revealed on Answer */}
      <footer className="px-5 pb-6 pt-2 min-h-[84px] flex items-center">
        {isAnswered && (
          <button
            type="button"
            onClick={handleNextQuestion}
            className="glow-button w-full animate-card-spring-enter"
          >
            <span>
              {qIndex < questions.length - 1
                ? HE.quiz.continueBtn
                : HE.quiz.finishQuizBtn}
            </span>
            <ChevronLeft className="w-5 h-5" strokeWidth={1.75} />
          </button>
        )}
      </footer>
    </div>
  );
}
