export type UILang = 'es' | 'en';
export type ThemeMode = 'dark' | 'light';

export type InputTab = 'file' | 'dictate' | 'record';
export type EditorViewMode = 'blocks' | 'document' | 'subtitles';

export type WhisperModelId =
  | 'onnx-community/whisper-tiny'
  | 'onnx-community/whisper-base'
  | 'onnx-community/whisper-small'
  | 'onnx-community/whisper-large-v3-turbo';

export interface WhisperModelInfo {
  id: WhisperModelId;
  nameEs: string;
  nameEn: string;
  sizeLabel: string;
  badgeEs: string;
  badgeEn: string;
  descEs: string;
  descEn: string;
  recommendedForWebGPU?: boolean;
  requiresWebGPUWarning?: boolean;
}

export const WHISPER_MODELS: WhisperModelInfo[] = [
  {
    id: 'onnx-community/whisper-tiny',
    nameEs: 'Rápido (Tiny)',
    nameEn: 'Fast (Tiny)',
    sizeLabel: '~65 MB',
    badgeEs: 'Celulares / Instantáneo',
    badgeEn: 'Mobile / Instant',
    descEs: 'Ideal para celulares, notas cortas de WhatsApp o equipos livianos.',
    descEn: 'Best for mobile devices, quick WhatsApp voice notes, or older laptops.',
  },
  {
    id: 'onnx-community/whisper-base',
    nameEs: 'Ágil (Base)',
    nameEn: 'Agile (Base)',
    sizeLabel: '~110 MB',
    badgeEs: 'Rápido en CPU',
    badgeEn: 'Fast on CPU',
    descEs: 'Buen equilibrio de velocidad y precisión si no tenés WebGPU.',
    descEn: 'Strong balance of speed and accuracy on CPU (WASM).',
  },
  {
    id: 'onnx-community/whisper-small',
    nameEs: 'Equilibrado (Small)',
    nameEn: 'Balanced (Small)',
    sizeLabel: '~260 MB',
    badgeEs: 'Recomendado Español',
    badgeEn: 'Recommended',
    descEs: 'Excelente precisión en español, entrevistas, clases y reuniones.',
    descEn: 'High multilingual accuracy for lectures, interviews, and meetings.',
    recommendedForWebGPU: true,
  },
  {
    id: 'onnx-community/whisper-large-v3-turbo',
    nameEs: 'Estudio Pro (Large v3 Turbo)',
    nameEn: 'Studio Pro (Large v3 Turbo)',
    sizeLabel: '~800 MB',
    badgeEs: 'Máxima Precisión GPU',
    badgeEn: 'Max Precision GPU',
    descEs: 'Calidad profesional para audios complejos. Recomendado con GPU (WebGPU).',
    descEn: 'Studio-grade accuracy for difficult audio. Best with WebGPU enabled.',
    requiresWebGPUWarning: true,
  },
];

export interface SpeechLanguageOption {
  code: string;
  labelEs: string;
  labelEn: string;
  webSpeechCode: string;
}

export const SPEECH_LANGUAGES: SpeechLanguageOption[] = [
  { code: 'auto', labelEs: 'Detectar automáticamente', labelEn: 'Auto-detect language', webSpeechCode: 'es-AR' },
  { code: 'es', labelEs: 'Español', labelEn: 'Spanish', webSpeechCode: 'es-AR' },
  { code: 'en', labelEs: 'Inglés', labelEn: 'English', webSpeechCode: 'en-US' },
  { code: 'pt', labelEs: 'Portugués', labelEn: 'Portuguese', webSpeechCode: 'pt-BR' },
  { code: 'fr', labelEs: 'Francés', labelEn: 'French', webSpeechCode: 'fr-FR' },
  { code: 'it', labelEs: 'Italiano', labelEn: 'Italian', webSpeechCode: 'it-IT' },
  { code: 'de', labelEs: 'Alemán', labelEn: 'German', webSpeechCode: 'de-DE' },
  { code: 'ja', labelEs: 'Japonés', labelEn: 'Japanese', webSpeechCode: 'ja-JP' },
  { code: 'zh', labelEs: 'Chino', labelEn: 'Chinese', webSpeechCode: 'zh-CN' },
  { code: 'ko', labelEs: 'Coreano', labelEn: 'Korean', webSpeechCode: 'ko-KR' },
  { code: 'ru', labelEs: 'Ruso', labelEn: 'Russian', webSpeechCode: 'ru-RU' },
  { code: 'nl', labelEs: 'Neerlandés', labelEn: 'Dutch', webSpeechCode: 'nl-NL' },
  { code: 'pl', labelEs: 'Polaco', labelEn: 'Polish', webSpeechCode: 'pl-PL' },
];

export interface TranscriptSegment {
  id: string;
  start: number;
  end: number;
  text: string;
  speaker?: string;
  sourceFile?: string;
}

export interface VadStats {
  originalDuration: number;
  speechDuration: number;
  savedPercent: number;
  regionsCount: number;
}

export interface TranscriptionSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  sourceType: 'file' | 'batch' | 'dictation' | 'recording' | 'meeting';
  engine: 'whisper-webgpu' | 'whisper-wasm' | 'web-speech' | 'whisper-live';
  modelId?: string;
  language: string;
  task?: 'transcribe' | 'translate';
  duration: number;
  segments: TranscriptSegment[];
  glossary: string;
  waveformPeaks?: number[];
  hasAudio?: boolean;
  audioMimeType?: string;
  vadStats?: VadStats;
}

export interface BatchQueueItem {
  id: string;
  file: File;
  name: string;
  size: number;
  status: 'queued' | 'decoding' | 'transcribing' | 'done' | 'error';
  progress: number;
  duration?: number;
  segments?: TranscriptSegment[];
  vadStats?: VadStats;
  waveformPeaks?: number[];
  error?: string;
}

export interface SubtitleSettings {
  maxCharsPerLine: number;
  maxLines: number;
  maxDurationSec: number;
}

export interface SubtitleCue {
  index: number;
  start: number;
  end: number;
  lines: string[];
  text: string;
  speaker?: string;
  cps: number;
}

export interface HardwareCapabilities {
  webgpu: boolean;
  webgpuInfo?: string;
  webSpeechApi: boolean;
  displayMedia: boolean;
  deviceMemoryGb?: number;
}

export interface ModelDownloadProgress {
  file: string;
  progress: number;
  loaded?: number;
  total?: number;
  status: string;
}
