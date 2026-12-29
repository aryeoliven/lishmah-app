import { useEffect, useRef, useState } from 'react';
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
import { Button, Icon, IconButton, ProgressBar } from './ui';
import { characterSrc } from './ui/Character';
import { VictoryScreen } from './VictoryScreen';

interface QuizScreenProps {
  parashaKey: string;
  stepNumber: StepNumber;
  verses: VerseData[];
  totalPearls: number;
  onRecordCompletion: (earnedPearls: number) => CompletionEvaluation;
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
  totalPearls,
  onRecordCompletion,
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
  // The choice is made first, and checked by the button
  const [checked, setChecked] = useState(false);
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

  const isAnswered = checked;
  const isSelectedCorrect = selectedOptionId === currentQuestion?.correctOptionId;

  const handleSelectOption = (optionId: string) => {
    if (isAnswered) return;
    playClick();
    setSelectedOptionId(optionId);
  };

  const handleCheck = () => {
    if (isAnswered || selectedOptionId === null) return;
    setChecked(true);
    if (isSelectedCorrect) {
      playQuizCorrect(correctCombo);
      setCorrectCombo((c) => c + 1);
      setPearlsEarned((p) => p + 1);
    } else {
      playQuizWrong();
      setCorrectCombo(0);
    }
  };

  const handleNextQuestion = () => {
    playClick();
    if (qIndex < questions.length - 1) {
      setQIndex((idx) => idx + 1);
      setSelectedOptionId(null);
      setChecked(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      setShowVictory(true);
    }
  };

  if (showVictory && evaluation) {
    return (
      <VictoryScreen
        stepNumber={stepNumber}
        evaluation={evaluation}
        initialTopPearls={preVictoryPearlsRef.current}
        onReturnToPath={onReturnToPath}
      />
    );
  }

  const exitButton = (
    <IconButton
      name="close"
      label={HE.study.exitAria}
      onClick={() => {
        playClick();
        onExit();
      }}
    />
  );

  if (loadingQuestions) {
    return (
      <div className="paper-horizon flex min-h-[100dvh] flex-1 flex-col">
        <header className="pt-safe-3 px-3.5">{exitButton}</header>
        <main className="flex flex-1 items-center justify-center px-7 pb-24">
          <p role="status" className="text-20">
            {HE.quiz.loadingQuiz}
          </p>
        </main>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const correctText =
    currentQuestion.options.find((o) => o.id === currentQuestion.correctOptionId)?.text ?? '';
  const isLast = qIndex === questions.length - 1;

  const renderFillBlankVerse = (text: string) => {
    const [before, after] = text.split(HE.quiz.blankToken);
    if (after === undefined) return text;
    return (
      <>
        {before}
        <span className={`border-b-2 px-1.5 ${isAnswered ? 'border-blue text-blue' : 'border-ink'}`}>
          {isAnswered ? correctText : '\u00a0'.repeat(9)}
        </span>
        {after}
      </>
    );
  };

  return (
    <div className="paper-horizon flex min-h-[100dvh] flex-1 select-none flex-col">
      <header className="pt-safe-3 flex items-center gap-1 px-3.5">
        {exitButton}
        <div
          role="progressbar"
          aria-label={HE.quiz.progressAria}
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={qIndex + 1}
          aria-valuetext={HE.quiz.headerCounter(qIndex + 1, questions.length)}
          className="flex flex-1 gap-2.5"
        >
          {questions.map((question, idx) => (
            <ProgressBar
              key={question.id}
              className="flex-1"
              value={idx < qIndex || (idx === qIndex && isAnswered) ? 1 : 0}
            />
          ))}
        </div>
        <span
          role="img"
          aria-label={HE.shop.priceAria(pearlsEarned)}
          className="flex h-11 min-w-[44px] items-center justify-center gap-1 text-18 leading-none"
        >
          <Icon name="gem" size={22} />
          <span key={pearlsEarned} className={pearlsEarned > 0 ? 'animate-pop' : ''}>
            {pearlsEarned}
          </span>
        </span>
      </header>

      <main className="flex flex-1 flex-col px-7">
        {/* The tablets take the room that the question leaves them */}
        <div className="flex min-h-[120px] flex-1 basis-0 items-center justify-center py-3">
          <img
            key={isAnswered ? (isSelectedCorrect ? 'right' : 'wrong') : 'ask'}
            src={characterSrc(
              !isAnswered ? 'idea' : isSelectedCorrect ? 'thumbs-up' : 'oops'
            )}
            alt=""
            draggable={false}
            className={`h-full max-h-[260px] min-h-0 object-contain ${isAnswered ? 'animate-pop' : ''}`}
            style={{ height: 'min(260px, 28dvh)' }}
          />
        </div>

        <h1 className="mb-5 text-20">{currentQuestion.promptLabel}</h1>

        {currentQuestion.verseContext && (
          <div key={currentQuestion.id} className="mb-4 rounded-card bg-white p-[18px]">
            {currentQuestion.verseRefBadge && (
              <p className="mb-2 text-15 leading-snug">{currentQuestion.verseRefBadge}</p>
            )}
            <p className="torah-text text-22 !leading-loose">
              {currentQuestion.type === 'fill-blank'
                ? renderFillBlankVerse(currentQuestion.verseContext)
                : currentQuestion.verseContext}
            </p>
          </div>
        )}

        <div role="radiogroup" aria-label={currentQuestion.promptLabel} className="flex flex-col gap-2.5">
          {currentQuestion.options.map((option) => (
            <Answer
              key={option.id}
              text={option.text}
              badge={option.subBadge}
              selected={selectedOptionId === option.id}
              correct={option.id === currentQuestion.correctOptionId}
              answered={isAnswered}
              onSelect={() => handleSelectOption(option.id)}
            />
          ))}
        </div>

        <p role="status" className="mt-4 min-h-[28px] text-20 leading-snug">
          {isAnswered && (isSelectedCorrect ? HE.quiz.correctCaption : HE.quiz.wrongCaption)}
        </p>
      </main>

      <footer className="pb-safe px-7 pt-3">
        {isAnswered ? (
          <Button onClick={handleNextQuestion}>
            {isLast ? HE.quiz.finishQuizBtn : HE.quiz.continueBtn}
          </Button>
        ) : (
          <Button disabled={selectedOptionId === null} onClick={handleCheck}>
            {HE.quiz.checkBtn}
          </Button>
        )}
      </footer>
    </div>
  );
}

/** Chosen: a blue line. After checking: the right answer is filled, a mistake gets a red line. */
function Answer({
  text,
  badge,
  selected,
  correct,
  answered,
  onSelect,
}: {
  text: string;
  badge?: string;
  selected: boolean;
  correct: boolean;
  answered: boolean;
  onSelect: () => void;
}) {
  const look = !answered
    ? `bg-white ${selected ? 'border-blue' : 'border-transparent'}`
    : correct
    ? 'border-blue bg-blue text-white'
    : selected
    ? 'border-red bg-white'
    : 'border-transparent bg-white opacity-50';

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={answered}
      onClick={onSelect}
      className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-control border-2 px-4 py-2 text-start transition-colors ${look}`}
    >
      <span
        className={hasHebrewNikud(text) ? 'torah-text text-18 !leading-loose' : 'text-20 leading-snug'}
      >
        {badge && <span className="mb-1 block font-ui text-14 font-normal">{badge}</span>}
        {text}
      </span>
      {answered && correct && <Icon name="check" />}
      {answered && selected && !correct && <Icon name="close" size={22} />}
    </button>
  );
}
