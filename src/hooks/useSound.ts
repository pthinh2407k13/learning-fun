import { useCallback, useRef, useState } from 'react';

export function useSound() {
  const [muted, setMuted] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);

  const playTone = useCallback(
    (
      frequencies: number[],
      durationSec = 0.14,
      stepSec = 0.075,
      type: OscillatorType = 'sine',
      volume = 0.08
    ) => {
      if (muted || typeof window === 'undefined') return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!ctxRef.current) {
          ctxRef.current = new AudioCtx();
        }
        const ctx = ctxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
        const now = ctx.currentTime;
        frequencies.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, now + idx * stepSec);
          gain.gain.setValueAtTime(volume, now + idx * stepSec);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * stepSec + durationSec);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * stepSec);
          osc.stop(now + idx * stepSec + durationSec);
        });
      } catch {
        // Audio playback is optional
      }
    },
    [muted]
  );

  const playClick = useCallback(
    () => playTone([440, 587.33], 0.06, 0.03, 'triangle', 0.05),
    [playTone]
  );
  const playCorrect = useCallback(
    () => playTone([523.25, 659.25, 783.99], 0.14, 0.065, 'triangle', 0.085),
    [playTone]
  );
  const playCombo = useCallback(
    () => playTone([587.33, 783.99, 987.77, 1174.66], 0.16, 0.055, 'triangle', 0.09),
    [playTone]
  );
  const playBoost = useCallback(
    () => playTone([392, 523.25, 659.25, 880, 1046.5], 0.14, 0.045, 'sine', 0.085),
    [playTone]
  );
  const playWrong = useCallback(
    () => playTone([293.66, 233.08], 0.16, 0.09, 'sine', 0.07),
    [playTone]
  );
  const playComplete = useCallback(
    () => playTone([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.22, 0.08, 'triangle', 0.095),
    [playTone]
  );

  return {
    muted,
    toggleMute: () => setMuted((m) => !m),
    playClick,
    playCorrect,
    playCombo,
    playBoost,
    playWrong,
    playComplete,
  };
}
