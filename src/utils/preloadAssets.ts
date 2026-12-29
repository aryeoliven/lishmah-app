import { CHARACTERS, characterSrc, type CharacterName } from '../components/ui/Character';

/** Loads the illustrations in the background, so a modal never opens with an empty top edge. */
const PATHS = [
  '/illustrations/mountain/poster.webp',
  '/illustrations/paper-horizon.webp',
  ...(Object.keys(CHARACTERS) as CharacterName[]).map(characterSrc),
];

const preloadedImages: HTMLImageElement[] = [];
let hasStartedPreload = false;

export function preloadStaticIllustrations(): void {
  if (hasStartedPreload || typeof window === 'undefined' || typeof Image === 'undefined') {
    return;
  }
  hasStartedPreload = true;

  for (const src of PATHS) {
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      if (typeof img.decode === 'function') {
        void img.decode().catch(() => {});
      }
      preloadedImages.push(img);
    } catch {
      // Ignore asset preload errors on constrained environments
    }
  }
}
