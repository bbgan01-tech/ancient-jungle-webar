import { useCallback, useEffect, useRef } from 'react';

interface AudioRig {
  context: AudioContext;
  master: GainNode;
  oscillators: OscillatorNode[];
}

export function useJungleAudio(enabled: boolean) {
  const rigRef = useRef<AudioRig | null>(null);

  const ensureRig = useCallback(() => {
    if (rigRef.current) return rigRef.current;
    const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    const context = new AudioContextClass();
    const master = context.createGain();
    master.gain.value = 0.035;
    master.connect(context.destination);

    const low = context.createOscillator();
    const high = context.createOscillator();
    const lowGain = context.createGain();
    const highGain = context.createGain();
    const filter = context.createBiquadFilter();
    low.type = 'sine';
    low.frequency.value = 55;
    high.type = 'triangle';
    high.frequency.value = 82.4;
    lowGain.gain.value = 0.34;
    highGain.gain.value = 0.12;
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    low.connect(lowGain).connect(filter);
    high.connect(highGain).connect(filter);
    filter.connect(master);
    low.start();
    high.start();

    rigRef.current = { context, master, oscillators: [low, high] };
    return rigRef.current;
  }, []);

  useEffect(() => {
    if (!enabled) {
      if (rigRef.current) {
        rigRef.current.master.gain.setTargetAtTime(0, rigRef.current.context.currentTime, 0.12);
      }
      return;
    }
    const rig = ensureRig();
    if (rig) {
      void rig.context.resume();
      rig.master.gain.setTargetAtTime(0.035, rig.context.currentTime, 0.2);
    }
  }, [enabled, ensureRig]);

  const playTone = useCallback((frequency: number, duration = 0.18, type: OscillatorType = 'sine') => {
    if (!enabled) return;
    const rig = ensureRig();
    if (!rig) return;
    const oscillator = rig.context.createOscillator();
    const gain = rig.context.createGain();
    const startAt = rig.context.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(0.16, startAt + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(gain).connect(rig.context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.03);
  }, [enabled, ensureRig]);

  const playCorrect = useCallback(() => {
    playTone(523.25, 0.18, 'triangle');
    window.setTimeout(() => playTone(659.25, 0.18, 'triangle'), 110);
    window.setTimeout(() => playTone(783.99, 0.28, 'triangle'), 220);
  }, [playTone]);

  const playWrong = useCallback(() => {
    playTone(155.56, 0.22, 'sawtooth');
    window.setTimeout(() => playTone(116.54, 0.3, 'sawtooth'), 150);
  }, [playTone]);

  useEffect(() => () => {
    const rig = rigRef.current;
    if (rig) {
      rig.oscillators.forEach((oscillator) => oscillator.stop());
      void rig.context.close();
      rigRef.current = null;
    }
  }, []);

  return { playCorrect, playWrong };
}
