import { useEffect, useRef, useState } from 'react';
import { HE } from '../i18n/he';
import type { CompletionEvaluation, StepNumber } from '../types';
import {
  playClick,
  playPearlCollect,
  playPearlPop,
} from '../utils/sound';
import { FlyingPearls, type ViewportPoint } from './FlyingPearls';
import { PearlCounter } from './PearlCounter';
import { Button, Icon, Kicker, Modal } from './ui';

interface VictoryScreenProps {
  stepNumber: StepNumber;
  evaluation: CompletionEvaluation;
  initialTopPearls: number;
  onReturnToPath: (
    completedStep: StepNumber,
    allSevenNowCompleted: boolean
  ) => void;
}

/** The aliyah is done: a modal over the mountain, and the pearls fly to the balance */
export function VictoryScreen({
  stepNumber,
  evaluation,
  initialTopPearls,
  onReturnToPath,
}: VictoryScreenProps) {
  const isReviewOnly = evaluation.outcome === 'replay-review';
  const totalAwarded = evaluation.totalPearlsAwarded;

  const [isCollecting, setIsCollecting] = useState(false);
  const [flyOrigins, setFlyOrigins] = useState<ViewportPoint[]>([]);
  const [impactedCount, setImpactedCount] = useState(0);
  const [counterBumpNonce, setCounterBumpNonce] = useState(0);

  const pearlCounterRef = useRef<HTMLDivElement>(null);
  const rewardRef = useRef<HTMLParagraphElement>(null);

  // Subtle celebratory pearl chime accents as the centerpiece drops in
  useEffect(() => {
    if (isReviewOnly) return;
    const t1 = window.setTimeout(() => playPearlPop(0), 220);
    const t2 = window.setTimeout(() => playPearlPop(1), 390);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isReviewOnly]);

  const handleReturnClick = () => {
    if (isCollecting) return;

    if (isReviewOnly || totalAwarded <= 0) {
      playClick();
      onReturnToPath(stepNumber, evaluation.allSevenNowCompleted);
      return;
    }

    playClick();

    const box = rewardRef.current?.getBoundingClientRect();
    const from = box
      ? { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const points = Array.from({ length: totalAwarded }, (_, i) => ({
      x: from.x + ((i % 3) - 1) * 24,
      y: from.y,
    }));

    setFlyOrigins(points);
    setIsCollecting(true);
  };

  const aliyahName = HE.steps.aliyot[stepNumber].label;
  const title = HE.victory.aliyahCompletedTitle(aliyahName);

  return (
    <div className="paper relative min-h-[100dvh] flex-1 overflow-hidden">
      <img
        src="/illustrations/mountain/poster.webp"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-bottom"
      />
      <Modal
        onClose={handleReturnClick}
        closeOutside={false}
        label={title}
        closeLabel={HE.victory.returnToPathBtn}
        character={isReviewOnly || totalAwarded <= 0 ? 'thumbs-up' : totalAwarded === 1 ? 'gem' : 'juggler'}
        characterWidth={190}
      >
        <Kicker as="p">{title}</Kicker>
        <h1 className="mt-4 text-30">{HE.victory.cheerTitle}</h1>
        <p ref={rewardRef} className="mt-3 text-balance text-20">
          {isReviewOnly || totalAwarded <= 0
            ? HE.victory.reviewTitle
            : HE.victory.collectedPearlsLine(totalAwarded)}
        </p>
        {evaluation.earnedFlameToday && (
          <p className="mt-2 flex items-center justify-center gap-1.5 text-16">
            <Icon name="flame" size={20} />
            {HE.victory.firstOfDayTitle} {HE.victory.streakEarnedPill}
          </p>
        )}
        <Button className="mt-6" disabled={isCollecting} onClick={handleReturnClick}>
          {isCollecting ? HE.victory.collectingBtn : HE.victory.returnToPathBtn}
        </Button>
      </Modal>

      {!isReviewOnly && totalAwarded > 0 && (
        <>
          <PearlCounter
            value={initialTopPearls + impactedCount}
            impactNonce={counterBumpNonce}
            counterRef={pearlCounterRef}
          />
          <FlyingPearls
            active={isCollecting}
            count={totalAwarded}
            sourcePoints={flyOrigins}
            targetRef={pearlCounterRef}
            staggerMs={85}
            onPearlImpact={(idx) => {
              setImpactedCount((c) => c + 1);
              setCounterBumpNonce((n) => n + 1);
              playPearlCollect(idx);
            }}
            onComplete={() => onReturnToPath(stepNumber, evaluation.allSevenNowCompleted)}
          />
        </>
      )}
    </div>
  );
}
