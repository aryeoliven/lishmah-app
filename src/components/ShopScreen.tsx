import { useEffect, useState } from 'react';
import {
  SHOP_CATEGORIES,
  SHOP_PRIZES,
  type ShopCategory,
  type ShopPrize,
} from '../data/shopPrizes';
import { HE } from '../i18n/he';
import { logShopView } from '../services/shopService';
import { playClick } from '../utils/sound';
import { ShopNotify } from './ShopNotify';
import { ShopPrice } from './ShopPrice';
import { ShopPrizePage } from './ShopPrizePage';

interface ShopScreenProps {
  pearls: number;
  onReturnToPath: () => void;
}

/** Blurred behind the "not open yet" card, with the background of each tile */
const COMING_SOON = [
  { image: '/illustrations/shop/soon-kiddush.webp', tint: 'kviyus-shop-card' },
  {
    image: '/illustrations/shop/soon-pottery.webp',
    tint: 'kviyus-shop-tint-peach',
  },
  {
    image: '/illustrations/shop/soon-havdalah.webp',
    tint: 'kviyus-shop-tint-sky',
  },
  { image: '/illustrations/shop/soon-puzzle.webp', tint: 'kviyus-shop-card' },
];

function PrizeCard({
  prize,
  wide,
  onOpen,
}: {
  prize: ShopPrize;
  wide: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`min-w-0 rounded-2xl overflow-hidden flex flex-col pb-[15px] text-start kviyus-shop-card transition-transform duration-100 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg ${
        wide ? 'col-span-2' : ''
      }`}
    >
      <span
        className={`block w-full ${wide ? 'h-[196px]' : 'h-[158px]'} ${
          prize.tint ?? ''
        }`}
      >
        <img
          src={prize.image}
          alt=""
          decoding="async"
          className={`w-full h-full ${
            prize.tint ? 'object-contain p-3.5' : 'object-cover'
          }`}
        />
      </span>
      <span
        className={`w-full flex-1 flex px-3.5 pt-3 text-[1.0625rem] ${
          wide
            ? 'items-center justify-between gap-3'
            : 'flex-col justify-between gap-2'
        }`}
      >
        <span className="font-medium leading-tight text-kviyus-fg">
          {HE.shop.prizes[prize.id].name}
        </span>
        <ShopPrice value={prize.price} />
      </span>
    </button>
  );
}

export function ShopScreen({ pearls, onReturnToPath }: ShopScreenProps) {
  const [category, setCategory] = useState<ShopCategory | 'all'>('all');
  const [openPrize, setOpenPrize] = useState<ShopPrize | null>(null);

  useEffect(() => {
    void logShopView('shop');
  }, []);

  const shown = SHOP_PRIZES.filter(
    (prize) => category === 'all' || prize.category === category
  );

  const handleCollect = () => {
    playClick();
    onReturnToPath();
  };

  return (
    <main className="relative flex-1 -mt-[64px] pt-[64px] pb-[118px] px-[18px] overflow-x-clip kviyus-shop-canvas">
      <img
        src="/illustrations/shop/hero.webp"
        alt=""
        width={1170}
        height={960}
        decoding="async"
        className="block -mx-[18px] w-[calc(100%+36px)] max-w-none h-auto select-none pointer-events-none kviyus-shop-hero"
      />

      <div className="flex flex-col items-center text-center text-kviyus-fg">
        <span className="inline-flex items-center min-h-[32px] px-4 rounded-full bg-kviyus-today text-[0.9375rem] font-medium">
          {HE.shop.updatePill}
        </span>
        <h1 className="mt-3 text-[1.6875rem] font-medium leading-tight text-balance">
          {HE.shop.title}
        </h1>
        <p className="mt-2 mx-1.5 text-[1rem] leading-normal text-balance">
          {HE.shop.subtitle}
        </p>
      </div>

      <div
        role="group"
        aria-label={HE.shop.filterAria}
        className="-mx-[18px] mt-[22px] px-[18px] pt-1 pb-2.5 flex gap-2 overflow-x-auto no-scrollbar"
      >
        {(['all', ...SHOP_CATEGORIES] as const).map((id) => {
          const isOn = category === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isOn}
              onClick={() => {
                if (isOn) return;
                playClick();
                setCategory(id);
                if (id !== 'all') void logShopView(`filter:${id}`);
              }}
              className={`shrink-0 min-h-[44px] px-[18px] rounded-full text-[1rem] whitespace-nowrap kviyus-shop-chip focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg focus-visible:ring-offset-2 ${
                isOn
                  ? 'bg-kviyus-fg text-kviyus-surface font-medium'
                  : 'bg-kviyus-surface text-kviyus-fg'
              }`}
            >
              {HE.shop.categories[id]}
            </button>
          );
        })}
      </div>

      {shown.length > 0 ? (
        <div className="mt-2 grid grid-cols-2 gap-3">
          {shown.map((prize, idx) => (
            <PrizeCard
              key={prize.id}
              prize={prize}
              wide={idx === 0}
              onOpen={() => {
                playClick();
                setOpenPrize(prize);
                void logShopView(`prize:${prize.id}`);
              }}
            />
          ))}
        </div>
      ) : (
        <div className="mt-2 rounded-2xl kviyus-shop-card px-[22px] py-[26px] text-center text-kviyus-fg">
          <h2 className="text-[1.25rem] font-medium leading-tight">
            {HE.shop.emptyTitle}
          </h2>
          <p className="mt-2 text-[1rem] leading-normal text-balance">
            {HE.shop.emptyBody}
          </p>
        </div>
      )}

      <section className="relative mt-3 h-[520px]">
        <div
          aria-hidden="true"
          className="absolute inset-0 grid grid-cols-2 gap-3 content-start blur-[7px] pointer-events-none"
        >
          {COMING_SOON.map((item) => (
            <div
              key={item.image}
              className={`h-[206px] rounded-2xl grid place-items-center ${item.tint}`}
            >
              <img
                src={item.image}
                alt=""
                loading="lazy"
                decoding="async"
                className="w-[150px] h-[150px] object-contain"
              />
            </div>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="absolute -inset-x-[18px] -top-3.5 -bottom-[118px] kviyus-shop-soon-fade pointer-events-none"
        />
        <div className="absolute inset-x-2 top-[172px] rounded-2xl kviyus-shop-card px-[22px] pb-[22px] flex flex-col items-center text-center text-kviyus-fg">
          <img
            src="/illustrations/cloud.png"
            alt=""
            loading="lazy"
            decoding="async"
            className="w-[150px] h-auto -mt-[72px] -mb-6 animate-parasha-chest-float motion-reduce:animate-none"
          />
          <h2 className="text-[1.5rem] font-medium leading-tight">
            {HE.shop.soonTitle}
          </h2>
          <p className="mt-2 mb-[18px] text-[1rem] leading-normal text-balance">
            {HE.shop.soonBody}
          </p>
          <button
            type="button"
            onClick={handleCollect}
            className="glow-button w-full"
          >
            {HE.shop.collectBtn}
          </button>
          <ShopNotify />
        </div>
      </section>

      <div
        aria-hidden="true"
        className="fixed bottom-0 inset-x-0 mx-auto max-w-[430px] h-28 z-30 kviyus-shop-nav-fade pointer-events-none"
      />

      {openPrize && (
        <ShopPrizePage
          prize={openPrize}
          pearls={pearls}
          onClose={() => {
            playClick();
            setOpenPrize(null);
          }}
          onCollectPearls={handleCollect}
        />
      )}
    </main>
  );
}
