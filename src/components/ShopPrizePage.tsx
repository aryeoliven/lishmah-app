import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { ShopPrize } from '../data/shopPrizes';
import { HE } from '../i18n/he';
import { ShopPrice } from './ShopPrice';
import { Button, IconButton } from './ui';
import { useDialog } from './ui/useDialog';

interface ShopPrizePageProps {
  prize: ShopPrize;
  pearls: number;
  onClose: () => void;
  onCollectPearls: () => void;
}

/** One prize, over the whole screen. There is no way to buy yet. */
export function ShopPrizePage({ prize, pearls, onClose, onCollectPearls }: ShopPrizePageProps) {
  const copy = HE.shop.prizes[prize.id];
  const ref = useDialog<HTMLDivElement>(onClose);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-prize-name"
      tabIndex={-1}
      className="paper fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] animate-fade-in flex-col outline-none"
    >
      <header className="pt-safe-2 flex shrink-0 items-center justify-between ps-3 pe-6">
        <IconButton
          name="chevron-right"
          size={26}
          label={HE.shop.backAria}
          onClick={onClose}
        />
        <span className="text-20">
          <ShopPrice value={pearls} label={HE.shop.balanceAria(pearls)} />
        </span>
      </header>

      <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain px-7 pb-6 pt-3">
        <div className="flex h-[min(270px,34dvh)] items-center justify-center rounded-card bg-white p-[22px] shadow-soft">
          {prize.image ? (
            <img src={prize.image} alt="" className="h-full w-full object-contain" />
          ) : (
            <p className={`text-balance px-3 text-center ${copy.wink.length > 60 ? 'text-24' : 'text-30'}`}>
              {copy.wink}
            </p>
          )}
        </div>

        <p className="mt-5 text-15 leading-snug text-ink-soft">{copy.brand}</p>
        <div className="mt-1.5 flex items-start justify-between gap-3.5">
          <h1 id="shop-prize-name" className="text-30">
            {copy.name}
          </h1>
          <span className="pt-2 text-20">
            <ShopPrice value={prize.price} />
          </span>
        </div>
        {prize.image && <p className="mt-2.5 text-18 text-blue">{copy.wink}</p>}
        <p className="mb-4 mt-2.5 text-18">{copy.text}</p>
        <dl>
          {copy.details.map(([label, value]) => (
            <div key={label} className="flex gap-3.5 border-t border-track py-2.5 text-16">
              <dt className="w-14 shrink-0 text-ink-soft">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <footer className="pb-safe shrink-0 px-7 pt-3 text-center">
        <p className="mb-3.5 text-balance text-16">{HE.shop.notOpenNote}</p>
        <Button onClick={onCollectPearls}>{HE.shop.collectBtn}</Button>
      </footer>
    </div>,
    document.body
  );
}
