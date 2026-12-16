import {
  MUSIC_ENABLED_STORAGE_KEY,
  initMusicPlayer,
  setMusicContext,
  setMusicEnabled as setMusicPlayerEnabled,
  type MusicContext,
} from './musicPlayer';

const SFX_ENABLED_KEY = 'kavious_sfx_enabled';

let audioCtx: AudioContext | null = null;
let masterOut: AudioNode | null = null;

function readPersistedBoolean(key: string, defaultValue = true): boolean {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return defaultValue;
    return raw !== 'false' && raw !== '0';
  } catch {
    return defaultValue;
  }
}

function persistBoolean(key: string, value: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

let musicEnabledPref: boolean = readPersistedBoolean(
  MUSIC_ENABLED_STORAGE_KEY,
  true
);
let sfxEnabledPref: boolean = readPersistedBoolean(SFX_ENABLED_KEY, true);

const musicListeners = new Set<(enabled: boolean) => void>();
const sfxListeners = new Set<(enabled: boolean) => void>();
const combinedSoundListeners = new Set<(enabled: boolean) => void>();

// Boot background music autoplay & visibility hooks immediately with saved music preference
initMusicPlayer(musicEnabledPref);

function notifyCombinedListeners(): void {
  const anyEnabled = musicEnabledPref || sfxEnabledPref;
  for (const listener of combinedSoundListeners) {
    listener(anyEnabled);
  }
}

export function isMusicEnabled(): boolean {
  return musicEnabledPref;
}

export function setMusicEnabled(nextEnabled: boolean): void {
  const normalized = Boolean(nextEnabled);
  const changed = musicEnabledPref !== normalized;
  musicEnabledPref = normalized;
  persistBoolean(MUSIC_ENABLED_STORAGE_KEY, normalized);
  setMusicPlayerEnabled(normalized);

  if (changed) {
    for (const listener of musicListeners) {
      listener(normalized);
    }
    notifyCombinedListeners();
  }
}

export function toggleMusicEnabled(): boolean {
  const next = !musicEnabledPref;
  setMusicEnabled(next);
  if (sfxEnabledPref) {
    playTap();
  }
  return next;
}

export function subscribeMusicEnabled(
  listener: (enabled: boolean) => void
): () => void {
  musicListeners.add(listener);
  return () => {
    musicListeners.delete(listener);
  };
}

export function isSfxEnabled(): boolean {
  return sfxEnabledPref;
}

export function setSfxEnabled(nextEnabled: boolean): void {
  const normalized = Boolean(nextEnabled);
  const changed = sfxEnabledPref !== normalized;
  sfxEnabledPref = normalized;
  persistBoolean(SFX_ENABLED_KEY, normalized);

  if (changed) {
    for (const listener of sfxListeners) {
      listener(normalized);
    }
    notifyCombinedListeners();
  }
}

export function toggleSfxEnabled(): boolean {
  const next = !sfxEnabledPref;
  setSfxEnabled(next);
  if (next) {
    playTap();
  }
  return next;
}

export function subscribeSfxEnabled(
  listener: (enabled: boolean) => void
): () => void {
  sfxListeners.add(listener);
  return () => {
    sfxListeners.delete(listener);
  };
}

/**
 * Returns true if either background music or UI SFX is enabled.
 */
export function isSoundEnabled(): boolean {
  return musicEnabledPref || sfxEnabledPref;
}

export function setSoundEnabled(nextEnabled: boolean): void {
  const normalized = Boolean(nextEnabled);
  setMusicEnabled(normalized);
  setSfxEnabled(normalized);
}

export function toggleMasterSound(): boolean {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  if (next) {
    playTap();
  }
  return next;
}

export function subscribeSoundEnabled(
  listener: (enabled: boolean) => void
): () => void {
  combinedSoundListeners.add(listener);
  return () => {
    combinedSoundListeners.delete(listener);
  };
}

export function setSoundMuted(nextMuted: boolean): void {
  setSoundEnabled(!nextMuted);
}

export function isSoundMuted(): boolean {
  return !isSoundEnabled();
}

export { setMusicContext, type MusicContext };

function getAudioGraph(): { ctx: AudioContext; out: AudioNode } | null {
  if (!sfxEnabledPref || typeof window === 'undefined') {
    return null;
  }
  try {
    if (!audioCtx) {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioContextCtor) return null;
      audioCtx = new AudioContextCtor();

      // Silky master warmth filter + soft compressor so every pluck & chime stays lush and click-free
      const warmthLp = audioCtx.createBiquadFilter();
      warmthLp.type = 'lowpass';
      warmthLp.frequency.setValueAtTime(5400, audioCtx.currentTime);
      warmthLp.Q.setValueAtTime(0.65, audioCtx.currentTime);

      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-12, audioCtx.currentTime);
      compressor.knee.setValueAtTime(20, audioCtx.currentTime);
      compressor.ratio.setValueAtTime(3.0, audioCtx.currentTime);
      compressor.attack.setValueAtTime(0.008, audioCtx.currentTime);
      compressor.release.setValueAtTime(0.22, audioCtx.currentTime);

      warmthLp.connect(compressor);
      compressor.connect(audioCtx.destination);
      masterOut = warmthLp;
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return { ctx: audioCtx, out: masterOut ?? audioCtx.destination };
  } catch {
    return null;
  }
}

function playPartial(
  graph: { ctx: AudioContext; out: AudioNode },
  options: {
    freqStart: number;
    freqEnd?: number;
    startTime: number;
    attack?: number;
    duration: number;
    gainPeak: number;
    type?: OscillatorType;
    highpassHz?: number;
    lowpassHz?: number;
    bandpass?: { freq: number; q: number };
  }
): void {
  const { ctx, out } = graph;
  const {
    freqStart,
    freqEnd,
    startTime,
    attack = 0.01,
    duration,
    gainPeak,
    type = 'sine',
    highpassHz,
    lowpassHz,
    bandpass,
  } = options;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startTime);
  if (freqEnd && freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, freqEnd),
      startTime + duration
    );
  }

  // Silky rounded envelope (smooth onset + gentle natural decay, zero DC click)
  const safeAttack = Math.max(0.006, Math.min(attack, duration * 0.42));
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + safeAttack);
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    startTime + Math.max(safeAttack + 0.018, duration)
  );

  let lastNode: AudioNode = osc;

  if (highpassHz) {
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(highpassHz, startTime);
    lastNode.connect(hp);
    lastNode = hp;
  }

  if (bandpass) {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(bandpass.freq, startTime);
    bp.Q.setValueAtTime(bandpass.q, startTime);
    lastNode.connect(bp);
    lastNode = bp;
  }

  if (lowpassHz) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(lowpassHz, startTime);
    lastNode.connect(lp);
    lastNode = lp;
  }

  lastNode.connect(gain);
  gain.connect(out);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.025);
}

/**
 * Silky soft wooden marimba / gentle water-drop harmonic pluck.
 * Smooth rounded attack/release envelope with zero sharp transient or dry pop.
 */
export function playTap(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  // Warm water-drop / marimba fundamental with gentle upward pitch bloom
  playPartial(graph, {
    freqStart: 465,
    freqEnd: 587.33, // D5 soft bloom
    startTime: now,
    attack: 0.009,
    duration: 0.088,
    gainPeak: 0.068,
    type: 'sine',
    lowpassHz: 1650,
  });

  // Soft wooden harmonic overtone cushion (quiet octave shimmer)
  playPartial(graph, {
    freqStart: 930,
    freqEnd: 1174.66,
    startTime: now + 0.005,
    attack: 0.01,
    duration: 0.062,
    gainPeak: 0.017,
    type: 'sine',
    lowpassHz: 1950,
  });
}

/**
 * Alias for playTap preserved for existing button callers.
 */
export function playClick(): void {
  playTap();
}

/**
 * Silky, airy two-note marimba glide for screen switches, tab changes, and modals.
 */
export function playNavigate(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  // First gentle wooden cushion (D5)
  playPartial(graph, {
    freqStart: 523.25,
    freqEnd: 587.33,
    startTime: now,
    attack: 0.012,
    duration: 0.115,
    gainPeak: 0.056,
    type: 'sine',
    lowpassHz: 1550,
  });

  // Airy resonant lift (A5)
  playPartial(graph, {
    freqStart: 783.99,
    freqEnd: 880.0,
    startTime: now + 0.048,
    attack: 0.012,
    duration: 0.15,
    gainPeak: 0.052,
    type: 'sine',
    lowpassHz: 1850,
  });

  // Whisper-soft harmonic halo
  playPartial(graph, {
    freqStart: 1174.66,
    startTime: now + 0.055,
    attack: 0.014,
    duration: 0.12,
    gainPeak: 0.014,
    type: 'triangle',
    lowpassHz: 2200,
  });
}

/**
 * Cheerful, playful waving-hand chime (3-note bouncy water-drop marimba motif)
 * for inviting a Chavura friend on WhatsApp.
 */
export function playWave(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  const notes = [
    { start: 523.25, end: 554.37, offset: 0.0, dur: 0.12, gain: 0.064 }, // C5 warm lift
    { start: 659.25, end: 698.46, offset: 0.068, dur: 0.135, gain: 0.072 }, // E5 buoyant bounce
    { start: 783.99, end: 880.0, offset: 0.138, dur: 0.24, gain: 0.076 }, // G5 -> A5 smiling tail
  ];

  for (const n of notes) {
    const t = now + n.offset;
    playPartial(graph, {
      freqStart: n.start,
      freqEnd: n.end,
      startTime: t,
      attack: 0.01,
      duration: n.dur,
      gainPeak: n.gain,
      type: 'sine',
      lowpassHz: 2200,
    });
    playPartial(graph, {
      freqStart: n.start * 2,
      startTime: t + 0.006,
      attack: 0.01,
      duration: n.dur * 0.55,
      gainPeak: n.gain * 0.22,
      type: 'sine',
      lowpassHz: 2800,
    });
  }
}

/**
 * Ultra-soft, brief filtered paper-turn rustle (~60ms) when swiping verse cards.
 */
export function playPageTurn(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  // Soft low-register paper fold air cushion
  playPartial(graph, {
    freqStart: 270,
    freqEnd: 185,
    startTime: now,
    attack: 0.008,
    duration: 0.048,
    gainPeak: 0.028,
    type: 'sine',
    lowpassHz: 620,
  });

  // Gentle ~60ms filtered parchment rustle (smoothed pink-ish noise with cosine window)
  try {
    const duration = 0.062;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);

    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const progress = i / bufferSize;
      // Smooth bell window so start and tail are silky soft
      const env = Math.sin(progress * Math.PI) * (1 - progress * 0.25);
      const white = Math.random() * 2 - 1;
      last = last * 0.62 + white * 0.38;
      data[i] = last * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, now);
    bp.frequency.exponentialRampToValueAtTime(1750, now + duration);
    bp.Q.setValueAtTime(0.85, now);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2900, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.072, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(bp);
    bp.connect(lp);
    lp.connect(gain);
    gain.connect(out);

    noise.start(now);
    noise.stop(now + duration + 0.01);
  } catch {
    // Ignore buffer synthesis issues
  }
}

/**
 * Alias for playPageTurn preserved for existing callers.
 */
export function playSwipe(): void {
  playPageTurn();
}

/**
 * Crystalline ascending chime stepping up a joyful C-major pentatonic scale
 * (C6, D6, E6, G6, A6, C7) as each flying pearl lands in the top counter.
 */
export function playPearlTick(index: number): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  // Joyful C-major pentatonic scale: C6, D6, E6, G6, A6, C7 (+ graceful upper extensions)
  const pentatonicScale = [
    1046.5, // C6
    1174.66, // D6
    1318.51, // E6
    1567.98, // G6
    1760.0, // A6
    2093.0, // C7
    2349.32, // D7
    2637.02, // E7
  ];
  const mainFreq =
    pentatonicScale[
      Math.max(0, Math.min(pentatonicScale.length - 1, index))
    ];

  // Warm bell fundamental
  playPartial(graph, {
    freqStart: mainFreq,
    startTime: now,
    attack: 0.005,
    duration: 0.24,
    gainPeak: 0.092,
    type: 'sine',
  });

  // Soft crystal harmonic sparkle (octave overtone, warmly lowpassed)
  playPartial(graph, {
    freqStart: mainFreq * 2,
    startTime: now + 0.008,
    attack: 0.005,
    duration: 0.12,
    gainPeak: 0.024,
    type: 'triangle',
    lowpassHz: 5200,
  });

  // Gentle lower marimba cushion for fullness
  playPartial(graph, {
    freqStart: mainFreq * 0.5,
    startTime: now,
    attack: 0.006,
    duration: 0.15,
    gainPeak: 0.032,
    type: 'sine',
    lowpassHz: 1800,
  });
}

/**
 * Alias for playPearlTick preserved for existing flying pearl handlers.
 */
export function playPearlCollect(index: number): void {
  playPearlTick(index);
}

/**
 * Cheerful bouncy two-note marimba/bell "ding-dong" rising gently in pitch
 * with consecutive right answers (`combo` = 0, 1, 2...).
 */
export function playQuizCorrect(combo = 0): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  const clampedCombo = Math.max(0, Math.min(5, combo));
  // Subtle joyful lift per consecutive correct answer (+2 semitones per step)
  const pitchScale = Math.pow(2, (clampedCombo * 2) / 12);

  const note1 = 523.25 * pitchScale; // C5 base ("ding")
  const note2 = 783.99 * pitchScale; // G5 base ("dong" — bright fifth bounce)

  // Note 1: Warm bouncy marimba "ding"
  playPartial(graph, {
    freqStart: note1 * 0.985,
    freqEnd: note1,
    startTime: now,
    attack: 0.006,
    duration: 0.16,
    gainPeak: 0.105,
    type: 'sine',
  });
  playPartial(graph, {
    freqStart: note1 * 2,
    startTime: now,
    attack: 0.005,
    duration: 0.08,
    gainPeak: 0.028,
    type: 'triangle',
    lowpassHz: 3200,
  });

  // Note 2: Bright joyful bell "dong"
  const t2 = now + 0.075;
  playPartial(graph, {
    freqStart: note2 * 0.99,
    freqEnd: note2,
    startTime: t2,
    attack: 0.006,
    duration: 0.28,
    gainPeak: 0.118,
    type: 'sine',
  });
  playPartial(graph, {
    freqStart: note2 * 2,
    startTime: t2 + 0.005,
    attack: 0.005,
    duration: 0.15,
    gainPeak: 0.032,
    type: 'triangle',
    lowpassHz: 4200,
  });
}

/**
 * Gentle, soft, smiling rubbery "boing" (low soft downward curve — never a harsh buzzer).
 */
export function playQuizWrong(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  try {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    osc.type = 'sine';
    overtone.type = 'triangle';

    // Smiling rubbery downward curve with tiny elastic bounce
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(215, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(238, now + 0.145);
    osc.frequency.exponentialRampToValueAtTime(182, now + 0.24);

    overtone.frequency.setValueAtTime(450, now);
    overtone.frequency.exponentialRampToValueAtTime(290, now + 0.22);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(680, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.linearRampToValueAtTime(0.022, now + 0.012);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(lp);
    overtone.connect(overtoneGain);
    overtoneGain.connect(lp);
    lp.connect(gain);
    gain.connect(out);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.27);
    overtone.stop(now + 0.27);
  } catch {
    // Ignore synth errors
  }
}

/**
 * Alias for playQuizWrong preserved for existing callers.
 */
export function playWrong(): void {
  playQuizWrong();
}

/**
 * Playful tiny hollow wooden double-knock/rattle when tapping a locked treasure chest.
 */
export function playChestRattle(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  const knocks = [
    { offset: 0.0, fStart: 360, fEnd: 270, bp: 330, gain: 0.082, dur: 0.064 },
    { offset: 0.074, fStart: 430, fEnd: 325, bp: 390, gain: 0.075, dur: 0.064 },
    { offset: 0.145, fStart: 490, fEnd: 375, bp: 450, gain: 0.044, dur: 0.056 },
  ];

  for (const k of knocks) {
    const t = now + k.offset;
    playPartial(graph, {
      freqStart: k.fStart,
      freqEnd: k.fEnd,
      startTime: t,
      attack: 0.009,
      duration: k.dur,
      gainPeak: k.gain,
      type: 'sine',
      lowpassHz: 950,
    });
    playPartial(graph, {
      freqStart: k.fStart * 0.72,
      freqEnd: k.fEnd * 0.72,
      startTime: t,
      attack: 0.01,
      duration: k.dur * 0.95,
      gainPeak: k.gain * 0.52,
      type: 'sine',
      lowpassHz: 680,
    });
  }
}

/**
 * Soft warm wooden marimba double-tap when tapping a locked day or locked Round 2 advance.
 */
export function playLocked(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  playPartial(graph, {
    freqStart: 350,
    freqEnd: 260,
    startTime: now,
    attack: 0.01,
    duration: 0.068,
    gainPeak: 0.076,
    type: 'sine',
    lowpassHz: 840,
  });

  playPartial(graph, {
    freqStart: 310,
    freqEnd: 225,
    startTime: now + 0.082,
    attack: 0.01,
    duration: 0.078,
    gainPeak: 0.068,
    type: 'sine',
    lowpassHz: 740,
  });
}

/**
 * Warm, sparkling two-note marimba bloom when stamping a verse translation.
 */
export function playStamp(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  playPartial(graph, {
    freqStart: 659.25, // E5
    startTime: now,
    attack: 0.006,
    duration: 0.17,
    gainPeak: 0.098,
    type: 'sine',
  });
  playPartial(graph, {
    freqStart: 659.25 * 2,
    startTime: now,
    attack: 0.005,
    duration: 0.07,
    gainPeak: 0.022,
    type: 'triangle',
    lowpassHz: 3200,
  });

  playPartial(graph, {
    freqStart: 987.77, // B5
    startTime: now + 0.062,
    attack: 0.006,
    duration: 0.25,
    gainPeak: 0.112,
    type: 'sine',
  });
  playPartial(graph, {
    freqStart: 987.77 * 2,
    startTime: now + 0.065,
    attack: 0.005,
    duration: 0.1,
    gainPeak: 0.024,
    type: 'triangle',
    lowpassHz: 3800,
  });
}

/**
 * Ascending warm marimba+bell pop used for pearl reveals (index 0, 1, 2...).
 */
export function playPearlPop(index: number): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  const scale = [523.25, 659.25, 783.99, 1046.5, 1174.66]; // C5, E5, G5, C6, D6
  const baseFreq = scale[Math.max(0, Math.min(scale.length - 1, index))];

  playPartial(graph, {
    freqStart: baseFreq,
    startTime: now,
    attack: 0.006,
    duration: 0.26,
    gainPeak: 0.11,
    type: 'sine',
  });

  playPartial(graph, {
    freqStart: baseFreq * 2,
    startTime: now + 0.015,
    attack: 0.005,
    duration: 0.2,
    gainPeak: 0.036,
    type: 'triangle',
    lowpassHz: 3800,
  });

  playPartial(graph, {
    freqStart: baseFreq * 1.498,
    startTime: now + 0.028,
    attack: 0.006,
    duration: 0.16,
    gainPeak: 0.025,
    type: 'sine',
  });
}

/**
 * Bright uplifting pentatonic chord bloom when finishing Round 1.
 */
export function playRoundMilestone(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  const chord = [
    { freq: 523.25, offset: 0.0, dur: 0.34, gain: 0.09 }, // C5
    { freq: 659.25, offset: 0.055, dur: 0.34, gain: 0.095 }, // E5
    { freq: 783.99, offset: 0.11, dur: 0.38, gain: 0.105 }, // G5
    { freq: 1046.5, offset: 0.16, dur: 0.42, gain: 0.08 }, // C6
  ];

  for (const n of chord) {
    const t = now + n.offset;
    playPartial(graph, {
      freqStart: n.freq,
      startTime: t,
      attack: 0.007,
      duration: n.dur,
      gainPeak: n.gain,
      type: 'sine',
    });
    playPartial(graph, {
      freqStart: n.freq * 2,
      startTime: t + 0.006,
      attack: 0.005,
      duration: n.dur * 0.45,
      gainPeak: n.gain * 0.2,
      type: 'triangle',
      lowpassHz: 3400,
    });
  }
}

/**
 * Crisp uplifting bell ping alias.
 */
export function playCorrect(): void {
  playQuizCorrect(0);
}

/**
 * Warm, bright, musical harmonic celebration chime (~1.1s).
 * When isPerfect (3/3 quiz pearls), adds a shimmering top-octave pentatonic crown.
 */
export function playVictoryFanfare(isPerfect = false): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  // Soft warm harmonic pad (C4 + E4 + G4) blooming gently underneath
  const padVoices = [261.63, 329.63, 392.0];
  for (const pf of padVoices) {
    playPartial(graph, {
      freqStart: pf,
      startTime: now + 0.04,
      attack: 0.12,
      duration: 1.05,
      gainPeak: 0.042,
      type: 'triangle',
      lowpassHz: 920,
    });
  }

  // Joyful uplifting marimba-harp melody
  const melody = [
    { freq: 523.25, offset: 0.0, dur: 0.18, gain: 0.092 }, // C5
    { freq: 587.33, offset: 0.09, dur: 0.18, gain: 0.095 }, // D5
    { freq: 659.25, offset: 0.18, dur: 0.2, gain: 0.1 }, // E5
    { freq: 783.99, offset: 0.28, dur: 0.22, gain: 0.108 }, // G5
    { freq: 880.0, offset: 0.39, dur: 0.18, gain: 0.105 }, // A5
    { freq: 1046.5, offset: 0.5, dur: 0.52, gain: 0.128 }, // C6 arrival
  ];

  for (const note of melody) {
    const t = now + note.offset;
    playPartial(graph, {
      freqStart: note.freq,
      startTime: t,
      attack: 0.006,
      duration: note.dur,
      gainPeak: note.gain,
      type: 'sine',
    });
    playPartial(graph, {
      freqStart: note.freq * 2,
      startTime: t + 0.005,
      attack: 0.005,
      duration: note.dur * 0.45,
      gainPeak: note.gain * 0.2,
      type: 'triangle',
      lowpassHz: 3600,
    });
  }

  // Perfect 3/3 sparkling top-octave flourish
  if (isPerfect) {
    const flourish = [
      { freq: 1318.51, offset: 0.62, dur: 0.24, gain: 0.072 }, // E6
      { freq: 1567.98, offset: 0.71, dur: 0.26, gain: 0.078 }, // G6
      { freq: 2093.0, offset: 0.81, dur: 0.42, gain: 0.082 }, // C7
    ];
    for (const fl of flourish) {
      playPartial(graph, {
        freqStart: fl.freq,
        startTime: now + fl.offset,
        attack: 0.006,
        duration: fl.dur,
        gainPeak: fl.gain,
        type: 'sine',
      });
    }
  }
}

export function playVictory(isPerfect = false): void {
  playVictoryFanfare(isPerfect);
}

/**
 * Soft rhythmic anticipation swell & rising wooden ticks (450ms) while Shabbat Chest opens.
 */
export function playChestBuildup(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  playPartial(graph, {
    freqStart: 130.81,
    freqEnd: 261.63,
    startTime: now,
    attack: 0.06,
    duration: 0.44,
    gainPeak: 0.085,
    type: 'triangle',
    lowpassHz: 480,
  });

  const ticks = [
    { offset: 0.0, freq: 440 },
    { offset: 0.095, freq: 493.88 },
    { offset: 0.18, freq: 587.33 },
    { offset: 0.255, freq: 659.25 },
    { offset: 0.32, freq: 783.99 },
    { offset: 0.38, freq: 880 },
  ];

  for (const tk of ticks) {
    playPartial(graph, {
      freqStart: tk.freq,
      freqEnd: tk.freq * 0.78,
      startTime: now + tk.offset,
      attack: 0.005,
      duration: 0.042,
      gainPeak: 0.068,
      type: 'sine',
      lowpassHz: 1800,
    });
  }
}

/**
 * Expansive, radiant multi-voice harmonic fanfare (~1.4s) when the Shabbat Treasure Chest opens.
 */
export function playShabbatFanfare(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  const chord1 = [293.66, 440.0, 739.99];
  for (const f of chord1) {
    playPartial(graph, {
      freqStart: f,
      startTime: now,
      attack: 0.03,
      duration: 0.46,
      gainPeak: 0.06,
      type: 'triangle',
      lowpassHz: 1650,
    });
  }

  const chord2 = [392.0, 493.88, 587.33, 783.99];
  for (const f of chord2) {
    playPartial(graph, {
      freqStart: f,
      startTime: now + 0.34,
      attack: 0.03,
      duration: 0.46,
      gainPeak: 0.058,
      type: 'triangle',
      lowpassHz: 1900,
    });
  }

  const chord3 = [293.66, 440.0, 587.33, 739.99, 880.0];
  for (const f of chord3) {
    playPartial(graph, {
      freqStart: f,
      startTime: now + 0.68,
      attack: 0.04,
      duration: 0.85,
      gainPeak: 0.056,
      type: 'triangle',
      lowpassHz: 2100,
    });
  }

  const harpRun = [
    { freq: 587.33, offset: 0.0, dur: 0.22, gain: 0.088 },
    { freq: 739.99, offset: 0.11, dur: 0.22, gain: 0.09 },
    { freq: 880.0, offset: 0.22, dur: 0.22, gain: 0.094 },
    { freq: 987.77, offset: 0.34, dur: 0.24, gain: 0.098 },
    { freq: 1174.66, offset: 0.48, dur: 0.24, gain: 0.104 },
    { freq: 1318.51, offset: 0.58, dur: 0.22, gain: 0.1 },
    { freq: 1479.98, offset: 0.68, dur: 0.64, gain: 0.116 },
    { freq: 1174.66, offset: 0.74, dur: 0.6, gain: 0.102 },
  ];

  for (const note of harpRun) {
    playPartial(graph, {
      freqStart: note.freq,
      startTime: now + note.offset,
      attack: 0.006,
      duration: note.dur,
      gainPeak: note.gain,
      type: 'sine',
    });
  }
}

/**
 * Warm, silky harmonic marimba-celesta bloom for "שכוייח" on Parasha ideas.
 * Smooth rounded attack & resonant chord shimmer with zero dry percussive pop.
 */
export function playShkoyach(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  // Warm G5 marimba body
  playPartial(graph, {
    freqStart: 760,
    freqEnd: 783.99,
    startTime: now,
    attack: 0.012,
    duration: 0.24,
    gainPeak: 0.082,
    type: 'sine',
    lowpassHz: 2300,
  });
  playPartial(graph, {
    freqStart: 783.99 * 2,
    startTime: now + 0.008,
    attack: 0.012,
    duration: 0.11,
    gainPeak: 0.016,
    type: 'sine',
    lowpassHz: 2900,
  });

  // Velvety B5 + D6 harmonic dyad bloom
  playPartial(graph, {
    freqStart: 965,
    freqEnd: 987.77,
    startTime: now + 0.072,
    attack: 0.012,
    duration: 0.3,
    gainPeak: 0.088,
    type: 'sine',
    lowpassHz: 2600,
  });
  playPartial(graph, {
    freqStart: 1174.66,
    startTime: now + 0.09,
    attack: 0.014,
    duration: 0.34,
    gainPeak: 0.064,
    type: 'sine',
    lowpassHz: 3000,
  });

  // Subtle lower warm cushion (D5)
  playPartial(graph, {
    freqStart: 587.33,
    startTime: now + 0.072,
    attack: 0.016,
    duration: 0.28,
    gainPeak: 0.032,
    type: 'sine',
    lowpassHz: 1400,
  });
}

/**
 * Alias for playShkoyach preserved for existing callers.
 */
export function playEncourage(): void {
  playShkoyach();
}

/**
 * Playful friendly double-tap bubble pop.
 */
export function playNudge(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  playPartial(graph, {
    freqStart: 460,
    freqEnd: 680,
    startTime: now,
    attack: 0.006,
    duration: 0.06,
    gainPeak: 0.085,
    type: 'sine',
    lowpassHz: 1800,
  });

  playPartial(graph, {
    freqStart: 580,
    freqEnd: 860,
    startTime: now + 0.085,
    attack: 0.006,
    duration: 0.07,
    gainPeak: 0.095,
    type: 'sine',
    lowpassHz: 2100,
  });
}

/**
 * Playful chest lid-peek sound: soft wooden latch + sparkling twin pearl twinkle.
 */
export function playChestPeek(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  playPartial(graph, {
    freqStart: 400,
    freqEnd: 540,
    startTime: now,
    attack: 0.006,
    duration: 0.07,
    gainPeak: 0.07,
    type: 'triangle',
    bandpass: { freq: 490, q: 1.8 },
  });

  playPartial(graph, {
    freqStart: 880.0,
    startTime: now + 0.07,
    attack: 0.006,
    duration: 0.22,
    gainPeak: 0.08,
    type: 'sine',
  });
  playPartial(graph, {
    freqStart: 1318.51,
    startTime: now + 0.135,
    attack: 0.006,
    duration: 0.28,
    gainPeak: 0.086,
    type: 'sine',
  });
  playPartial(graph, {
    freqStart: 1318.51 * 2,
    startTime: now + 0.14,
    attack: 0.005,
    duration: 0.095,
    gainPeak: 0.02,
    type: 'triangle',
    lowpassHz: 4200,
  });
}

/**
 * Joyful warm ascending harmonic chime when receiving a global "שכוייח" popup.
 */
export function playShkoyachPopupChime(): void {
  const graph = getAudioGraph();
  if (!graph) return;
  const now = graph.ctx.currentTime;

  const notes = [
    { freq: 659.25, offset: 0.0, dur: 0.22, gain: 0.082 }, // E5
    { freq: 783.99, offset: 0.072, dur: 0.24, gain: 0.09 }, // G5
    { freq: 987.77, offset: 0.145, dur: 0.28, gain: 0.098 }, // B5
    { freq: 1318.51, offset: 0.215, dur: 0.38, gain: 0.104 }, // E6
  ];

  for (const n of notes) {
    const t = now + n.offset;
    playPartial(graph, {
      freqStart: n.freq,
      startTime: t,
      attack: 0.006,
      duration: n.dur,
      gainPeak: n.gain,
      type: 'sine',
    });
    playPartial(graph, {
      freqStart: n.freq * 2,
      startTime: t + 0.004,
      attack: 0.005,
      duration: n.dur * 0.4,
      gainPeak: n.gain * 0.18,
      type: 'triangle',
      lowpassHz: 4000,
    });
  }
}

/**
 * Legacy helper preserved for compatibility.
 */
export function playComplete(): void {
  playVictoryFanfare(false);
}
