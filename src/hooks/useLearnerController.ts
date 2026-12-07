import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Ayah,
  LearnerConfig,
  LearnerRuntimeState,
  RecitationCheckResult,
  Sheikh,
  SurahMeta,
} from '../types/quran';
import {
  advanceToNextStep,
  buildLearnerQueue,
  computeActiveWordIndex,
  createInitialRuntimeState,
  DEFAULT_LEARNER_CONFIG,
  onSheikhRecitationEnded,
  stepBackward,
} from '../utils/learnerEngine';
import {
  AudioPlayHandle,
  playAyahRecitation,
  playCueChime,
  updateCarMediaSession,
} from '../utils/audioPlayer';
import { RecordingSession, startUserRecitationRecording } from '../utils/voiceRecorder';
import { compareRecitationTranscript } from '../utils/arabicMatching';
import {
  isSpeechRecognitionSupported,
  speakAudioFeedback,
  SpeechListenHandle,
  startArabicSpeechListener,
} from '../utils/speechLoop';

export function useLearnerController(params: {
  surahMeta: SurahMeta;
  ayahs: Ayah[];
  sheikh: Sheikh;
  audioOnlyCues?: boolean;
  carModeActive?: boolean;
  onRecitationChecked?: (
    surahNumber: number,
    ayahNumber: number,
    result: RecitationCheckResult
  ) => void;
}) {
  const {
    surahMeta,
    ayahs,
    sheikh,
    audioOnlyCues = false,
    carModeActive = false,
    onRecitationChecked,
  } = params;

  const [config, setConfig] = useState<LearnerConfig>(() => ({
    ...DEFAULT_LEARNER_CONFIG,
    rangeStart: 1,
    rangeEnd: surahMeta.totalAyahs,
  }));

  const [runtime, setRuntime] = useState<LearnerRuntimeState>(() =>
    createInitialRuntimeState(
      { ...DEFAULT_LEARNER_CONFIG, rangeStart: 1, rangeEnd: surahMeta.totalAyahs },
      surahMeta.totalAyahs
    )
  );

  const [recordingsByAyah, setRecordingsByAyah] = useState<Record<number, string>>({});
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [compareStatus, setCompareStatus] = useState<
    'idle' | 'playing_user' | 'ab_sheikh' | 'ab_user'
  >('idle');

  const audioHandleRef = useRef<AudioPlayHandle | null>(null);
  const pauseTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recorderRef = useRef<RecordingSession | null>(null);
  const speechRef = useRef<SpeechListenHandle | null>(null);
  const userPlaybackRef = useRef<HTMLAudioElement | null>(null);
  const pausedFromPhaseRef = useRef<'sheikh_reciting' | 'user_turn'>('sheikh_reciting');

  const configRef = useRef(config);
  configRef.current = config;
  const runtimeRef = useRef(runtime);
  runtimeRef.current = runtime;
  const ayahsRef = useRef(ayahs);
  ayahsRef.current = ayahs;
  const sheikhRef = useRef(sheikh);
  sheikhRef.current = sheikh;
  const surahMetaRef = useRef(surahMeta);
  surahMetaRef.current = surahMeta;
  const audioOnlyRef = useRef(audioOnlyCues);
  audioOnlyRef.current = audioOnlyCues;
  const carModeRef = useRef(carModeActive);
  carModeRef.current = carModeActive;
  const onRecitationCheckedRef = useRef(onRecitationChecked);
  onRecitationCheckedRef.current = onRecitationChecked;

  const evaluateTranscript = useCallback(
    (ayahNumber: number, transcriptText: string, speakVerdict = true) => {
      const targetAyah = ayahsRef.current.find((a) => a.numberInSurah === ayahNumber);
      if (!targetAyah || !transcriptText.trim()) return null;

      const surahNum = surahMetaRef.current.number;
      const result = compareRecitationTranscript(
        `${surahNum}:${ayahNumber}`,
        targetAyah.arabicText,
        transcriptText
      );
      setRuntime((prev) => ({
        ...prev,
        isListeningVoice: false,
        lastCheckResult: result,
      }));
      onRecitationCheckedRef.current?.(surahNum, ayahNumber, result);

      if (speakVerdict && (carModeRef.current || audioOnlyRef.current)) {
        speakAudioFeedback(
          result.verdict === 'continue'
            ? 'Good recitation. Continue.'
            : 'Please repeat that verse.'
        );
      }
      return result;
    },
    []
  );

  const stopActiveRecording = useCallback(async (saveForAyah?: number) => {
    const rec = recorderRef.current;
    if (!rec) return;
    recorderRef.current = null;
    if (saveForAyah !== undefined) {
      const url = await rec.stop();
      setRuntime((prev) => ({ ...prev, isRecordingUser: false }));
      if (url) {
        setRecordingsByAyah((prev) => ({ ...prev, [saveForAyah]: url }));
      }
    } else {
      rec.cancel();
      setRuntime((prev) => ({ ...prev, isRecordingUser: false }));
    }
  }, []);

  const stopActiveSpeech = useCallback(
    (evaluateForAyah?: number) => {
      const listener = speechRef.current;
      if (!listener) return;
      speechRef.current = null;
      if (evaluateForAyah !== undefined) {
        const collected = listener.stopAndCollect();
        setRuntime((prev) => ({ ...prev, isListeningVoice: false }));
        if (collected.trim()) {
          evaluateTranscript(evaluateForAyah, collected, true);
        }
      } else {
        listener.cancel();
        setRuntime((prev) => ({ ...prev, isListeningVoice: false }));
      }
    },
    [evaluateTranscript]
  );

  const stopCompareAudio = useCallback(() => {
    if (userPlaybackRef.current) {
      userPlaybackRef.current.pause();
      userPlaybackRef.current.src = '';
      userPlaybackRef.current = null;
    }
    setCompareStatus('idle');
  }, []);

  const clearTimersAndAudio = useCallback(() => {
    if (pauseTimerRef.current) {
      clearInterval(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (audioHandleRef.current) {
      audioHandleRef.current.stop();
      audioHandleRef.current = null;
    }
    stopActiveRecording();
    stopActiveSpeech();
    stopCompareAudio();
  }, [stopActiveRecording, stopActiveSpeech, stopCompareAudio]);

  // Reset range & recordings when Surah changes
  useEffect(() => {
    clearTimersAndAudio();
    setRecordingsByAyah({});
    setRecordingError(null);
    setVoiceNotice(null);
    setLiveTranscript('');
    setConfig((prev) => {
      const nextCfg: LearnerConfig = {
        ...prev,
        rangeStart: 1,
        rangeEnd: surahMeta.totalAyahs,
      };
      setRuntime(createInitialRuntimeState(nextCfg, surahMeta.totalAyahs, 1));
      return nextCfg;
    });
  }, [surahMeta.number, surahMeta.totalAyahs, clearTimersAndAudio]);

  const updateConfig = useCallback((patch: Partial<LearnerConfig>) => {
    if (patch.recordCompareEnabled === false) {
      setRecordingError(null);
    }
    if (patch.voiceCheckEnabled === false) {
      setVoiceNotice(null);
      setLiveTranscript('');
    }
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      if (next.rangeStart > next.rangeEnd) {
        next.rangeEnd = next.rangeStart;
      }
      if (audioHandleRef.current && patch.playbackRate) {
        audioHandleRef.current.setPlaybackRate(patch.playbackRate);
      }
      const queue = buildLearnerQueue(
        next.rangeStart,
        next.rangeEnd,
        surahMetaRef.current.totalAyahs,
        next.chainAccumulation
      );
      setRuntime((rt) => ({
        ...rt,
        queue,
        queueIndex: Math.min(rt.queueIndex, Math.max(0, queue.length - 1)),
        currentAyah: queue.includes(rt.currentAyah) ? rt.currentAyah : queue[0] ?? 1,
      }));
      return next;
    });
  }, []);

  const playStepRef = useRef<(state: LearnerRuntimeState) => void>(() => {});
  const voiceCommandActionRef = useRef<(cmd: 'repeat' | 'next' | 'pause') => void>(() => {});

  const startUserTurnCountdown = useCallback(
    async (nextState: LearnerRuntimeState) => {
      if (pauseTimerRef.current) {
        clearInterval(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      if (configRef.current.chimeEnabled) {
        playCueChime('your_turn');
      }
      if (audioOnlyRef.current) {
        speakAudioFeedback(`Your turn, Ayah ${nextState.currentAyah}`);
      }
      pausedFromPhaseRef.current = 'user_turn';

      let recordingStarted = false;
      if (configRef.current.recordCompareEnabled) {
        setRecordingError(null);
        const { session, error } = await startUserRecitationRecording();
        if (session) {
          recorderRef.current = session;
          recordingStarted = true;
        } else if (error) {
          setRecordingError(error);
        }
      }

      let listeningVoice = false;
      setLiveTranscript('');
      if (configRef.current.voiceCheckEnabled) {
        if (isSpeechRecognitionSupported()) {
          setVoiceNotice(null);
          speechRef.current = startArabicSpeechListener({
            onTranscriptUpdate: (t) => setLiveTranscript(t),
            onVoiceCommand: (cmd) => voiceCommandActionRef.current(cmd),
            onError: (msg) => setVoiceNotice(msg),
          });
          listeningVoice = true;
        } else {
          setVoiceNotice(
            'Browser microphone speech recognition is unavailable here; you can enter or test recitation text below.'
          );
        }
      }

      setRuntime({
        ...nextState,
        isRecordingUser: recordingStarted,
        isListeningVoice: listeningVoice,
        activeWordIndex: -1,
      });

      pauseTimerRef.current = setInterval(() => {
        setRuntime((prev) => {
          if (prev.phase !== 'user_turn') return prev;
          const nextRem = Number((prev.pauseRemainingSeconds - 0.25).toFixed(2));
          if (nextRem <= 0) {
            if (pauseTimerRef.current) {
              clearInterval(pauseTimerRef.current);
              pauseTimerRef.current = null;
            }
            if (configRef.current.chimeEnabled) {
              playCueChime('next_verse');
            }
            const finishedAyah = prev.currentAyah;
            const stepped = advanceToNextStep(prev, configRef.current);
            queueMicrotask(async () => {
              await stopActiveRecording(finishedAyah);
              stopActiveSpeech(finishedAyah);
              if (stepped.phase === 'sheikh_reciting') {
                playStepRef.current(stepped);
              }
            });
            return { ...stepped, isRecordingUser: false, isListeningVoice: false };
          }
          return { ...prev, pauseRemainingSeconds: nextRem };
        });
      }, 250);
    },
    [stopActiveRecording, stopActiveSpeech]
  );

  const playStep = useCallback(
    async (targetState: LearnerRuntimeState) => {
      clearTimersAndAudio();

      const targetAyah =
        ayahsRef.current.find((a) => a.numberInSurah === targetState.currentAyah) ||
        ayahsRef.current[0];

      if (!targetAyah) {
        setRuntime((rt) => ({ ...rt, phase: 'idle', activeWordIndex: -1 }));
        return;
      }

      pausedFromPhaseRef.current = 'sheikh_reciting';
      setRuntime({
        ...targetState,
        phase: 'loading',
        currentAyah: targetAyah.numberInSurah,
        isRecordingUser: false,
        isListeningVoice: false,
        activeWordIndex: -1,
      });

      const handle = await playAyahRecitation({
        sheikh: sheikhRef.current,
        surahNumber: surahMetaRef.current.number,
        ayahNumber: targetAyah.numberInSurah,
        globalAyahNumber: targetAyah.globalNumber,
        arabicText: targetAyah.arabicText,
        playbackRate: configRef.current.playbackRate,
        onStarted: (usingSimulated) => {
          setRuntime((prev) => ({
            ...prev,
            phase: 'sheikh_reciting',
            usingSimulatedAudio: usingSimulated,
            activeWordIndex: 0,
          }));
        },
        onProgress: (elapsedSec, durationSec) => {
          const wordIdx = computeActiveWordIndex(
            targetAyah.arabicText,
            elapsedSec,
            durationSec
          );
          setRuntime((prev) => {
            if (prev.phase !== 'sheikh_reciting' || prev.activeWordIndex === wordIdx) {
              return prev;
            }
            return { ...prev, activeWordIndex: wordIdx };
          });
        },
        onEnded: (durationSec) => {
          const latestRuntime = runtimeRef.current;
          const latestConfig = configRef.current;
          const afterEnd = onSheikhRecitationEnded(
            {
              ...latestRuntime,
              currentAyah: targetAyah.numberInSurah,
              activeWordIndex: -1,
            },
            latestConfig,
            durationSec,
            targetAyah.arabicText
          );

          if (afterEnd.phase === 'user_turn') {
            startUserTurnCountdown(afterEnd);
          } else if (afterEnd.phase === 'sheikh_reciting') {
            playStepRef.current(afterEnd);
          } else {
            setRuntime(afterEnd);
          }
        },
      });

      audioHandleRef.current = handle;
    },
    [clearTimersAndAudio, startUserTurnCountdown]
  );

  playStepRef.current = playStep;

  const playFromAyah = useCallback(
    (ayahNumber?: number) => {
      const targetAyah = ayahNumber ?? runtimeRef.current.currentAyah ?? 1;
      const queue = buildLearnerQueue(
        configRef.current.rangeStart,
        configRef.current.rangeEnd,
        surahMetaRef.current.totalAyahs,
        configRef.current.chainAccumulation
      );
      let idx = queue.indexOf(targetAyah);
      if (idx === -1) {
        const fullQueue = buildLearnerQueue(
          1,
          surahMetaRef.current.totalAyahs,
          surahMetaRef.current.totalAyahs,
          false
        );
        idx = Math.max(0, fullQueue.indexOf(targetAyah));
        playStep({
          phase: 'sheikh_reciting',
          queue: fullQueue,
          queueIndex: idx,
          currentAyah: targetAyah,
          currentRepeat: 1,
          pauseTotalSeconds: 0,
          pauseRemainingSeconds: 0,
          usingSimulatedAudio: false,
          isRecordingUser: false,
          isListeningVoice: false,
          activeWordIndex: -1,
          lastCheckResult: runtimeRef.current.lastCheckResult,
        });
        return;
      }

      playStep({
        phase: 'sheikh_reciting',
        queue,
        queueIndex: idx,
        currentAyah: targetAyah,
        currentRepeat: 1,
        pauseTotalSeconds: 0,
        pauseRemainingSeconds: 0,
        usingSimulatedAudio: false,
        isRecordingUser: false,
        isListeningVoice: false,
        activeWordIndex: -1,
        lastCheckResult: runtimeRef.current.lastCheckResult,
      });
    },
    [playStep]
  );

  const togglePlayPause = useCallback(() => {
    const rt = runtimeRef.current;
    if (rt.phase === 'idle') {
      playFromAyah(rt.currentAyah || 1);
      return;
    }
    if (rt.phase === 'paused') {
      if (pausedFromPhaseRef.current === 'user_turn' && rt.pauseRemainingSeconds > 0) {
        startUserTurnCountdown({ ...rt, phase: 'user_turn' });
      } else {
        setRuntime((prev) => ({ ...prev, phase: 'sheikh_reciting' }));
        if (audioHandleRef.current) {
          audioHandleRef.current.resume();
        } else {
          playStep(rt);
        }
      }
      return;
    }

    if (rt.phase === 'user_turn') {
      pausedFromPhaseRef.current = 'user_turn';
      if (pauseTimerRef.current) {
        clearInterval(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      stopActiveRecording(rt.currentAyah);
      stopActiveSpeech(rt.currentAyah);
      setRuntime((prev) => ({
        ...prev,
        phase: 'paused',
        isRecordingUser: false,
        isListeningVoice: false,
        activeWordIndex: -1,
      }));
    } else {
      pausedFromPhaseRef.current = 'sheikh_reciting';
      audioHandleRef.current?.pause();
      setRuntime((prev) => ({ ...prev, phase: 'paused' }));
    }
  }, [playFromAyah, playStep, startUserTurnCountdown, stopActiveRecording, stopActiveSpeech]);

  const stop = useCallback(() => {
    clearTimersAndAudio();
    setRuntime((prev) => ({
      ...prev,
      phase: 'idle',
      pauseTotalSeconds: 0,
      pauseRemainingSeconds: 0,
      isRecordingUser: false,
      isListeningVoice: false,
      activeWordIndex: -1,
    }));
  }, [clearTimersAndAudio]);

  const skipToNext = useCallback(async () => {
    const finishedAyah = runtimeRef.current.currentAyah;
    await stopActiveRecording(finishedAyah);
    stopActiveSpeech(finishedAyah);
    const stepped = advanceToNextStep(
      { ...runtimeRef.current, currentRepeat: configRef.current.repeatPerAyah },
      configRef.current
    );
    if (stepped.phase === 'sheikh_reciting') {
      playStep(stepped);
    } else {
      stop();
    }
  }, [playStep, stop, stopActiveRecording, stopActiveSpeech]);

  const skipToPrev = useCallback(() => {
    const prev = stepBackward(runtimeRef.current);
    playStep(prev);
  }, [playStep]);

  const replayCurrentAyah = useCallback(() => {
    playStep({
      ...runtimeRef.current,
      phase: 'sheikh_reciting',
      pauseTotalSeconds: 0,
      pauseRemainingSeconds: 0,
      isRecordingUser: false,
      isListeningVoice: false,
      activeWordIndex: -1,
    });
  }, [playStep]);

  voiceCommandActionRef.current = (cmd) => {
    if (cmd === 'repeat') {
      replayCurrentAyah();
    } else if (cmd === 'next') {
      skipToNext();
    } else if (cmd === 'pause') {
      togglePlayPause();
    }
  };

  const submitVoiceTranscriptCheck = useCallback(
    (transcriptText: string) => {
      return evaluateTranscript(runtimeRef.current.currentAyah, transcriptText, true);
    },
    [evaluateTranscript]
  );

  const playUserRecording = useCallback(
    (ayahNumber: number) => {
      const url = recordingsByAyah[ayahNumber];
      if (!url) return;
      stop();
      stopCompareAudio();
      const audio = new Audio(url);
      userPlaybackRef.current = audio;
      setCompareStatus('playing_user');
      audio.onended = () => setCompareStatus('idle');
      audio.onerror = () => setCompareStatus('idle');
      audio.play().catch(() => setCompareStatus('idle'));
    },
    [recordingsByAyah, stop, stopCompareAudio]
  );

  const runSideBySideCompare = useCallback(
    async (ayahNumber: number) => {
      const userUrl = recordingsByAyah[ayahNumber];
      const targetAyah = ayahsRef.current.find((a) => a.numberInSurah === ayahNumber);
      if (!userUrl || !targetAyah) return;

      stop();
      stopCompareAudio();
      setCompareStatus('ab_sheikh');

      const handle = await playAyahRecitation({
        sheikh: sheikhRef.current,
        surahNumber: surahMetaRef.current.number,
        ayahNumber: targetAyah.numberInSurah,
        globalAyahNumber: targetAyah.globalNumber,
        arabicText: targetAyah.arabicText,
        playbackRate: configRef.current.playbackRate,
        onStarted: () => {},
        onEnded: () => {
          setCompareStatus('ab_user');
          const audio = new Audio(userUrl);
          userPlaybackRef.current = audio;
          audio.onended = () => setCompareStatus('idle');
          audio.onerror = () => setCompareStatus('idle');
          audio.play().catch(() => setCompareStatus('idle'));
        },
      });
      audioHandleRef.current = handle;
    },
    [recordingsByAyah, stop, stopCompareAudio]
  );

  const clearRecording = useCallback(
    (ayahNumber: number) => {
      stopCompareAudio();
      setRecordingsByAyah((prev) => {
        const next = { ...prev };
        if (next[ayahNumber]) {
          URL.revokeObjectURL(next[ayahNumber]);
          delete next[ayahNumber];
        }
        return next;
      });
    },
    [stopCompareAudio]
  );

  const prevSheikhIdRef = useRef(sheikh.id);
  useEffect(() => {
    if (prevSheikhIdRef.current !== sheikh.id) {
      prevSheikhIdRef.current = sheikh.id;
      if (
        runtimeRef.current.phase === 'sheikh_reciting' ||
        runtimeRef.current.phase === 'loading'
      ) {
        playStep(runtimeRef.current);
      }
    }
  }, [sheikh.id, playStep]);

  useEffect(() => {
    const phaseLabel =
      runtime.phase === 'user_turn'
        ? `Your Turn to Recite (${Math.ceil(runtime.pauseRemainingSeconds)}s)`
        : runtime.phase === 'sheikh_reciting'
          ? 'Sheikh Reciting'
          : 'Ready';

    const isPlaying =
      runtime.phase === 'sheikh_reciting' ||
      runtime.phase === 'user_turn' ||
      runtime.phase === 'loading';

    updateCarMediaSession(
      surahMeta,
      runtime.currentAyah,
      sheikh,
      phaseLabel,
      isPlaying,
      {
        onPlay: () => {
          if (runtimeRef.current.phase === 'idle' || runtimeRef.current.phase === 'paused') {
            togglePlayPause();
          }
        },
        onPause: () => {
          if (
            runtimeRef.current.phase === 'sheikh_reciting' ||
            runtimeRef.current.phase === 'user_turn'
          ) {
            togglePlayPause();
          }
        },
        onPrev: skipToPrev,
        onNext: skipToNext,
        onReplay: replayCurrentAyah,
      }
    );
  }, [
    surahMeta,
    sheikh,
    runtime.currentAyah,
    runtime.phase,
    runtime.pauseRemainingSeconds,
    togglePlayPause,
    skipToPrev,
    skipToNext,
    replayCurrentAyah,
  ]);

  useEffect(() => clearTimersAndAudio, [clearTimersAndAudio]);

  return {
    config,
    runtime,
    recordingsByAyah,
    recordingError,
    voiceNotice,
    liveTranscript,
    compareStatus,
    updateConfig,
    playFromAyah,
    togglePlayPause,
    stop,
    skipToNext,
    skipToPrev,
    replayCurrentAyah,
    submitVoiceTranscriptCheck,
    playUserRecording,
    runSideBySideCompare,
    clearRecording,
    stopCompareAudio,
  };
}
