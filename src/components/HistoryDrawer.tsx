import React, { useMemo, useRef, useState } from 'react';
import {
  Clock,
  Download,
  FileAudio,
  History,
  Mic,
  Radio,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { TranscriptionSession } from '../types/transcription';
import type { TranslationDict } from '../i18n/translations';
import { countTranscriptStats, formatTimestamp } from '../lib/textProcessing';

interface HistoryDrawerProps {
  open: boolean;
  sessions: TranscriptionSession[];
  activeSessionId: string | null;
  t: TranslationDict;
  onClose: () => void;
  onSelectSession: (session: TranscriptionSession) => void;
  onDeleteSession: (id: string) => void;
  onClearAll: () => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  open,
  sessions,
  activeSessionId,
  t,
  onClose,
  onSelectSession,
  onDeleteSession,
  onClearAll,
  onExportBackup,
  onImportBackup,
}) => {
  const [query, setQuery] = useState('');
  const importRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.segments.some((seg) => seg.text.toLowerCase().includes(q))
    );
  }, [sessions, query]);

  if (!open) return null;

  const sourceIcon = (type: TranscriptionSession['sourceType']) => {
    if (type === 'meeting') return <Radio className="h-3.5 w-3.5" />;
    if (type === 'dictation' || type === 'recording') return <Mic className="h-3.5 w-3.5" />;
    return <FileAudio className="h-3.5 w-3.5" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <aside
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <History className="h-5 w-5" style={{ color: 'var(--accent-yellow-text)' }} />
            <h2 className="font-display text-base font-bold">{t.historyTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="nauta-btn-secondary flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search + backup actions */}
        <div
          className="space-y-3 border-b px-5 py-3.5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.historySearchPlaceholder}
              className="nauta-input w-full rounded-xl py-2 pr-3 pl-9 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              disabled={sessions.length === 0}
              className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" />
              {t.historyExportBackup}
            </button>

            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" />
              {t.historyImportBackup}
            </button>

            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                file.text().then((txt) => onImportBackup(txt));
                e.target.value = '';
              }}
            />

            {sessions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(t.historyConfirmClear)) {
                    onClearAll();
                  }
                }}
                className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  color: 'var(--status-danger)',
                  border: '1px solid var(--status-danger-border)',
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.historyClearAll}
              </button>
            )}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              {t.historyEmpty}
            </div>
          ) : (
            filtered.map((s) => {
              const isActive = s.id === activeSessionId;
              const stats = countTranscriptStats(s.segments);
              const preview = s.segments
                .slice(0, 2)
                .map((seg) => seg.text)
                .join(' ')
                .slice(0, 120);

              return (
                <div
                  key={s.id}
                  onClick={() => {
                    onSelectSession(s);
                    onClose();
                  }}
                  className="group cursor-pointer rounded-xl p-3.5 transition"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-yellow-soft)' : 'var(--bg-elevated)',
                    border: isActive
                      ? '1px solid var(--accent-yellow-border-strong)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--accent-yellow-text)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        {sourceIcon(s.sourceType)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{s.title}</p>
                        <div
                          className="flex items-center gap-2 text-[11px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatTimestamp(s.duration)}
                          </span>
                          <span>•</span>
                          <span>
                            {stats.words} {t.wordsLabel}
                          </span>
                          <span>•</span>
                          <span>{new Date(s.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSession(s.id);
                      }}
                      className="rounded-lg p-1.5 opacity-60 transition hover:opacity-100"
                      style={{ color: 'var(--status-danger)' }}
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {preview && (
                    <p
                      className="mt-2 line-clamp-2 text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {preview}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Privacy note */}
        <div
          className="flex items-center gap-2 border-t px-5 py-3 text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
        >
          <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: 'var(--status-success-icon)' }} />
          <span>{t.historyPrivacyNote}</span>
        </div>
      </aside>
    </div>
  );
};
