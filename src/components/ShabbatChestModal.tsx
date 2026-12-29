import { useEffect, useRef, useState } from 'react';
import { HE } from '../i18n/he';
import {
  playChestBuildup,
  playClick,
  playPearlCollect,
  playPearlPop,
  playShabbatFanfare,
} from '../utils/sound';
import { PARASHA_CHEST_BONUS_PEARLS } from '../utils/storage';
import { FlyingPearls, type ViewportPoint } from './FlyingPearls';
import { PearlCounter } from './PearlCounter';
import { Button, Icon, Kicker, Modal } from './ui';

interface ShabbatChestModalProps {
  initialPearls: number;
  bonusPearls?: number;
  chestKind?: 'parasha' | 'chavura';
  onCommitClaim: () => void;
  onFinishClose: () => void;
}

type ChestRevealStage = 'buildup' | 'open';

export function ShabbatChestModal({
  initialPearls,
  bonusPearls = PARASHA_CHEST_BONUS_PEARLS,
  chestKind = 'parasha',
  onCommitClaim,
  onFinishClose,
}: ShabbatChestModalProps) {
  const chestStrings =
    chestKind === 'chavura' ? HE.chavuraChest : HE.parashaChest;
  const [stage, setStage] = useState<ChestRevealStage>('buildup');
  const [isCollecting, setIsCollecting] = useState(false);
  const [flyOrigins, setFlyOrigins] = useState<ViewportPoint[]>([]);
  const [impactedCount, setImpactedCount] = useState(0);
  const [counterBumpNonce, setCounterBumpNonce] = useState(0);

  const pearlCounterRef = useRef<HTMLDivElement>(null);
  const rewardRef = useRef<HTMLParagraphElement>(null);
  const committedRef = useRef(false);

  useEffect(() => {
    playChestBuildup();

    const timers: number[] = [];

    const openTimer = window.setTimeout(() => {
      setStage('open');
      playShabbatFanfare();

      for (let i = 0; i < 5; i++) {
        const tPop = window.setTimeout(() => {
          playPearlPop(Math.min(4, i));
        }, 180 + i * 110);
        timers.push(tPop);
      }
    }, 450);

    timers.push(openTimer);

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, []);

  const handleCollectParashaTreasure = () => {
    if (isCollecting || stage !== 'open') return;
    playClick();

    if (!committedRef.current) {
      committedRef.current = true;
      onCommitClaim();
    }

    const box = rewardRef.current?.getBoundingClientRect();
    const from = box
      ? { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const origins = Array.from({ length: bonusPearls }, (_, i) => ({
      x: from.x + ((i % 5) - 2) * 18,
      y: from.y + (i % 2 === 0 ? -8 : 8),
    }));

    setFlyOrigins(origins);
    setIsCollecting(true);
  };

  return (
    <>
      <Modal label={chestStrings.title} character="chest" characterWidth={300}>
        {stage === 'buildup' ? (
          <p role="status" className="py-14 text-20">
            {chestStrings.buildupLabel}
          </p>
        ) : (
          <>
            <Kicker as="p">{chestStrings.title}</Kicker>
            <h2 className="mt-4 text-balance text-24">{chestStrings.subtitle}</h2>
            <p
              ref={rewardRef}
              className="mt-3.5 flex items-center justify-center gap-2 text-22 leading-none"
            >
              <Icon name="gem" size={26} />
              {chestStrings.bonusTally(bonusPearls)}
            </p>
            <Button className="mt-6" disabled={isCollecting} onClick={handleCollectParashaTreasure}>
              {isCollecting ? chestStrings.collectingBtn : chestStrings.collectBtn}
            </Button>
          </>
        )}
      </Modal>
      <PearlCounter
        value={initialPearls + impactedCount}
        impactNonce={counterBumpNonce}
        counterRef={pearlCounterRef}
      />
      <FlyingPearls
        active={isCollecting}
        count={bonusPearls}
        sourcePoints={flyOrigins}
        targetRef={pearlCounterRef}
        staggerMs={68}
        onPearlImpact={(idx) => {
          setImpactedCount((c) => c + 1);
          setCounterBumpNonce((n) => n + 1);
          playPearlCollect(idx);
        }}
        onComplete={onFinishClose}
      />
    </>
  );
}
