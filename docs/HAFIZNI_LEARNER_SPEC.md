# حفظني (Hafizni) Learner Feature — Technical Requirements & UI Flow

## 1. Technical Requirements

### A. Reciter (Sheikh) Selection & Audio Pipeline
- **Reciter Catalog**: 14 renowned Qaris (`Murattal`, `Mujawwad`, and `Mu'allim` teaching styles) mapped to per-ayah MP3 endpoints (`EveryAyah` primary + `Islamic Network` fallback).
- **Offline-First Playback**: Audio engine checks IndexedDB (`hafidhni-offline-db` -> `audio_blobs`) by `${sheikhId}:${surahNumber}:${ayahNumber}` before falling back to network streaming. If offline and uncached, a word-count duration estimator drives a visual cadence timer.
- **Hot Reciter Switching**: Changing Sheikh during active playback immediately restarts the current Ayah with the newly selected reciter.

### B. Call-and-Response Pause Engine
- **Pause Modes**:
  - *Proportional (Auto)*: Multiplies the Sheikh's exact ayah audio duration by `1.0x`, `1.25x`, `1.5x`, or `2.0x` (clamped between `3s` and `60s`).
  - *Fixed Window*: Constant pause (`5s`, `8s`, `12s`, `18s`) independent of verse length.
- **Memorization Cadence**:
  - *Per-Ayah Repetition*: `1x`, `2x`, `3x`, `5x`, `7x`.
  - *Range Loop*: Configurable `[rangeStart, rangeEnd]` within the Surah.
  - *Cumulative Chaining (`الربط`)*: Sequences `[1], [1,2], [1,2,3]...` to connect memorized verses.
- **Audio Cues**: Web Audio API acoustic chimes signal the start of `user_turn` and transition back to `sheikh_reciting` for eyes-free / CarPlay safety.

### C. Listen-Record-Compare (Tajweed Improvement)
- **Capture**: Uses `navigator.mediaDevices.getUserMedia({ audio: true })` and `MediaRecorder` to record automatically during `user_turn`, releasing microphone tracks immediately upon turn completion.
- **Comparison**: Stores per-ayah recording `Blob` URLs in session state and exposes:
  - *Play Mine*: Isolated playback of the user's recitation.
  - *A/B Compare Tajweed*: Plays the Sheikh's reference Ayah followed immediately by the user's recorded Ayah for side-by-side Makharij, Madd, and Ghunnah evaluation.

### D. Hardware & Platform Integration
- **CarPlay / Android Auto**: `navigator.mediaSession` updates dashboard Now Playing metadata (Surah, Ayah, Sheikh, Recitation Turn countdown) and binds steering-wheel `play`, `pause`, `previoustrack`, `nexttrack`, `seekbackward` (Replay), and `seekforward` controls.
- **iOS & Android PWA**: Configured via `vite-plugin-pwa`, Workbox runtime caching, `apple-touch-icon.png`, and `PWAInstallButton`.

## 2. UI Flow
1. **Configure**: User selects a Surah (1–114), Sheikh, Translation language (7 languages), Pause mode (`Auto 1.5x` or `Fixed`), Repeats, and optionally toggles **Record** (Listen-Record-Compare).
2. **Sheikh Recites (`sheikh_reciting`)**: Active Ayah highlights in Emerald; audio plays from IndexedDB or CDN.
3. **User Recites (`user_turn`)**: Gentle chime sounds; status switches to Gold (`Your Turn — Recite Aloud Now`) with a live countdown bar. If **Record** is active, microphone captures the user's voice.
4. **Compare or Advance**: User can click **Stop & Next** early, let the timer complete, or use **A/B Compare Tajweed** to hear Sheikh vs. own recitation back-to-back.
5. **Drive Mode**: One tap on **Car Mode** switches to a high-contrast dark tarmac view with oversized `72px` controls synced with CarPlay / Android Auto.
