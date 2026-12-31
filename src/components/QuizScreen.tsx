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
import type { QuizPlace } from '../utils/studyPlace';
import { Answer, Button, Icon, IconButton, ProgressBar } from './ui';
import { characterSrc } from './ui/Character';
import { VictoryScreen } from './VictoryScreen';

interface QuizScreenProps {
  parashaKey: string;
  stepNumber: StepNumber;
  verses: VerseData[];
  /** A quiz that was left in the middle: the same questions, from the same one */
  saved: QuizPlace | null;
  onPlace: (place: QuizPlace) => void;
  onRecordCompletion: (earnedPearls: number) => {
    evaluation: CompletionEvaluation;
    pearlsBefore: number;
  };
  onReturnToPath: (
    completedStep: StepNumber,
    allSevenNowCompleted: boolean
  ) => void;
  onExit: () => void;
}

export function QuizScreen({
  parashaKey,
  stepNumber,
  verses,
  saved,
  onPlace,
  onRecordCompletion,
  onReturnToPath,
  onExit,
}: QuizScreenProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(saved?.questions ?? []);
  const [loadingQuestions, setLoadingQuestions] = useState(!saved);

  useEffect(() => {
    if (saved) return;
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
  }, [parashaKey, stepNumber, verses, saved]);

  const [qIndex, setQIndex] = useState(saved?.next ?? 0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [pearlsEarned, setPearlsEarned] = useState(saved?.pearls ?? 0);
  const [correctCombo, setCorrectCombo] = useState(0);
  // The choice is made first, and checked by the button
  const [checked, setChecked] = useState(false);
  const [showVictory, setShowVictory] = useState(
    saved !== null && saved.next >= saved.questions.length
  );

  // Victory Evaluation State
  const [evaluation, setEvaluation] = useState<CompletionEvaluation | null>(
    null
  );

  const scrollAreaRef = useRef<HTMLElement>(null);
  const recordedRef = useRef(false);
  const preVictoryPearlsRef = useRef(0);

  const currentQuestion = questions[qIndex];

  // An answered question is behind: coming back opens the one after it
  useEffect(() => {
    if (questions.length === 0 || showVictory) return;
    onPlace({
      stage: 'quiz',
      questions,
      next: checked ? qIndex + 1 : qIndex,
      pearls: pearlsEarned,
    });
  }, [questions, qIndex, checked, pearlsEarned, showVictory, onPlace]);

  useEffect(() => {
    if (!showVictory) return;

    // Smoothly restore ambient background music upon Victory
    setMusicContext('ambient');

    if (!recordedRef.current) {
      recordedRef.current = true;
      const { evaluation: evalResult, pearlsBefore } = onRecordCompletion(pearlsEarned);
      preVictoryPearlsRef.current = pearlsBefore;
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
      scrollAreaRef.current?.scrollTo({ top: 0, behavior: 'instant' });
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
    <div className="paper-horizon study-screen select-none">
      <header className="pt-safe-3 flex shrink-0 items-center gap-1 px-3.5">
        {exitButton}
        <ProgressBar
          className="flex-1"
          label={HE.quiz.progressAria}
          valueText={HE.quiz.headerCounter(qIndex + 1, questions.length)}
          value={questions.map((_, idx) =>
            idx < qIndex || (idx === qIndex && isAnswered) ? 1 : 0
          )}
        />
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

      <main
        ref={scrollAreaRef}
        className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain px-7 pb-6 [&>*]:shrink-0 [mask-image:linear-gradient(black_calc(100%-24px),transparent)]"
      >
        {/* A long question fades at the bottom, to show that it goes on. */}
        {/* The tablets take only the room that the question leaves them, and never lie over it */}
        <div className="relative my-3 min-h-[96px] flex-1 basis-0">
          <img
            key={isAnswered ? (isSelectedCorrect ? 'right' : 'wrong') : 'ask'}
            src={characterSrc(
              !isAnswered ? 'idea' : isSelectedCorrect ? 'thumbs-up' : 'oops'
            )}
            alt=""
            draggable={false}
            className={`absolute inset-0 m-auto h-full max-h-[260px] w-full object-contain ${
              isAnswered ? 'animate-pop' : ''
            }`}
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
      </main>

      <footer className="pb-safe shrink-0 px-7 pt-1">
        <p role="status" className="mb-3 min-h-[28px] text-20 leading-snug">
          {isAnswered && (isSelectedCorrect ? HE.quiz.correctCaption : HE.quiz.wrongCaption)}
        </p>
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
