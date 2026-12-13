import type { SubtitleCue, SubtitleSettings, TranscriptSegment, UILang } from '../types/transcription';

export function formatTimestamp(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatSrtTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.round((seconds - Math.floor(seconds)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(Math.min(999, ms)).padStart(3, '0')}`;
}

export function formatVttTime(seconds: number): string {
  return formatSrtTime(seconds).replace(',', '.');
}

export const DEFAULT_FILLERS_ES = [
  'eh',
  'ehh',
  'ehhh',
  'em',
  'emm',
  'mmm',
  'mm',
  'este',
  'o sea',
  'tipo',
  'digamos',
  'básicamente',
  'bueno nada',
];

export const DEFAULT_FILLERS_EN = [
  'um',
  'umm',
  'uh',
  'uhh',
  'er',
  'erm',
  'hmm',
  'you know',
  'i mean',
  'sort of',
  'kind of',
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Remove configurable filler words cleanly without breaking punctuation or capitalization.
 */
export function removeFillerWordsFromText(text: string, fillers: string[]): string {
  if (!text.trim() || fillers.length === 0) return text;
  let result = text;

  // Sort longer phrases first so "o sea" matches before single words
  const sorted = [...fillers]
    .map((f) => f.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  for (const filler of sorted) {
    const escaped = escapeRegex(filler);
    // Match standalone filler surrounded by word boundaries / punctuation / spaces
    const regex = new RegExp(`(^|[\\s,.;:!?¿¡])${escaped}(?=[\\s,.;:!?]|$)`, 'gi');
    result = result.replace(regex, '$1');
  }

  // Clean up duplicate spaces and orphan commas
  result = result
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,.;:!?])\s*,/g, '$1')
    .replace(/^[\s,]+/, '')
    .trim();

  // Capitalize first letter if original started with uppercase
  if (result.length > 0 && /^[A-ZÁÉÍÓÚÑ]/.test(text.trim())) {
    result = result[0].toUpperCase() + result.slice(1);
  }

  return result;
}

export function removeFillerWordsFromSegments(
  segments: TranscriptSegment[],
  fillers: string[]
): { segments: TranscriptSegment[]; removedCount: number } {
  let removedCount = 0;
  const updated = segments
    .map((seg) => {
      const cleaned = removeFillerWordsFromText(seg.text, fillers);
      if (cleaned !== seg.text) removedCount++;
      return { ...seg, text: cleaned };
    })
    .filter((seg) => seg.text.trim().length > 0);

  return { segments: updated, removedCount };
}

/**
 * Apply custom glossary spellings/terms (comma or newline separated).
 * Also supports explicit "wrong => right" mapping syntax!
 */
export function applyGlossaryToText(text: string, glossaryRaw: string): string {
  if (!glossaryRaw.trim() || !text.trim()) return text;
  let result = text;
  const entries = glossaryRaw
    .split(/[\n,;]+/)
    .map((e) => e.trim())
    .filter(Boolean);

  for (const entry of entries) {
    if (entry.includes('=>') || entry.includes('=')) {
      const sep = entry.includes('=>') ? '=>' : '=';
      const [fromRaw, toRaw] = entry.split(sep).map((s) => s.trim());
      if (fromRaw && toRaw) {
        const re = new RegExp(`\\b${escapeRegex(fromRaw)}\\b`, 'gi');
        result = result.replace(re, toRaw);
      }
    } else {
      // Exact case-insensitive canonicalization (e.g. "voznauta" -> "VozNauta", "webgpu" -> "WebGPU")
      const re = new RegExp(`\\b${escapeRegex(entry)}\\b`, 'gi');
      result = result.replace(re, entry);
    }
  }
  return result;
}

export function applyGlossaryToSegments(segments: TranscriptSegment[], glossaryRaw: string): TranscriptSegment[] {
  if (!glossaryRaw.trim()) return segments;
  return segments.map((s) => ({ ...s, text: applyGlossaryToText(s.text, glossaryRaw) }));
}

/**
 * Global Find & Replace across all segments.
 */
export function findAndReplaceInSegments(
  segments: TranscriptSegment[],
  findQuery: string,
  replaceWith: string,
  caseSensitive = false
): { segments: TranscriptSegment[]; replacements: number } {
  if (!findQuery) return { segments, replacements: 0 };
  const flags = caseSensitive ? 'g' : 'gi';
  const re = new RegExp(escapeRegex(findQuery), flags);
  let replacements = 0;

  const updated = segments.map((seg) => {
    const matches = seg.text.match(re);
    if (matches) replacements += matches.length;
    return { ...seg, text: seg.text.replace(re, replaceWith) };
  });

  return { segments: updated, replacements };
}

/**
 * Apply voice punctuation commands during live dictation.
 */
export function applyVoicePunctuation(text: string, lang: string): string {
  let out = text;
  if (lang.startsWith('es')) {
    out = out
      .replace(/\b(punto y aparte|nuevo párrafo|nueva línea)\b/gi, '.\n\n')
      .replace(/\b(punto seguido|punto)\b/gi, '.')
      .replace(/\b(coma)\b/gi, ',')
      .replace(/\b(dos puntos)\b/gi, ':')
      .replace(/\b(punto y coma)\b/gi, ';')
      .replace(/\b(signo de pregunta|interrogación)\b/gi, '?')
      .replace(/\b(signo de exclamación|admiración)\b/gi, '!');
  } else {
    out = out
      .replace(/\b(new paragraph|next paragraph)\b/gi, '.\n\n')
      .replace(/\b(new line)\b/gi, '\n')
      .replace(/\b(period|full stop)\b/gi, '.')
      .replace(/\b(comma)\b/gi, ',')
      .replace(/\b(colon)\b/gi, ':')
      .replace(/\b(semicolon)\b/gi, ';')
      .replace(/\b(question mark)\b/gi, '?')
      .replace(/\b(exclamation mark|exclamation point)\b/gi, '!');
  }
  return out
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([.?!])\s+([a-záéíóúñ])/g, (_, p, c) => `${p} ${c.toUpperCase()}`);
}

/**
 * Re-segment transcript into professional subtitle cues respecting maxCharsPerLine,
 * maxLines, and maxDurationSec (for YouTube, CapCut, Premiere, TikTok/Reels).
 */
export function buildSubtitleCues(
  segments: TranscriptSegment[],
  settings: SubtitleSettings
): SubtitleCue[] {
  const { maxCharsPerLine, maxLines, maxDurationSec } = settings;
  const maxCharsPerCue = Math.max(12, maxCharsPerLine * maxLines);
  const cues: SubtitleCue[] = [];
  let index = 1;

  for (const seg of segments) {
    const cleanText = seg.text.replace(/\s+/g, ' ').trim();
    if (!cleanText) continue;

    const totalDur = Math.max(0.6, seg.end - seg.start);
    const words = cleanText.split(' ');

    // Split words into chunks that fit within maxCharsPerCue and roughly maxDurationSec
    const chunks: string[] = [];
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length <= maxCharsPerCue) {
        current = candidate;
      } else {
        if (current) chunks.push(current);
        current = word;
      }
    }
    if (current) chunks.push(current);

    // If a single chunk spans longer than maxDurationSec and has enough words, split again
    const timedChunks: string[] = [];
    for (const ch of chunks) {
      const estDur = (ch.length / cleanText.length) * totalDur;
      if (estDur > maxDurationSec && ch.split(' ').length >= 4) {
        const partsCount = Math.ceil(estDur / maxDurationSec);
        const w = ch.split(' ');
        const perPart = Math.ceil(w.length / partsCount);
        for (let p = 0; p < w.length; p += perPart) {
          timedChunks.push(w.slice(p, p + perPart).join(' '));
        }
      } else {
        timedChunks.push(ch);
      }
    }

    const totalChars = timedChunks.reduce((acc, c) => acc + c.length, 0) || 1;
    let cursorTime = seg.start;

    for (let i = 0; i < timedChunks.length; i++) {
      const chunk = timedChunks[i];
      const frac = chunk.length / totalChars;
      const cueDur = i === timedChunks.length - 1 ? Math.max(0.5, seg.end - cursorTime) : Math.max(0.6, totalDur * frac);
      const cueEnd = Math.min(seg.end + 0.2, cursorTime + cueDur);
      const lines = wrapTextIntoLines(chunk, maxCharsPerLine, maxLines);
      const actualDur = Math.max(0.3, cueEnd - cursorTime);

      cues.push({
        index: index++,
        start: cursorTime,
        end: cueEnd,
        lines,
        text: lines.join('\n'),
        speaker: seg.speaker,
        cps: Math.round(chunk.length / actualDur),
      });

      cursorTime = cueEnd;
    }
  }

  return cues;
}

function wrapTextIntoLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  if (text.length <= maxCharsPerLine || maxLines <= 1) return [text];

  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';

  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (next.length <= maxCharsPerLine) {
      line = next;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);

  // Merge overflow lines into the last allowed line
  while (lines.length > maxLines) {
    const last = lines.pop()!;
    lines[lines.length - 1] = `${lines[lines.length - 1]} ${last}`;
  }

  return lines;
}

/**
 * Join segments into clean document text with smart paragraphing by speaker change or pauses.
 */
export function segmentsToPlainText(
  segments: TranscriptSegment[],
  options: { includeTimestamps?: boolean; includeSpeakers?: boolean } = {}
): string {
  const { includeTimestamps = false, includeSpeakers = true } = options;
  if (segments.length === 0) return '';

  if (includeTimestamps) {
    return segments
      .map((s) => {
        const ts = `[${formatTimestamp(s.start)}]`;
        const sp = includeSpeakers && s.speaker ? ` ${s.speaker}:` : '';
        return `${ts}${sp} ${s.text.trim()}`;
      })
      .join('\n');
  }

  // Group into readable paragraphs on speaker changes or gaps > 3.5s
  const paragraphs: string[] = [];
  let currentPara = '';
  let lastSpeaker: string | undefined;
  let lastEnd = 0;

  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const gap = i > 0 ? s.start - lastEnd : 0;
    const speakerChanged = includeSpeakers && s.speaker && s.speaker !== lastSpeaker;

    if (i === 0 || speakerChanged || gap > 3.5) {
      if (currentPara) paragraphs.push(currentPara.trim());
      const prefix = includeSpeakers && s.speaker ? `${s.speaker}: ` : '';
      currentPara = `${prefix}${s.text.trim()}`;
    } else {
      currentPara = `${currentPara} ${s.text.trim()}`;
    }

    lastSpeaker = s.speaker;
    lastEnd = s.end;
  }
  if (currentPara) paragraphs.push(currentPara.trim());

  return paragraphs.join('\n\n');
}

export interface AIPromptTemplate {
  id: string;
  labelEs: string;
  labelEn: string;
  descEs: string;
  descEn: string;
  buildPrompt: (transcript: string, lang: UILang) => string;
}

export const AI_PROMPT_TEMPLATES: AIPromptTemplate[] = [
  {
    id: 'summary',
    labelEs: 'Resumen ejecutivo (puntos clave)',
    labelEn: 'Executive summary (key points)',
    descEs: 'Síntesis clara con ideas principales y conclusiones.',
    descEn: 'Clear synthesis with main ideas and takeaways.',
    buildPrompt: (transcript, lang) =>
      lang === 'es'
        ? `Actuá como un asistente ejecutivo experto. Resumí la siguiente transcripción en:\n1) Idea principal en 2 frases.\n2) Puntos clave en viñetas concisas.\n3) Conclusiones o próximos pasos.\n\nTranscripción:\n"""\n${transcript}\n"""`
        : `Act as an expert executive assistant. Summarize the following transcript into:\n1) Core takeaway in 2 sentences.\n2) Concise key bullet points.\n3) Conclusions and next steps.\n\nTranscript:\n"""\n${transcript}\n"""`,
  },
  {
    id: 'meeting-minutes',
    labelEs: 'Minuta de reunión + tareas',
    labelEn: 'Meeting minutes + action items',
    descEs: 'Decisiones, responsables, fechas y temas abiertos.',
    descEn: 'Decisions, owners, deadlines, and open items.',
    buildPrompt: (transcript, lang) =>
      lang === 'es'
        ? `Convertí esta transcripción en una minuta de reunión profesional estructurada en:\n- Resumen de temas tratados\n- Decisiones tomadas\n- Tabla de tareas (Tarea | Responsable | Plazo)\n- Preguntas o pendientes abiertos\n\nTranscripción:\n"""\n${transcript}\n"""`
        : `Turn this transcript into structured professional meeting minutes with:\n- Topics discussed\n- Key decisions made\n- Action items table (Task | Owner | Deadline)\n- Open questions\n\nTranscript:\n"""\n${transcript}\n"""`,
  },
  {
    id: 'study-notes',
    labelEs: 'Apuntes de estudio + Flashcards',
    labelEn: 'Study notes + Flashcards',
    descEs: 'Ideal para clases universitarias, cursos y podcasts.',
    descEn: 'Ideal for lectures, courses, and educational podcasts.',
    buildPrompt: (transcript, lang) =>
      lang === 'es'
        ? `Transformá esta transcripción de clase/charla en material de estudio:\n1) Apuntes organizados por subtítulos.\n2) Glosario de conceptos clave definidos.\n3) 8 preguntas tipo examen con sus respuestas (formato flashcard).\n\nTranscripción:\n"""\n${transcript}\n"""`
        : `Turn this lecture/talk transcript into structured study notes:\n1) Organized outline with headings.\n2) Glossary of key concepts.\n3) 8 quiz/flashcard Q&A pairs.\n\nTranscript:\n"""\n${transcript}\n"""`,
  },
  {
    id: 'email',
    labelEs: 'Redactar como Email profesional',
    labelEn: 'Draft as Professional Email',
    descEs: 'Convierte un audio dictado en un correo listo para enviar.',
    descEn: 'Turns a dictated voice note into a ready-to-send email.',
    buildPrompt: (transcript, lang) =>
      lang === 'es'
        ? `Convertí este audio dictado en un correo electrónico claro, amable y profesional. Proponé un Asunto adecuado, ordená las ideas y corregí cualquier error propio del lenguaje hablado.\n\nTexto dictado:\n"""\n${transcript}\n"""`
        : `Rewrite this dictated transcript as a clear, polite, professional email. Include a suggested Subject line, organize the message cleanly, and polish spoken phrasing.\n\nDictated text:\n"""\n${transcript}\n"""`,
  },
  {
    id: 'article',
    labelEs: 'Artículo / Post limpio y redactado',
    labelEn: 'Polished Article / Social Post',
    descEs: 'Edita la transcripción en prosa fluida lista para publicar.',
    descEn: 'Polishes raw speech into publish-ready prose.',
    buildPrompt: (transcript, lang) =>
      lang === 'es'
        ? `Reescribí esta transcripción como un artículo bien estructurado (con título atractivo, subtítulos y párrafos fluidos) manteniendo fielmente el tono e ideas originales, pero eliminando repeticiones del habla.\n\nTranscripción:\n"""\n${transcript}\n"""`
        : `Rewrite this transcript as a well-structured article (engaging title, subheadings, smooth prose) preserving the original ideas and voice while removing spoken repetition.\n\nTranscript:\n"""\n${transcript}\n"""`,
  },
];

export function countTranscriptStats(segments: TranscriptSegment[]): {
  words: number;
  chars: number;
  readingMinutes: number;
} {
  const full = segments.map((s) => s.text).join(' ').trim();
  if (!full) return { words: 0, chars: 0, readingMinutes: 0 };
  const words = full.split(/\s+/).filter(Boolean).length;
  return {
    words,
    chars: full.length,
    readingMinutes: Math.max(1, Math.ceil(words / 200)),
  };
}
