/**
 * Reliable Rest Timer Audio + Background Countdown Worker + PWA Notification helpers.
 *
 * Uses wall-clock timestamps (endAtMs) + a dedicated Web Worker so the countdown
 * continues accurately even when the user switches browser tabs or minimizes the app,
 * and unlocks BOTH an HTMLAudioElement (real synthesized WAV chime) and a Web Audio
 * AudioContext during a user gesture so completion sound plays reliably on desktop & mobile.
 */

let sharedAudioCtx: AudioContext | null = null;
let sharedChimeAudio: HTMLAudioElement | null = null;
let sharedChimeUrl: string | null = null;
let audioUnlocked = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Generates a crisp, pleasant 3-note ascending gym timer completion bell
 * (A5 880Hz -> D6 1174.66Hz -> G6 1567.98Hz) encoded as a 16-bit PCM WAV Blob URL.
 */
function buildTimerChimeWavUrl(): string {
  if (sharedChimeUrl) return sharedChimeUrl;

  const sampleRate = 22050;
  const durationSec = 1.15;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + totalSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // Standard RIFF/WAVE header
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, totalSamples * 2, true);

  const notes = [
    { start: 0.0, dur: 0.24, freq: 880.0 },
    { start: 0.22, dur: 0.24, freq: 1174.66 },
    { start: 0.44, dur: 0.62, freq: 1567.98 },
  ];

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;
    for (const n of notes) {
      if (t >= n.start && t <= n.start + n.dur) {
        const localT = t - n.start;
        const attack = Math.min(1, localT / 0.012);
        const decay = Math.exp((-4.5 * localT) / n.dur);
        const env = attack * decay;
        // Fundamental + gentle harmonic overtone for clear gym-bell resonance
        sample +=
          env *
          (0.68 * Math.sin(2 * Math.PI * n.freq * localT) +
            0.22 * Math.sin(2 * Math.PI * n.freq * 2 * localT));
      }
    }
    const clamped = Math.max(-1, Math.min(1, sample * 0.72));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  sharedChimeUrl = URL.createObjectURL(blob);
  return sharedChimeUrl;
}

function getChimeAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!sharedChimeAudio) {
    const audio = new Audio(buildTimerChimeWavUrl());
    audio.preload = 'auto';
    audio.volume = 0.95;
    sharedChimeAudio = audio;
  }
  return sharedChimeAudio;
}

/**
 * Must be called inside a user click/tap handler (e.g. "Log", "+15s", "Resume")
 * so desktop & mobile browsers permit playback later when the countdown hits 00:00.
 */
export function unlockTimerAudio(): void {
  if (audioUnlocked) {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return;
  }

  try {
    const ctx = getAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      // Play a 1-sample silent buffer to satisfy iOS Safari audio unlock
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    }
  } catch {
    // ignore
  }

  try {
    const audio = getChimeAudioElement();
    if (audio) {
      const prevVol = audio.volume;
      audio.muted = true;
      audio.volume = 0;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = false;
          audio.volume = prevVol;
        }).catch(() => {
          audio.muted = false;
          audio.volume = prevVol;
        });
      }
    }
  } catch {
    // ignore
  }

  audioUnlocked = true;
}

/**
 * Plays the completion chime using HTMLAudioElement (most reliable in background tabs)
 * with Web Audio synthesizer fallback, plus mobile haptic vibration.
 */
export function playTimerCompleteSound(): void {
  // Mobile vibration alert
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([220, 100, 220, 100, 320]);
    }
  } catch {
    // ignore unsupported browsers
  }

  // Primary: HTMLAudioElement WAV chime (keeps working even when Web Audio suspends in background tabs)
  let playedHtmlAudio = false;
  try {
    const audio = getChimeAudioElement();
    if (audio) {
      audio.muted = false;
      audio.volume = 0.95;
      audio.currentTime = 0;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        playedHtmlAudio = true;
        p.catch(() => {
          playWebAudioFallbackChime();
        });
      }
    }
  } catch {
    // fall through to Web Audio
  }

  if (!playedHtmlAudio) {
    playWebAudioFallbackChime();
  }
}

function playWebAudioFallbackChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const tones = [
      { offset: 0.0, dur: 0.22, freq: 880.0 },
      { offset: 0.22, dur: 0.22, freq: 1174.66 },
      { offset: 0.44, dur: 0.55, freq: 1567.98 },
    ];

    for (const t of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(t.freq, now + t.offset);
      gain.gain.setValueAtTime(0.001, now + t.offset);
      gain.gain.linearRampToValueAtTime(0.35, now + t.offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t.offset + t.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t.offset);
      osc.stop(now + t.offset + t.dur + 0.02);
    }
  } catch {
    // ignore audio restrictions
  }
}

export type NotificationStatus = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationStatus(): NotificationStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission as NotificationStatus;
}

export async function requestTimerNotificationPermission(): Promise<NotificationStatus> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    const res = await Notification.requestPermission();
    return res as NotificationStatus;
  } catch {
    return getNotificationStatus();
  }
}

/**
 * Fires an OS / PWA system notification when the rest timer finishes,
 * especially helpful when the user is in another app or browser tab.
 */
export async function fireRestDoneNotification(label: string): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const title = 'Rest Timer Done — FitMaster';
  const body = label
    ? `Time is up for ${label}. Ready for your next set!`
    : 'Rest complete! Ready for your next set.';

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/icons/icon-192.png',
          badge: '/icons/favicon-64.png',
          tag: 'fitmaster-rest-timer',
          silent: false,
        });
        return;
      }
    }
  } catch {
    // fall back to direct Notification
  }

  try {
    new Notification(title, {
      body,
      icon: '/icons/icon-192.png',
      tag: 'fitmaster-rest-timer',
      silent: false,
    });
  } catch {
    // ignore
  }
}

export interface BackgroundTimerHandle {
  start: (endAtMs: number) => void;
  stop: () => void;
  terminate: () => void;
}

/**
 * Creates a dedicated Web Worker ticker that continues polling accurately
 * in background tabs without main-thread setInterval throttling.
 */
export function createBackgroundCountdownWorker(
  onTick: (remainingSec: number) => void,
  onDone: () => void
): BackgroundTimerHandle {
  let fallbackInterval: number | null = null;
  let worker: Worker | null = null;
  let workerUrl: string | null = null;

  const stopFallback = () => {
    if (fallbackInterval !== null) {
      window.clearInterval(fallbackInterval);
      fallbackInterval = null;
    }
  };

  try {
    const code = `
      let timerId = null;
      let targetEndMs = 0;
      let lastSentSec = -1;

      function clearLoop() {
        if (timerId !== null) {
          clearInterval(timerId);
          timerId = null;
        }
      }

      self.onmessage = function(e) {
        const msg = e.data || {};
        if (msg.type === 'START' && typeof msg.endAtMs === 'number') {
          clearLoop();
          targetEndMs = msg.endAtMs;
          lastSentSec = -1;
          const check = () => {
            const remMs = targetEndMs - Date.now();
            if (remMs <= 0) {
              clearLoop();
              self.postMessage({ type: 'DONE' });
              return;
            }
            const remSec = Math.ceil(remMs / 1000);
            if (remSec !== lastSentSec) {
              lastSentSec = remSec;
              self.postMessage({ type: 'TICK', remainingSec: remSec });
            }
          };
          check();
          timerId = setInterval(check, 250);
        } else if (msg.type === 'STOP') {
          clearLoop();
        }
      };
    `;
    const blob = new Blob([code], { type: 'application/javascript' });
    workerUrl = URL.createObjectURL(blob);
    worker = new Worker(workerUrl);
    worker.onmessage = (e: MessageEvent<{ type: string; remainingSec?: number }>) => {
      if (e.data?.type === 'DONE') {
        onDone();
      } else if (e.data?.type === 'TICK' && typeof e.data.remainingSec === 'number') {
        onTick(e.data.remainingSec);
      }
    };
  } catch {
    worker = null;
  }

  return {
    start(endAtMs: number) {
      if (worker) {
        worker.postMessage({ type: 'START', endAtMs });
        return;
      }
      stopFallback();
      const check = () => {
        const remMs = endAtMs - Date.now();
        if (remMs <= 0) {
          stopFallback();
          onDone();
          return;
        }
        onTick(Math.ceil(remMs / 1000));
      };
      check();
      fallbackInterval = window.setInterval(check, 250);
    },
    stop() {
      if (worker) worker.postMessage({ type: 'STOP' });
      stopFallback();
    },
    terminate() {
      if (worker) {
        worker.postMessage({ type: 'STOP' });
        worker.terminate();
        worker = null;
      }
      if (workerUrl) {
        URL.revokeObjectURL(workerUrl);
        workerUrl = null;
      }
      stopFallback();
    },
  };
}
