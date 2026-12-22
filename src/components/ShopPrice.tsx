import { HE } from '../i18n/he';

/** A gem and an amount. The text size comes from the parent. */
export function ShopPrice({ value, label }: { value: number; label?: string }) {
  return (
    <span
      role="img"
      aria-label={label ?? HE.shop.priceAria(value)}
      className="shrink-0 inline-flex items-center gap-1 font-medium leading-none text-kviyus-fg tabular-nums"
    >
      <img
        src="/illustrations/gem.png"
        alt=""
        className="w-[1.6em] h-[1.6em] object-contain gem-subtle-glow"
      />
      {value.toLocaleString('en-US')}
    </span>
  );
}
