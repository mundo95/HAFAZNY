interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor());
}

export interface SpeechListenHandle {
  stopAndCollect: () => string;
  cancel: () => void;
}

export function startArabicSpeechListener(params: {
  onTranscriptUpdate: (transcript: string) => void;
  onVoiceCommand?: (command: 'repeat' | 'next' | 'pause') => void;
  onError?: (msg: string) => void;
}): SpeechListenHandle {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    params.onError?.('On-device speech recognition is unavailable in this browser.');
    return {
      stopAndCollect: () => '',
      cancel: () => {},
    };
  }

  const recognition = new Ctor();
  recognition.lang = 'ar-SA';
  recognition.continuous = true;
  recognition.interimResults = true;

  let latestTranscript = '';
  let stopped = false;

  recognition.onresult = (event) => {
    let combined = '';
    for (let i = 0; i < event.results.length; i++) {
      combined += `${event.results[i][0]?.transcript || ''} `;
    }
    latestTranscript = combined.trim();
    params.onTranscriptUpdate(latestTranscript);

    const lower = latestTranscript.toLowerCase();
    if (params.onVoiceCommand) {
      if (lower.includes('repeat') || latestTranscript.includes('أعد')) {
        params.onVoiceCommand('repeat');
      } else if (lower.includes('next') || latestTranscript.includes('التالي')) {
        params.onVoiceCommand('next');
      } else if (lower.includes('pause') || latestTranscript.includes('توقف')) {
        params.onVoiceCommand('pause');
      }
    }
  };

  recognition.onerror = (ev) => {
    if (!stopped && ev.error !== 'no-speech' && ev.error !== 'aborted') {
      params.onError?.(`Speech recognition notice: ${ev.error}`);
    }
  };

  try {
    recognition.start();
  } catch {
    // ignore start collisions
  }

  return {
    stopAndCollect: () => {
      stopped = true;
      try {
        recognition.stop();
      } catch {
        // ignore
      }
      return latestTranscript;
    },
    cancel: () => {
      stopped = true;
      try {
        recognition.abort();
      } catch {
        // ignore
      }
    },
  };
}

/**
 * Speaks concise eyes-free feedback for Car Mode and Blind/Accessibility mode.
 */
export function speakAudioFeedback(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.0;
    utter.pitch = 1.0;
    utter.volume = 0.85;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speechSynthesis failures
  }
}
