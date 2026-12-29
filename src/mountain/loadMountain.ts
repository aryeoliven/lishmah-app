import type { MountainScene } from './MountainScene';

let loading: Promise<MountainScene> | null = null;

/** Loads the 3D scene once, in its own chunk. A failed load is tried again on the next call. */
export function loadMountain(): Promise<MountainScene> {
  loading ??= import('./MountainScene')
    .then((module) => module.MountainScene.load())
    .catch((error: unknown) => {
      loading = null;
      throw error;
    });
  return loading;
}
