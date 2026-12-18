import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FileAudio,
  HardDrive,
  Loader2,
  Mic,
  Pause,
  Play,
  Plus,
  Radio,
  Settings2,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Upload,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import {
  SPEECH_LANGUAGES,
  WHISPER_MODELS,
  type BatchQueueItem,
  type HardwareCapabilities,
  type InputTab,
  type ModelDownloadProgress,
  type ThemeMode,
  type TranscriptionSession,
  type TranscriptSegment,
  type UILang,
  type WhisperModelId,
} from './types/transcription';
import { getTranslations } from './i18n/translations';
import { trackEvent, trackPageView } from './lib/analytics';
import {
  buildVozNautaJsonLd,
  matchSeoRoute,
  SEO_ROUTES,
  SITE_URL,
  type SeoRouteDefinition,
} from './lib/seoRoutes';
import { detectHardwareCapabilities } from './lib/hardware';
import {
  decodeMediaTo16k,
  hasMeaningfulSpeech,
  runLocalVad,
} from './lib/audioProcessor';
import { whisperClient } from './lib/whisperClient';
import {
  InstantDictationController,
  PrivateChunkedDictationController,
} from './lib/liveDictation';
import { MeetingRecorder, type RecordingLevels, type RecordingMode } from './lib/meetingRecorder';
import { applyGlossaryToSegments, formatTimestamp } from './lib/textProcessing';
import {
  clearAllSessions,
  clearModelCache,
  deleteSession,
  exportSessionsBackup,
  getSessionAudio,
  importSessionsBackup,
  listSessions,
  saveSession,
} from './lib/storage';
import { Header } from './components/Header';
import { TranscriptWorkspace } from './components/TranscriptWorkspace';
import { HistoryDrawer } from './components/HistoryDrawer';
import { FooterAndInfo } from './components/FooterAndInfo';
import { SupportInlineHint, SupportToast, triggerSupportPrompt } from './components/SupportPrompt';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildDemoSession(lang: UILang): TranscriptionSession {
  const now = Date.now();
  const segments: TranscriptSegment[] =
    lang === 'es'
      ? [
          {
            id: 'demo-1',
            start: 0.4,
            end: 6.2,
            speaker: 'Vos',
            text: 'Bueno, eh, arrancamos la reunión de producto para revisar el lanzamiento de VozNauta by JoApps.',
          },
          {
            id: 'demo-2',
            start: 6.5,
            end: 13.8,
            speaker: 'Reunión',
            text: 'Perfecto, o sea, lo más importante es que funcione 100% local en el navegador con WebGPU y también en celulares con notas de voz de WhatsApp.',
          },
          {
            id: 'demo-3',
            start: 14.1,
            end: 21.6,
            speaker: 'Vos',
            text: 'Exacto, tipo, agregamos recorte inteligente de silencios VAD, editor de subtítulos SRT para Reels y YouTube, y exportación directa a Word y PDF.',
          },
          {
            id: 'demo-4',
            start: 22.0,
            end: 28.5,
            speaker: 'Reunión',
            text: 'Excelente. Definimos fecha de publicación para el viernes y dejamos el botón de copiar con prompt para resumir minutas en un clic.',
          },
        ]
      : [
          {
            id: 'demo-1',
            start: 0.4,
            end: 6.2,
            speaker: 'You',
            text: 'Alright, um, let us kick off the product sync to review the VozNauta by JoApps launch.',
          },
          {
            id: 'demo-2',
            start: 6.5,
            end: 13.8,
            speaker: 'Meeting',
            text: 'Sounds great, you know, the key advantage is running 100% locally in the browser with WebGPU and handling WhatsApp voice notes seamlessly.',
          },
          {
            id: 'demo-3',
            start: 14.1,
            end: 21.6,
            speaker: 'You',
            text: 'Exactly, we included smart VAD silence trimming, an SRT subtitle editor for Reels and YouTube, plus one-click Word and PDF exports.',
          },
          {
            id: 'demo-4',
            start: 22.0,
            end: 28.5,
            speaker: 'Meeting',
            text: 'Awesome. Let us ship on Friday and keep the Copy with AI Prompt button so everyone can generate meeting minutes instantly.',
          },
        ];

  return {
    id: `demo-${now}`,
    title:
      lang === 'es'
        ? 'Ejemplo — Reunión de Lanzamiento VozNauta'
        : 'Sample — VozNauta Launch Sync',
    createdAt: now,
    updatedAt: now,
    sourceType: 'meeting',
    engine: 'whisper-webgpu',
    modelId: 'onnx-community/whisper-small',
    language: lang,
    duration: 29,
    segments,
    glossary: 'VozNauta, JoApps, WebGPU',
    vadStats: {
      originalDuration: 36,
      speechDuration: 29,
      savedPercent: 19,
      regionsCount: 4,
    },
  };
}

export default function App() {
  const initialResolved = useMemo(() => {
    const matched = matchSeoRoute(window.location.pathname);
    if (window.location.pathname !== '/' && window.location.pathname !== '') {
      return { route: matched, lang: matched.lang };
    }
    let resolvedLang: UILang = 'es';
    if (window.location.search.includes('lang=en')) {
      resolvedLang = 'en';
    } else {
      try {
        const saved = localStorage.getItem('voznauta_lang');
        if (saved === 'en' || saved === 'es') resolvedLang = saved;
      } catch {
        // ignore storage errors
      }
    }
    const routeForLang =
      resolvedLang === matched.lang
        ? matched
        : SEO_ROUTES.find(
            (r) => r.path === (resolvedLang === 'en' ? matched.altEnPath : matched.altEsPath)
          ) || matched;
    return { route: routeForLang, lang: resolvedLang };
  }, []);
  const initialRoute = initialResolved.route;
  const [activeRoute, setActiveRoute] = useState<SeoRouteDefinition>(initialResolved.route);

  // Language & Theme
  const [lang, setLang] = useState<UILang>(initialResolved.lang);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('voznauta_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const t = useMemo(() => getTranslations(lang), [lang]);

  // Hardware & Engine settings
  const [hardware, setHardware] = useState<HardwareCapabilities>({
    webgpu: false,
    webSpeechApi: true,
    displayMedia: true,
  });
  const [selectedModel, setSelectedModel] = useState<WhisperModelId>('onnx-community/whisper-small');
  const [speechLang, setSpeechLang] = useState<string>('es');
  const [whisperTask, setWhisperTask] = useState<'transcribe' | 'translate'>('transcribe');
  const [enableVad, setEnableVad] = useState<boolean>(true);
  const [enhanceVoice, setEnhanceVoice] = useState<boolean>(true);
  const [glossary, setGlossary] = useState<string>('');
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  // Worker / Model status
  const [modelStatus, setModelStatus] = useState<'idle' | 'loading' | 'transcribing' | 'ready'>('idle');
  const [activeDevice, setActiveDevice] = useState<'webgpu' | 'wasm' | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<ModelDownloadProgress | null>(null);
  const [chunkProgress, setChunkProgress] = useState<number>(0);

  // Navigation & Tabs
  const [activeTab, setActiveTab] = useState<InputTab>(() => initialRoute.defaultTab);
  const [historyOpen, setHistoryOpen] = useState(false);

  // File / Batch Queue
  const [queue, setQueue] = useState<BatchQueueItem[]>([]);
  const [mergeBatch, setMergeBatch] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cancelQueueRef = useRef<boolean>(false);

  // Live Dictation State
  const [dictateMode, setDictateMode] = useState<'instant' | 'private'>('instant');
  const [voiceCommands, setVoiceCommands] = useState<boolean>(true);
  const [isDictating, setIsDictating] = useState<boolean>(false);
  const [interimText, setInterimText] = useState<string>('');
  const [dictateLevel, setDictateLevel] = useState<number>(0);
  const [privateChunksPending, setPrivateChunksPending] = useState<number>(0);
  const instantDictationRef = useRef<InstantDictationController | null>(null);
  const privateDictationRef = useRef<PrivateChunkedDictationController | null>(null);
  const privateChainRef = useRef<Promise<void>>(Promise.resolve());

  // Audio / Meeting Recorder State
  const [recordMode, setRecordMode] = useState<RecordingMode>(
    () => initialRoute.defaultRecordMode || 'mic'
  );
  const [recState, setRecState] = useState<'idle' | 'recording' | 'paused' | 'processing'>('idle');
  const [recElapsed, setRecElapsed] = useState<number>(0);
  const [recLevels, setRecLevels] = useState<RecordingLevels>({ mic: 0, system: 0 });
  const recorderRef = useRef<MeetingRecorder | null>(null);
  const recTimerRef = useRef<number | null>(null);

  // Active Session + Audio URL + History
  const [sessions, setSessions] = useState<TranscriptionSession[]>([]);
  const [activeSession, setActiveSession] = useState<TranscriptionSession | null>(null);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null);

  // Feedback
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  // Apply theme & language
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem('voznauta_theme', theme);
  }, [theme]);

  // Sync SEO meta tags, canonical URL, language, and GA4 page_view
  const navigateToSeoRoute = useCallback((route: SeoRouteDefinition) => {
    setActiveRoute(route);
    setLang(route.lang);
    setActiveTab(route.defaultTab);
    if (route.defaultRecordMode) {
      setRecordMode(route.defaultRecordMode);
    }
    try {
      if (window.location.pathname !== route.path) {
        window.history.pushState({}, '', route.path);
      }
    } catch {
      // ignore history errors in sandboxed iframes
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleLang = useCallback(
    (nextLang: UILang) => {
      const targetPath = nextLang === 'es' ? activeRoute.altEsPath : activeRoute.altEnPath;
      const targetRoute = SEO_ROUTES.find((r) => r.path === targetPath) || matchSeoRoute(targetPath);
      setActiveRoute(targetRoute);
      setLang(nextLang);
      try {
        if (window.location.pathname !== targetRoute.path) {
          window.history.replaceState({}, '', targetRoute.path);
        }
      } catch {
        // ignore
      }
    },
    [activeRoute]
  );

  useEffect(() => {
    const onPopState = () => {
      const matched = matchSeoRoute(window.location.pathname);
      setActiveRoute(matched);
      setLang(matched.lang);
      setActiveTab(matched.defaultTab);
      if (matched.defaultRecordMode) setRecordMode(matched.defaultRecordMode);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const canonicalUrl = activeRoute.path === '/' ? SITE_URL : `${SITE_URL}${activeRoute.path}`;
    const esUrl = activeRoute.altEsPath === '/' ? SITE_URL : `${SITE_URL}${activeRoute.altEsPath}`;
    const enUrl = `${SITE_URL}${activeRoute.altEnPath}`;

    document.documentElement.lang = lang;
    document.title = activeRoute.title;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };
    const setLink = (selector: string, href: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('href', href);
    };

    setMeta('meta[name="description"]', activeRoute.description);
    setMeta('meta[name="keywords"]', activeRoute.keywords);
    setMeta('meta[property="og:title"]', activeRoute.title);
    setMeta('meta[property="og:description"]', activeRoute.description);
    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[property="og:locale"]', lang === 'es' ? 'es_AR' : 'en_US');
    setMeta('meta[property="og:locale:alternate"]', lang === 'es' ? 'en_US' : 'es_AR');
    setMeta('meta[name="twitter:title"]', activeRoute.title);
    setMeta('meta[name="twitter:description"]', activeRoute.description);

    setLink('link[rel="canonical"]', canonicalUrl);
    setLink('link[rel="alternate"][hreflang="es"]', esUrl);
    setLink('link[rel="alternate"][hreflang="en"]', enUrl);
    setLink('link[rel="alternate"][hreflang="x-default"]', esUrl);

    const jsonLdEl = document.getElementById('voznauta-jsonld');
    if (jsonLdEl) {
      jsonLdEl.textContent = JSON.stringify(buildVozNautaJsonLd(activeRoute));
    }

    try {
      localStorage.setItem('voznauta_lang', lang);
    } catch {
      // ignore storage errors
    }
    setSpeechLang((prev) => (prev === 'auto' ? 'auto' : lang));
    trackPageView(activeRoute.path, activeRoute.title, lang);
  }, [lang, activeRoute]);

  // Hardware detection & load local IndexedDB history
  useEffect(() => {
    detectHardwareCapabilities().then((caps) => {
      setHardware(caps);
      // Pick the smartest default model for this device
      if (caps.webgpu) {
        setSelectedModel('onnx-community/whisper-small');
      } else {
        setSelectedModel('onnx-community/whisper-base');
      }
      if (!caps.webSpeechApi) {
        setDictateMode('private');
      }
    });

    listSessions().then((saved) => {
      setSessions(saved);
    });

    return () => {
      instantDictationRef.current?.stop();
      privateDictationRef.current?.stop();
      recorderRef.current?.cleanup();
    };
  }, []);

  // Clean up object URL when changing active audio
  const setAudioFromBlob = useCallback((blob: Blob | null) => {
    setActiveAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return blob ? URL.createObjectURL(blob) : null;
    });
  }, []);

  const persistAndActivateSession = useCallback(
    async (session: TranscriptionSession, audioBlob?: Blob | null) => {
      setActiveSession(session);
      if (audioBlob !== undefined) {
        setAudioFromBlob(audioBlob);
      }
      await saveSession(session, audioBlob);
      const updatedList = await listSessions();
      setSessions(updatedList);
      triggerSupportPrompt(1800);
    },
    [setAudioFromBlob]
  );

  const handleUpdateActiveSession = useCallback((updated: TranscriptionSession) => {
    setActiveSession(updated);
    saveSession(updated).then(() => {
      setSessions((prev) => {
        const exists = prev.some((s) => s.id === updated.id);
        const next = exists
          ? prev.map((s) => (s.id === updated.id ? updated : s))
          : [updated, ...prev];
        return [...next].sort((a, b) => b.updatedAt - a.updatedAt);
      });
    });
  }, []);

  const handleSelectHistorySession = useCallback(
    async (session: TranscriptionSession) => {
      setActiveSession(session);
      const blob = await getSessionAudio(session.id);
      setAudioFromBlob(blob);
    },
    [setAudioFromBlob]
  );

  const handleDeleteHistorySession = useCallback(
    async (id: string) => {
      await deleteSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSession?.id === id) {
        setActiveSession(null);
        setAudioFromBlob(null);
      }
    },
    [activeSession?.id, setAudioFromBlob]
  );

  // ============================================================================
  // FILE & BATCH TRANSCRIPTION
  // ============================================================================
  const addFilesToQueue = (files: FileList | File[]) => {
    setErrorMsg(null);
    const items: BatchQueueItem[] = Array.from(files).map((file, idx) => ({
      id: `q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      name: file.name,
      size: file.size,
      status: 'queued',
      progress: 0,
    }));
    if (items.length > 0) {
      setQueue((prev) => [...prev, ...items]);
    }
  };

  const handlePreloadModel = async () => {
    setErrorMsg(null);
    setModelStatus('loading');
    try {
      const dev = await whisperClient.preload(selectedModel, hardware.webgpu, {
        onDownloadProgress: (p) => setDownloadProgress(p),
        onStatusChange: (st, d) => {
          setModelStatus(st);
          if (d) setActiveDevice(d);
        },
        onFallbackWasm: () => setActiveDevice('wasm'),
      });
      setActiveDevice(dev);
      setDownloadProgress(null);
      showToast(lang === 'es' ? `Modelo listo en modo ${dev.toUpperCase()}.` : `Model ready (${dev.toUpperCase()}).`);
    } catch (err) {
      setModelStatus('idle');
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleClearModelCache = async () => {
    await clearModelCache();
    setModelStatus('idle');
    setDownloadProgress(null);
    showToast(t.cacheClearedToast);
  };

  const handleCancelProcessing = () => {
    cancelQueueRef.current = true;
    whisperClient.abort();
    setIsProcessingQueue(false);
    setModelStatus('idle');
    setDownloadProgress(null);
  };

  const processFileQueue = async () => {
    if (queue.length === 0 || isProcessingQueue) return;
    setErrorMsg(null);
    cancelQueueRef.current = false;
    setIsProcessingQueue(true);
    setChunkProgress(0);

    const pendingItems = queue.filter((q) => q.status !== 'done');
    const itemsToProcess = pendingItems.length > 0 ? pendingItems : queue;
    trackEvent('transcription_started', {
      source_type: itemsToProcess.length > 1 ? 'batch' : 'file',
      file_count: itemsToProcess.length,
      model_id: selectedModel,
      vad_enabled: enableVad,
      task: whisperTask,
    });

    const mergedSegments: TranscriptSegment[] = [];
    let mergedDuration = 0;
    let firstAudioBlob: Blob | null = null;
    let firstPeaks: number[] | undefined;
    let lastDevice: 'webgpu' | 'wasm' = hardware.webgpu ? 'webgpu' : 'wasm';
    let lastVadStats = undefined;

    for (let i = 0; i < itemsToProcess.length; i++) {
      if (cancelQueueRef.current) break;
      const item = itemsToProcess[i];

      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'decoding', progress: 15, error: undefined } : q))
      );

      try {
        const decoded = await decodeMediaTo16k(item.file, { enhanceVoice });
        if (cancelQueueRef.current) break;

        let audioForWhisper = decoded.mono16k;
        let vadRegions = undefined;
        let vadStats = undefined;

        if (enableVad) {
          const vadRes = runLocalVad(decoded.mono16k);
          audioForWhisper = vadRes.audio;
          vadRegions = vadRes.regions;
          vadStats = vadRes.stats;
          lastVadStats = vadStats;
        }

        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'transcribing', progress: 35, duration: decoded.duration } : q
          )
        );

        const timeOffset = mergeBatch && itemsToProcess.length > 1 ? mergedDuration : 0;

        const res = await whisperClient.transcribe(
          {
            audio: audioForWhisper,
            duration: audioForWhisper.length / 16000,
            modelId: selectedModel,
            preferWebGPU: hardware.webgpu,
            language: speechLang,
            task: whisperTask,
            vadRegions,
            sourceFile: itemsToProcess.length > 1 ? item.name : undefined,
            timeOffset,
          },
          {
            onDownloadProgress: (p) => setDownloadProgress(p),
            onStatusChange: (st, d) => {
              setModelStatus(st);
              if (d) setActiveDevice(d);
            },
            onChunkProgress: (c) => setChunkProgress(c),
            onFallbackWasm: () => setActiveDevice('wasm'),
          }
        );

        if (cancelQueueRef.current) break;
        lastDevice = res.device;
        setDownloadProgress(null);

        const finalSegments = glossary.trim()
          ? applyGlossaryToSegments(res.segments, glossary)
          : res.segments;

        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? {
                  ...q,
                  status: 'done',
                  progress: 100,
                  segments: finalSegments,
                  vadStats,
                  waveformPeaks: decoded.waveformPeaks,
                }
              : q
          )
        );

        if (itemsToProcess.length === 1 || !mergeBatch) {
          const session: TranscriptionSession = {
            id: `sess-${Date.now()}-${i}`,
            title: item.name.replace(/\.[^/.]+$/, ''),
            createdAt: Date.now(),
            updatedAt: Date.now(),
            sourceType: 'file',
            engine: res.device === 'webgpu' ? 'whisper-webgpu' : 'whisper-wasm',
            modelId: selectedModel,
            language: speechLang,
            task: whisperTask,
            duration: decoded.duration,
            segments: finalSegments,
            glossary,
            waveformPeaks: decoded.waveformPeaks,
            hasAudio: true,
            audioMimeType: item.file.type,
            vadStats,
          };
          await persistAndActivateSession(session, item.file);
        } else {
          if (!firstAudioBlob) {
            firstAudioBlob = item.file;
            firstPeaks = decoded.waveformPeaks;
          }
          mergedSegments.push(...finalSegments);
          mergedDuration += decoded.duration + 0.5;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'error', error: msg } : q))
        );
        setErrorMsg(
          lang === 'es'
            ? `No se pudo procesar "${item.name}": ${msg}. Si es un formato inusual, convertilo primero en ConverNauta.`
            : `Could not process "${item.name}": ${msg}. For uncommon codecs, convert first with ConverNauta.`
        );
      }
    }

    if (!cancelQueueRef.current && mergeBatch && itemsToProcess.length > 1 && mergedSegments.length > 0) {
      const batchSession: TranscriptionSession = {
        id: `batch-${Date.now()}`,
        title:
          lang === 'es'
            ? `Lote (${itemsToProcess.length} archivos) — ${new Date().toLocaleDateString()}`
            : `Batch (${itemsToProcess.length} files) — ${new Date().toLocaleDateString()}`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        sourceType: 'batch',
        engine: lastDevice === 'webgpu' ? 'whisper-webgpu' : 'whisper-wasm',
        modelId: selectedModel,
        language: speechLang,
        task: whisperTask,
        duration: mergedDuration,
        segments: mergedSegments,
        glossary,
        waveformPeaks: firstPeaks,
        hasAudio: Boolean(firstAudioBlob),
        vadStats: lastVadStats,
      };
      await persistAndActivateSession(batchSession, firstAudioBlob);
    }

    setIsProcessingQueue(false);
    setModelStatus('ready');
    trackEvent('transcription_completed', {
      engine: lastDevice,
      model_id: selectedModel,
      file_count: itemsToProcess.length,
    });
  };

  // ============================================================================
  // LIVE DICTATION (Instant Web Speech OR Private Local Whisper)
  // ============================================================================
  const ensureLiveSession = useCallback(
    (engine: 'web-speech' | 'whisper-live'): TranscriptionSession => {
      if (activeSession && activeSession.sourceType === 'dictation') {
        return activeSession;
      }
      const created: TranscriptionSession = {
        id: `dict-${Date.now()}`,
        title:
          lang === 'es'
            ? `Dictado — ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : `Dictation — ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        sourceType: 'dictation',
        engine,
        language: speechLang,
        duration: 0,
        segments: [],
        glossary,
      };
      setActiveSession(created);
      setAudioFromBlob(null);
      return created;
    },
    [activeSession, glossary, lang, setAudioFromBlob, speechLang]
  );

  const appendLiveSegment = useCallback(
    (text: string, startSec: number, endSec: number, engine: 'web-speech' | 'whisper-live') => {
      const clean = text.trim();
      if (!clean) return;
      const styled = glossary.trim()
        ? applyGlossaryToSegments([{ id: 'tmp', start: startSec, end: endSec, text: clean }], glossary)[0].text
        : clean;

      setActiveSession((prev) => {
        const base: TranscriptionSession =
          prev && prev.sourceType === 'dictation'
            ? prev
            : {
                id: `dict-${Date.now()}`,
                title:
                  lang === 'es'
                    ? `Dictado — ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : `Dictation — ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                sourceType: 'dictation',
                engine,
                language: speechLang,
                duration: 0,
                segments: [],
                glossary,
              };

        const newSeg: TranscriptSegment = {
          id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          start: startSec,
          end: Math.max(startSec + 0.5, endSec),
          text: styled,
        };

        const updated: TranscriptionSession = {
          ...base,
          duration: Math.max(base.duration, newSeg.end),
          updatedAt: Date.now(),
          segments: [...base.segments, newSeg],
        };

        saveSession(updated).then(() => listSessions().then(setSessions));
        return updated;
      });
    },
    [glossary, lang, speechLang]
  );

  const startDictation = async () => {
    setErrorMsg(null);
    trackEvent('dictation_started', { mode: dictateMode, language: speechLang });

    if (dictateMode === 'instant') {
      if (!InstantDictationController.isSupported()) {
        setErrorMsg(t.webSpeechUnsupported);
        return;
      }
      ensureLiveSession('web-speech');
      const speechOpt = SPEECH_LANGUAGES.find((l) => l.code === speechLang);
      const bcp47 = speechOpt?.webSpeechCode || (lang === 'es' ? 'es-AR' : 'en-US');

      const ctrl = new InstantDictationController();
      instantDictationRef.current = ctrl;
      setIsDictating(true);
      setInterimText('');

      ctrl.start({
        lang: bcp47,
        voiceCommands,
        onFinalText: (text, elapsedSec) => {
          appendLiveSegment(text, Math.max(0, elapsedSec - 2), elapsedSec, 'web-speech');
        },
        onInterimText: (text) => setInterimText(text),
        onError: (code) => {
          if (code === 'not-allowed') {
            setErrorMsg(t.micDenied);
            setIsDictating(false);
          } else {
            setErrorMsg(`Speech API: ${code}`);
          }
        },
        onStopped: () => {
          setIsDictating(false);
          setInterimText('');
        },
      });
    } else {
      // 100% Private Local Whisper Chunked Dictation
      ensureLiveSession('whisper-live');
      const ctrl = new PrivateChunkedDictationController();
      privateDictationRef.current = ctrl;

      const handleChunk = (pcm16k: Float32Array, startSec: number, durSec: number) => {
        setPrivateChunksPending((n) => n + 1);
        privateChainRef.current = privateChainRef.current.then(async () => {
          try {
            const res = await whisperClient.transcribe(
              {
                audio: pcm16k,
                duration: durSec,
                modelId: selectedModel,
                preferWebGPU: hardware.webgpu,
                language: speechLang,
                task: whisperTask,
                timeOffset: startSec,
              },
              {
                onDownloadProgress: (p) => setDownloadProgress(p),
                onStatusChange: (st, d) => {
                  setModelStatus(st);
                  if (d) setActiveDevice(d);
                },
              }
            );
            setDownloadProgress(null);
            const joined = res.segments.map((s) => s.text).join(' ').trim();
            if (joined) {
              appendLiveSegment(joined, startSec, startSec + durSec, 'whisper-live');
            }
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : String(err));
          } finally {
            setPrivateChunksPending((n) => Math.max(0, n - 1));
          }
        });
      };

      try {
        setIsDictating(true);
        await ctrl.start({
          onAudioChunk: handleChunk,
          onLevel: (lvl) => setDictateLevel(lvl),
        });
      } catch {
        setIsDictating(false);
        setErrorMsg(t.micDenied);
      }
    }
  };

  const stopDictation = () => {
    instantDictationRef.current?.stop();
    privateDictationRef.current?.stop((pcm16k, startSec, durSec) => {
      // Flush final spoken utterance
      setPrivateChunksPending((n) => n + 1);
      privateChainRef.current = privateChainRef.current.then(async () => {
        try {
          const res = await whisperClient.transcribe({
            audio: pcm16k,
            duration: durSec,
            modelId: selectedModel,
            preferWebGPU: hardware.webgpu,
            language: speechLang,
            task: whisperTask,
            timeOffset: startSec,
          });
          const joined = res.segments.map((s) => s.text).join(' ').trim();
          if (joined) {
            appendLiveSegment(joined, startSec, startSec + durSec, 'whisper-live');
          }
        } finally {
          setPrivateChunksPending((n) => Math.max(0, n - 1));
        }
      });
    });
    setIsDictating(false);
    setInterimText('');
    setDictateLevel(0);
  };

  // ============================================================================
  // AUDIO & BOT-FREE MEETING RECORDER (Stereo Speaker Split!)
  // ============================================================================
  const stopAndTranscribeRecording = useCallback(async () => {
    if (!recorderRef.current) return;
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }

    setRecState('processing');
    setErrorMsg(null);

    try {
      const completed = await recorderRef.current.stop();
      setRecLevels({ mic: 0, system: 0 });

      const decoded = await decodeMediaTo16k(completed.blob, {
        enhanceVoice,
        splitStereo: completed.isStereoMeeting,
      });

      const allSegments: TranscriptSegment[] = [];
      let usedDevice: 'webgpu' | 'wasm' = hardware.webgpu ? 'webgpu' : 'wasm';
      let vadStats = undefined;

      const callbacks = {
        onDownloadProgress: (p: ModelDownloadProgress) => setDownloadProgress(p),
        onStatusChange: (st: 'loading' | 'transcribing' | 'ready', d?: 'webgpu' | 'wasm') => {
          setModelStatus(st);
          if (d) setActiveDevice(d);
        },
        onChunkProgress: (c: number) => setChunkProgress(c),
        onFallbackWasm: () => setActiveDevice('wasm'),
      };

      if (completed.isStereoMeeting && decoded.left16k && decoded.right16k) {
        const youLabel = lang === 'es' ? 'Vos' : 'You';
        const meetingLabel = lang === 'es' ? 'Reunión' : 'Meeting';

        // Left channel: User Microphone
        if (hasMeaningfulSpeech(decoded.left16k)) {
          const vadL = enableVad ? runLocalVad(decoded.left16k) : null;
          const audioL = vadL ? vadL.audio : decoded.left16k;
          const resL = await whisperClient.transcribe(
            {
              audio: audioL,
              duration: audioL.length / 16000,
              modelId: selectedModel,
              preferWebGPU: hardware.webgpu,
              language: speechLang,
              task: whisperTask,
              vadRegions: vadL?.regions,
              speaker: youLabel,
            },
            callbacks
          );
          usedDevice = resL.device;
          allSegments.push(...resL.segments);
        }

        // Right channel: Tab / Meeting Audio
        if (hasMeaningfulSpeech(decoded.right16k)) {
          const vadR = enableVad ? runLocalVad(decoded.right16k) : null;
          const audioR = vadR ? vadR.audio : decoded.right16k;
          const resR = await whisperClient.transcribe(
            {
              audio: audioR,
              duration: audioR.length / 16000,
              modelId: selectedModel,
              preferWebGPU: hardware.webgpu,
              language: speechLang,
              task: whisperTask,
              vadRegions: vadR?.regions,
              speaker: meetingLabel,
            },
            callbacks
          );
          usedDevice = resR.device;
          vadStats = vadR?.stats;
          allSegments.push(...resR.segments);
        }

        // Merge chronologically!
        allSegments.sort((a, b) => a.start - b.start);
      } else {
        const vadRes = enableVad ? runLocalVad(decoded.mono16k) : null;
        const audio = vadRes ? vadRes.audio : decoded.mono16k;
        vadStats = vadRes?.stats;
        const res = await whisperClient.transcribe(
          {
            audio,
            duration: audio.length / 16000,
            modelId: selectedModel,
            preferWebGPU: hardware.webgpu,
            language: speechLang,
            task: whisperTask,
            vadRegions: vadRes?.regions,
          },
          callbacks
        );
        usedDevice = res.device;
        allSegments.push(...res.segments);
      }

      setDownloadProgress(null);
      const finalSegments = glossary.trim()
        ? applyGlossaryToSegments(allSegments, glossary)
        : allSegments;

      const session: TranscriptionSession = {
        id: `rec-${Date.now()}`,
        title: completed.isStereoMeeting
          ? lang === 'es'
            ? `Reunión — ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : `Meeting — ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
          : lang === 'es'
            ? `Grabación — ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : `Recording — ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        sourceType: completed.isStereoMeeting ? 'meeting' : 'recording',
        engine: usedDevice === 'webgpu' ? 'whisper-webgpu' : 'whisper-wasm',
        modelId: selectedModel,
        language: speechLang,
        task: whisperTask,
        duration: decoded.duration || completed.durationSec,
        segments: finalSegments,
        glossary,
        waveformPeaks: decoded.waveformPeaks,
        hasAudio: true,
        audioMimeType: completed.mimeType,
        vadStats,
      };

      await persistAndActivateSession(session, completed.blob);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setRecState('idle');
      setRecElapsed(0);
      setModelStatus('ready');
    }
  }, [
    enableVad,
    enhanceVoice,
    glossary,
    hardware.webgpu,
    lang,
    persistAndActivateSession,
    selectedModel,
    speechLang,
    whisperTask,
  ]);

  const startRecording = async () => {
    setErrorMsg(null);
    trackEvent('recording_started', { mode: recordMode });
    const rec = new MeetingRecorder();
    recorderRef.current = rec;

    try {
      await rec.start(
        recordMode,
        (levels) => setRecLevels(levels),
        () => {
          // User clicked "Stop sharing" in Chrome's top bar
          stopAndTranscribeRecording();
        }
      );
      setRecState('recording');
      setRecElapsed(0);
      recTimerRef.current = window.setInterval(() => {
        setRecElapsed(rec.getElapsedSeconds());
      }, 250);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'NO_SYSTEM_AUDIO') {
        setErrorMsg(t.noSystemAudioErr);
      } else {
        setErrorMsg(t.micDenied);
      }
      setRecState('idle');
    }
  };

  const togglePauseRecording = () => {
    if (!recorderRef.current) return;
    if (recState === 'recording') {
      recorderRef.current.pause();
      setRecState('paused');
    } else if (recState === 'paused') {
      recorderRef.current.resume();
      setRecState('recording');
    }
  };

  const handleLoadDemo = async () => {
    const demo = buildDemoSession(lang);
    await persistAndActivateSession(demo, null);
    trackEvent('demo_loaded', { language: lang });
    showToast(lang === 'es' ? 'Ejemplo cargado. ¡Probá limpiar muletillas o exportar!' : 'Sample loaded. Try filler cleanup or exports!');
  };

  const handleExportHistoryBackup = async () => {
    const json = await exportSessionsBackup();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voznauta_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportHistoryBackup = async (jsonText: string) => {
    try {
      const count = await importSessionsBackup(jsonText);
      const updated = await listSessions();
      setSessions(updated);
      showToast(t.historyImportedToast.replace('{n}', String(count)));
    } catch {
      setErrorMsg(lang === 'es' ? 'Archivo JSON de respaldo inválido.' : 'Invalid backup JSON file.');
    }
  };

  const selectedModelInfo = WHISPER_MODELS.find((m) => m.id === selectedModel);

  return (
    <div className="nauta-bg-glow flex min-h-screen flex-col">
      <Header
        lang={lang}
        theme={theme}
        t={t}
        historyCount={sessions.length}
        onToggleLang={handleToggleLang}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenHistory={() => setHistoryOpen(true)}
        onResetBrand={() => {
          const home = SEO_ROUTES.find((r) => r.key === 'home' && r.lang === lang) || SEO_ROUTES[0];
          navigateToSeoRoute(home);
        }}
      />

      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-8 pb-6 sm:px-6 sm:pt-10">
        {/* HERO COMPACT (Direct to action like StemNauta / PDFNauta / ConverNauta) */}
        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--accent-yellow-soft)',
                color: 'var(--accent-yellow-text-strong)',
                border: '1px solid var(--accent-yellow-border)',
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.heroBadge}
            </span>

            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: hardware.webgpu ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
                color: hardware.webgpu ? 'var(--status-success)' : 'var(--text-secondary)',
                border: hardware.webgpu
                  ? '1px solid var(--status-success-border)'
                  : '1px solid var(--border-subtle)',
              }}
            >
              <Cpu className="h-3.5 w-3.5" />
              {activeDevice === 'wasm'
                ? t.hwCpuMode
                : hardware.webgpu
                  ? t.hwWebGpuActive
                  : t.hwCpuMode}
            </span>
          </div>

          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            {activeRoute.heroTitleStart}{' '}
            <span style={{ color: 'var(--accent-yellow-text)' }}>{activeRoute.heroTitleAccent}</span>{' '}
            {activeRoute.heroTitleEnd}
          </h1>
          <p
            className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed sm:text-base"
            style={{ color: 'var(--text-secondary)' }}
          >
            {activeRoute.heroSubtitle}
          </p>
        </section>

        {/* MAIN INTERACTIVE STUDIO CARD */}
        <section className="nauta-card-featured mt-7 rounded-3xl p-4 sm:p-6">
          {/* 3 Primary Mode Tabs */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(
              [
                { id: 'file', icon: Upload, title: t.tabFile, sub: t.tabFileSub },
                { id: 'dictate', icon: Mic, title: t.tabDictate, sub: t.tabDictateSub },
                { id: 'record', icon: Radio, title: t.tabRecord, sub: t.tabRecordSub },
              ] as Array<{ id: InputTab; icon: React.ComponentType<{ className?: string }>; title: string; sub: string }>
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 text-left transition"
                  style={{
                    backgroundColor: active ? 'var(--accent-yellow-soft)' : 'var(--bg-elevated)',
                    border: active
                      ? '1.5px solid var(--accent-yellow-border-strong)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: active ? 'var(--accent-yellow)' : 'var(--bg-card)',
                      color: active ? 'var(--text-on-accent)' : 'var(--accent-yellow-text)',
                      border: active ? 'none' : '1px solid var(--border-subtle)',
                    }}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="font-display block truncate text-sm font-bold">{tab.title}</span>
                    <span className="block truncate text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      {tab.sub}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* AI Engine Configuration Bar */}
          <div
            className="mt-4 rounded-2xl p-3.5 sm:p-4"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              {/* Model Selector */}
              <div className="md:col-span-5">
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {t.modelLabel}
                </label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value as WhisperModelId)}
                  disabled={isProcessingQueue}
                  className="nauta-input h-10 w-full truncate rounded-xl px-3 text-xs font-semibold sm:text-sm"
                >
                  {WHISPER_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {lang === 'es' ? m.nameEs : m.nameEn} • {m.sizeLabel} — {lang === 'es' ? m.badgeEs : m.badgeEn}
                    </option>
                  ))}
                </select>
                {selectedModelInfo && (
                  <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {lang === 'es' ? selectedModelInfo.descEs : selectedModelInfo.descEn}
                  </p>
                )}
              </div>

              {/* Language Selector */}
              <div className="md:col-span-4">
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {t.languageLabel}
                </label>
                <select
                  value={speechLang}
                  onChange={(e) => setSpeechLang(e.target.value)}
                  className="nauta-input h-10 w-full truncate rounded-xl px-3 text-xs font-semibold sm:text-sm"
                >
                  {SPEECH_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {lang === 'es' ? l.labelEs : l.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              {/* Task Selector (Transcribe vs Translate to EN) */}
              <div className="md:col-span-3">
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {t.taskLabel}
                </label>
                <select
                  value={whisperTask}
                  onChange={(e) => setWhisperTask(e.target.value as 'transcribe' | 'translate')}
                  className="nauta-input h-10 w-full truncate rounded-xl px-3 text-xs font-semibold sm:text-sm"
                >
                  <option value="transcribe">{t.taskTranscribe}</option>
                  <option value="translate">{t.taskTranslate}</option>
                </select>
              </div>
            </div>

            {/* Expandable Advanced Options (VAD, Voice Enhancer, Glossary, Model Cache) */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold transition hover:opacity-80"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Settings2 className="h-3.5 w-3.5" style={{ color: 'var(--accent-yellow-text)' }} />
                <span>{t.advancedOptions}</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <WifiOff className="h-3 w-3" />
                  {t.hwLocalCache}
                </span>
                <button
                  type="button"
                  onClick={handlePreloadModel}
                  disabled={modelStatus === 'loading' || isProcessingQueue}
                  className="nauta-btn-secondary cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                >
                  {t.preloadModelBtn}
                </button>
                <button
                  type="button"
                  onClick={handleClearModelCache}
                  className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                >
                  <HardDrive className="h-3 w-3" />
                  {t.clearModelCacheBtn}
                </button>
              </div>
            </div>

            {showAdvanced && (
              <div className="mt-3 grid grid-cols-1 gap-3 border-t pt-3 md:grid-cols-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="space-y-2.5">
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={enableVad}
                      onChange={(e) => setEnableVad(e.target.checked)}
                      className="mt-0.5 accent-yellow-400"
                    />
                    <span>
                      <span className="block text-xs font-bold">{t.vadLabel}</span>
                      <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {t.vadHint}
                      </span>
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={enhanceVoice}
                      onChange={(e) => setEnhanceVoice(e.target.checked)}
                      className="mt-0.5 accent-yellow-400"
                    />
                    <span>
                      <span className="block text-xs font-bold">{t.enhanceLabel}</span>
                      <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {t.enhanceHint}
                      </span>
                    </span>
                  </label>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold">{t.glossaryLabel}</label>
                  <textarea
                    value={glossary}
                    onChange={(e) => setGlossary(e.target.value)}
                    rows={3}
                    placeholder={t.glossaryPlaceholder}
                    className="nauta-input w-full rounded-xl p-2.5 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* MODEL DOWNLOAD / PROCESSING PROGRESS BAR */}
          {(downloadProgress || modelStatus === 'loading' || modelStatus === 'transcribing') && (
            <div
              className="mt-4 rounded-2xl p-3.5"
              style={{
                backgroundColor: 'var(--accent-yellow-soft)',
                border: '1px solid var(--accent-yellow-border)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--accent-yellow-text)' }} />
                  {downloadProgress && downloadProgress.progress > 0 && downloadProgress.progress < 100
                    ? `${t.statusLoadingModel} (${downloadProgress.file})`
                    : modelStatus === 'transcribing'
                      ? `${t.statusTranscribing}${chunkProgress > 0 ? ` • #${chunkProgress}` : ''}`
                      : t.statusLoadingModel}
                </span>
                <span className="tabular-nums" style={{ color: 'var(--accent-yellow-text-strong)' }}>
                  {downloadProgress && downloadProgress.progress > 0
                    ? `${Math.round(downloadProgress.progress)}%`
                    : ''}
                </span>
              </div>

              <div
                className="mt-2 h-2 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--bg-card)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width:
                      downloadProgress && downloadProgress.progress > 0
                        ? `${Math.min(100, Math.round(downloadProgress.progress))}%`
                        : '65%',
                    backgroundColor: 'var(--accent-yellow)',
                  }}
                />
              </div>
              <SupportInlineHint
                lang={lang}
                appName="VozNauta"
                className="mt-2.5 w-full"
                messageEs="Transcribiendo 100% local con Whisper IA gratis. Si te sirve,"
                messageEn="Transcribing 100% locally with Whisper AI for free. If it helps,"
              />
            </div>
          )}

          {/* ERROR BANNER */}
          {errorMsg && (
            <div
              className="mt-4 flex items-start justify-between gap-3 rounded-2xl p-3.5 text-xs"
              style={{
                backgroundColor: 'var(--status-danger-bg)',
                border: '1px solid var(--status-danger-border)',
                color: 'var(--status-danger)',
              }}
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button type="button" onClick={() => setErrorMsg(null)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 1: UPLOAD FILE / BATCH (WhatsApp, Audio, Video)            */}
          {/* ============================================================== */}
          {activeTab === 'file' && (
            <div className="mt-5 space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.length) {
                    addFilesToQueue(e.dataTransfer.files);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition"
                style={{
                  backgroundColor: isDragging ? 'var(--accent-yellow-soft)' : 'var(--bg-elevated)',
                  borderColor: isDragging
                    ? 'var(--accent-yellow)'
                    : 'var(--border-default)',
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="audio/*,video/*,.ogg,.opus,.m4a,.mp3,.wav,.flac,.webm,.mp4,.mov"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) addFilesToQueue(e.target.files);
                    e.target.value = '';
                  }}
                />
                <span
                  className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: 'var(--accent-yellow-soft)',
                    color: 'var(--accent-yellow-text)',
                    border: '1px solid var(--accent-yellow-border)',
                  }}
                >
                  <Upload className="h-7 w-7" />
                </span>
                <p className="font-display text-base font-bold sm:text-lg">{t.dropTitle}</p>
                <p className="mt-1 max-w-xl text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {t.dropSubtitle}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="nauta-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
                  >
                    <FileAudio className="h-4 w-4" />
                    {t.selectFilesBtn}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleLoadDemo();
                    }}
                    className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                  >
                    <Sparkles className="h-4 w-4" style={{ color: 'var(--accent-yellow-text)' }} />
                    {t.loadDemoBtn}
                  </button>
                </div>
              </div>

              {/* Batch Queue List */}
              {queue.length > 0 && (
                <div
                  className="rounded-2xl p-4"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-sm font-bold">
                        {t.batchQueueTitle} ({queue.length})
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isProcessingQueue}
                        className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t.batchAddMore}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQueue([])}
                        disabled={isProcessingQueue}
                        className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t.batchClear}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {queue.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileAudio className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-yellow-text)' }} />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold sm:text-sm">{item.name}</p>
                            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              {formatBytes(item.size)}
                              {item.duration ? ` • ${formatTimestamp(item.duration)}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                            style={{
                              backgroundColor:
                                item.status === 'done'
                                  ? 'var(--status-success-bg)'
                                  : item.status === 'error'
                                    ? 'var(--status-danger-bg)'
                                    : item.status === 'transcribing' || item.status === 'decoding'
                                      ? 'var(--accent-yellow-soft)'
                                      : 'var(--bg-elevated)',
                              color:
                                item.status === 'done'
                                  ? 'var(--status-success)'
                                  : item.status === 'error'
                                    ? 'var(--status-danger)'
                                    : item.status === 'transcribing' || item.status === 'decoding'
                                      ? 'var(--accent-yellow-text-strong)'
                                      : 'var(--text-secondary)',
                            }}
                          >
                            {(item.status === 'decoding' || item.status === 'transcribing') && (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            )}
                            {item.status === 'done' && <CheckCircle2 className="h-3 w-3" />}
                            {item.status === 'queued' && t.statusQueued}
                            {item.status === 'decoding' && t.statusDecoding}
                            {item.status === 'transcribing' && t.statusTranscribing}
                            {item.status === 'done' && t.statusDone}
                            {item.status === 'error' && t.statusError}
                          </span>

                          {!isProcessingQueue && (
                            <button
                              type="button"
                              onClick={() => setQueue((prev) => prev.filter((q) => q.id !== item.id))}
                              className="cursor-pointer rounded-md p-1 opacity-60 hover:opacity-100"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {queue.length > 1 && (
                    <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      <input
                        type="checkbox"
                        checked={mergeBatch}
                        onChange={(e) => setMergeBatch(e.target.checked)}
                        className="accent-yellow-400"
                      />
                      {t.batchMergeLabel}
                    </label>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={processFileQueue}
                      disabled={isProcessingQueue}
                      className="nauta-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
                    >
                      {isProcessingQueue ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Zap className="h-4 w-4" />
                      )}
                      {isProcessingQueue ? t.transcribingBtn : t.startTranscribeBtn}
                    </button>

                    {isProcessingQueue && (
                      <button
                        type="button"
                        onClick={handleCancelProcessing}
                        className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold"
                      >
                        <Square className="h-3.5 w-3.5" />
                        {t.cancelBtn}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: LIVE DICTATION (Web Speech Instant + Local Whisper)     */}
          {/* ============================================================== */}
          {activeTab === 'dictate' && (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      id: 'instant',
                      title: t.dictateModeInstant,
                      desc: t.dictateModeInstantDesc,
                      icon: Zap,
                    },
                    {
                      id: 'private',
                      title: t.dictateModePrivate,
                      desc: t.dictateModePrivateDesc,
                      icon: ShieldCheck,
                    },
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = dictateMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      disabled={isDictating}
                      onClick={() => setDictateMode(mode.id)}
                      className="flex cursor-pointer items-start gap-3 rounded-2xl p-4 text-left transition disabled:opacity-60"
                      style={{
                        backgroundColor: active ? 'var(--accent-yellow-soft)' : 'var(--bg-elevated)',
                        border: active
                          ? '1.5px solid var(--accent-yellow-border-strong)'
                          : '1px solid var(--border-subtle)',
                      }}
                    >
                      <span
                        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: active ? 'var(--accent-yellow)' : 'var(--bg-card)',
                          color: active ? 'var(--text-on-accent)' : 'var(--accent-yellow-text)',
                        }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="font-display block text-sm font-bold">{mode.title}</span>
                        <span className="mt-0.5 block text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          {mode.desc}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {dictateMode === 'instant' && (
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  <input
                    type="checkbox"
                    checked={voiceCommands}
                    onChange={(e) => setVoiceCommands(e.target.checked)}
                    disabled={isDictating}
                    className="accent-yellow-400"
                  />
                  {t.voiceCommandsLabel}
                </label>
              )}

              <div
                className="flex flex-col items-center justify-center rounded-2xl p-6 text-center"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  onClick={isDictating ? stopDictation : startDictation}
                  className={`flex h-16 w-16 cursor-pointer items-center justify-center rounded-full transition ${
                    isDictating ? 'recording-pulse' : ''
                  }`}
                  style={{
                    backgroundColor: isDictating ? '#ef4444' : 'var(--accent-yellow)',
                    color: isDictating ? '#ffffff' : 'var(--text-on-accent)',
                  }}
                >
                  {isDictating ? <Square className="h-6 w-6 fill-current" /> : <Mic className="h-7 w-7 stroke-[2.4]" />}
                </button>

                <p className="font-display mt-3 text-sm font-bold">
                  {isDictating ? t.listeningNow : t.startDictating}
                </p>

                {isDictating && dictateMode === 'private' && (
                  <div className="mt-3 w-full max-w-xs space-y-2">
                    <div
                      className="h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--bg-card)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-75"
                        style={{
                          width: `${Math.max(4, Math.round(dictateLevel * 100))}%`,
                          backgroundColor: 'var(--accent-yellow)',
                        }}
                      />
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {t.listeningPrivateHint}
                      {privateChunksPending > 0 ? ` (${privateChunksPending}...)` : ''}
                    </p>
                  </div>
                )}

                {interimText && (
                  <div
                    className="mt-4 w-full max-w-2xl rounded-xl px-4 py-2.5 text-sm italic"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--accent-yellow-border)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    “{interimText}…”
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: RECORD AUDIO / BOT-FREE MEETING (Stereo Split!)         */}
          {/* ============================================================== */}
          {activeTab === 'record' && (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      id: 'mic',
                      title: t.recordModeMic,
                      desc: t.recordModeMicDesc,
                      icon: Mic,
                    },
                    {
                      id: 'meeting-stereo',
                      title: t.recordModeMeeting,
                      desc: t.recordModeMeetingDesc,
                      icon: Radio,
                    },
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = recordMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      disabled={recState !== 'idle'}
                      onClick={() => setRecordMode(mode.id)}
                      className="flex cursor-pointer items-start gap-3 rounded-2xl p-4 text-left transition disabled:opacity-60"
                      style={{
                        backgroundColor: active ? 'var(--accent-yellow-soft)' : 'var(--bg-elevated)',
                        border: active
                          ? '1.5px solid var(--accent-yellow-border-strong)'
                          : '1px solid var(--border-subtle)',
                      }}
                    >
                      <span
                        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: active ? 'var(--accent-yellow)' : 'var(--bg-card)',
                          color: active ? 'var(--text-on-accent)' : 'var(--accent-yellow-text)',
                        }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="font-display block text-sm font-bold">{mode.title}</span>
                        <span className="mt-0.5 block text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          {mode.desc}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {recordMode === 'meeting-stereo' && (
                <div
                  className="flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: 'var(--status-info-bg)',
                    border: '1px solid var(--status-info-border)',
                    color: 'var(--status-info)',
                  }}
                >
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-semibold">{t.meetingTip}</p>
                    <p className="mt-0.5 opacity-90">{t.stereoSplitNote}</p>
                  </div>
                </div>
              )}

              <div
                className="flex flex-col items-center justify-center rounded-2xl p-6 text-center"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="font-mono text-3xl font-extrabold tabular-nums">
                  {formatTimestamp(recElapsed)}
                </div>

                {/* Live VU Meters */}
                {(recState === 'recording' || recState === 'paused') && (
                  <div className="mt-4 w-full max-w-md space-y-2.5 text-left">
                    <div>
                      <div className="mb-1 flex justify-between text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        <span>{t.micLevelLabel}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-card)' }}>
                        <div
                          className="h-full rounded-full transition-all duration-75"
                          style={{
                            width: `${Math.max(3, Math.round(recLevels.mic * 100))}%`,
                            backgroundColor: 'var(--accent-yellow)',
                          }}
                        />
                      </div>
                    </div>

                    {recordMode === 'meeting-stereo' && (
                      <div>
                        <div className="mb-1 flex justify-between text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                          <span>{t.sysLevelLabel}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-card)' }}>
                          <div
                            className="h-full rounded-full transition-all duration-75"
                            style={{
                              width: `${Math.max(3, Math.round(recLevels.system * 100))}%`,
                              backgroundColor: 'var(--status-success-icon)',
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {recState === 'idle' && (
                    <button
                      type="button"
                      onClick={startRecording}
                      className="nauta-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-3 text-sm"
                    >
                      <Radio className="h-4 w-4" />
                      {t.startRecording}
                    </button>
                  )}

                  {(recState === 'recording' || recState === 'paused') && (
                    <>
                      <button
                        type="button"
                        onClick={togglePauseRecording}
                        className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                      >
                        {recState === 'recording' ? (
                          <>
                            <Pause className="h-4 w-4" />
                            {t.pauseRecording}
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4" />
                            {t.resumeRecording}
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={stopAndTranscribeRecording}
                        className="nauta-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
                      >
                        <Square className="h-4 w-4 fill-current" />
                        {t.stopAndTranscribe}
                      </button>
                    </>
                  )}

                  {recState === 'processing' && (
                    <span className="inline-flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--accent-yellow-text)' }}>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t.statusTranscribing}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ACTIVE TRANSCRIPT WORKSPACE */}
        <div className="mt-7">
          {activeSession ? (
            <TranscriptWorkspace
              session={activeSession}
              audioUrl={activeAudioUrl}
              lang={lang}
              t={t}
              glossary={glossary}
              onUpdateSession={handleUpdateActiveSession}
              onToast={showToast}
            />
          ) : (
            <div
              className="rounded-2xl border border-dashed px-6 py-8 text-center text-xs sm:text-sm"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              {t.workspaceEmptyHint}
            </div>
          )}
        </div>
      </main>

      <FooterAndInfo
        lang={lang}
        t={t}
        activeRoutePath={activeRoute.path}
        onNavigateRoute={navigateToSeoRoute}
      />

      {/* HISTORY DRAWER */}
      <HistoryDrawer
        open={historyOpen}
        sessions={sessions}
        activeSessionId={activeSession?.id ?? null}
        t={t}
        onClose={() => setHistoryOpen(false)}
        onSelectSession={handleSelectHistorySession}
        onDeleteSession={handleDeleteHistorySession}
        onClearAll={async () => {
          await clearAllSessions();
          setSessions([]);
          setActiveSession(null);
          setAudioFromBlob(null);
        }}
        onExportBackup={handleExportHistoryBackup}
        onImportBackup={handleImportHistoryBackup}
      />

      {/* FLOATING TOAST */}
      {toastMsg && (
        <div
          className="fixed right-4 bottom-5 z-50 flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold shadow-2xl sm:text-sm"
          style={{
            backgroundColor: 'var(--accent-yellow)',
            color: 'var(--text-on-accent)',
          }}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      <SupportToast
        lang={lang}
        appName="VozNauta"
        titleEs="¡Transcripción lista!"
        titleEn="Transcript ready!"
        bodyEs="VozNauta transcribe 100% local, sin bots ni suscripciones. Si te ahorró tiempo, podés apoyarnos."
        bodyEn="VozNauta transcribes 100% locally with no bots or subscriptions. If it saved you time, support us."
        bottomClass={toastMsg ? 'bottom-20' : 'bottom-5'}
      />
    </div>
  );
}
