import { Sheikh, SurahMeta } from '../types/quran';
import { getAyahAudioUrls } from '../data/sheikhs';
import { getCachedAudioBlobUrl } from './offlineStorage';
import { estimateVerseDurationSeconds } from './learnerEngine';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a gentle acoustic chime using Web Audio API so drivers and learners
 * know immediately when it is their turn to recite or when the next verse begins.
 */
export function playCueChime(kind: 'your_turn' | 'next_verse'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';

    if (kind === 'your_turn') {
      // Soft rising two-note interval (gentle prompt to recite)
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.14); // E5
    } else {
      // Soft warm single note before Sheikh resumes
      osc.frequency.setValueAtTime(440, now); // A4
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  } catch {
    // Ignore audio context restrictions
  }
}

export interface MediaSessionHandlers {
  onPlay: () => void;
  onPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
}

export function updateCarMediaSession(
  surah: SurahMeta,
  ayahNumber: number,
  sheikh: Sheikh,
  phaseLabel: string,
  isPlaying: boolean,
  handlers: MediaSessionHandlers
): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
    return;
  }

  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${surah.transliteration} (${surah.arabicName}) · Ayah ${ayahNumber}`,
      artist: `${sheikh.name} — ${phaseLabel}`,
      album: 'حفظني Quran Learner',
      artwork: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
    });
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';

    navigator.mediaSession.setActionHandler('play', handlers.onPlay);
    navigator.mediaSession.setActionHandler('pause', handlers.onPause);
    navigator.mediaSession.setActionHandler('previoustrack', handlers.onPrev);
    navigator.mediaSession.setActionHandler('nexttrack', handlers.onNext);
    navigator.mediaSession.setActionHandler('seekbackward', handlers.onReplay);
    navigator.mediaSession.setActionHandler('seekforward', handlers.onNext);
  } catch {
    // Ignore unsupported MediaSession actions
  }
}

export interface AudioPlayHandle {
  stop: () => void;
  pause: () => void;
  resume: () => void;
  setPlaybackRate: (rate: number) => void;
}

export async function playAyahRecitation(params: {
  sheikh: Sheikh;
  surahNumber: number;
  ayahNumber: number;
  globalAyahNumber: number;
  arabicText: string;
  playbackRate: number;
  onStarted: (usingSimulated: boolean, durationSec: number) => void;
  onProgress?: (elapsedSec: number, durationSec: number) => void;
  onEnded: (durationSec: number) => void;
}): Promise<AudioPlayHandle> {
  const {
    sheikh,
    surahNumber,
    ayahNumber,
    globalAyahNumber,
    arabicText,
    playbackRate,
    onStarted,
    onProgress,
    onEnded,
  } = params;

  let cancelled = false;
  let activeAudio: HTMLAudioElement | null = null;
  let objectUrlToRevoke: string | null = null;
  let simTimer: ReturnType<typeof setInterval> | null = null;
  let simPaused = false;
  let simElapsed = 0;
  const estDuration = estimateVerseDurationSeconds(arabicText) / playbackRate;

  const cleanup = () => {
    cancelled = true;
    if (simTimer) {
      clearInterval(simTimer);
      simTimer = null;
    }
    if (activeAudio) {
      activeAudio.ontimeupdate = null;
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.src = '';
      activeAudio = null;
    }
    if (objectUrlToRevoke) {
      URL.revokeObjectURL(objectUrlToRevoke);
      objectUrlToRevoke = null;
    }
  };

  const startSimulatedFallback = () => {
    if (cancelled) return;
    onStarted(true, estDuration);
    onProgress?.(0, estDuration);
    simTimer = setInterval(() => {
      if (cancelled || simPaused) return;
      simElapsed += 0.25;
      onProgress?.(Math.min(simElapsed, estDuration), estDuration);
      if (simElapsed >= estDuration) {
        if (simTimer) clearInterval(simTimer);
        simTimer = null;
        if (!cancelled) onEnded(estDuration);
      }
    }, 250);
  };

  // 1. Check offline IndexedDB blob cache first
  const cachedBlobUrl = await getCachedAudioBlobUrl(sheikh.id, surahNumber, ayahNumber);
  if (cancelled) {
    if (cachedBlobUrl) URL.revokeObjectURL(cachedBlobUrl);
    return { stop: cleanup, pause: () => {}, resume: () => {}, setPlaybackRate: () => {} };
  }

  const candidateUrls: string[] = [];
  if (cachedBlobUrl) {
    objectUrlToRevoke = cachedBlobUrl;
    candidateUrls.push(cachedBlobUrl);
  } else {
    candidateUrls.push(...getAyahAudioUrls(sheikh, surahNumber, ayahNumber, globalAyahNumber));
  }

  const tryPlayUrl = (index: number) => {
    if (cancelled) return;
    if (index >= candidateUrls.length) {
      startSimulatedFallback();
      return;
    }

    const audio = new Audio(candidateUrls[index]);
    audio.playbackRate = playbackRate;
    activeAudio = audio;

    let settled = false;
    const loadGuard = setTimeout(() => {
      if (!settled && !cancelled) {
        settled = true;
        audio.pause();
        tryPlayUrl(index + 1);
      }
    }, 5500);

    audio.onloadedmetadata = () => {
      if (cancelled || settled) return;
      settled = true;
      clearTimeout(loadGuard);
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : estDuration;
      onStarted(false, dur / playbackRate);
      onProgress?.(0, dur / playbackRate);
    };

    audio.ontimeupdate = () => {
      if (cancelled) return;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : estDuration;
      onProgress?.(audio.currentTime / playbackRate, dur / playbackRate);
    };

    audio.onended = () => {
      clearTimeout(loadGuard);
      if (cancelled) return;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : estDuration;
      onEnded(dur / playbackRate);
    };

    audio.onerror = () => {
      clearTimeout(loadGuard);
      if (cancelled || settled) return;
      settled = true;
      tryPlayUrl(index + 1);
    };

    audio.play().catch(() => {
      clearTimeout(loadGuard);
      if (cancelled || settled) return;
      settled = true;
      tryPlayUrl(index + 1);
    });
  };

  tryPlayUrl(0);

  return {
    stop: cleanup,
    pause: () => {
      simPaused = true;
      if (activeAudio && !activeAudio.paused) {
        activeAudio.pause();
      }
    },
    resume: () => {
      simPaused = false;
      if (activeAudio && activeAudio.paused) {
        activeAudio.play().catch(() => {});
      }
    },
    setPlaybackRate: (rate: number) => {
      if (activeAudio) {
        activeAudio.playbackRate = rate;
      }
    },
  };
}
