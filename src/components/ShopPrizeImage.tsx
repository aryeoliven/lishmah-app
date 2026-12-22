import type { ShopPrize } from '../data/shopPrizes';
import { HE } from '../i18n/he';

/** Fills its frame with the prize's picture, or with its wink line when there is none. */
export function ShopPrizeImage({
  prize,
  large = false,
}: {
  prize: ShopPrize;
  large?: boolean;
}) {
  if (!prize.image) {
    const { wink } = HE.shop.prizes[prize.id];
    const tileText =
      wink.length > 60
        ? 'p-2.5 text-[0.9375rem] leading-tight'
        : 'p-3.5 text-[1.0625rem] leading-snug';
    return (
      <span
        className={`w-full h-full grid place-items-center text-center text-balance font-medium text-kviyus-fg ${
          large ? 'p-8 text-[1.5rem] leading-snug' : tileText
        }`}
      >
        {wink}
      </span>
    );
  }
  const padding = large ? 'p-6' : 'p-3.5';
  return (
    <img
      src={prize.image}
      alt=""
      decoding="async"
      className={`w-full h-full ${
        prize.tint ? `object-contain ${padding}` : 'object-cover'
      }`}
    />
  );
}
