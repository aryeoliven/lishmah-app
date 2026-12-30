import { getTodayIsraelDate } from '../utils/streak';
import boxes from './opening/boxes.json';
import clouds from './opening/clouds.webp?url';
import crowd1 from './opening/crowd-1.webp?url';
import crowd2 from './opening/crowd-2.webp?url';
import crowd3 from './opening/crowd-3.webp?url';
import crowd4 from './opening/crowd-4.webp?url';
import land from './opening/land.webp?url';
import shadows from './opening/shadows.webp?url';
import tablets from './opening/tablets.webp?url';

/**
 * The opening of the path screen, while the 3D scene loads: the people gather, and the tablets
 * come down and wait above the summit. They land when the scene is ready, so the wait has no fixed
 * length. The layers are cut from the scene itself (`scripts/mountain/opening.mjs`), and only
 * `transform` and `opacity` move, so the phone keeps them smooth while it prepares the 3D.
 */

/** `full` is the first entry of the day. `short` only holds the tablets in the air until 3D is ready. */
export type Opening = 'full' | 'short';

type LayerName = keyof typeof boxes;

const place = (name: LayerName) => {
  const { left, top, width, height } = boxes[name];
  return { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` };
};

/** From back to front. `land`, the first picture, fills the whole frame. */
export const OPENING_LAYERS = [
  { name: 'land', src: land, box: { left: '0%', top: '0%', width: '100%', height: '100%' } },
  { name: 'shadows', src: shadows, box: place('shadows') },
  { name: 'crowd', src: crowd1, box: place('crowd-1') },
  { name: 'crowd', src: crowd2, box: place('crowd-2') },
  { name: 'crowd', src: crowd3, box: place('crowd-3') },
  { name: 'crowd', src: crowd4, box: place('crowd-4') },
  { name: 'clouds', src: clouds, box: place('clouds') },
  { name: 'tablets', src: tablets, box: place('tablets') },
];

const preloaded: HTMLImageElement[] = [];

export function preloadOpening(): void {
  if (preloaded.length > 0) return;
  for (const { src } of OPENING_LAYERS) {
    const image = new Image();
    image.fetchPriority = 'high';
    image.src = src;
    preloaded.push(image);
  }
}

const SEEN_KEY = 'lishmah:opening-seen';

/** Which opening to show now, or null to go straight to the 3D scene. */
export function chooseOpening(isSceneReady: boolean, isCelebrating: boolean): Opening | null {
  const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isStill && !isCelebrating && !wasSeenToday()) return 'full';
  return isSceneReady ? null : 'short';
}

function wasSeenToday(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === getTodayIsraelDate();
  } catch {
    return true;
  }
}

export function rememberOpening(): void {
  try {
    localStorage.setItem(SEEN_KEY, getTodayIsraelDate());
  } catch {
    // Without storage the short opening is shown
  }
}

/** Where the tablets wait, in their own height above the summit. */
const HOVER = 'translateY(-125%)';
/** Steps of a person who walks in. */
const STEPS = 14;

export interface OpeningPlayer {
  /** Everyone is in place at once. */
  skip: () => void;
  /** After the people gathered, the tablets land and the picture gives way to the scene. */
  land: () => Promise<void>;
  stop: () => void;
}

export function playOpening(frame: HTMLElement, opening: Opening): OpeningPlayer {
  const layers = (name: string) => [...frame.querySelectorAll<HTMLElement>(`[data-layer="${name}"]`)];
  const [stone] = layers('tablets');
  const [light] = layers('light');
  const playing: Animation[] = [];
  const entrance: Animation[] = [];
  const animate = (
    element: HTMLElement,
    frames: Keyframe[],
    options: KeyframeAnimationOptions
  ): Animation => {
    const animation = element.animate(frames, { fill: 'both', easing: 'ease-out', ...options });
    playing.push(animation);
    return animation;
  };

  if (opening === 'full') {
    entrance.push(
      animate(frame, [{ transform: 'scale(1.2)' }, { transform: 'none' }], { duration: 2600 }),
      animate(layers('shadows')[0], [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 1800 }),
      animate(
        layers('clouds')[0],
        [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none' }],
        { duration: 1800, delay: 150 }
      ),
      animate(
        stone,
        [
          { opacity: 0, transform: 'translateY(-480%)' },
          { opacity: 1, offset: 0.2 },
          { opacity: 1, transform: HOVER },
        ],
        { duration: 1800, delay: 800 }
      ),
      animate(light, [{ opacity: 0 }, { opacity: 0.8 }], { duration: 1800, delay: 800 })
    );
    layers('crowd').forEach((group, i) => {
      const walk = Array.from({ length: STEPS + 1 }, (_, step) => {
        const left = Math.pow(1 - step / STEPS, 2.4);
        const lift = step % 2 === 1 ? -0.4 : 0;
        return {
          opacity: Math.min(1, (step / STEPS) * 2.5),
          transform: `translateY(${lift}%) scale(${1 + left * (0.55 + i * 0.06)})`,
        };
      });
      entrance.push(animate(group, walk, { duration: 1800, delay: i * 150, easing: 'linear' }));
    });
  }

  const entered = Promise.all(entrance.map((animation) => animation.finished));
  let hover: Animation | null = null;
  const float = () => {
    hover = animate(stone, [{ transform: HOVER }, { transform: 'translateY(-138%)' }], {
      duration: 1800,
      easing: 'cubic-bezier(0.42, 0, 0.58, 1)',
      direction: 'alternate',
      iterations: Infinity,
    });
  };
  // A stopped opening rejects, and has nothing left to do
  if (opening === 'full') entered.then(float, () => undefined);
  else float();

  return {
    skip: () => entrance.forEach((animation) => animation.finish()),
    land: async () => {
      await entered;
      const from = getComputedStyle(stone).transform;
      hover?.cancel();
      animate(light, [{ opacity: 0 }], { duration: 300 });
      await animate(stone, [{ transform: from }, { transform: 'none' }], {
        duration: 300,
        easing: 'ease-in',
      }).finished;
      await animate(frame, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }).finished;
    },
    stop: () => playing.forEach((animation) => animation.cancel()),
  };
}
