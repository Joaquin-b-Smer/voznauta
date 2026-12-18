import type { InputTab, UILang } from '../types/transcription';

export const SITE_URL = 'https://voznauta.joapps.com.ar';

export interface SeoRouteDefinition {
  key: string;
  lang: UILang;
  path: string;
  altEsPath: string;
  altEnPath: string;
  title: string;
  description: string;
  keywords: string;
  heroTitleStart: string;
  heroTitleAccent: string;
  heroTitleEnd: string;
  heroSubtitle: string;
  shortLabel: string;
  defaultTab: InputTab;
  defaultRecordMode?: 'mic' | 'meeting-stereo';
}

export const SEO_ROUTES: SeoRouteDefinition[] = [
  {
    key: 'home',
    lang: 'es',
    path: '/',
    altEsPath: '/',
    altEnPath: '/en',
    title: 'VozNauta by JoApps — Transcriptor de Voz a Texto 100% Local, Gratis y Privado',
    description:
      'Pasá voz a texto 100% gratis en tu navegador sin subir archivos. Transcribí audios de WhatsApp (.ogg/.opus), reuniones sin bots, videos y dictado en vivo con Whisper IA local (WebGPU + CPU) y exportá a Word, PDF, SRT y TXT.',
    keywords:
      'voz a texto gratis, transcriptor de audio online gratis, pasar audio de whatsapp a texto, whisper en el navegador, dictado por voz, generar subtitulos srt gratis, transcribir reuniones sin bots',
    heroTitleStart: 'Pasá cualquier',
    heroTitleAccent: 'voz a texto',
    heroTitleEnd: 'en segundos y sin subir archivos',
    heroSubtitle:
      'Transcribí notas de voz de WhatsApp (.ogg/.opus), grabá reuniones sin bots, dictá en vivo y generá subtítulos SRT/VTT con privacidad absoluta.',
    shortLabel: 'Voz a Texto Local',
    defaultTab: 'file',
  },
  {
    key: 'home',
    lang: 'en',
    path: '/en',
    altEsPath: '/',
    altEnPath: '/en',
    title: 'VozNauta by JoApps — 100% Local, Free & Private Speech-to-Text (Whisper AI)',
    description:
      'Convert speech to text 100% free in your browser without uploading files. Transcribe WhatsApp voice notes (.ogg/.opus), record bot-free meetings, dictate live, and export Word, PDF, SRT & VTT locally with WebGPU.',
    keywords:
      'free speech to text, local whisper transcription, whatsapp voice note to text, online voice dictation, free srt subtitle generator, bot-free meeting transcriber',
    heroTitleStart: 'Turn any',
    heroTitleAccent: 'voice into text',
    heroTitleEnd: 'in seconds without uploading files',
    heroSubtitle:
      'Transcribe WhatsApp voice notes (.ogg/.opus), record meetings without bots, dictate live, and export SRT/VTT subtitles, Word, and PDF with total privacy.',
    shortLabel: 'Local Speech to Text',
    defaultTab: 'file',
  },
  {
    key: 'whatsapp',
    lang: 'es',
    path: '/audio-whatsapp-a-texto',
    altEsPath: '/audio-whatsapp-a-texto',
    altEnPath: '/en/whatsapp-voice-to-text',
    title: 'Pasar Audio de WhatsApp a Texto Gratis Online (.ogg / .opus) — VozNauta by JoApps',
    description:
      'Convertí notas de voz de WhatsApp (.ogg, .opus, .m4a) a texto gratis, sin límites y sin subir tus audios privados a ningún servidor. Soporta lotes de varios audios y exportación a Word o TXT.',
    keywords:
      'pasar audio de whatsapp a texto, transcribir audio de whatsapp gratis, ogg a texto, opus a texto, notas de voz whatsapp a texto',
    heroTitleStart: 'Pasá audios de',
    heroTitleAccent: 'WhatsApp a texto',
    heroTitleEnd: 'gratis, en lote y sin subirlos a la nube',
    heroSubtitle:
      'Arrastrá una o varias notas de voz (.ogg / .opus / .m4a), unilas en orden cronológico, limpiá muletillas y copiá el texto en 1 clic.',
    shortLabel: 'Audio de WhatsApp a Texto',
    defaultTab: 'file',
  },
  {
    key: 'whatsapp',
    lang: 'en',
    path: '/en/whatsapp-voice-to-text',
    altEsPath: '/audio-whatsapp-a-texto',
    altEnPath: '/en/whatsapp-voice-to-text',
    title: 'WhatsApp Voice Note to Text Free Online (.ogg / .opus) — VozNauta by JoApps',
    description:
      'Convert WhatsApp voice messages (.ogg, .opus, .m4a) into clean text for free, 100% locally in your browser with zero uploads. Batch multiple voice notes and export to Word, PDF, or TXT.',
    keywords:
      'whatsapp voice note to text free, transcribe whatsapp audio, ogg to text, opus to text local',
    heroTitleStart: 'Convert',
    heroTitleAccent: 'WhatsApp voice notes',
    heroTitleEnd: 'to text locally for free',
    heroSubtitle:
      'Drop one or multiple .ogg / .opus / .m4a voice messages, merge them chronologically, strip filler words, and copy in one click.',
    shortLabel: 'WhatsApp Voice to Text',
    defaultTab: 'file',
  },
  {
    key: 'dictate',
    lang: 'es',
    path: '/dictado-por-voz-online',
    altEsPath: '/dictado-por-voz-online',
    altEnPath: '/en/live-voice-dictation',
    title: 'Dictado por Voz Online Gratis en Tiempo Real y Offline — VozNauta by JoApps',
    description:
      'Escribí hablando gratis con dictado por voz en tiempo real y comandos de puntuación ("punto", "coma", "nuevo párrafo"), o en modo 100% privado offline con Whisper local.',
    keywords:
      'dictado por voz online gratis, escribir con la voz, dictar texto gratis, voz a texto en vivo',
    heroTitleStart: 'Dictado por',
    heroTitleAccent: 'voz en vivo',
    heroTitleEnd: 'gratis, rápido o 100% offline',
    heroSubtitle:
      'Usá dictado instantáneo con comandos de puntuación por voz o activá el modo Whisper local para escribir sin conexión y con privacidad total.',
    shortLabel: 'Dictado por Voz Online',
    defaultTab: 'dictate',
  },
  {
    key: 'dictate',
    lang: 'en',
    path: '/en/live-voice-dictation',
    altEsPath: '/dictado-por-voz-online',
    altEnPath: '/en/live-voice-dictation',
    title: 'Free Live Voice Dictation Online & Offline — VozNauta by JoApps',
    description:
      'Type with your voice for free using instant real-time dictation with voice punctuation commands, or switch to 100% private offline dictation powered by local Whisper AI.',
    keywords:
      'free voice dictation online, speech to text typing, offline voice typing, dictate to text',
    heroTitleStart: 'Free live',
    heroTitleAccent: 'voice dictation',
    heroTitleEnd: 'instant or 100% private offline',
    heroSubtitle:
      'Dictate with zero latency and voice punctuation commands, or run local Whisper chunked dictation privately without internet.',
    shortLabel: 'Live Voice Dictation',
    defaultTab: 'dictate',
  },
  {
    key: 'meetings',
    lang: 'es',
    path: '/transcribir-reuniones-gratis',
    altEsPath: '/transcribir-reuniones-gratis',
    altEnPath: '/en/free-meeting-transcriber',
    title: 'Transcribir Reuniones Gratis sin Bots (Meet, Zoom, Teams) — VozNauta by JoApps',
    description:
      'Grabá y transcribí reuniones de Google Meet, Zoom o Teams sin meter bots en la llamada. Separa automáticamente "Vos" vs. "Reunión" por canal estéreo 100% en tu PC y generá minutas.',
    keywords:
      'transcribir reuniones gratis sin bots, grabar y transcribir meet, transcribir zoom gratis, minuta de reunion ia',
    heroTitleStart: 'Transcribí',
    heroTitleAccent: 'reuniones sin bots',
    heroTitleEnd: 'con separación automática de hablantes',
    heroSubtitle:
      'Capturá tu micrófono y el audio de la pestaña (Meet, Zoom, Teams o clases) 100% local en estéreo y copiá la minuta lista para IA.',
    shortLabel: 'Transcribir Reuniones sin Bots',
    defaultTab: 'record',
    defaultRecordMode: 'meeting-stereo',
  },
  {
    key: 'meetings',
    lang: 'en',
    path: '/en/free-meeting-transcriber',
    altEsPath: '/transcribir-reuniones-gratis',
    altEnPath: '/en/free-meeting-transcriber',
    title: 'Free Bot-Free Meeting Transcriber (Meet, Zoom, Teams) — VozNauta by JoApps',
    description:
      'Record and transcribe Google Meet, Zoom, and Teams calls without inviting awkward bots. Automatically splits You vs. Meeting via stereo capture 100% locally in your browser.',
    keywords:
      'free meeting transcriber no bot, transcribe google meet free, local zoom transcription, stereo speaker split',
    heroTitleStart: 'Transcribe',
    heroTitleAccent: 'meetings without bots',
    heroTitleEnd: 'with automatic speaker separation',
    heroSubtitle:
      'Capture your mic and browser tab audio locally in stereo to separate You vs. Meeting and generate minutes in one click.',
    shortLabel: 'Bot-Free Meeting Transcriber',
    defaultTab: 'record',
    defaultRecordMode: 'meeting-stereo',
  },
  {
    key: 'subtitles',
    lang: 'es',
    path: '/generar-subtitulos-srt-gratis',
    altEsPath: '/generar-subtitulos-srt-gratis',
    altEnPath: '/en/free-srt-subtitle-generator',
    title: 'Generar Subtítulos SRT y VTT Gratis Automáticos (Reels, TikTok, YouTube) — VozNauta',
    description:
      'Creá subtítulos .SRT y .VTT automáticos desde audio o video 100% gratis y local. Presets para Reels/TikTok (28 caracteres) y YouTube (42 caracteres) con control de CPS.',
    keywords:
      'generar subtitulos srt gratis, crear subtitulos automaticos, subtitulos para reels capcut, audio a srt gratis',
    heroTitleStart: 'Generá',
    heroTitleAccent: 'subtítulos SRT y VTT',
    heroTitleEnd: 'automáticos para Reels, TikTok y YouTube',
    heroSubtitle:
      'Subí tu video o audio, ajustá caracteres por línea con presets para CapCut/Premiere/YouTube y descargá .SRT o .VTT gratis.',
    shortLabel: 'Generar Subtítulos SRT/VTT',
    defaultTab: 'file',
  },
  {
    key: 'subtitles',
    lang: 'en',
    path: '/en/free-srt-subtitle-generator',
    altEsPath: '/generar-subtitulos-srt-gratis',
    altEnPath: '/en/free-srt-subtitle-generator',
    title: 'Free Automatic SRT & VTT Subtitle Generator (Reels, TikTok, YouTube) — VozNauta',
    description:
      'Generate accurate .SRT and .VTT subtitles from video or audio 100% locally for free. Includes presets for Reels/TikTok (28 chars) and YouTube (42 chars) with live CPS pacing.',
    keywords:
      'free srt subtitle generator, auto subtitles local, video to srt free, vtt generator capcut youtube',
    heroTitleStart: 'Generate',
    heroTitleAccent: 'SRT & VTT subtitles',
    heroTitleEnd: 'automatically for Reels, TikTok & YouTube',
    heroSubtitle:
      'Drop any video or audio file, customize max characters per line for CapCut/Premiere/YouTube, and export .SRT or .VTT locally.',
    shortLabel: 'SRT / VTT Subtitle Generator',
    defaultTab: 'file',
  },
  {
    key: 'video',
    lang: 'es',
    path: '/transcribir-video-a-texto',
    altEsPath: '/transcribir-video-a-texto',
    altEnPath: '/en/video-to-text-free',
    title: 'Transcribir Video a Texto Gratis sin Subir Archivos (MP4, WebM, MOV) — VozNauta',
    description:
      'Pasá cualquier video (MP4, WebM, MOV) a texto o subtítulos directamente en tu navegador con Whisper IA local. Gratis, sin límites de duración y sin subir videos pesados.',
    keywords:
      'transcribir video a texto gratis, mp4 a texto online, pasar video a texto sin limites, extraer texto de video',
    heroTitleStart: 'Transcribí cualquier',
    heroTitleAccent: 'video a texto',
    heroTitleEnd: 'sin subir archivos pesados',
    heroSubtitle:
      'Extraé el diálogo de videos MP4, WebM o MOV en tu propio dispositivo con timestamps clicables, limpieza automática y exportación.',
    shortLabel: 'Video a Texto Gratis',
    defaultTab: 'file',
  },
  {
    key: 'video',
    lang: 'en',
    path: '/en/video-to-text-free',
    altEsPath: '/transcribir-video-a-texto',
    altEnPath: '/en/video-to-text-free',
    title: 'Free Video to Text Transcriber (MP4, WebM, MOV) — 100% Local — VozNauta',
    description:
      'Convert MP4, WebM, and MOV videos to text or subtitles locally in your browser with Whisper AI. No file uploads, no time caps, and instant Word/PDF/SRT export.',
    keywords:
      'video to text free, mp4 to text local, transcribe video in browser, extract transcript from video',
    heroTitleStart: 'Transcribe any',
    heroTitleAccent: 'video to text',
    heroTitleEnd: 'without uploading huge files',
    heroSubtitle:
      'Extract dialogue from MP4, WebM, or MOV videos directly on your device with clickable timestamps and clean exports.',
    shortLabel: 'Video to Text Free',
    defaultTab: 'file',
  },
  {
    key: 'docx',
    lang: 'es',
    path: '/transcribir-audio-a-word',
    altEsPath: '/transcribir-audio-a-word',
    altEnPath: '/en/audio-to-word-docx',
    title: 'Transcribir Audio a Word (.docx) y PDF Gratis Online — VozNauta by JoApps',
    description:
      'Convertí grabaciones de clases, entrevistas o audios MP3/WAV a documentos de Word (.docx) y PDF prolijos con marcas de tiempo y hablantes, 100% gratis y privado.',
    keywords:
      'transcribir audio a word gratis, pasar audio a docx, audio a pdf texto, transcribir entrevistas a word',
    heroTitleStart: 'Pasá tus audios a',
    heroTitleAccent: 'Word (.docx) y PDF',
    heroTitleEnd: 'prolijos y listos para entregar',
    heroSubtitle:
      'Ideal para entrevistas, tesis, clases y consultorios: transcribí localmente, limpiá muletillas y descargá en Word o PDF gratis.',
    shortLabel: 'Audio a Word (.docx) y PDF',
    defaultTab: 'file',
  },
  {
    key: 'docx',
    lang: 'en',
    path: '/en/audio-to-word-docx',
    altEsPath: '/transcribir-audio-a-word',
    altEnPath: '/en/audio-to-word-docx',
    title: 'Free Audio to Word (.docx) & PDF Transcriber — VozNauta by JoApps',
    description:
      'Turn lectures, interviews, and MP3/WAV/M4A recordings into formatted Word (.docx) and PDF transcripts with timestamps and speakers — 100% local and free.',
    keywords:
      'audio to word docx free, transcribe audio to pdf, interview transcription to word, mp3 to docx',
    heroTitleStart: 'Convert audio to',
    heroTitleAccent: 'Word (.docx) & PDF',
    heroTitleEnd: 'clean and ready to share',
    heroSubtitle:
      'Built for interviews, lectures, journalism, and research: transcribe locally, clean fillers, and export formatted Word or PDF.',
    shortLabel: 'Audio to Word (.docx) & PDF',
    defaultTab: 'file',
  },
];

export function normalizePathname(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean;
}

export function matchSeoRoute(pathname: string): SeoRouteDefinition {
  const norm = normalizePathname(pathname);
  const exact = SEO_ROUTES.find((r) => r.path === norm);
  if (exact) return exact;
  if (norm.startsWith('/en')) {
    return SEO_ROUTES.find((r) => r.path === '/en')!;
  }
  return SEO_ROUTES[0];
}

export const SEO_FAQS: Record<UILang, Array<{ q: string; a: string }>> = {
  es: [
    {
      q: '¿Cómo paso notas de voz de WhatsApp a texto gratis?',
      a: 'Descargá o reenviá tus audios de WhatsApp (.ogg o .opus) y arrastralos directamente a VozNauta. Podés subir varios audios juntos, unirlos en un solo texto y exportarlos a Word, PDF o TXT gratis y sin límites.',
    },
    {
      q: '¿Mis audios o reuniones se suben a algún servidor?',
      a: 'No. Con Whisper Local (WebGPU/WASM), toda la transcripción se ejecuta directamente en tu navegador o celular. Tus archivos nunca se suben ni se guardan en servidores externos.',
    },
    {
      q: '¿Cómo funciona la grabación de reuniones sin bots?',
      a: 'En la pestaña Grabar Audio / Reunión elegí Reunión sin Bots, seleccioná la pestaña de Meet, Zoom, Teams o YouTube y activá Compartir audio de la pestaña. VozNauta graba tu micrófono y la reunión en canales estéreo separados para etiquetar automáticamente Vos vs. Reunión.',
    },
    {
      q: '¿Cómo generar subtítulos SRT o VTT gratis para Reels, TikTok y YouTube?',
      a: 'Subí tu audio o video a VozNauta, abrí la vista Subtítulos (SRT/VTT), elegí el preset de Reels/TikTok (28 caracteres) o YouTube (42 caracteres) y descargá el archivo .srt o .vtt listo para CapCut, Premiere o YouTube.',
    },
  ],
  en: [
    {
      q: 'How do I convert WhatsApp voice notes to text for free?',
      a: 'Export or forward your WhatsApp voice notes (.ogg or .opus) and drag them into VozNauta. Drop multiple clips at once, merge them chronologically, and export to Word, PDF, or TXT for free with zero limits.',
    },
    {
      q: 'Are my audio files or meetings uploaded to any server?',
      a: 'Never. With Local Whisper AI (WebGPU/WASM), all transcription runs directly inside your own browser or phone. Your files never leave your device.',
    },
    {
      q: 'How does Bot-Free Meeting Recording work?',
      a: 'In the Record Audio / Meeting tab choose Bot-Free Meeting, select your Meet, Zoom, Teams, or YouTube tab and enable Also share tab audio. VozNauta records your mic and the meeting in separate stereo channels to automatically label You vs. Meeting.',
    },
    {
      q: 'How do I generate free SRT or VTT subtitles for Reels, TikTok, and YouTube?',
      a: 'Upload your audio or video to VozNauta, open the Subtitles (SRT/VTT) view, pick the Reels/TikTok (28 chars) or YouTube (42 chars) preset, and download ready-to-use .srt or .vtt files for CapCut, Premiere, or YouTube.',
    },
  ],
};

export function buildVozNautaJsonLd(route: SeoRouteDefinition) {
  const canonicalUrl = route.path === '/' ? SITE_URL : `${SITE_URL}${route.path}`;
  const isEs = route.lang === 'es';
  const faqs = SEO_FAQS[route.lang];

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'VozNauta by JoApps',
      alternateName: 'VozNauta',
      url: canonicalUrl,
      image: `${SITE_URL}/og-cover.png`,
      applicationCategory: 'ProductivityApplication',
      operatingSystem: 'Any (Web Browser, WebGPU / WebAssembly)',
      inLanguage: route.lang,
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      featureList: isEs
        ? [
            'Transcripción de voz a texto con Whisper IA local (WebGPU + CPU)',
            'Notas de voz de WhatsApp (.ogg / .opus) individuales y por lotes',
            'Dictado por voz en tiempo real y modo 100% privado offline',
            'Grabación de reuniones sin bots con separación estéreo de hablantes',
            'Editor sincronizado con waveform y recorte inteligente de silencios VAD',
            'Generador y editor de subtítulos SRT y VTT para Reels, TikTok y YouTube',
            'Exportación local a Word (.docx), PDF, SRT, VTT, Markdown, TXT, CSV y JSON',
          ]
        : [
            'Local Whisper AI speech-to-text in browser (WebGPU + CPU)',
            'Single and batch WhatsApp voice notes (.ogg / .opus)',
            'Real-time live voice dictation and 100% private offline mode',
            'Bot-free meeting recording with stereo speaker separation',
            'Waveform-synced editor with smart VAD silence trimming',
            'Automatic SRT & VTT subtitle generator for Reels, TikTok & YouTube',
            'Local export to Word (.docx), PDF, SRT, VTT, Markdown, TXT, CSV & JSON',
          ],
      description: route.description,
      creator: {
        '@type': 'Organization',
        name: 'JoApps',
        url: 'https://joapps.com.ar',
      },
      publisher: {
        '@type': 'Organization',
        name: 'JoApps',
        url: 'https://joapps.com.ar',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
    },
  ];
}
