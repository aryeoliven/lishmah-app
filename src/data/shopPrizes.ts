/** Prizes shown in the temporary shop. Nothing can be bought yet. Copy is in `HE.shop`. */
export type ShopPrizeId = 'cards' | 'chocolate' | 'workshop' | 'chumash' | 'lamp';

export type ShopCategory =
  | 'workshops'
  | 'deals'
  | 'shabbat'
  | 'learning'
  | 'home'
  | 'treats';

export interface ShopPrize {
  id: ShopPrizeId;
  category: ShopCategory;
  /** In pearls */
  price: number;
  image: string;
  /** Background class behind a cut-out product. Without it, the image is a photo that fills the frame. */
  tint?:
    | 'kviyus-shop-tint-sky'
    | 'kviyus-shop-tint-peach'
    | 'kviyus-shop-tint-honey';
}

/** The first prize in the list gets the wide card */
export const SHOP_PRIZES: ShopPrize[] = [
  {
    id: 'cards',
    category: 'shabbat',
    price: 900,
    image: '/illustrations/shop/cards.webp',
  },
  {
    id: 'chocolate',
    category: 'treats',
    price: 700,
    image: '/illustrations/shop/chocolate.webp',
    tint: 'kviyus-shop-tint-sky',
  },
  {
    id: 'workshop',
    category: 'workshops',
    price: 1200,
    image: '/illustrations/shop/workshop.webp',
  },
  {
    id: 'chumash',
    category: 'learning',
    price: 1900,
    image: '/illustrations/shop/chumash.webp',
    tint: 'kviyus-shop-tint-peach',
  },
  {
    id: 'lamp',
    category: 'home',
    price: 1500,
    image: '/illustrations/shop/lamp.webp',
    tint: 'kviyus-shop-tint-honey',
  },
];

export const SHOP_CATEGORIES: ShopCategory[] = [
  'workshops',
  'deals',
  'shabbat',
  'learning',
  'home',
  'treats',
];
