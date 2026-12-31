import { useEffect, useRef } from 'react';

/**
 * The phone's back gesture closes what is open instead of leaving the app.
 * Every open layer (a screen, a drawer, a modal) has one step in the browser's
 * history, the last one on top.
 */
type Layer = { back: () => void };

const layers: Layer[] = [];
let syncTimer: number | undefined;

const depth = (): number => {
  const state = history.state as { layers?: number } | null;
  return state?.layers ?? 0;
};

/** Makes the history as deep as what is open. Waits a moment, because one layer often replaces another. */
function sync() {
  window.clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => {
    const extra = depth() - layers.length;
    // Closed from the screen itself: its step in the history goes too
    if (extra > 0) history.go(-extra);
    for (let i = depth() + 1; i <= layers.length; i++) history.pushState({ layers: i }, '');
  }, 50);
}

function onPopState() {
  if (depth() < layers.length) layers[layers.length - 1].back();
  // A layer that stayed open, such as one that is busy, gets its step back
  sync();
}

window.addEventListener('popstate', onPopState);
// Reloaded while something was open: nothing is open now
sync();

function addLayer(layer: Layer): () => void {
  layers.push(layer);
  sync();
  return () => {
    layers.splice(layers.indexOf(layer), 1);
    sync();
  };
}

/** While `active`, going back calls `onBack`, which should close this layer. */
export function useBackGesture(active: boolean, onBack: () => void): void {
  const latest = useRef(onBack);
  latest.current = onBack;
  useEffect(() => {
    if (!active) return;
    return addLayer({ back: () => latest.current() });
  }, [active]);
}
