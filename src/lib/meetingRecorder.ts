export type RecordingMode = 'mic' | 'meeting-stereo';

export interface RecordingLevels {
  mic: number;    // 0..1
  system: number; // 0..1
}

export interface CompletedRecording {
  blob: Blob;
  mimeType: string;
  durationSec: number;
  isStereoMeeting: boolean;
}

/**
 * Local Audio & Meeting Recorder (Mic-only OR Tab/System + Mic Stereo Split).
 * In 'meeting-stereo' mode, routes Microphone -> Left Channel (0) and Tab/System Audio -> Right Channel (1)
 * via Web Audio ChannelMergerNode so VozNauta can separate "Vos" vs "Reunión" 100% locally with zero bots!
 */
export class MeetingRecorder {
  private audioCtx: AudioContext | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private streams: MediaStream[] = [];
  private chunks: Blob[] = [];
  private startTime = 0;
  private pausedAccumMs = 0;
  private pauseStartedAt = 0;
  private rafId: number | null = null;
  private mode: RecordingMode = 'mic';
  private micAnalyser: AnalyserNode | null = null;
  private sysAnalyser: AnalyserNode | null = null;
  private mimeType = 'audio/webm';

  public async start(
    mode: RecordingMode,
    onLevels?: (levels: RecordingLevels) => void,
    onExternalStop?: () => void
  ): Promise<void> {
    this.cleanup();
    this.mode = mode;
    this.chunks = [];
    this.pausedAccumMs = 0;
    this.pauseStartedAt = 0;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.audioCtx = ctx;

    const micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    this.streams.push(micStream);

    const dest = ctx.createMediaStreamDestination();
    dest.channelCount = mode === 'meeting-stereo' ? 2 : 1;

    const micSource = ctx.createMediaStreamSource(micStream);
    const micAnalyser = ctx.createAnalyser();
    micAnalyser.fftSize = 256;
    micSource.connect(micAnalyser);
    this.micAnalyser = micAnalyser;

    if (mode === 'meeting-stereo') {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        } as MediaTrackConstraints,
      });

      const sysAudioTracks = displayStream.getAudioTracks();
      if (sysAudioTracks.length === 0) {
        displayStream.getTracks().forEach((t) => t.stop());
        micStream.getTracks().forEach((t) => t.stop());
        throw new Error('NO_SYSTEM_AUDIO');
      }

      // Stop video track immediately once we verify audio — wait: in Chrome stopping video track may stop capture;
      // instead listen to onended on audio track cleanly
      sysAudioTracks[0].addEventListener('ended', () => {
        onExternalStop?.();
      });

      this.streams.push(displayStream);

      const sysAudioOnly = new MediaStream(sysAudioTracks);
      const sysSource = ctx.createMediaStreamSource(sysAudioOnly);
      const sysAnalyser = ctx.createAnalyser();
      sysAnalyser.fftSize = 256;
      sysSource.connect(sysAnalyser);
      this.sysAnalyser = sysAnalyser;

      // Stereo split: Left (0) = Mic ("Vos"), Right (1) = Meeting/Tab ("Reunión")
      const merger = ctx.createChannelMerger(2);
      const micMono = ctx.createGain();
      micMono.channelCount = 1;
      micMono.channelCountMode = 'explicit';
      const sysMono = ctx.createGain();
      sysMono.channelCount = 1;
      sysMono.channelCountMode = 'explicit';

      micSource.connect(micMono);
      sysSource.connect(sysMono);
      micMono.connect(merger, 0, 0);
      sysMono.connect(merger, 0, 1);
      merger.connect(dest);
    } else {
      micSource.connect(dest);
    }

    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
    ];
    this.mimeType = candidates.find((c) => MediaRecorder.isTypeSupported(c)) || '';

    const recorder = new MediaRecorder(
      dest.stream,
      this.mimeType
        ? { mimeType: this.mimeType, audioBitsPerSecond: mode === 'meeting-stereo' ? 128000 : 96000 }
        : undefined
    );

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        this.chunks.push(ev.data);
      }
    };

    this.mediaRecorder = recorder;
    this.startTime = performance.now();
    recorder.start(500);

    if (onLevels) {
      const micData = new Uint8Array(128);
      const sysData = new Uint8Array(128);
      const tick = () => {
        const micLevel = this.readRms(this.micAnalyser, micData);
        const sysLevel = this.readRms(this.sysAnalyser, sysData);
        onLevels({ mic: micLevel, system: sysLevel });
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
  }

  private readRms(analyser: AnalyserNode | null, buf: Uint8Array<ArrayBuffer>): number {
    if (!analyser) return 0;
    analyser.getByteTimeDomainData(buf);
    let sumSq = 0;
    for (let i = 0; i < buf.length; i++) {
      const norm = (buf[i] - 128) / 128;
      sumSq += norm * norm;
    }
    return Math.min(1, Math.sqrt(sumSq / buf.length) * 3.2);
  }

  public pause(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.pause();
      this.pauseStartedAt = performance.now();
    }
  }

  public resume(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'paused') {
      this.mediaRecorder.resume();
      if (this.pauseStartedAt > 0) {
        this.pausedAccumMs += performance.now() - this.pauseStartedAt;
        this.pauseStartedAt = 0;
      }
    }
  }

  public getElapsedSeconds(): number {
    if (!this.startTime) return 0;
    const now = this.pauseStartedAt > 0 ? this.pauseStartedAt : performance.now();
    return Math.max(0, (now - this.startTime - this.pausedAccumMs) / 1000);
  }

  public stop(): Promise<CompletedRecording> {
    return new Promise((resolve, reject) => {
      const recorder = this.mediaRecorder;
      if (!recorder || recorder.state === 'inactive') {
        this.cleanup();
        reject(new Error('Recorder is not active'));
        return;
      }

      const durationSec = this.getElapsedSeconds();
      const isStereoMeeting = this.mode === 'meeting-stereo';
      const mimeType = recorder.mimeType || this.mimeType || 'audio/webm';

      recorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: mimeType });
        this.cleanup();
        resolve({ blob, mimeType, durationSec, isStereoMeeting });
      };

      recorder.stop();
    });
  }

  public cleanup(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const s of this.streams) {
      s.getTracks().forEach((t) => t.stop());
    }
    this.streams = [];
    this.micAnalyser = null;
    this.sysAnalyser = null;
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => undefined);
      this.audioCtx = null;
    }
    this.mediaRecorder = null;
  }
}
