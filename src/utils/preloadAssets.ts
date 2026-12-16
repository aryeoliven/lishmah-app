/**
 * Preloads and eagerly decodes all static `/illustrations/*` assets on app boot
 * so modals, companion clouds, orbs, and screen transitions render instantaneously
 * with zero decode delay.
 */

export const STATIC_ILLUSTRATION_PATHS: readonly string[] = [
  '/illustrations/mountain-path.webp',
  '/illustrations/orb-today.png',
  '/illustrations/orb-done.png',
  '/illustrations/orb-locked.png',
  '/illustrations/ark.png',
  '/illustrations/cloud-ark.png',
  '/illustrations/cloud.png',
  '/illustrations/cloud-flame.png',
  '/illustrations/cloud-gems.png',
  '/illustrations/cloud-sad.png',
  '/illustrations/cloud-success.png',
  '/illustrations/glory-cloud-1.png',
  '/illustrations/glory-cloud-2.png',
  '/illustrations/glory-cloud-3.png',
  '/illustrations/gem.png',
  '/illustrations/flame.svg',
];

const preloadedImages: HTMLImageElement[] = [];
let hasStartedPreload = false;

export function preloadStaticIllustrations(): void {
  if (hasStartedPreload || typeof window === 'undefined' || typeof Image === 'undefined') {
    return;
  }
  hasStartedPreload = true;

  for (const src of STATIC_ILLUSTRATION_PATHS) {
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
