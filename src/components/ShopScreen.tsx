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
import { CardButton, Character, Chip } from './ui';

interface ShopScreenProps {
  pearls: number;
  onReturnToPath: () => void;
  /** Without an account: asking for the email leads to opening one */
  onSignUp?: () => void;
}

function PrizeRow({ prize, onOpen }: { prize: ShopPrize; onOpen: () => void }) {
  const copy = HE.shop.prizes[prize.id];
  return (
    <CardButton onClick={onOpen}>
      {prize.image && (
        <img
          src={prize.image}
          alt=""
          decoding="async"
          className="h-[72px] w-[72px] shrink-0 object-contain p-1"
        />
      )}
      <span className={`min-w-0 flex-1 ${prize.image ? '' : 'ps-2'}`}>
        <span className="block text-18 leading-snug">{copy.name}</span>
        <span className="mt-1.5 block text-14 text-ink-soft">{copy.wink}</span>
      </span>
      <span className="pe-1 text-18">
        <ShopPrice value={prize.price} />
      </span>
    </CardButton>
  );
}

export function ShopScreen({ pearls, onReturnToPath, onSignUp }: ShopScreenProps) {
  const [category, setCategory] = useState<ShopCategory | 'all'>('all');
  const [openPrize, setOpenPrize] = useState<ShopPrize | null>(null);

  useEffect(() => {
    void logShopView('shop');
  }, []);

  const shown = SHOP_PRIZES.filter(
    (prize) => category === 'all' || prize.category === category
  );

  return (
    <main className="min-w-0 flex-1 px-6 pt-2">
      <Character name="shop" width={160} className="mx-auto" />
      <h1 className="mt-2 text-balance text-center text-30">{HE.shop.title}</h1>
      <p className="mb-4 mt-2.5 text-balance text-center text-20">{HE.shop.subtitle}</p>

      <div
        role="group"
        aria-label={HE.shop.filterAria}
        className="no-scrollbar -mx-6 mb-4 flex gap-2 overflow-x-auto px-6"
      >
        {(['all', ...SHOP_CATEGORIES] as const).map((id) => (
          <Chip
            key={id}
            selected={category === id}
            onClick={() => {
              if (category === id) return;
              playClick();
              setCategory(id);
              if (id !== 'all') void logShopView(`filter:${id}`);
            }}
          >
            {HE.shop.categories[id]}
          </Chip>
        ))}
      </div>

      <div className="flex flex-col gap-2.5">
        {shown.map((prize) => (
          <PrizeRow
            key={prize.id}
            prize={prize}
            onOpen={() => {
              playClick();
              setOpenPrize(prize);
              void logShopView(`prize:${prize.id}`);
            }}
          />
        ))}
      </div>

      <ShopNotify onSignUp={onSignUp} />

      {openPrize && (
        <ShopPrizePage
          prize={openPrize}
          pearls={pearls}
          onClose={() => {
            playClick();
            setOpenPrize(null);
          }}
          onCollectPearls={() => {
            playClick();
            onReturnToPath();
          }}
        />
      )}
    </main>
  );
}
