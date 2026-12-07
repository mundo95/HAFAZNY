export interface RecordingSession {
  stop: () => Promise<string | null>;
  cancel: () => void;
}

export async function startUserRecitationRecording(): Promise<{
  session: RecordingSession | null;
  error: string | null;
}> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia ||
    typeof MediaRecorder === 'undefined'
  ) {
    return {
      session: null,
      error: 'Microphone recording is not supported in this browser.',
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream);

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunks.push(e.data);
      }
    };

    recorder.start();

    const releaseStream = () => {
      stream.getTracks().forEach((track) => track.stop());
    };

    return {
      session: {
        stop: () =>
          new Promise<string | null>((resolve) => {
            if (recorder.state === 'inactive') {
              releaseStream();
              resolve(null);
              return;
            }
            recorder.onstop = () => {
              releaseStream();
              if (chunks.length === 0) {
                resolve(null);
                return;
              }
              const blob = new Blob(chunks, {
                type: recorder.mimeType || 'audio/webm',
              });
              resolve(URL.createObjectURL(blob));
            };
            recorder.stop();
          }),
        cancel: () => {
          try {
            if (recorder.state !== 'inactive') {
              recorder.stop();
            }
          } catch {
            // ignore
          }
          releaseStream();
        },
      },
      error: null,
    };
  } catch {
    return {
      session: null,
      error: 'Microphone access was denied or unavailable.',
    };
  }
}
