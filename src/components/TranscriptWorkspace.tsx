import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenCheck,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileCode,
  FileSpreadsheet,
  FileText,
  Merge,
  Plus,
  Replace,
  Search,
  Sparkles,
  Subtitles,
  Trash2,
  Undo2,
  UserRound,
  Wand2,
  Zap,
} from 'lucide-react';
import type {
  EditorViewMode,
  SubtitleSettings,
  TranscriptionSession,
  TranscriptSegment,
  UILang,
} from '../types/transcription';
import type { TranslationDict } from '../i18n/translations';
import {
  AI_PROMPT_TEMPLATES,
  applyGlossaryToSegments,
  buildSubtitleCues,
  countTranscriptStats,
  DEFAULT_FILLERS_EN,
  DEFAULT_FILLERS_ES,
  findAndReplaceInSegments,
  formatSrtTime,
  formatTimestamp,
  removeFillerWordsFromSegments,
  segmentsToPlainText,
} from '../lib/textProcessing';
import {
  exportAsCsv,
  exportAsDocx,
  exportAsJson,
  exportAsMarkdown,
  exportAsPdf,
  exportAsSrt,
  exportAsTxt,
  exportAsVtt,
} from '../lib/exporters';
import { WaveformPlayer } from './WaveformPlayer';
import { trackEvent } from '../lib/analytics';

interface TranscriptWorkspaceProps {
  session: TranscriptionSession;
  audioUrl: string | null;
  lang: UILang;
  t: TranslationDict;
  glossary: string;
  onUpdateSession: (updated: TranscriptionSession) => void;
  onToast: (msg: string) => void;
}

export const TranscriptWorkspace: React.FC<TranscriptWorkspaceProps> = ({
  session,
  audioUrl,
  lang,
  t,
  glossary,
  onUpdateSession,
  onToast,
}) => {
  const [viewMode, setViewMode] = useState<EditorViewMode>('blocks');
  const [currentTime, setCurrentTime] = useState(0);
  const [seekTrigger, setSeekTrigger] = useState<{ time: number; seq: number } | null>(null);
  const [undoStack, setUndoStack] = useState<TranscriptSegment[][]>([]);

  // Find & Replace UI
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);

  // Speaker rename modal-inline
  const [editingSpeaker, setEditingSpeaker] = useState<{ oldName: string; newName: string } | null>(null);

  // Popovers
  const [showPromptsMenu, setShowPromptsMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const menusRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showPromptsMenu && !showExportMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menusRef.current && !menusRef.current.contains(e.target as Node)) {
        setShowPromptsMenu(false);
        setShowExportMenu(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowPromptsMenu(false);
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showPromptsMenu, showExportMenu]);

  // Subtitles settings
  const [subSettings, setSubSettings] = useState<SubtitleSettings>({
    maxCharsPerLine: 42,
    maxLines: 2,
    maxDurationSec: 4.5,
  });

  const stats = useMemo(() => countTranscriptStats(session.segments), [session.segments]);
  const subtitleCues = useMemo(
    () => buildSubtitleCues(session.segments, subSettings),
    [session.segments, subSettings]
  );

  const plainDocumentText = useMemo(
    () => segmentsToPlainText(session.segments, { includeTimestamps: false, includeSpeakers: true }),
    [session.segments]
  );

  const pushUndoAndSetSegments = (nextSegments: TranscriptSegment[]) => {
    setUndoStack((prev) => [...prev.slice(-14), session.segments]);
    onUpdateSession({
      ...session,
      segments: nextSegments,
      updatedAt: Date.now(),
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prevSegments = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    onUpdateSession({
      ...session,
      segments: prevSegments,
      updatedAt: Date.now(),
    });
  };

  const handleSeek = (time: number) => {
    setCurrentTime(time);
    setSeekTrigger((prev) => ({ time, seq: (prev?.seq ?? 0) + 1 }));
  };

  const handleSegmentTextChange = (id: string, text: string) => {
    const updated = session.segments.map((s) => (s.id === id ? { ...s, text } : s));
    onUpdateSession({ ...session, segments: updated, updatedAt: Date.now() });
  };

  const handleSegmentSpeakerChange = (id: string, speaker: string) => {
    const updated = session.segments.map((s) =>
      s.id === id ? { ...s, speaker: speaker || undefined } : s
    );
    onUpdateSession({ ...session, segments: updated, updatedAt: Date.now() });
  };

  const handleRenameSpeakerGlobal = (oldName: string, newName: string) => {
    const clean = newName.trim();
    if (!clean || clean === oldName) {
      setEditingSpeaker(null);
      return;
    }
    const updated = session.segments.map((s) =>
      s.speaker === oldName ? { ...s, speaker: clean } : s
    );
    pushUndoAndSetSegments(updated);
    setEditingSpeaker(null);
  };

  const handleMergeWithNext = (idx: number) => {
    if (idx >= session.segments.length - 1) return;
    const curr = session.segments[idx];
    const next = session.segments[idx + 1];
    const merged: TranscriptSegment = {
      ...curr,
      end: Math.max(curr.end, next.end),
      text: `${curr.text.trim()} ${next.text.trim()}`.trim(),
    };
    const updated = [
      ...session.segments.slice(0, idx),
      merged,
      ...session.segments.slice(idx + 2),
    ];
    pushUndoAndSetSegments(updated);
  };

  const handleDeleteSegment = (id: string) => {
    pushUndoAndSetSegments(session.segments.filter((s) => s.id !== id));
  };

  const handleAddSegment = () => {
    const last = session.segments[session.segments.length - 1];
    const start = last ? last.end : 0;
    const newSeg: TranscriptSegment = {
      id: `seg-${Date.now()}`,
      start,
      end: start + 3,
      text: '',
      speaker: last?.speaker,
    };
    pushUndoAndSetSegments([...session.segments, newSeg]);
  };

  const handleRemoveFillers = () => {
    const fillers =
      session.language === 'en'
        ? DEFAULT_FILLERS_EN
        : session.language === 'es'
          ? DEFAULT_FILLERS_ES
          : [...DEFAULT_FILLERS_ES, ...DEFAULT_FILLERS_EN];
    const { segments, removedCount } = removeFillerWordsFromSegments(session.segments, fillers);
    if (removedCount > 0) {
      pushUndoAndSetSegments(segments);
      onToast(t.fillersRemovedToast.replace('{n}', String(removedCount)));
    } else {
      onToast(t.noFillersFoundToast);
    }
  };

  const handleFindReplace = () => {
    if (!findQuery) return;
    const { segments, replacements } = findAndReplaceInSegments(
      session.segments,
      findQuery,
      replaceText,
      caseSensitive
    );
    if (replacements > 0) {
      pushUndoAndSetSegments(segments);
    }
    onToast(t.replacementsToast.replace('{n}', String(replacements)));
  };

  const handleApplyGlossary = () => {
    const activeGlossary = glossary.trim() || session.glossary.trim();
    if (!activeGlossary) return;
    const updated = applyGlossaryToSegments(session.segments, activeGlossary);
    pushUndoAndSetSegments(updated);
    onToast(t.glossaryAppliedToast);
  };

  const copyToClipboard = async (text: string, key: string, toastMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onToast(toastMsg);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onToast('Clipboard unavailable');
    }
  };

  const handleDocumentDirectEdit = (newText: string) => {
    const paragraphs = newText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const totalDur = Math.max(1, session.duration || paragraphs.length * 4);
    const perPara = totalDur / Math.max(1, paragraphs.length);

    const rebuilt: TranscriptSegment[] = paragraphs.map((p, idx) => ({
      id: session.segments[idx]?.id || `doc-${idx}-${Date.now()}`,
      start: session.segments[idx]?.start ?? idx * perPara,
      end: session.segments[idx]?.end ?? (idx + 1) * perPara,
      text: p,
    }));

    onUpdateSession({
      ...session,
      segments: rebuilt,
      updatedAt: Date.now(),
    });
  };

  // Unique speakers for quick global rename chips
  const uniqueSpeakers = useMemo(() => {
    const set = new Set<string>();
    session.segments.forEach((s) => {
      if (s.speaker) set.add(s.speaker);
    });
    return Array.from(set);
  }, [session.segments]);

  return (
    <section className="nauta-card rounded-2xl p-4 sm:p-6">
      {/* Top Row: Editable Title + Stats + Copy / AI Prompt / Export */}
      <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-start lg:justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="min-w-0 flex-1 space-y-2">
          <input
            type="text"
            value={session.title}
            onChange={(e) =>
              onUpdateSession({ ...session, title: e.target.value, updatedAt: Date.now() })
            }
            placeholder={t.untitledSession}
            className="font-display w-full bg-transparent text-lg font-extrabold tracking-tight focus:outline-none sm:text-xl"
            style={{ color: 'var(--text-primary)' }}
          />

          <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <span
              className="rounded-full px-2.5 py-0.5 font-semibold"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {stats.words} {t.wordsLabel}
            </span>
            <span
              className="rounded-full px-2.5 py-0.5 font-semibold"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {stats.chars} {t.charsLabel}
            </span>
            <span
              className="rounded-full px-2.5 py-0.5 font-semibold"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              ~{stats.readingMinutes} {t.readTimeLabel}
            </span>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold"
              style={{
                backgroundColor: 'var(--accent-yellow-soft)',
                color: 'var(--accent-yellow-text-strong)',
                border: '1px solid var(--accent-yellow-border)',
              }}
            >
              <Zap className="h-3 w-3" />
              {session.engine === 'whisper-webgpu'
                ? 'Whisper WebGPU'
                : session.engine === 'whisper-wasm'
                  ? 'Whisper CPU'
                  : session.engine === 'whisper-live'
                    ? 'Whisper Offline'
                    : 'Web Speech'}
            </span>

            {session.vadStats && session.vadStats.savedPercent > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold"
                style={{
                  backgroundColor: 'var(--status-success-bg)',
                  color: 'var(--status-success)',
                  border: '1px solid var(--status-success-border)',
                }}
              >
                {t.vadSavedBadge} {session.vadStats.savedPercent}% {t.ofSilence}
              </span>
            )}
          </div>
        </div>

        {/* Action buttons: Copy, Copy with AI Prompt, Export */}
        <div ref={menusRef} className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => copyToClipboard(plainDocumentText, 'clean', t.copiedToast)}
            className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
          >
            {copiedKey === 'clean' ? (
              <Check className="h-3.5 w-3.5" style={{ color: 'var(--status-success-icon)' }} />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {t.copyCleanBtn}
          </button>

          <button
            type="button"
            onClick={() =>
              copyToClipboard(
                segmentsToPlainText(session.segments, { includeTimestamps: true, includeSpeakers: true }),
                'ts',
                t.copiedToast
              )
            }
            className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
          >
            {copiedKey === 'ts' ? (
              <Check className="h-3.5 w-3.5" style={{ color: 'var(--status-success-icon)' }} />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {t.copyTimestampsBtn}
          </button>

          {/* AI Prompt Templates Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowPromptsMenu((v) => !v);
                setShowExportMenu(false);
              }}
              className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
              style={{
                borderColor: 'var(--accent-yellow-border)',
                color: 'var(--accent-yellow-text-strong)',
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.copyPromptBtn}
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {showPromptsMenu && (
              <div
                className="absolute right-0 z-30 mt-2 w-72 rounded-2xl p-2 shadow-2xl sm:w-80"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                }}
              >
                <p className="px-2.5 py-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {t.copyPromptHint}
                </p>
                <div className="space-y-1">
                  {AI_PROMPT_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        const prompt = tpl.buildPrompt(plainDocumentText, lang);
                        copyToClipboard(prompt, tpl.id, t.promptCopiedToast);
                        trackEvent('prompt_copied', { template: tpl.id });
                        setShowPromptsMenu(false);
                      }}
                      className="w-full cursor-pointer rounded-xl px-2.5 py-2 text-left transition hover:opacity-90"
                      style={{ backgroundColor: 'var(--bg-elevated)' }}
                    >
                      <div className="text-xs font-bold">
                        {lang === 'es' ? tpl.labelEs : tpl.labelEn}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {lang === 'es' ? tpl.descEs : tpl.descEn}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Export Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowExportMenu((v) => !v);
                setShowPromptsMenu(false);
              }}
              className="nauta-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              {t.exportTitle}
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {showExportMenu && (
              <div
                className="absolute right-0 z-30 mt-2 w-56 rounded-2xl p-1.5 shadow-2xl"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                }}
              >
                {[
                  {
                    fmt: 'docx',
                    label: t.exportDocx,
                    icon: FileText,
                    action: () => exportAsDocx(session, true),
                  },
                  {
                    fmt: 'pdf',
                    label: t.exportPdf,
                    icon: FileText,
                    action: () => exportAsPdf(session, true),
                  },
                  {
                    fmt: 'srt',
                    label: t.exportSrt,
                    icon: Subtitles,
                    action: () => exportAsSrt(session, subSettings),
                  },
                  {
                    fmt: 'vtt',
                    label: t.exportVtt,
                    icon: Subtitles,
                    action: () => exportAsVtt(session, subSettings),
                  },
                  {
                    fmt: 'txt',
                    label: t.exportTxt,
                    icon: FileText,
                    action: () => exportAsTxt(session, false),
                  },
                  {
                    fmt: 'txt_ts',
                    label: t.exportTxtTs,
                    icon: FileText,
                    action: () => exportAsTxt(session, true),
                  },
                  {
                    fmt: 'md',
                    label: t.exportMd,
                    icon: FileCode,
                    action: () => exportAsMarkdown(session),
                  },
                  {
                    fmt: 'csv',
                    label: t.exportCsv,
                    icon: FileSpreadsheet,
                    action: () => exportAsCsv(session),
                  },
                  {
                    fmt: 'json',
                    label: t.exportJson,
                    icon: FileCode,
                    action: () => exportAsJson(session),
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        trackEvent('export_clicked', { format: item.fmt });
                        item.action();
                        setShowExportMenu(false);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition hover:bg-white/5"
                    >
                      <Icon className="h-3.5 w-3.5" style={{ color: 'var(--accent-yellow-text)' }} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Audio Waveform Player (when audio exists) */}
      {audioUrl && (
        <div className="mt-4">
          <WaveformPlayer
            audioUrl={audioUrl}
            waveformPeaks={session.waveformPeaks}
            duration={session.duration}
            currentTime={currentTime}
            onTimeUpdate={setCurrentTime}
            seekTrigger={seekTrigger}
            t={t}
          />
        </div>
      )}

      {/* View Switcher + Smart Cleanup Toolbar */}
      <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {/* View Mode Tabs */}
        <div
          className="inline-flex rounded-xl p-1"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {(
            [
              { id: 'blocks', label: t.viewBlocks },
              { id: 'document', label: t.viewDocument },
              { id: 'subtitles', label: t.viewSubtitles },
            ] as Array<{ id: EditorViewMode; label: string }>
          ).map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition"
                style={{
                  backgroundColor: active ? 'var(--accent-yellow)' : 'transparent',
                  color: active ? 'var(--text-on-accent)' : 'var(--text-secondary)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Cleanup & Productivity Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleRemoveFillers}
            className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
          >
            <Wand2 className="h-3.5 w-3.5" style={{ color: 'var(--accent-yellow-text)' }} />
            {t.cleanFillersBtn}
          </button>

          <button
            type="button"
            onClick={() => setShowFindReplace((v) => !v)}
            className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
            style={
              showFindReplace
                ? { borderColor: 'var(--accent-yellow-border-strong)', color: 'var(--accent-yellow-text-strong)' }
                : undefined
            }
          >
            <Replace className="h-3.5 w-3.5" />
            {t.findReplaceBtn}
          </button>

          {(glossary.trim() || session.glossary.trim()) && (
            <button
              type="button"
              onClick={handleApplyGlossary}
              className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
            >
              <BookOpenCheck className="h-3.5 w-3.5" />
              {t.applyGlossaryBtn}
            </button>
          )}

          {undoStack.length > 0 && (
            <button
              type="button"
              onClick={handleUndo}
              className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
            >
              <Undo2 className="h-3.5 w-3.5" />
              {t.undoBtn}
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Find & Replace Bar */}
      {showFindReplace && (
        <div
          className="mt-3 flex flex-wrap items-center gap-2 rounded-xl p-3"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="relative min-w-[160px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              placeholder={t.findPlaceholder}
              className="nauta-input w-full rounded-lg py-1.5 pr-2.5 pl-8 text-xs"
            />
          </div>
          <input
            type="text"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder={t.replacePlaceholder}
            className="nauta-input min-w-[160px] flex-1 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <label className="flex cursor-pointer items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={caseSensitive}
              onChange={(e) => setCaseSensitive(e.target.checked)}
              className="accent-yellow-400"
            />
            {t.caseSensitiveLabel}
          </label>
          <button
            type="button"
            onClick={handleFindReplace}
            className="nauta-btn-primary cursor-pointer rounded-lg px-3 py-1.5 text-xs"
          >
            {t.replaceAllBtn}
          </button>
        </div>
      )}

      {/* Global Speaker Rename Pills */}
      {uniqueSpeakers.length > 0 && viewMode === 'blocks' && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {uniqueSpeakers.map((sp) => (
            <div key={sp} className="inline-flex items-center gap-1">
              {editingSpeaker?.oldName === sp ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRenameSpeakerGlobal(sp, editingSpeaker.newName);
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <input
                    autoFocus
                    type="text"
                    value={editingSpeaker.newName}
                    onChange={(e) =>
                      setEditingSpeaker({ oldName: sp, newName: e.target.value })
                    }
                    className="nauta-input w-28 rounded-lg px-2 py-0.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="nauta-btn-primary cursor-pointer rounded-lg px-2 py-0.5 text-[11px]"
                  >
                    OK
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingSpeaker({ oldName: sp, newName: sp })}
                  title={t.renameSpeakerTitle}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition hover:opacity-85"
                  style={{
                    backgroundColor: 'var(--accent-yellow-soft)',
                    color: 'var(--accent-yellow-text-strong)',
                    border: '1px solid var(--accent-yellow-border)',
                  }}
                >
                  <UserRound className="h-3 w-3" />
                  <span>{sp}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* MAIN VIEW AREA */}
      <div className="mt-4">
        {/* VIEW 1: Synchronized Timestamp Blocks */}
        {viewMode === 'blocks' && (
          <div className="space-y-2.5">
            {session.segments.map((seg, idx) => {
              const isPlayingNow =
                Boolean(audioUrl) && currentTime >= seg.start && currentTime <= seg.end + 0.15;

              return (
                <div
                  key={seg.id}
                  className="group rounded-xl p-3 transition"
                  style={{
                    backgroundColor: isPlayingNow ? 'var(--accent-yellow-soft)' : 'var(--bg-elevated)',
                    border: isPlayingNow
                      ? '1px solid var(--accent-yellow-border-strong)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSeek(seg.start)}
                        className="cursor-pointer rounded-lg px-2 py-0.5 font-mono text-xs font-bold tabular-nums transition"
                        style={{
                          backgroundColor: isPlayingNow ? 'var(--accent-yellow)' : 'var(--bg-card)',
                          color: isPlayingNow ? 'var(--text-on-accent)' : 'var(--accent-yellow-text)',
                          border: '1px solid var(--accent-yellow-border)',
                        }}
                      >
                        {formatTimestamp(seg.start)}
                      </button>

                      <input
                        type="text"
                        value={seg.speaker ?? ''}
                        onChange={(e) => handleSegmentSpeakerChange(seg.id, e.target.value)}
                        placeholder={t.speakerPlaceholder}
                        className="w-28 rounded-md bg-transparent px-1.5 py-0.5 text-xs font-bold focus:outline-none"
                        style={{
                          color: seg.speaker ? 'var(--text-primary)' : 'var(--text-muted)',
                          border: '1px dashed transparent',
                        }}
                        onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--border-default)')}
                        onBlur={(e) => (e.currentTarget.style.borderColor = 'transparent')}
                      />

                      {seg.sourceFile && (
                        <span
                          className="rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            color: 'var(--text-muted)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          {seg.sourceFile}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 opacity-70 transition group-hover:opacity-100">
                      {idx < session.segments.length - 1 && (
                        <button
                          type="button"
                          onClick={() => handleMergeWithNext(idx)}
                          title={t.mergeNextTitle}
                          className="cursor-pointer rounded-lg p-1 hover:bg-white/10"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <Merge className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteSegment(seg.id)}
                        title={t.deleteSegTitle}
                        className="cursor-pointer rounded-lg p-1 hover:bg-white/10"
                        style={{ color: 'var(--status-danger)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    value={seg.text}
                    onChange={(e) => handleSegmentTextChange(seg.id, e.target.value)}
                    rows={Math.max(1, Math.ceil(seg.text.length / 95))}
                    className="w-full resize-none bg-transparent text-sm leading-relaxed focus:outline-none"
                    style={{ color: 'var(--text-primary)' }}
                  />
                </div>
              );
            })}

            <button
              type="button"
              onClick={handleAddSegment}
              className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.addSegmentBtn}
            </button>
          </div>
        )}

        {/* VIEW 2: Clean Continuous Document */}
        {viewMode === 'document' && (
          <textarea
            value={plainDocumentText}
            onChange={(e) => handleDocumentDirectEdit(e.target.value)}
            rows={14}
            className="nauta-input w-full rounded-2xl p-4 text-sm leading-7"
          />
        )}

        {/* VIEW 3: Subtitle Editor (SRT / VTT) */}
        {viewMode === 'subtitles' && (
          <div className="space-y-4">
            <div
              className="flex flex-col gap-3 rounded-2xl p-4"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {/* Presets */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: t.subPresetReels, maxCharsPerLine: 28, maxLines: 2, maxDurationSec: 3.0 },
                  { label: t.subPresetYoutube, maxCharsPerLine: 42, maxLines: 2, maxDurationSec: 4.5 },
                  { label: t.subPresetCinema, maxCharsPerLine: 52, maxLines: 2, maxDurationSec: 5.5 },
                ].map((preset) => {
                  const active = subSettings.maxCharsPerLine === preset.maxCharsPerLine;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setSubSettings({
                          maxCharsPerLine: preset.maxCharsPerLine,
                          maxLines: preset.maxLines,
                          maxDurationSec: preset.maxDurationSec,
                        })
                      }
                      className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition"
                      style={{
                        backgroundColor: active ? 'var(--accent-yellow)' : 'var(--bg-card)',
                        color: active ? 'var(--text-on-accent)' : 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {preset.label}
                    </button>
                  );
                })}

                <div className="ml-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exportAsSrt(session, subSettings)}
                    className="nauta-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    SRT
                  </button>
                  <button
                    type="button"
                    onClick={() => exportAsVtt(session, subSettings)}
                    className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
                  >
                    <Download className="h-3.5 w-3.5" />
                    VTT
                  </button>
                </div>
              </div>

              {/* Fine-tune controls */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1 text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {t.subMaxChars}: <strong>{subSettings.maxCharsPerLine}</strong>
                  </span>
                  <input
                    type="range"
                    min={18}
                    max={64}
                    value={subSettings.maxCharsPerLine}
                    onChange={(e) =>
                      setSubSettings((s) => ({ ...s, maxCharsPerLine: Number(e.target.value) }))
                    }
                    className="accent-yellow-400"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {t.subMaxLines}: <strong>{subSettings.maxLines}</strong>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    value={subSettings.maxLines}
                    onChange={(e) =>
                      setSubSettings((s) => ({ ...s, maxLines: Number(e.target.value) }))
                    }
                    className="accent-yellow-400"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {t.subMaxDuration}: <strong>{subSettings.maxDurationSec}s</strong>
                  </span>
                  <input
                    type="range"
                    min={2}
                    max={8}
                    step={0.5}
                    value={subSettings.maxDurationSec}
                    onChange={(e) =>
                      setSubSettings((s) => ({ ...s, maxDurationSec: Number(e.target.value) }))
                    }
                    className="accent-yellow-400"
                  />
                </label>
              </div>

              <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {subtitleCues.length} {t.subTotalCues}
              </div>
            </div>

            {/* Live Subtitle Cues List */}
            <div className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
              {subtitleCues.map((cue) => {
                const isFast = cue.cps > 22;
                return (
                  <div
                    key={cue.index}
                    onClick={() => handleSeek(cue.start)}
                    className="cursor-pointer rounded-xl p-3 transition hover:opacity-95"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                      <span style={{ color: 'var(--accent-yellow-text)' }}>
                        #{cue.index} • {formatSrtTime(cue.start)} → {formatSrtTime(cue.end)}
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 font-sans text-[10px] font-bold"
                        style={{
                          backgroundColor: isFast ? 'var(--status-danger-bg)' : 'var(--status-success-bg)',
                          color: isFast ? 'var(--status-danger)' : 'var(--status-success)',
                        }}
                      >
                        {cue.cps} CPS • {isFast ? t.subCpsFast : t.subCpsGood}
                      </span>
                    </div>
                    <pre
                      className="whitespace-pre-wrap font-sans text-sm leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {cue.speaker ? `${cue.speaker}: ` : ''}
                      {cue.text}
                    </pre>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
