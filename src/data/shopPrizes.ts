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

export interface ShopPrize {
  id: ShopPrizeId;
  category: ShopCategory;
  /** In pearls */
  price: number;
  /** Without one, the prize's page shows its `wink` line in the frame */
  image?: string;
}

/** Categories are mixed so that "all" is varied. */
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
  },
  {
    id: 'mezuzah',
    category: 'home',
    price: 400,
  },
  {
    id: 'koren',
    category: 'deals',
    price: 500,
  },
  {
    id: 'dvartorah',
    category: 'shabbat',
    price: 250,
  },
  {
    id: 'socks',
    category: 'treats',
    price: 450,
  },
  {
    id: 'graffiti',
    category: 'workshops',
    price: 1590,
  },
  {
    id: 'esh',
    category: 'learning',
    price: 320,
  },
  {
    id: 'poster',
    category: 'home',
    price: 500,
  },
  {
    id: 'bookshop',
    category: 'deals',
    price: 500,
  },
  {
    id: 'blackbox',
    category: 'shabbat',
    price: 750,
  },
  {
    id: 'gefilte',
    category: 'treats',
    price: 450,
  },
  {
    id: 'clay',
    category: 'workshops',
    price: 1800,
  },
  {
    id: 'tape',
    category: 'learning',
    price: 350,
  },
  {
    id: 'hook',
    category: 'home',
    price: 950,
  },
  {
    id: 'alefcard',
    category: 'deals',
    price: 500,
  },
  {
    id: 'napkins',
    category: 'shabbat',
    price: 750,
  },
  {
    id: 'kugel',
    category: 'treats',
    price: 490,
  },
  {
    id: 'mosaic',
    category: 'workshops',
    price: 2750,
  },
  {
    id: 'tote',
    category: 'learning',
    price: 350,
  },
  {
    id: 'coasters',
    category: 'home',
    price: 1200,
  },
  {
    id: 'asufa',
    category: 'deals',
    price: 1000,
  },
  {
    id: 'wineglass',
    category: 'shabbat',
    price: 950,
  },
  {
    id: 'shirt',
    category: 'treats',
    price: 990,
  },
  {
    id: 'baking',
    category: 'workshops',
    price: 3390,
  },
  {
    id: 'dedication',
    category: 'learning',
    price: 500,
  },
  {
    id: 'planter',
    category: 'home',
    price: 1450,
  },
  {
    id: 'basalon',
    category: 'deals',
    price: 1000,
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
