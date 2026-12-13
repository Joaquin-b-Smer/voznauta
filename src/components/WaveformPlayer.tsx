import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { formatTimestamp } from '../lib/textProcessing';
import type { TranslationDict } from '../i18n/translations';

interface WaveformPlayerProps {
  audioUrl: string | null;
  waveformPeaks?: number[];
  duration: number;
  currentTime: number;
  onTimeUpdate: (time: number) => void;
  seekTrigger: { time: number; seq: number } | null;
  t: TranslationDict;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export const WaveformPlayer: React.FC<WaveformPlayerProps> = ({
  audioUrl,
  waveformPeaks,
  duration,
  currentTime,
  onTimeUpdate,
  seekTrigger,
  t,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [actualDuration, setActualDuration] = useState(duration);

  useEffect(() => {
    setActualDuration(duration);
  }, [duration]);

  useEffect(() => {
    setIsPlaying(false);
  }, [audioUrl]);

  useEffect(() => {
    if (!seekTrigger || !audioRef.current) return;
    const audio = audioRef.current;
    audio.currentTime = Math.max(0, seekTrigger.time);
    onTimeUpdate(audio.currentTime);
    if (audio.paused) {
      audio.play().then(() => setIsPlaying(true)).catch(() => undefined);
    }
  }, [seekTrigger, onTimeUpdate]);

  // Global keyboard shortcuts: Ctrl+Space (Play/Pause), Alt+Left (-5s), Alt+Right (+5s)
  useEffect(() => {
    if (!audioUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.altKey && e.code === 'ArrowLeft') {
        e.preventDefault();
        skipBy(-5);
      } else if (e.altKey && e.code === 'ArrowRight') {
        e.preventDefault();
        skipBy(5);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.play().then(() => setIsPlaying(true)).catch(() => undefined);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const skipBy = (delta: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : actualDuration;
    const next = Math.max(0, Math.min(dur || 99999, audio.currentTime + delta));
    audio.currentTime = next;
    onTimeUpdate(next);
  };

  const handleSpeedCycle = () => {
    const idx = SPEEDS.indexOf(speed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const handleBarClick = (ratio: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : actualDuration;
    if (!dur) return;
    const next = Math.max(0, Math.min(dur, dur * ratio));
    audio.currentTime = next;
    onTimeUpdate(next);
  };

  if (!audioUrl) return null;

  const peaks =
    waveformPeaks && waveformPeaks.length > 10
      ? waveformPeaks
      : Array.from({ length: 72 }, (_, i) => 0.25 + 0.55 * Math.abs(Math.sin(i * 0.45)));

  const effDur = actualDuration > 0 ? actualDuration : 1;
  const progressRatio = Math.max(0, Math.min(1, currentTime / effDur));

  return (
    <div
      className="rounded-2xl p-3.5 sm:p-4"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setActualDuration(d);
          e.currentTarget.playbackRate = speed;
        }}
        onTimeUpdate={(e) => onTimeUpdate(e.currentTarget.currentTime)}
        onEnded={() => setIsPlaying(false)}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Playback controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => skipBy(-5)}
            className="nauta-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl"
            title="-5s (Alt+←)"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            className="nauta-btn-primary flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl"
            title="Play / Pause (Ctrl+Space)"
          >
            {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 translate-x-0.5 fill-current" />}
          </button>

          <button
            type="button"
            onClick={() => skipBy(5)}
            className="nauta-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl"
            title="+5s (Alt+→)"
          >
            <RotateCw className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive Waveform */}
        <div className="flex flex-1 flex-col gap-1">
          <div
            className="flex h-11 cursor-pointer items-end gap-[2px] rounded-lg px-1 py-1"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = (e.clientX - rect.left) / rect.width;
              handleBarClick(ratio);
            }}
            role="slider"
            aria-label="Audio timeline"
            aria-valuemin={0}
            aria-valuemax={Math.round(effDur)}
            aria-valuenow={Math.round(currentTime)}
            tabIndex={0}
          >
            {peaks.map((peak, i) => {
              const barRatio = (i + 0.5) / peaks.length;
              const isPlayed = barRatio <= progressRatio;
              return (
                <div
                  key={i}
                  className="flex-1 rounded-full transition-colors"
                  style={{
                    height: `${Math.max(14, Math.round(peak * 100))}%`,
                    backgroundColor: isPlayed ? 'var(--accent-yellow)' : 'var(--border-default)',
                  }}
                />
              );
            })}
          </div>

          <div
            className="flex items-center justify-between text-[11px] font-medium tabular-nums"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span>{formatTimestamp(currentTime)}</span>
            <span className="hidden text-[10px] md:inline" style={{ color: 'var(--text-muted)' }}>
              {t.shortcutsHint}
            </span>
            <span>{formatTimestamp(actualDuration)}</span>
          </div>
        </div>

        {/* Speed & Mute */}
        <div className="flex items-center gap-1.5 self-end sm:self-center">
          <button
            type="button"
            onClick={handleSpeedCycle}
            className="nauta-btn-secondary cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-bold tabular-nums"
            title={t.speedLabel}
          >
            {speed}x
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              if (audioRef.current) audioRef.current.muted = next;
            }}
            className="nauta-btn-secondary flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl"
            aria-label="Mute"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
