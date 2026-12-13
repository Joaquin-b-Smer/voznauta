import { applyVoicePunctuation } from './textProcessing';
import { WHISPER_SAMPLE_RATE } from './audioProcessor';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
}

/**
 * Mode A: Instant Live Dictation via Web Speech API (zero download, real-time interim preview).
 */
export class InstantDictationController {
  private recognition: SpeechRecognitionInstance | null = null;
  private isRunning = false;
  private lang = 'es-AR';
  private voiceCommands = true;
  private startedAt = 0;

  public static isSupported(): boolean {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  }

  public start(options: {
    lang: string;
    voiceCommands: boolean;
    onFinalText: (text: string, elapsedSec: number) => void;
    onInterimText: (text: string) => void;
    onError: (code: string) => void;
    onStopped?: () => void;
  }): void {
    this.stop();

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      options.onError('unsupported');
      return;
    }

    this.lang = options.lang;
    this.voiceCommands = options.voiceCommands;
    this.isRunning = true;
    this.startedAt = performance.now();

    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = this.lang;

    rec.onresult = (event) => {
      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalChunk += piece;
        } else {
          interim += piece;
        }
      }

      if (finalChunk.trim()) {
        const processed = this.voiceCommands
          ? applyVoicePunctuation(finalChunk.trim(), this.lang)
          : finalChunk.trim();
        const elapsed = (performance.now() - this.startedAt) / 1000;
        options.onFinalText(processed, elapsed);
      }
      options.onInterimText(interim.trim());
    };

    rec.onerror = (ev) => {
      if (ev.error === 'no-speech' || ev.error === 'aborted') return;
      options.onError(ev.error || 'unknown');
    };

    rec.onend = () => {
      // Auto-restart on silence timeout if user hasn't explicitly stopped
      if (this.isRunning) {
        try {
          rec.start();
        } catch {
          this.isRunning = false;
          options.onStopped?.();
        }
      } else {
        options.onStopped?.();
      }
    };

    this.recognition = rec;
    rec.start();
  }

  public stop(): void {
    this.isRunning = false;
    if (this.recognition) {
      try {
        this.recognition.onend = null;
        this.recognition.stop();
      } catch {
        // ignore
      }
      this.recognition = null;
    }
  }
}

/**
 * Mode B: 100% Private Local Dictation (Mic + local VAD chunker -> Local Whisper).
 * Works in Firefox/Brave and completely offline once Whisper model is cached!
 */
export class PrivateChunkedDictationController {
  private audioCtx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private buffers: Float32Array[] = [];
  private totalSamples = 0;
  private silenceMs = 0;
  private hasSpeechInBuffer = false;
  private startedAt = 0;
  private running = false;
  private sampleRate = 16000;

  public async start(options: {
    onAudioChunk: (pcm16k: Float32Array, chunkStartSec: number, chunkDurationSec: number) => void;
    onLevel?: (level: number) => void;
  }): Promise<void> {
    this.stop();

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    this.stream = stream;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx({ sampleRate: WHISPER_SAMPLE_RATE });
    this.audioCtx = ctx;
    this.sampleRate = ctx.sampleRate;

    const source = ctx.createMediaStreamSource(stream);
    const processor = ctx.createScriptProcessor(4096, 1, 1);
    this.processor = processor;
    this.running = true;
    this.startedAt = performance.now();
    this.buffers = [];
    this.totalSamples = 0;
    this.silenceMs = 0;
    this.hasSpeechInBuffer = false;

    const flushBuffer = () => {
      if (!this.hasSpeechInBuffer || this.totalSamples < this.sampleRate * 0.45) {
        this.buffers = [];
        this.totalSamples = 0;
        this.hasSpeechInBuffer = false;
        return;
      }

      const combined = new Float32Array(this.totalSamples);
      let offset = 0;
      for (const b of this.buffers) {
        combined.set(b, offset);
        offset += b.length;
      }

      const pcm16k =
        this.sampleRate === WHISPER_SAMPLE_RATE
          ? combined
          : downsampleLinear(combined, this.sampleRate, WHISPER_SAMPLE_RATE);

      const durSec = pcm16k.length / WHISPER_SAMPLE_RATE;
      const nowSec = (performance.now() - this.startedAt) / 1000;
      const startSec = Math.max(0, nowSec - durSec);

      this.buffers = [];
      this.totalSamples = 0;
      this.hasSpeechInBuffer = false;
      this.silenceMs = 0;

      options.onAudioChunk(pcm16k, startSec, durSec);
    };

    processor.onaudioprocess = (ev) => {
      if (!this.running) return;
      const input = ev.inputBuffer.getChannelData(0);
      const copy = new Float32Array(input);

      let sumSq = 0;
      for (let i = 0; i < copy.length; i++) {
        sumSq += copy[i] * copy[i];
      }
      const rms = Math.sqrt(sumSq / copy.length);
      options.onLevel?.(Math.min(1, rms * 5.5));

      const blockMs = (copy.length / this.sampleRate) * 1000;
      const isSpeaking = rms > 0.014;

      if (isSpeaking) {
        this.hasSpeechInBuffer = true;
        this.silenceMs = 0;
        this.buffers.push(copy);
        this.totalSamples += copy.length;
      } else if (this.hasSpeechInBuffer) {
        this.silenceMs += blockMs;
        this.buffers.push(copy);
        this.totalSamples += copy.length;
      }

      const bufferedSec = this.totalSamples / this.sampleRate;
      // Flush after ~1.1s of pause or max 10s utterance
      if ((this.hasSpeechInBuffer && this.silenceMs >= 1100) || bufferedSec >= 10) {
        flushBuffer();
      }
    };

    source.connect(processor);
    processor.connect(ctx.destination);
  }

  public stop(flushFinal?: (pcm16k: Float32Array, startSec: number, durSec: number) => void): void {
    this.running = false;
    if (flushFinal && this.hasSpeechInBuffer && this.totalSamples > this.sampleRate * 0.4) {
      const combined = new Float32Array(this.totalSamples);
      let offset = 0;
      for (const b of this.buffers) {
        combined.set(b, offset);
        offset += b.length;
      }
      const pcm16k =
        this.sampleRate === WHISPER_SAMPLE_RATE
          ? combined
          : downsampleLinear(combined, this.sampleRate, WHISPER_SAMPLE_RATE);
      const durSec = pcm16k.length / WHISPER_SAMPLE_RATE;
      const nowSec = (performance.now() - this.startedAt) / 1000;
      flushFinal(pcm16k, Math.max(0, nowSec - durSec), durSec);
    }

    if (this.processor) {
      this.processor.disconnect();
      this.processor.onaudioprocess = null;
      this.processor = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => undefined);
      this.audioCtx = null;
    }
    this.buffers = [];
    this.totalSamples = 0;
  }
}

function downsampleLinear(input: Float32Array, srcRate: number, targetRate: number): Float32Array {
  if (srcRate === targetRate) return input;
  const ratio = srcRate / targetRate;
  const newLen = Math.max(1, Math.round(input.length / ratio));
  const out = new Float32Array(newLen);
  for (let i = 0; i < newLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = input[idx] ?? 0;
    const b = input[Math.min(idx + 1, input.length - 1)] ?? a;
    out[i] = a + (b - a) * frac;
  }
  return out;
}
