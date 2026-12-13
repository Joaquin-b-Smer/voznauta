/// <reference lib="webworker" />

const TRANSFORMERS_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0';

type TransformersModule = {
  pipeline: (task: string, model: string, options?: Record<string, unknown>) => Promise<ASRPipeline>;
  env: {
    allowLocalModels: boolean;
    useBrowserCache: boolean;
  };
};

let transformersPromise: Promise<TransformersModule> | null = null;

async function loadTransformers(): Promise<TransformersModule> {
  if (!transformersPromise) {
    transformersPromise = (import(/* @vite-ignore */ TRANSFORMERS_CDN) as Promise<TransformersModule>).then((mod) => {
      mod.env.allowLocalModels = false;
      mod.env.useBrowserCache = true;
      return mod;
    });
  }
  return transformersPromise;
}

type ASRPipeline = (
  audio: Float32Array,
  options?: Record<string, unknown>
) => Promise<{
  text: string;
  chunks?: Array<{ text: string; timestamp: [number, number | null] }>;
}>;

let activeModelId: string | null = null;
let activeDevice: 'webgpu' | 'wasm' | null = null;
let transcriber: ASRPipeline | null = null;

interface TranscribeRequest {
  type: 'transcribe';
  requestId: string;
  audio: Float32Array;
  modelId: string;
  preferWebGPU: boolean;
  language: string;
  task: 'transcribe' | 'translate';
  duration: number;
}

interface PreloadRequest {
  type: 'preload';
  requestId: string;
  modelId: string;
  preferWebGPU: boolean;
}

type WorkerRequest = TranscribeRequest | PreloadRequest;

async function ensureTranscriber(
  modelId: string,
  preferWebGPU: boolean,
  requestId: string
): Promise<{ pipe: ASRPipeline; device: 'webgpu' | 'wasm' }> {
  if (transcriber && activeModelId === modelId && activeDevice) {
    return { pipe: transcriber, device: activeDevice };
  }

  const progressCallback = (data: Record<string, unknown>) => {
    self.postMessage({
      type: 'download-progress',
      requestId,
      data: {
        status: String(data.status ?? ''),
        file: String(data.file ?? ''),
        progress: typeof data.progress === 'number' ? data.progress : 0,
        loaded: typeof data.loaded === 'number' ? data.loaded : undefined,
        total: typeof data.total === 'number' ? data.total : undefined,
      },
    });
  };

  const { pipeline } = await loadTransformers();

  const tryCreate = async (device: 'webgpu' | 'wasm') => {
    const isLarge = modelId.includes('large');
    const dtype =
      device === 'webgpu'
        ? {
            encoder_model: isLarge ? 'fp16' : 'fp32',
            decoder_model_merged: 'q4',
          }
        : 'q8';

    const pipe = await pipeline('automatic-speech-recognition', modelId, {
      device,
      dtype,
      progress_callback: progressCallback,
    });

    return pipe;
  };

  if (preferWebGPU) {
    try {
      self.postMessage({ type: 'status', requestId, status: 'loading', device: 'webgpu', modelId });
      transcriber = await tryCreate('webgpu');
      activeModelId = modelId;
      activeDevice = 'webgpu';
      self.postMessage({ type: 'ready', requestId, device: 'webgpu', modelId });
      return { pipe: transcriber, device: 'webgpu' };
    } catch (gpuErr) {
      console.warn('[VozNauta Worker] WebGPU fallback to WASM:', gpuErr);
      self.postMessage({
        type: 'fallback-wasm',
        requestId,
        reason: gpuErr instanceof Error ? gpuErr.message : String(gpuErr),
      });
    }
  }

  self.postMessage({ type: 'status', requestId, status: 'loading', device: 'wasm', modelId });
  transcriber = await tryCreate('wasm');
  activeModelId = modelId;
  activeDevice = 'wasm';
  self.postMessage({ type: 'ready', requestId, device: 'wasm', modelId });
  return { pipe: transcriber, device: 'wasm' };
}

self.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  try {
    if (msg.type === 'preload') {
      const { device } = await ensureTranscriber(msg.modelId, msg.preferWebGPU, msg.requestId);
      self.postMessage({
        type: 'preload-done',
        requestId: msg.requestId,
        device,
        modelId: msg.modelId,
      });
      return;
    }

    if (msg.type === 'transcribe') {
      const { pipe, device } = await ensureTranscriber(msg.modelId, msg.preferWebGPU, msg.requestId);

      self.postMessage({
        type: 'status',
        requestId: msg.requestId,
        status: 'transcribing',
        device,
        modelId: msg.modelId,
      });

      const options: Record<string, unknown> = {
        return_timestamps: true,
        chunk_length_s: 30,
        stride_length_s: 5,
        task: msg.task || 'transcribe',
        chunk_callback: (chunk: { tokens?: unknown[]; is_last?: boolean }) => {
          self.postMessage({
            type: 'transcribe-progress',
            requestId: msg.requestId,
            isLast: Boolean(chunk?.is_last),
          });
        },
      };

      if (msg.language && msg.language !== 'auto') {
        options.language = msg.language;
      }

      const output = await pipe(msg.audio, options);

      const rawChunks = Array.isArray(output?.chunks) ? output.chunks : [];
      const segments =
        rawChunks.length > 0
          ? rawChunks
              .map((c, idx) => {
                const start = typeof c.timestamp?.[0] === 'number' ? c.timestamp[0] : 0;
                const nextStart =
                  idx + 1 < rawChunks.length && typeof rawChunks[idx + 1].timestamp?.[0] === 'number'
                    ? rawChunks[idx + 1].timestamp[0]
                    : msg.duration;
                const end =
                  typeof c.timestamp?.[1] === 'number'
                    ? c.timestamp[1]
                    : Math.max(start + 0.5, nextStart || msg.duration);
                return {
                  start,
                  end: Math.max(start + 0.2, end),
                  text: (c.text || '').trim(),
                };
              })
              .filter((s) => s.text.length > 0)
          : output?.text?.trim()
            ? [{ start: 0, end: Math.max(1, msg.duration), text: output.text.trim() }]
            : [];

      self.postMessage({
        type: 'transcribe-result',
        requestId: msg.requestId,
        device,
        modelId: msg.modelId,
        text: output?.text ?? '',
        segments,
      });
    }
  } catch (err) {
    self.postMessage({
      type: 'error',
      requestId: msg.requestId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});
