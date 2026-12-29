import { HE } from '../i18n/he';
import { Icon } from './ui';

/** An amount and a gem. The text size comes from the parent. */
export function ShopPrice({ value, label }: { value: number; label?: string }) {
  return (
    <span
      role="img"
      aria-label={label ?? HE.shop.priceAria(value)}
      className="inline-flex shrink-0 items-center gap-1.5 leading-none"
    >
      <Icon name="gem" size={22} />
      {value.toLocaleString('en-US')}
    </span>
  );
}
