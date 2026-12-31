import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Capacitor } from '@capacitor/core';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, durationMs: number, type: OscillatorType = 'sine', volume = 0.08, delayMs = 0) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + delayMs / 1000;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

export const feedback = {
  tap(sound: boolean, haptics: boolean) {
    if (sound) playTone(620, 48, 'sine', 0.04);
    if (haptics && Capacitor.isNativePlatform()) {
      Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    }
  },
  yes(sound: boolean, haptics: boolean) {
    if (sound) {
      playTone(523.25, 90, 'triangle', 0.07);
      playTone(659.25, 130, 'triangle', 0.08, 65);
    }
    if (haptics && Capacitor.isNativePlatform()) {
      Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
    }
  },
  no(sound: boolean, haptics: boolean) {
    if (sound) {
      playTone(300, 100, 'sine', 0.06);
      playTone(230, 140, 'sine', 0.06, 75);
    }
    if (haptics && Capacitor.isNativePlatform()) {
      Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    }
  },
  hint(sound: boolean, haptics: boolean) {
    if (sound) {
      playTone(440, 80, 'sine', 0.05);
      playTone(587.33, 100, 'sine', 0.06, 60);
      playTone(880, 140, 'sine', 0.05, 120);
    }
    if (haptics && Capacitor.isNativePlatform()) {
      Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    }
  },
  victory(sound: boolean, haptics: boolean) {
    if (sound) {
      playTone(523.25, 140, 'triangle', 0.08, 0);
      playTone(659.25, 140, 'triangle', 0.08, 100);
      playTone(783.99, 160, 'triangle', 0.09, 200);
      playTone(1046.5, 320, 'triangle', 0.1, 310);
    }
    if (haptics && Capacitor.isNativePlatform()) {
      Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    }
  },
  defeat(sound: boolean, haptics: boolean) {
    if (sound) {
      playTone(349.23, 160, 'sine', 0.07, 0);
      playTone(311.13, 180, 'sine', 0.07, 130);
      playTone(246.94, 300, 'sine', 0.07, 260);
    }
    if (haptics && Capacitor.isNativePlatform()) {
      Haptics.notification({ type: NotificationType.Error }).catch(() => {});
    }
  },
};
