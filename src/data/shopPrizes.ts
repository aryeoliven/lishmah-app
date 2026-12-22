/** Prizes shown in the temporary shop. Nothing can be bought yet. Copy is in `HE.shop`. */
export type ShopPrizeId =
  | 'workshop'
  | 'graffiti'
  | 'clay'
  | 'mosaic'
  | 'baking'
  | 'koren'
  | 'bookshop'
  | 'alefcard'
  | 'asufa'
  | 'basalon'
  | 'cards'
  | 'dvartorah'
  | 'blackbox'
  | 'napkins'
  | 'wineglass'
  | 'chumash'
  | 'esh'
  | 'tape'
  | 'tote'
  | 'dedication'
  | 'mezuzah'
  | 'poster'
  | 'hook'
  | 'coasters'
  | 'planter'
  | 'chocolate'
  | 'socks'
  | 'gefilte'
  | 'kugel'
  | 'shirt';

export type ShopCategory =
  | 'workshops'
  | 'deals'
  | 'shabbat'
  | 'learning'
  | 'home'
  | 'treats';

export type ShopTint =
  | 'kviyus-shop-tint-sky'
  | 'kviyus-shop-tint-peach'
  | 'kviyus-shop-tint-honey';

export interface ShopPrize {
  id: ShopPrizeId;
  category: ShopCategory;
  /** In pearls */
  price: number;
  /** Without an image, the frame shows the prize's `wink` line on its tint */
  image?: string;
  /** Background class. A photo that fills the frame has none. */
  tint?: ShopTint;
}

/** Categories are mixed so that "all" is varied. The first shown prize gets the wide card. */
export const SHOP_PRIZES: ShopPrize[] = [
  {
    id: 'cards',
    category: 'shabbat',
    price: 280,
    image: '/illustrations/shop/cards.webp',
  },
  {
    id: 'chocolate',
    category: 'treats',
    price: 220,
    image: '/illustrations/shop/chocolate.webp',
    tint: 'kviyus-shop-tint-sky',
  },
  {
    id: 'workshop',
    category: 'workshops',
    price: 380,
    image: '/illustrations/shop/workshop.webp',
  },
  {
    id: 'chumash',
    category: 'learning',
    price: 600,
    image: '/illustrations/shop/chumash.webp',
    tint: 'kviyus-shop-tint-peach',
  },
  {
    id: 'mezuzah',
    category: 'home',
    price: 400,
    tint: 'kviyus-shop-tint-peach',
  },
  {
    id: 'koren',
    category: 'deals',
    price: 500,
    tint: 'kviyus-shop-tint-honey',
  },
  {
    id: 'dvartorah',
    category: 'shabbat',
    price: 250,
    tint: 'kviyus-shop-tint-peach',
  },
  {
    id: 'socks',
    category: 'treats',
    price: 450,
    tint: 'kviyus-shop-tint-honey',
  },
  {
    id: 'graffiti',
    category: 'workshops',
    price: 1590,
    tint: 'kviyus-shop-tint-sky',
  },
  {
    id: 'esh',
    category: 'learning',
    price: 320,
    tint: 'kviyus-shop-tint-peach',
  },
  {
    id: 'poster',
    category: 'home',
    price: 500,
    tint: 'kviyus-shop-tint-honey',
  },
  {
    id: 'bookshop',
    category: 'deals',
    price: 500,
    tint: 'kviyus-shop-tint-sky',
  },
  {
    id: 'blackbox',
    category: 'shabbat',
    price: 750,
    tint: 'kviyus-shop-tint-honey',
  },
  {
    id: 'gefilte',
    category: 'treats',
    price: 450,
    tint: 'kviyus-shop-tint-sky',
  },
  {
    id: 'clay',
    category: 'workshops',
    price: 1800,
    tint: 'kviyus-shop-tint-peach',
  },
  {
    id: 'tape',
    category: 'learning',
    price: 350,
    tint: 'kviyus-shop-tint-honey',
  },
  {
    id: 'hook',
    category: 'home',
    price: 950,
    tint: 'kviyus-shop-tint-sky',
  },
  {
    id: 'alefcard',
    category: 'deals',
    price: 500,
    tint: 'kviyus-shop-tint-peach',
  },
  {
    id: 'napkins',
    category: 'shabbat',
    price: 750,
    tint: 'kviyus-shop-tint-sky',
  },
  {
    id: 'kugel',
    category: 'treats',
    price: 490,
    tint: 'kviyus-shop-tint-peach',
  },
  {
    id: 'mosaic',
    category: 'workshops',
    price: 2750,
    tint: 'kviyus-shop-tint-honey',
  },
  {
    id: 'tote',
    category: 'learning',
    price: 350,
    tint: 'kviyus-shop-tint-sky',
  },
  {
    id: 'coasters',
    category: 'home',
    price: 1200,
    tint: 'kviyus-shop-tint-peach',
  },
  {
    id: 'asufa',
    category: 'deals',
    price: 1000,
    tint: 'kviyus-shop-tint-honey',
  },
  {
    id: 'wineglass',
    category: 'shabbat',
    price: 950,
    tint: 'kviyus-shop-tint-peach',
  },
  {
    id: 'shirt',
    category: 'treats',
    price: 990,
    tint: 'kviyus-shop-tint-honey',
  },
  {
    id: 'baking',
    category: 'workshops',
    price: 3390,
    tint: 'kviyus-shop-tint-sky',
  },
  {
    id: 'dedication',
    category: 'learning',
    price: 500,
    tint: 'kviyus-shop-tint-peach',
  },
  {
    id: 'planter',
    category: 'home',
    price: 1450,
    tint: 'kviyus-shop-tint-honey',
  },
  {
    id: 'basalon',
    category: 'deals',
    price: 1000,
    tint: 'kviyus-shop-tint-sky',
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
