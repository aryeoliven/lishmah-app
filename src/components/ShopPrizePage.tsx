import { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import type { ShopPrize } from '../data/shopPrizes';
import { HE } from '../i18n/he';
import { ShopPrizeImage } from './ShopPrizeImage';
import { ShopPrice } from './ShopPrice';

interface ShopPrizePageProps {
  prize: ShopPrize;
  pearls: number;
  onClose: () => void;
  onCollectPearls: () => void;
}

/** One prize, over the whole screen. There is no way to buy yet. */
export function ShopPrizePage({
  prize,
  pearls,
  onClose,
  onCollectPearls,
}: ShopPrizePageProps) {
  const copy = HE.shop.prizes[prize.id];
  const backRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    backRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-prize-name"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed inset-y-0 inset-x-0 z-50 mx-auto w-full max-w-[430px] flex flex-col kviyus-shop-canvas text-start"
    >
      <div className="flex-1 overflow-y-auto overscroll-contain no-scrollbar px-[18px] pt-3 pb-6">
        <div className="h-[52px] flex items-center justify-between">
          <button
            ref={backRef}
            type="button"
            aria-label={HE.shop.backAria}
            onClick={onClose}
            className="w-11 h-11 rounded-full grid place-items-center text-kviyus-muted kviyus-shop-back focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg"
          >
            <ArrowRight className="w-[21px] h-[21px]" strokeWidth={1.7} />
          </button>
          <span className="text-[1rem]">
            <ShopPrice value={pearls} label={HE.shop.balanceAria(pearls)} />
          </span>
        </div>

        <div
          className={`mt-2 h-[min(300px,36dvh)] rounded-2xl overflow-hidden kviyus-shop-card ${
            prize.tint ?? ''
          }`}
        >
          <ShopPrizeImage prize={prize} large />
        </div>

        <p className="mt-[18px] text-[0.875rem] leading-normal text-kviyus-muted">
          {copy.brand}
        </p>
        <div className="flex items-center justify-between gap-3">
          <h2
            id="shop-prize-name"
            className="text-[1.5rem] font-medium leading-tight text-kviyus-fg"
          >
            {copy.name}
          </h2>
          <span className="shrink-0 text-[1.25rem]">
            <ShopPrice value={prize.price} />
          </span>
        </div>
        {prize.image && (
          <p className="mt-2 text-[1rem] font-medium leading-normal text-kviyus-fg text-pretty">
            {copy.wink}
          </p>
        )}
        <p className="mt-2 text-[1rem] leading-normal text-kviyus-fg text-pretty">
          {copy.text}
        </p>

        <dl className="mt-4 rounded-2xl kviyus-shop-card px-[18px] py-2">
          {copy.details.map(([label, value]) => (
            <div key={label} className="flex items-center gap-3 min-h-[42px]">
              <dt className="w-16 shrink-0 text-[0.875rem] text-kviyus-muted">
                {label}
              </dt>
              <dd className="text-[1rem] leading-snug text-kviyus-fg">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div
        style={{
          paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
        }}
        className="shrink-0 px-[18px] pt-3 text-center"
      >
        <p className="mb-3 text-[1rem] leading-normal text-kviyus-fg text-balance">
          {HE.shop.notOpenNote}
        </p>
        <button
          type="button"
          onClick={onCollectPearls}
          className="glow-button w-full"
        >
          {HE.shop.collectBtn}
        </button>
      </div>
    </div>
  );
}
