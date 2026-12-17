'use client';

import { dispatchActiveMediaPing } from '@/lib/events/student-events';

export interface MicLevelFrame {
  /** Normalized overall microphone volume in [0, 1]. */
  volume: number;
  /** 16 normalized bar heights in [0, 1] for live meters and waveforms. */
  bars: number[];
}

export interface AudioVadTelemetry {
  phonationRatio: number;
  longPauseCount: number;
  sampledFrames: number;
}

export interface RecordedAudioResult {
  blob: Blob;
  mimeType: string;
  durationSec: number;
  vadTelemetry?: AudioVadTelemetry;
}

export interface MicLevelMonitor {
  stop: () => void;
}

export interface AudioRecorderStartOptions {
  onLevels?: (frame: MicLevelFrame) => void;
}

export interface AudioRecorderController {
  start: (options?: AudioRecorderStartOptions) => Promise<void>;
  stop: () => Promise<RecordedAudioResult>;
  cancel: () => void;
  getLastBlob: () => RecordedAudioResult | null;
  clearLastBlob: () => void;
  isRecording: () => boolean;
}

const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
] as const;

const TARGET_AUDIO_BITS_PER_SECOND = 24_000;
const SEGMENT_COUNT = 16;
const FRAME_INTERVAL_MS = 55; // ~18fps, gentle on shared school-lab CPUs
const ACTIVE_MEDIA_PING_INTERVAL_MS = 5_000;
const LONG_PAUSE_FRAME_THRESHOLD = 12; // 12 * 55ms = 660ms (> 650ms hesitation)

function computeAudioVadTelemetry(
  frameVolumes: readonly number[]
): AudioVadTelemetry | undefined {
  const sampledFrames = frameVolumes.length;
  if (sampledFrames < 10) {
    return undefined;
  }

  const calibrationSlice = frameVolumes.slice(0, 6).sort((a, b) => a - b);
  const noiseFloor = calibrationSlice[1] ?? calibrationSlice[0] ?? 0;
  const speechThreshold = Math.min(0.28, Math.max(0.085, noiseFloor + 0.055));

  let firstVoicedIdx = -1;
  let lastVoicedIdx = -1;
  for (let i = 0; i < sampledFrames; i += 1) {
    if ((frameVolumes[i] ?? 0) >= speechThreshold) {
      if (firstVoicedIdx === -1) firstVoicedIdx = i;
      lastVoicedIdx = i;
    }
  }

  if (firstVoicedIdx === -1 || lastVoicedIdx < firstVoicedIdx) {
    return {
      phonationRatio: 0,
      longPauseCount: Math.floor(sampledFrames / LONG_PAUSE_FRAME_THRESHOLD),
      sampledFrames,
    };
  }

  let voicedCount = 0;
  let longPauseCount = 0;
  let currentUnvoicedRun = 0;
  const activeSpan = lastVoicedIdx - firstVoicedIdx + 1;

  for (let i = firstVoicedIdx; i <= lastVoicedIdx; i += 1) {
    if ((frameVolumes[i] ?? 0) >= speechThreshold) {
      voicedCount += 1;
      if (currentUnvoicedRun >= LONG_PAUSE_FRAME_THRESHOLD) {
        longPauseCount += 1;
      }
      currentUnvoicedRun = 0;
    } else {
      currentUnvoicedRun += 1;
    }
  }

  const phonationRatio = Number((voicedCount / activeSpan).toFixed(3));
  return {
    phonationRatio,
    longPauseCount,
    sampledFrames,
  };
}

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

export function createBrowserAudioContext(): AudioContext {
  if (typeof window === 'undefined') {
    throw new Error('AudioContext is only available in the browser.');
  }

  const AudioCtx =
    window.AudioContext ??
    (window as WindowWithWebkitAudio).webkitAudioContext;

  if (!AudioCtx) {
    throw new Error('Web Audio API is not supported in this browser.');
  }

  return new AudioCtx();
}

export function pickSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') {
    return '';
  }

  for (const mimeType of PREFERRED_MIME_TYPES) {
    if (
      typeof MediaRecorder.isTypeSupported === 'function' &&
      MediaRecorder.isTypeSupported(mimeType)
    ) {
      return mimeType;
    }
  }

  return '';
}

function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      // Track may already be ended.
    }
  }
}

/**
 * Maps browser microphone / MediaRecorder errors into calm, plain-English
 * school-lab troubleshooting guidance suitable for teenagers on budget headsets.
 */
export function mapAudioError(error: unknown): string {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return 'Microphone recording is not supported in this browser or requires a secure (HTTPS) connection. Ask your lab teacher to open SpeakUp by Mualim in Chrome or Edge.';
  }

  const name =
    error && typeof error === 'object' && 'name' in error && typeof error.name === 'string'
      ? error.name
      : '';
  const message =
    error instanceof Error ? error.message.toLowerCase() : '';

  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    name === 'SecurityError'
  ) {
    return 'Microphone permission was blocked. Click the lock or microphone icon next to the browser address bar, choose "Allow", and try again.';
  }

  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone was detected on this computer. Check that your headset plug or USB cable is firmly connected and not loose.';
  }

  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your microphone could not be started — another tab may be using it, or the headset cable inline mute switch may be turned on. Check the mute switch and try again.';
  }

  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return 'This computer’s headset settings could not be matched. Try unplugging and reconnecting your headset, or switch to the default microphone in browser settings.';
  }

  if (message.includes('mediarecorder')) {
    return 'Audio recording is unavailable in this browser version. Please use an up-to-date Chrome, Edge, or Firefox browser in the computer lab.';
  }

  return 'Could not access your microphone. Check your headset cable’s inline mute switch and browser microphone permission, then try again.';
}

/**
 * Real-time microphone input monitor powered by Web Audio API AnalyserNode.
 * Emits normalized 0..1 volume + 16-segment bar levels at ~18fps.
 */
export function createMicLevelMonitor(
  stream: MediaStream,
  onLevels: (frame: MicLevelFrame) => void
): MicLevelMonitor {
  let audioCtx: AudioContext | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let analyser: AnalyserNode | null = null;
  let rafId: number | null = null;
  let stopped = false;
  let lastEmitTs = 0;

  try {
    audioCtx = createBrowserAudioContext();
    source = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    source.connect(analyser);

    const freqData = new Uint8Array(analyser.frequencyBinCount);

    const tick = (now: number) => {
      if (stopped || !analyser) return;

      if (now - lastEmitTs >= FRAME_INTERVAL_MS) {
        lastEmitTs = now;
        analyser.getByteFrequencyData(freqData);

        // Focus on human speech frequency bins (lower 48 bins cover ~0–4.5kHz)
        const usableBins = Math.min(freqData.length, 48);
        const binGroupSize = Math.max(1, Math.floor(usableBins / SEGMENT_COUNT));
        const bars: number[] = [];
        let volumeSum = 0;

        for (let seg = 0; seg < SEGMENT_COUNT; seg += 1) {
          let sum = 0;
          const start = seg * binGroupSize;
          for (let offset = 0; offset < binGroupSize; offset += 1) {
            sum += freqData[start + offset] ?? 0;
          }
          const avg = sum / binGroupSize / 255;
          // Boost mild lab headset speech slightly for clear visual feedback
          const normalized = Math.min(1, Math.pow(avg * 1.45, 0.85));
          bars.push(normalized);
          volumeSum += normalized;
        }

        const volume = Math.min(1, volumeSum / SEGMENT_COUNT);
        onLevels({ volume, bars });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
  } catch {
    onLevels({ volume: 0, bars: new Array<number>(SEGMENT_COUNT).fill(0) });
  }

  return {
    stop() {
      if (stopped) return;
      stopped = true;

      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }

      try {
        source?.disconnect();
      } catch {
        // Ignore disconnect errors.
      }
      try {
        analyser?.disconnect();
      } catch {
        // Ignore disconnect errors.
      }
      source = null;
      analyser = null;

      if (audioCtx && audioCtx.state !== 'closed') {
        void audioCtx.close().catch(() => undefined);
      }
      audioCtx = null;
    },
  };
}

/**
 * Factory for a low-bandwidth MediaRecorder controller optimized for Pakistani
 * school computer labs (audio/webm;codecs=opus @ 24kbps, deterministic cleanup,
 * and last-recording retention for Wi-Fi upload retries).
 */
export function createAudioRecorder(): AudioRecorderController {
  let mediaRecorder: MediaRecorder | null = null;
  let mediaStream: MediaStream | null = null;
  let levelMonitor: MicLevelMonitor | null = null;
  let chunks: Blob[] = [];
  let vadFrameVolumes: number[] = [];
  let startedAtMs = 0;
  let activeMimeType = '';
  let lastRecording: RecordedAudioResult | null = null;
  let recording = false;
  let lastMediaPingMs = 0;

  const emitThrottledMediaPing = () => {
    if (!mediaRecorder || mediaRecorder.state !== 'recording') return;
    const now = Date.now();
    if (now - lastMediaPingMs >= ACTIVE_MEDIA_PING_INTERVAL_MS) {
      lastMediaPingMs = now;
      dispatchActiveMediaPing();
    }
  };

  const cleanupResources = () => {
    recording = false;

    if (levelMonitor) {
      levelMonitor.stop();
      levelMonitor = null;
    }

    if (mediaRecorder) {
      mediaRecorder.ondataavailable = null;
      mediaRecorder.onerror = null;
      mediaRecorder.onstop = null;
      mediaRecorder = null;
    }

    stopMediaStream(mediaStream);
    mediaStream = null;
  };

  return {
    async start(options?: AudioRecorderStartOptions) {
      if (recording) {
        return;
      }

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        throw new Error(
          'MediaDevices.getUserMedia is not available in this browser.'
        );
      }

      if (typeof MediaRecorder === 'undefined') {
        throw new Error('MediaRecorder is not supported in this browser.');
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        mediaStream = stream;

        const mimeType = pickSupportedAudioMimeType();
        activeMimeType = mimeType;

        const recorderOptions: MediaRecorderOptions = {
          audioBitsPerSecond: TARGET_AUDIO_BITS_PER_SECOND,
          ...(mimeType ? { mimeType } : {}),
        };

        let recorder: MediaRecorder;
        try {
          recorder = new MediaRecorder(stream, recorderOptions);
        } catch {
          // Graceful fallback if a browser rejects audioBitsPerSecond
          recorder = mimeType
            ? new MediaRecorder(stream, { mimeType })
            : new MediaRecorder(stream);
        }

        mediaRecorder = recorder;
        chunks = [];
        vadFrameVolumes = [];
        startedAtMs = Date.now();
        recording = true;

        recorder.ondataavailable = (event: BlobEvent) => {
          if (event.data && event.data.size > 0) {
            chunks.push(event.data);
          }
          emitThrottledMediaPing();
        };

        recorder.onerror = () => {
          vadFrameVolumes = [];
          cleanupResources();
        };

        const onLevels = options?.onLevels;
        levelMonitor = createMicLevelMonitor(stream, (frame) => {
          vadFrameVolumes.push(frame.volume);
          emitThrottledMediaPing();
          if (onLevels) {
            onLevels(frame);
          }
        });

        recorder.start(250);
        lastMediaPingMs = Date.now();
        dispatchActiveMediaPing();
      } catch (error) {
        cleanupResources();
        throw error;
      }
    },

    async stop(): Promise<RecordedAudioResult> {
      const recorder = mediaRecorder;
      if (!recorder || !recording) {
        cleanupResources();
        throw new Error('Audio recorder is not currently recording.');
      }

      const elapsedMs = Math.max(0, Date.now() - startedAtMs);
      const durationSec = Math.max(0, Math.round(elapsedMs / 1000));

      return new Promise<RecordedAudioResult>((resolve, reject) => {
        const finalize = () => {
          const resolvedMime =
            recorder.mimeType || activeMimeType || 'audio/webm';
          const blob = new Blob(chunks, { type: resolvedMime });
          const vadTelemetry = computeAudioVadTelemetry(vadFrameVolumes);
          const result: RecordedAudioResult = {
            blob,
            mimeType: resolvedMime,
            durationSec,
            ...(vadTelemetry ? { vadTelemetry } : {}),
          };
          lastRecording = result;
          chunks = [];
          vadFrameVolumes = [];
          cleanupResources();
          resolve(result);
        };

        recorder.onstop = finalize;
        recorder.onerror = () => {
          chunks = [];
          cleanupResources();
          reject(new Error('Recording failed while stopping microphone.'));
        };

        try {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          } else {
            finalize();
          }
        } catch (error) {
          chunks = [];
          cleanupResources();
          reject(error);
        }
      });
    },

    cancel() {
      const recorder = mediaRecorder;
      chunks = [];
      vadFrameVolumes = [];

      if (recorder && recorder.state !== 'inactive') {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        recorder.onerror = null;
        try {
          recorder.stop();
        } catch {
          // Ignore stop errors during cancel.
        }
      }

      cleanupResources();
    },

    getLastBlob() {
      return lastRecording;
    },

    clearLastBlob() {
      lastRecording = null;
    },

    isRecording() {
      return recording;
    },
  };
}
