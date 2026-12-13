import type { UILang } from '../types/transcription';

export const TRANSLATIONS = {
  es: {
    backToJoapps: 'Volver a JoApps',
    headerTagline: 'Voz a texto con IA local, privado y sin límites',
    headerFreePill: '100% Gratis • Sin Servidores',
    historyBtn: 'Historial',
    heroBadge: 'Whisper IA en tu navegador (WebGPU + CPU) • Sin límites de minutos',
    heroTitleStart: 'Pasá cualquier',
    heroTitleAccent: 'voz a texto',
    heroTitleEnd: 'en segundos y sin subir archivos',
    heroSubtitle:
      'Transcribí notas de voz de WhatsApp (.ogg/.opus), grabá reuniones sin bots, dictá en vivo y generá subtítulos SRT/VTT con privacidad absoluta.',
    hwWebGpuActive: 'GPU WebGPU lista',
    hwCpuMode: 'Modo CPU (WASM)',
    hwLocalCache: 'Se descarga 1 vez y funciona offline',

    // Tabs
    tabFile: 'Subir Archivo / Lote',
    tabFileSub: 'WhatsApp, MP3, WAV, MP4, WebM',
    tabDictate: 'Dictar en Vivo',
    tabDictateSub: 'Tiempo real o privado offline',
    tabRecord: 'Grabar Audio / Reunión',
    tabRecordSub: 'Micrófono o Pestaña sin bots',

    // Model & settings bar
    aiEngineTitle: 'Motor IA Local (Whisper)',
    modelLabel: 'Modelo local',
    languageLabel: 'Idioma del audio',
    taskLabel: 'Acción',
    taskTranscribe: 'Transcribir (mismo idioma)',
    taskTranslate: 'Traducir al inglés',
    vadLabel: 'Recorte inteligente de silencios (VAD)',
    vadHint: 'Acelera 2x–3x y evita texto inventado en pausas largas',
    enhanceLabel: 'Mejorar voz y normalizar volumen',
    enhanceHint: 'Filtro de ruido grave + compresor suave para audios lejanos',
    glossaryLabel: 'Glosario / Nombres propios (opcional)',
    glossaryPlaceholder:
      'Ej: VozNauta, JoApps, WebGPU, Dr. Martínez, k8s => Kubernetes (separados por coma o enter)',
    advancedOptions: 'Opciones avanzadas (VAD, mejora de audio y glosario)',
    preloadModelBtn: 'Precargar modelo',
    clearModelCacheBtn: 'Limpiar caché IA',
    cacheClearedToast: 'Caché de modelos IA liberada.',

    // File upload & batch
    dropTitle: 'Arrastrá audios, videos o notas de voz de WhatsApp aquí',
    dropSubtitle: 'Soporta MP3, WAV, OGG/OPUS (WhatsApp), M4A, FLAC, MP4, WebM y MOV — uno o varios archivos a la vez',
    selectFilesBtn: 'Elegir archivos',
    loadDemoBtn: 'Probar con ejemplo',
    batchQueueTitle: 'Cola de archivos',
    batchMergeLabel: 'Unir todos los archivos en una sola transcripción cronológica',
    batchAddMore: 'Agregar más',
    batchClear: 'Limpiar cola',
    startTranscribeBtn: 'Transcribir localmente',
    transcribingBtn: 'Transcribiendo...',
    cancelBtn: 'Cancelar',
    statusQueued: 'En cola',
    statusDecoding: 'Decodificando y limpiando audio...',
    statusLoadingModel: 'Descargando / cargando modelo IA local...',
    statusTranscribing: 'Transcribiendo en tu dispositivo...',
    statusDone: 'Listo',
    statusError: 'Error',

    // Dictate tab
    dictateModeInstant: 'Instantáneo (Web Speech API)',
    dictateModeInstantDesc: 'Latencia cero, sin descargar modelo. Ideal para dictar rápido en Chrome / Edge.',
    dictateModePrivate: '100% Privado Offline (Whisper Local)',
    dictateModePrivateDesc: 'Procesa tu voz en tu dispositivo por pausas. Funciona en Firefox/Brave y sin internet.',
    voiceCommandsLabel: 'Comandos de puntuación por voz ("punto", "coma", "nuevo párrafo")',
    startDictating: 'Empezar a dictar',
    stopDictating: 'Detener dictado',
    listeningNow: 'Escuchando... hablá con naturalidad',
    listeningPrivateHint: 'Hablá en frases: al hacer una breve pausa se transcribe localmente.',
    webSpeechUnsupported:
      'Tu navegador no soporta Web Speech API. Usá el modo "100% Privado Offline (Whisper Local)" aquí al lado.',
    micDenied: 'No se pudo acceder al micrófono. Verificá los permisos del navegador.',

    // Record / Meeting tab
    recordModeMic: 'Solo Micrófono',
    recordModeMicDesc: 'Notas de voz, entrevistas presenciales, clases o ideas rápidas.',
    recordModeMeeting: 'Reunión sin Bots (Pestaña + Micrófono)',
    recordModeMeetingDesc:
      'Capturá Meet, Zoom, Teams o YouTube junto con tu micrófono. Separa automáticamente "Vos" vs. "Reunión" por canal estéreo.',
    meetingTip:
      'Al elegir la pestaña o pantalla, activá la casilla "Compartir también el audio de la pestaña".',
    startRecording: 'Iniciar grabación',
    pauseRecording: 'Pausar',
    resumeRecording: 'Reanudar',
    stopAndTranscribe: 'Detener y transcribir',
    recordingLive: 'Grabando localmente...',
    recordingPaused: 'Grabación pausada',
    micLevelLabel: 'Tu micrófono (Canal Izq → Vos)',
    sysLevelLabel: 'Audio de pestaña/reunión (Canal Der → Reunión)',
    noSystemAudioErr:
      'No se detectó audio en la pestaña compartida. Recordá tildar "Compartir audio de la pestaña" en el diálogo del navegador.',
    stereoSplitNote: 'Separación automática de hablantes activa: Canal Izq (Vos) + Canal Der (Reunión).',

    // Editor & Workspace
    workspaceEmptyHint: 'Tus transcripciones aparecerán aquí con reproductor sincronizado, limpieza rápida y exportación.',
    untitledSession: 'Transcripción sin título',
    viewBlocks: 'Bloques sincronizados',
    viewDocument: 'Texto corrido',
    viewSubtitles: 'Subtítulos (SRT/VTT)',
    wordsLabel: 'palabras',
    charsLabel: 'caracteres',
    readTimeLabel: 'min lectura',
    vadSavedBadge: 'VAD ahorró',
    ofSilence: 'de silencio',
    speedLabel: 'Velocidad',
    shortcutsHint: 'Atajos: Clic en [00:00] salta al segundo • Ctrl+Espacio Play/Pausa',
    speakerPlaceholder: 'Hablante',
    renameSpeakerTitle: 'Renombrar este hablante en todo el documento',
    deleteSegTitle: 'Eliminar bloque',
    mergeNextTitle: 'Unir con el siguiente bloque',
    addSegmentBtn: 'Agregar bloque',

    // Cleanup & Productivity tools
    cleanFillersBtn: 'Quitar muletillas',
    findReplaceBtn: 'Buscar y reemplazar',
    applyGlossaryBtn: 'Aplicar glosario',
    undoBtn: 'Deshacer',
    findPlaceholder: 'Buscar texto...',
    replacePlaceholder: 'Reemplazar por...',
    replaceAllBtn: 'Reemplazar todo',
    caseSensitiveLabel: 'Mayús/Minús',
    fillersRemovedToast: 'Muletillas limpiadas en {n} bloques.',
    noFillersFoundToast: 'No se encontraron muletillas para limpiar.',
    replacementsToast: '{n} reemplazos aplicados.',
    glossaryAppliedToast: 'Glosario aplicado al documento.',

    // Subtitles editor
    subPresetReels: 'Reels / TikTok (28 chars)',
    subPresetYoutube: 'YouTube / Estándar (42 chars)',
    subPresetCinema: 'Ancho / TV (52 chars)',
    subMaxChars: 'Máx. caracteres/línea',
    subMaxLines: 'Máx. líneas',
    subMaxDuration: 'Máx. duración (seg)',
    subTotalCues: 'subtítulos generados',
    subCpsGood: 'Lectura cómoda',
    subCpsFast: 'Rápido',

    // AI Prompts & Export
    copyCleanBtn: 'Copiar texto',
    copyTimestampsBtn: 'Copiar con tiempos',
    copiedToast: '¡Copiado al portapapeles!',
    copyPromptBtn: 'Copiar con Prompt IA',
    copyPromptHint: 'Copia tu transcripción lista para pegar en ChatGPT, Gemini o Claude en 1 clic',
    promptCopiedToast: 'Prompt + transcripción copiados. ¡Pegalo en tu IA favorita!',
    exportTitle: 'Exportar',
    exportTxt: 'Texto (.txt)',
    exportTxtTs: 'Texto + Tiempos (.txt)',
    exportMd: 'Markdown (.md)',
    exportDocx: 'Word (.docx)',
    exportPdf: 'PDF (.pdf)',
    exportSrt: 'Subtítulos (.srt)',
    exportVtt: 'WebVTT (.vtt)',
    exportJson: 'JSON (.json)',
    exportCsv: 'Excel / CSV (.csv)',

    // History Drawer
    historyTitle: 'Historial local (en tu dispositivo)',
    historySearchPlaceholder: 'Buscar por título o contenido...',
    historyEmpty: 'Todavía no tenés transcripciones guardadas.',
    historyExportBackup: 'Respaldar JSON',
    historyImportBackup: 'Importar JSON',
    historyClearAll: 'Borrar todo',
    historyConfirmClear: '¿Borrar todas las transcripciones locales de este navegador?',
    historyImportedToast: 'Se importaron {n} transcripciones al historial local.',
    historyPrivacyNote: 'Todo se guarda únicamente en IndexedDB de tu navegador.',

    // Cross-links & Features
    featuresTitle: 'Pensado para ahorrar horas todos los días',
    ecosystemTitle: 'Más herramientas 100% locales de JoApps',
    stemHintText: '¿Tu audio tiene música fuerte de fondo? Separá la voz limpia gratis en',

    // FAQ
    faqTitle: 'Preguntas frecuentes',
    faqs: [
      {
        q: '¿Cómo paso notas de voz de WhatsApp a texto gratis?',
        a: 'Descargá o reenviá tus audios de WhatsApp (.ogg o .opus) y arrastralos directamente a la pestaña "Subir Archivo / Lote". Podés soltar varios audios juntos, unirlos en un solo texto y copiarlos o descargarlos en Word/TXT sin límites.',
      },
      {
        q: '¿Mis audios o reuniones se suben a algún servidor?',
        a: 'No. Con Whisper Local (WebGPU/WASM), todo el procesamiento ocurre en tu propia computadora o celular. Tus archivos médicos, legales, clases o reuniones privadas jamás salen de tu dispositivo. Solo el modo "Dictado Instantáneo" usa el motor del navegador (Web Speech API).',
      },
      {
        q: '¿Cómo funciona la grabación de reuniones sin bots?',
        a: 'En la pestaña "Grabar Audio / Reunión" elegí "Reunión sin Bots", seleccioná la pestaña de Meet, Zoom, Teams o YouTube y marcá "Compartir audio de la pestaña". VozNauta graba tu micrófono en el canal izquierdo y la reunión en el derecho para separar automáticamente "Vos" y "Reunión" al transcribir.',
      },
      {
        q: '¿Por qué descarga un archivo la primera vez que uso IA local?',
        a: 'Para funcionar gratis, sin límites y sin servidores, el modelo Whisper se descarga una única vez en la caché de tu navegador (desde 65 MB el modelo Rápido). A partir de ese momento carga al instante y funciona incluso sin conexión a internet.',
      },
      {
        q: '¿Qué diferencia hay entre WebGPU y CPU (WASM)?',
        a: 'Si tu navegador y placa de video soportan WebGPU (Chrome/Edge modernos), VozNauta acelera la transcripción usando tu GPU y es varias veces más rápido. Si no, cambia automáticamente a modo CPU (WebAssembly) para que funcione igual en cualquier equipo.',
      },
    ],

    // Footer
    footerPrivacyStrong: 'Privacidad absoluta (100% en tu dispositivo):',
    footerPrivacyRest:
      'las transcripciones con IA local, limpieza de audio, subtítulos y exportaciones se ejecutan directamente en tu navegador. Tus audios nunca se suben ni se almacenan en servidores externos.',
    footerVisitJoapps: 'Explorar JoApps',
  },

  en: {
    backToJoapps: 'Back to JoApps',
    headerTagline: 'Local AI speech-to-text, private & unlimited',
    headerFreePill: '100% Free • No Servers',
    historyBtn: 'History',
    heroBadge: 'Local Whisper AI in your browser (WebGPU + CPU) • Unlimited minutes',
    heroTitleStart: 'Turn any',
    heroTitleAccent: 'voice into text',
    heroTitleEnd: 'in seconds without uploading files',
    heroSubtitle:
      'Transcribe WhatsApp voice notes (.ogg/.opus), record meetings without bots, dictate live, and export SRT/VTT subtitles, Word, and PDF with total privacy.',
    hwWebGpuActive: 'WebGPU Ready',
    hwCpuMode: 'CPU Mode (WASM)',
    hwLocalCache: 'Downloads once, works offline',

    // Tabs
    tabFile: 'Upload File / Batch',
    tabFileSub: 'WhatsApp, MP3, WAV, MP4, WebM',
    tabDictate: 'Live Dictation',
    tabDictateSub: 'Real-time or private offline',
    tabRecord: 'Record Audio / Meeting',
    tabRecordSub: 'Mic or Bot-Free Tab Capture',

    // Model & settings bar
    aiEngineTitle: 'Local AI Engine (Whisper)',
    modelLabel: 'Local model',
    languageLabel: 'Audio language',
    taskLabel: 'Task',
    taskTranscribe: 'Transcribe (same language)',
    taskTranslate: 'Translate to English',
    vadLabel: 'Smart silence trimming (VAD)',
    vadHint: 'Speeds up 2x–3x and prevents hallucinations during long pauses',
    enhanceLabel: 'Voice enhancer & volume normalization',
    enhanceHint: 'High-pass rumble filter + gentle compressor for distant mics',
    glossaryLabel: 'Glossary / Proper nouns (optional)',
    glossaryPlaceholder:
      'e.g. VozNauta, JoApps, WebGPU, k8s => Kubernetes (comma or newline separated)',
    advancedOptions: 'Advanced options (VAD, audio enhancer & glossary)',
    preloadModelBtn: 'Preload model',
    clearModelCacheBtn: 'Clear AI cache',
    cacheClearedToast: 'Local AI model cache cleared.',

    // File upload & batch
    dropTitle: 'Drop audio, video, or WhatsApp voice notes here',
    dropSubtitle: 'Supports MP3, WAV, OGG/OPUS (WhatsApp), M4A, FLAC, MP4, WebM & MOV — single or batch files',
    selectFilesBtn: 'Choose files',
    loadDemoBtn: 'Try sample transcript',
    batchQueueTitle: 'File queue',
    batchMergeLabel: 'Merge all files into a single chronological transcript',
    batchAddMore: 'Add more',
    batchClear: 'Clear queue',
    startTranscribeBtn: 'Transcribe locally',
    transcribingBtn: 'Transcribing...',
    cancelBtn: 'Cancel',
    statusQueued: 'Queued',
    statusDecoding: 'Decoding & enhancing audio...',
    statusLoadingModel: 'Downloading / loading local AI model...',
    statusTranscribing: 'Transcribing on your device...',
    statusDone: 'Done',
    statusError: 'Error',

    // Dictate tab
    dictateModeInstant: 'Instant (Web Speech API)',
    dictateModeInstantDesc: 'Zero latency, no model download. Ideal for fast dictation in Chrome / Edge.',
    dictateModePrivate: '100% Private Offline (Local Whisper)',
    dictateModePrivateDesc: 'Processes your voice on-device between pauses. Works in Firefox/Brave and offline.',
    voiceCommandsLabel: 'Voice punctuation commands ("period", "comma", "new paragraph")',
    startDictating: 'Start dictating',
    stopDictating: 'Stop dictation',
    listeningNow: 'Listening... speak naturally',
    listeningPrivateHint: 'Speak in phrases: pausing briefly transcribes each utterance locally.',
    webSpeechUnsupported:
      'Your browser does not support Web Speech API. Switch to "100% Private Offline (Local Whisper)" right next to it.',
    micDenied: 'Microphone access denied. Check your browser permissions.',

    // Record / Meeting tab
    recordModeMic: 'Microphone Only',
    recordModeMicDesc: 'Voice memos, in-person interviews, classes, or quick thoughts.',
    recordModeMeeting: 'Bot-Free Meeting (Tab + Mic)',
    recordModeMeetingDesc:
      'Capture Meet, Zoom, Teams, or YouTube alongside your mic. Automatically splits "You" vs. "Meeting" via stereo channels.',
    meetingTip:
      'When selecting the tab or screen, make sure to check "Also share tab audio".',
    startRecording: 'Start recording',
    pauseRecording: 'Pause',
    resumeRecording: 'Resume',
    stopAndTranscribe: 'Stop & transcribe',
    recordingLive: 'Recording locally...',
    recordingPaused: 'Recording paused',
    micLevelLabel: 'Your Microphone (Left Ch → You)',
    sysLevelLabel: 'Tab / Meeting Audio (Right Ch → Meeting)',
    noSystemAudioErr:
      'No tab audio detected. Make sure to enable "Also share tab audio" in the browser picker.',
    stereoSplitNote: 'Automatic speaker split active: Left Channel (You) + Right Channel (Meeting).',

    // Editor & Workspace
    workspaceEmptyHint: 'Your transcripts will appear here with synced waveform playback, quick cleanup, and exports.',
    untitledSession: 'Untitled transcript',
    viewBlocks: 'Synced blocks',
    viewDocument: 'Clean document',
    viewSubtitles: 'Subtitles (SRT/VTT)',
    wordsLabel: 'words',
    charsLabel: 'chars',
    readTimeLabel: 'min read',
    vadSavedBadge: 'VAD trimmed',
    ofSilence: 'of silence',
    speedLabel: 'Speed',
    shortcutsHint: 'Shortcuts: Click [00:00] to seek • Ctrl+Space Play/Pause',
    speakerPlaceholder: 'Speaker',
    renameSpeakerTitle: 'Rename this speaker everywhere',
    deleteSegTitle: 'Delete segment',
    mergeNextTitle: 'Merge with next segment',
    addSegmentBtn: 'Add segment',

    // Cleanup & Productivity tools
    cleanFillersBtn: 'Remove fillers',
    findReplaceBtn: 'Find & replace',
    applyGlossaryBtn: 'Apply glossary',
    undoBtn: 'Undo',
    findPlaceholder: 'Find text...',
    replacePlaceholder: 'Replace with...',
    replaceAllBtn: 'Replace all',
    caseSensitiveLabel: 'Match case',
    fillersRemovedToast: 'Filler words cleaned across {n} blocks.',
    noFillersFoundToast: 'No filler words found to remove.',
    replacementsToast: '{n} replacements applied.',
    glossaryAppliedToast: 'Glossary applied across transcript.',

    // Subtitles editor
    subPresetReels: 'Reels / TikTok (28 chars)',
    subPresetYoutube: 'YouTube / Standard (42 chars)',
    subPresetCinema: 'Wide / TV (52 chars)',
    subMaxChars: 'Max chars/line',
    subMaxLines: 'Max lines',
    subMaxDuration: 'Max duration (sec)',
    subTotalCues: 'subtitle cues',
    subCpsGood: 'Comfortable pace',
    subCpsFast: 'Fast pace',

    // AI Prompts & Export
    copyCleanBtn: 'Copy text',
    copyTimestampsBtn: 'Copy w/ timestamps',
    copiedToast: 'Copied to clipboard!',
    copyPromptBtn: 'Copy with AI Prompt',
    copyPromptHint: 'Copies your transcript wrapped in a ready-to-paste prompt for ChatGPT, Gemini, or Claude',
    promptCopiedToast: 'Prompt + transcript copied! Paste into your favorite AI.',
    exportTitle: 'Export',
    exportTxt: 'Plain Text (.txt)',
    exportTxtTs: 'Text + Timestamps (.txt)',
    exportMd: 'Markdown (.md)',
    exportDocx: 'Word (.docx)',
    exportPdf: 'PDF (.pdf)',
    exportSrt: 'Subtitles (.srt)',
    exportVtt: 'WebVTT (.vtt)',
    exportJson: 'JSON (.json)',
    exportCsv: 'Excel / CSV (.csv)',

    // History Drawer
    historyTitle: 'Local history (on this device)',
    historySearchPlaceholder: 'Search by title or content...',
    historyEmpty: 'No saved transcripts yet.',
    historyExportBackup: 'Backup JSON',
    historyImportBackup: 'Import JSON',
    historyClearAll: 'Clear all',
    historyConfirmClear: 'Delete all locally stored transcripts in this browser?',
    historyImportedToast: 'Imported {n} transcripts into local history.',
    historyPrivacyNote: 'Everything is stored exclusively in your browser IndexedDB.',

    // Cross-links & Features
    featuresTitle: 'Built to save hours every week',
    ecosystemTitle: 'More 100% local tools by JoApps',
    stemHintText: 'Heavy background music in your audio? Isolate clean vocals for free with',

    // FAQ
    faqTitle: 'Frequently asked questions',
    faqs: [
      {
        q: 'How do I convert WhatsApp voice notes to text for free?',
        a: 'Export or forward your WhatsApp voice notes (.ogg or .opus) and drag them into the "Upload File / Batch" tab. You can drop multiple clips at once, merge them chronologically, and copy or export to Word/TXT with zero limits.',
      },
      {
        q: 'Are my audio files or meetings uploaded to any server?',
        a: 'Never. With Local Whisper AI (WebGPU/WASM), all transcription runs directly on your own computer or phone. Medical, legal, academic, or private meeting audio never leaves your device. Only the optional "Instant Dictation" mode uses the browser Web Speech API.',
      },
      {
        q: 'How does Bot-Free Meeting Recording work?',
        a: 'In the "Record Audio / Meeting" tab choose "Bot-Free Meeting", pick your Meet, Zoom, Teams, or YouTube tab and enable "Also share tab audio". VozNauta records your mic on the Left channel and the meeting on the Right channel so it automatically labels "You" vs. "Meeting" locally.',
      },
      {
        q: 'Why does the local AI model download the first time?',
        a: 'To stay 100% free, unlimited, and serverless, the quantized Whisper model downloads once into your browser cache (starting at ~65 MB for Fast). After that it loads instantly and even works offline.',
      },
      {
        q: 'What is the difference between WebGPU and CPU (WASM)?',
        a: 'If your browser and GPU support WebGPU (modern Chrome/Edge), VozNauta accelerates transcription on your GPU for much faster processing. Otherwise it automatically falls back to CPU (WebAssembly) so it still works on virtually any device.',
      },
    ],

    // Footer
    footerPrivacyStrong: 'Absolute privacy (100% on your device):',
    footerPrivacyRest:
      'local AI transcription, audio cleanup, subtitle generation, and file exports run directly inside your browser. Your recordings are never uploaded or stored on external servers.',
    footerVisitJoapps: 'Explore JoApps',
  },
} as const;

export type TranslationDict = (typeof TRANSLATIONS)[UILang];

export function getTranslations(lang: UILang) {
  return TRANSLATIONS[lang];
}
