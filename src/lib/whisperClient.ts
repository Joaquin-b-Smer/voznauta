import type { ModelDownloadProgress, TranscriptSegment, WhisperModelId } from '../types/transcription';
import { mapVadTimestampToOriginal, type SpeechRegion } from './audioProcessor';

export interface WhisperRunCallbacks {
  onDownloadProgress?: (progress: ModelDownloadProgress) => void;
  onStatusChange?: (status: 'loading' | 'transcribing' | 'ready', device?: 'webgpu' | 'wasm') => void;
  onChunkProgress?: (chunkCount: number) => void;
  onFallbackWasm?: (reason: string) => void;
}

export interface WhisperTranscribeResult {
  segments: TranscriptSegment[];
  device: 'webgpu' | 'wasm';
  modelId: WhisperModelId;
}

class WhisperClient {
  private worker: Worker | null = null;
  private activeRequestId: string | null = null;

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('../workers/whisper.worker.ts', import.meta.url), {
        type: 'module',
      });
    }
    return this.worker;
  }

  public abort(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.activeRequestId = null;
    }
  }

  public preload(
    modelId: WhisperModelId,
    preferWebGPU: boolean,
    callbacks?: WhisperRunCallbacks
  ): Promise<'webgpu' | 'wasm'> {
    const worker = this.ensureWorker();
    const requestId = `preload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.activeRequestId = requestId;

    return new Promise((resolve, reject) => {
      const handler = (event: MessageEvent) => {
        const msg = event.data;
        if (!msg || msg.requestId !== requestId) return;

        if (msg.type === 'download-progress') {
          callbacks?.onDownloadProgress?.(msg.data);
        } else if (msg.type === 'status') {
          callbacks?.onStatusChange?.(msg.status, msg.device);
        } else if (msg.type === 'fallback-wasm') {
          callbacks?.onFallbackWasm?.(msg.reason);
        } else if (msg.type === 'preload-done') {
          worker.removeEventListener('message', handler);
          callbacks?.onStatusChange?.('ready', msg.device);
          resolve(msg.device);
        } else if (msg.type === 'error') {
          worker.removeEventListener('message', handler);
          reject(new Error(msg.error || 'Model load error'));
        }
      };

      worker.addEventListener('message', handler);
      worker.postMessage({
        type: 'preload',
        requestId,
        modelId,
        preferWebGPU,
      });
    });
  }

  public transcribe(
    params: {
      audio: Float32Array;
      duration: number;
      modelId: WhisperModelId;
      preferWebGPU: boolean;
      language: string;
      task: 'transcribe' | 'translate';
      vadRegions?: SpeechRegion[];
      speaker?: string;
      sourceFile?: string;
      timeOffset?: number;
    },
    callbacks?: WhisperRunCallbacks
  ): Promise<WhisperTranscribeResult> {
    const worker = this.ensureWorker();
    const requestId = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.activeRequestId = requestId;
    let chunksSeen = 0;

    return new Promise((resolve, reject) => {
      const handler = (event: MessageEvent) => {
        const msg = event.data;
        if (!msg || msg.requestId !== requestId) return;

        if (msg.type === 'download-progress') {
          callbacks?.onDownloadProgress?.(msg.data);
        } else if (msg.type === 'status') {
          callbacks?.onStatusChange?.(msg.status, msg.device);
        } else if (msg.type === 'fallback-wasm') {
          callbacks?.onFallbackWasm?.(msg.reason);
        } else if (msg.type === 'transcribe-progress') {
          chunksSeen++;
          callbacks?.onChunkProgress?.(chunksSeen);
        } else if (msg.type === 'transcribe-result') {
          worker.removeEventListener('message', handler);
          const rawSegs: Array<{ start: number; end: number; text: string }> = msg.segments || [];
          const offset = params.timeOffset ?? 0;

          const segments: TranscriptSegment[] = rawSegs.map((s, idx) => {
            const origStart = params.vadRegions
              ? mapVadTimestampToOriginal(s.start, params.vadRegions)
              : s.start;
            const origEnd = params.vadRegions
              ? mapVadTimestampToOriginal(s.end, params.vadRegions)
              : s.end;

            return {
              id: `${requestId}-${idx}`,
              start: Math.max(0, origStart) + offset,
              end: Math.max(origStart + 0.3, origEnd) + offset,
              text: s.text,
              speaker: params.speaker,
              sourceFile: params.sourceFile,
            };
          });

          resolve({
            segments,
            device: msg.device,
            modelId: params.modelId,
          });
        } else if (msg.type === 'error') {
          worker.removeEventListener('message', handler);
          reject(new Error(msg.error || 'Transcription error'));
        }
      };

      const errHandler = (err: ErrorEvent) => {
        worker.removeEventListener('message', handler);
        worker.removeEventListener('error', errHandler);
        reject(new Error(err.message || 'Worker crashed'));
      };

      worker.addEventListener('message', handler);
      worker.addEventListener('error', errHandler);

      // Copy Float32Array so we can safely transfer ownership without detaching caller buffers
      const audioCopy = new Float32Array(params.audio);
      worker.postMessage(
        {
          type: 'transcribe',
          requestId,
          audio: audioCopy,
          duration: params.duration,
          modelId: params.modelId,
          preferWebGPU: params.preferWebGPU,
          language: params.language,
          task: params.task,
        },
        [audioCopy.buffer]
      );
    });
  }
}

export const whisperClient = new WhisperClient();
