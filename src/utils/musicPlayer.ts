export type MusicContext = 'ambient' | 'study';

export const MUSIC_ENABLED_STORAGE_KEY = 'kavious_music_enabled';

const MUSIC_SRC = '/audio/bg-music.mp3';
const AMBIENT_VOLUME = 0.22;
const STUDY_VOLUME = 0.05;
const DUCK_FADE_MS = 700;
const RESUME_FADE_MS = 380;
const MUTE_FADE_MS = 220;

let audioEl: HTMLAudioElement | null = null;
let musicAudioCtx: AudioContext | null = null;
let musicGainNode: GainNode | null = null;
let usingGainNode = false;

let initialized = false;
let userUnlocked = false;
let loadFailed = false;
let musicEnabled = true;
/** Silent for now, whatever the setting is */
let isHeld = false;
let currentContext: MusicContext = 'ambient';

let rafId: number | null = null;
let pauseTimerId: number | null = null;
let currentVolume = 0;

function getTargetVolume(): number {
  return currentContext === 'study' ? STUDY_VOLUME : AMBIENT_VOLUME;
}

function clearTimers(): void {
  if (rafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (pauseTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(pauseTimerId);
    pauseTimerId = null;
  }
}

function ensureAudioElement(): HTMLAudioElement | null {
  if (loadFailed || typeof window === 'undefined') {
    return null;
  }

  if (!audioEl) {
    try {
      const el = new Audio();
      el.src = MUSIC_SRC;
      el.loop = true;
      el.preload = 'auto';
      el.volume = 1;

      el.addEventListener('error', () => {
        loadFailed = true;
        clearTimers();
        try {
          el.pause();
        } catch {
          // Silent fallback
        }
      });

      audioEl = el;
    } catch {
      loadFailed = true;
      return null;
    }
  }

  // Route through Web Audio GainNode for smooth iOS-compatible volume ducking
  if (audioEl && !musicGainNode && !usingGainNode) {
    try {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioContextCtor) {
        const ctx = new AudioContextCtor();
        const source = ctx.createMediaElementSource(audioEl);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        source.connect(gain);
        gain.connect(ctx.destination);
        musicAudioCtx = ctx;
        musicGainNode = gain;
        usingGainNode = true;
        audioEl.volume = 1;
      }
    } catch {
      // Fall back cleanly to HTMLAudioElement.volume
      usingGainNode = false;
      if (audioEl) {
        audioEl.volume = 0;
      }
    }
  }

  return audioEl;
}

function setImmediateVolume(vol: number): void {
  const clamped = Math.max(0, Math.min(1, vol));
  currentVolume = clamped;

  if (usingGainNode && musicGainNode && musicAudioCtx) {
    try {
      const now = musicAudioCtx.currentTime;
      musicGainNode.gain.cancelScheduledValues(now);
      musicGainNode.gain.setValueAtTime(Math.max(0.0001, clamped), now);
    } catch {
      // Ignore gain scheduling errors
    }
  } else if (audioEl) {
    try {
      audioEl.volume = clamped;
    } catch {
      // Ignore read-only volume platforms
    }
  }
}

function rampVolumeTo(
  targetVol: number,
  durationMs: number,
  onDone?: () => void
): void {
  clearTimers();
  const clamped = Math.max(0, Math.min(1, targetVol));

  if (usingGainNode && musicGainNode && musicAudioCtx) {
    try {
      const now = musicAudioCtx.currentTime;
      const startVal = Math.max(0.0001, musicGainNode.gain.value);
      const endVal = Math.max(0.0001, clamped);
      musicGainNode.gain.cancelScheduledValues(now);
      musicGainNode.gain.setValueAtTime(startVal, now);
      musicGainNode.gain.linearRampToValueAtTime(
        endVal,
        now + Math.max(0.02, durationMs / 1000)
      );
      currentVolume = clamped;
      if (onDone && typeof window !== 'undefined') {
        pauseTimerId = window.setTimeout(() => {
          pauseTimerId = null;
          onDone();
        }, durationMs + 20);
      }
      return;
    } catch {
      // Fall through to rAF ramp
    }
  }

  if (typeof window === 'undefined' || !audioEl) {
    currentVolume = clamped;
    onDone?.();
    return;
  }

  const startVol = currentVolume;
  const startTime = performance.now();

  const step = (now: number) => {
    const t = Math.min(1, (now - startTime) / Math.max(16, durationMs));
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const nextVol = startVol + (clamped - startVol) * eased;
    currentVolume = nextVol;

    if (audioEl) {
      try {
        audioEl.volume = Math.max(0, Math.min(1, nextVol));
      } catch {
        // Ignore
      }
    }

    if (t < 1) {
      rafId = window.requestAnimationFrame(step);
    } else {
      rafId = null;
      onDone?.();
    }
  };

  rafId = window.requestAnimationFrame(step);
}

function startOrResumePlayback(fadeMs: number): void {
  if (isHeld || !musicEnabled || !userUnlocked || loadFailed) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    return;
  }

  const el = ensureAudioElement();
  if (!el) return;

  if (musicAudioCtx && musicAudioCtx.state === 'suspended') {
    void musicAudioCtx.resume().catch(() => undefined);
  }

  const target = getTargetVolume();

  if (el.paused) {
    setImmediateVolume(0);
    try {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        void playPromise
          .then(() => {
            if (isHeld || !musicEnabled || document.visibilityState === 'hidden') {
              el.pause();
              return;
            }
            rampVolumeTo(target, fadeMs);
          })
          .catch(() => {
            // Silently ignore autoplay or missing-file rejections
          });
      } else {
        rampVolumeTo(target, fadeMs);
      }
    } catch {
      // Silent fallback
    }
  } else {
    rampVolumeTo(target, fadeMs);
  }
}

function pauseImmediately(): void {
  clearTimers();
  if (audioEl && !audioEl.paused) {
    try {
      audioEl.pause();
    } catch {
      // Ignore
    }
  }
  setImmediateVolume(0);
}

function handleFirstUserGesture(): void {
  if (userUnlocked || isHeld) return;
  userUnlocked = true;

  if (typeof window !== 'undefined') {
    window.removeEventListener('pointerdown', handleFirstUserGesture, true);
    window.removeEventListener('touchstart', handleFirstUserGesture, true);
    window.removeEventListener('keydown', handleFirstUserGesture, true);
  }

  if (musicEnabled) {
    startOrResumePlayback(650);
  }
}

function handleVisibilityChange(): void {
  if (typeof document === 'undefined') return;
  if (document.visibilityState === 'hidden') {
    pauseImmediately();
  } else if (document.visibilityState === 'visible') {
    if (musicEnabled && userUnlocked && !loadFailed) {
      startOrResumePlayback(RESUME_FADE_MS);
    }
  }
}

/**
 * Initialize autoplay unlock and tab-visibility hygiene listeners.
 * Safe to call multiple times (idempotent).
 */
export function initMusicPlayer(initialEnabled: boolean): void {
  musicEnabled = initialEnabled;
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('pointerdown', handleFirstUserGesture, {
    capture: true,
    passive: true,
  });
  window.addEventListener('touchstart', handleFirstUserGesture, {
    capture: true,
    passive: true,
  });
  window.addEventListener('keydown', handleFirstUserGesture, {
    capture: true,
    passive: true,
  });

  document.addEventListener('visibilitychange', handleVisibilityChange);
}

/**
 * Keeps the music off while a screen has to be silent, without touching the user's setting.
 * If nothing was tapped before, it starts with the first tap after the hold ends.
 */
export function holdMusic(held: boolean): void {
  if (isHeld === held) return;
  isHeld = held;
  if (held) pauseImmediately();
  else startOrResumePlayback(RESUME_FADE_MS);
}

export function getMusicEnabled(): boolean {
  return musicEnabled;
}

/**
 * Toggle independent background music loop playback with smooth fade.
 */
export function setMusicEnabled(enabled: boolean): void {
  musicEnabled = enabled;

  if (!enabled) {
    if (audioEl && !audioEl.paused) {
      rampVolumeTo(0, MUTE_FADE_MS, () => {
        if (!musicEnabled && audioEl) {
          try {
            audioEl.pause();
          } catch {
            // Ignore
          }
        }
      });
    } else {
      clearTimers();
      setImmediateVolume(0);
    }
    return;
  }

  // Enabling music from an explicit user click counts as user activation
  userUnlocked = true;
  startOrResumePlayback(RESUME_FADE_MS);
}

/**
 * Smoothly duck volume for Study mode (~0.05) or restore ambient volume (~0.22)
 * over ~700ms.
 */
export function setMusicContext(nextContext: MusicContext): void {
  if (currentContext === nextContext) return;
  currentContext = nextContext;

  if (!musicEnabled || !userUnlocked || loadFailed) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    return;
  }

  if (audioEl && !audioEl.paused) {
    rampVolumeTo(getTargetVolume(), DUCK_FADE_MS);
  } else {
    startOrResumePlayback(DUCK_FADE_MS);
  }
}
