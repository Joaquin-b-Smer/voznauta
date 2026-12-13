import type { VadStats } from '../types/transcription';

export const WHISPER_SAMPLE_RATE = 16000;

export interface SpeechRegion {
  origStart: number; // seconds in original audio
  origEnd: number;   // seconds in original audio
  compStart: number; // seconds in VAD-compacted audio
  compEnd: number;   // seconds in VAD-compacted audio
}

export interface DecodedAudioResult {
  mono16k: Float32Array;
  left16k?: Float32Array;
  right16k?: Float32Array;
  channels: number;
  duration: number;
  waveformPeaks: number[];
}

export interface VadProcessedAudio {
  audio: Float32Array;
  regions: SpeechRegion[];
  stats: VadStats;
}

/**
 * Compute visual waveform bar heights (0..1) from an AudioBuffer or Float32Array.
 */
export function computeWaveformPeaks(samples: Float32Array, barCount = 96): number[] {
  if (!samples || samples.length === 0) return Array(barCount).fill(0.08);
  const blockSize = Math.max(1, Math.floor(samples.length / barCount));
  const peaks: number[] = [];
  let maxPeak = 0.001;

  for (let i = 0; i < barCount; i++) {
    const start = i * blockSize;
    const end = Math.min(samples.length, start + blockSize);
    let sumSq = 0;
    let peak = 0;
    const step = Math.max(1, Math.floor((end - start) / 160));
    let count = 0;
    for (let j = start; j < end; j += step) {
      const v = Math.abs(samples[j]);
      if (v > peak) peak = v;
      sumSq += v * v;
      count++;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    const combined = peak * 0.55 + rms * 0.45;
    peaks.push(combined);
    if (combined > maxPeak) maxPeak = combined;
  }

  return peaks.map((p) => Math.max(0.06, Math.min(1, p / maxPeak)));
}

/**
 * Resample a single-channel Float32Array (or full AudioBuffer) to 16kHz with optional
 * voice enhancement (85Hz high-pass rumble filter + gentle compressor + RMS normalization).
 */
async function renderChannelTo16k(
  sourceBuffer: AudioBuffer,
  channelIndex: number | 'mix',
  enhanceVoice: boolean
): Promise<Float32Array> {
  const duration = sourceBuffer.duration;
  const targetLength = Math.max(1, Math.ceil(duration * WHISPER_SAMPLE_RATE));
  const offline = new OfflineAudioContext(1, targetLength, WHISPER_SAMPLE_RATE);

  // Build mono source buffer
  const monoSrc = offline.createBuffer(1, sourceBuffer.length, sourceBuffer.sampleRate);
  const outData = monoSrc.getChannelData(0);

  if (channelIndex === 'mix') {
    const chCount = sourceBuffer.numberOfChannels;
    if (chCount === 1) {
      outData.set(sourceBuffer.getChannelData(0));
    } else {
      const c0 = sourceBuffer.getChannelData(0);
      const c1 = sourceBuffer.getChannelData(1);
      for (let i = 0; i < sourceBuffer.length; i++) {
        outData[i] = (c0[i] + c1[i]) * 0.5;
      }
    }
  } else {
    const idx = Math.min(channelIndex, sourceBuffer.numberOfChannels - 1);
    outData.set(sourceBuffer.getChannelData(idx));
  }

  const srcNode = offline.createBufferSource();
  srcNode.buffer = monoSrc;

  if (enhanceVoice) {
    // High-pass filter at 85Hz removes AC hum, desk rumble, and plosive boom
    const highpass = offline.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 85;
    highpass.Q.value = 0.7;

    // Gentle speech presence boost around 2.8kHz
    const presence = offline.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 2800;
    presence.gain.value = 2.5;
    presence.Q.value = 1.0;

    // Soft dynamic compressor to lift quiet distant speakers
    const compressor = offline.createDynamicsCompressor();
    compressor.threshold.value = -24;
    compressor.knee.value = 24;
    compressor.ratio.value = 3.5;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.15;

    srcNode.connect(highpass);
    highpass.connect(presence);
    presence.connect(compressor);
    compressor.connect(offline.destination);
  } else {
    srcNode.connect(offline.destination);
  }

  srcNode.start(0);
  const rendered = await offline.startRendering();
  const pcm = new Float32Array(rendered.getChannelData(0));

  if (enhanceVoice) {
    normalizeAudioInPlace(pcm);
  }

  return pcm;
}

/**
 * Peak + RMS safe loudness normalization so whisper receives clean speech levels.
 */
export function normalizeAudioInPlace(samples: Float32Array): void {
  let maxAbs = 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > maxAbs) maxAbs = a;
    sumSq += samples[i] * samples[i];
  }
  if (maxAbs < 1e-5) return;

  const rms = Math.sqrt(sumSq / samples.length);
  const targetRms = 0.12;
  const desiredGain = rms > 1e-4 ? Math.min(targetRms / rms, 0.95 / maxAbs, 8.0) : 0.92 / maxAbs;

  if (desiredGain > 1.05 || maxAbs > 0.98) {
    const gain = Math.min(desiredGain, 0.96 / maxAbs);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.max(-1, Math.min(1, samples[i] * gain));
    }
  }
}

/**
 * Decode any browser-supported audio or video File/Blob (MP3, WAV, OGG/Opus WhatsApp, M4A, MP4, WebM, MOV)
 * into 16kHz PCM suitable for Whisper + waveform peaks.
 * Optionally extracts separate Left & Right channels for stereo meeting diarization!
 */
export async function decodeMediaTo16k(
  blob: Blob,
  options: { enhanceVoice?: boolean; splitStereo?: boolean } = {}
): Promise<DecodedAudioResult> {
  const { enhanceVoice = true, splitStereo = false } = options;
  const arrayBuffer = await blob.arrayBuffer();

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();

  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const mono16k = await renderChannelTo16k(audioBuffer, 'mix', enhanceVoice);
    const waveformPeaks = computeWaveformPeaks(mono16k, 100);

    let left16k: Float32Array | undefined;
    let right16k: Float32Array | undefined;

    if (splitStereo && audioBuffer.numberOfChannels >= 2) {
      left16k = await renderChannelTo16k(audioBuffer, 0, enhanceVoice);
      right16k = await renderChannelTo16k(audioBuffer, 1, enhanceVoice);
    }

    return {
      mono16k,
      left16k,
      right16k,
      channels: audioBuffer.numberOfChannels,
      duration: audioBuffer.duration,
      waveformPeaks,
    };
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

/**
 * Fast, accurate local Voice Activity Detection (VAD) on 16kHz PCM.
 * Uses adaptive noise floor estimation + frame RMS energy + hysteresis hang-over
 * to trim dead silence before Whisper while preserving an exact timestamp map back
 * to the original audio timeline.
 */
export function runLocalVad(
  pcm16k: Float32Array,
  options: {
    frameMs?: number;
    minSilenceMs?: number;
    paddingMs?: number;
    minSpeechMs?: number;
  } = {}
): VadProcessedAudio {
  const frameMs = options.frameMs ?? 30;
  const minSilenceMs = options.minSilenceMs ?? 900;
  const paddingMs = options.paddingMs ?? 250;
  const minSpeechMs = options.minSpeechMs ?? 200;

  const originalDuration = pcm16k.length / WHISPER_SAMPLE_RATE;

  // For very short clips (< 4s), keep intact so nothing gets cut accidentally
  if (originalDuration < 4) {
    return {
      audio: pcm16k,
      regions: [{ origStart: 0, origEnd: originalDuration, compStart: 0, compEnd: originalDuration }],
      stats: {
        originalDuration,
        speechDuration: originalDuration,
        savedPercent: 0,
        regionsCount: 1,
      },
    };
  }

  const frameSize = Math.floor((WHISPER_SAMPLE_RATE * frameMs) / 1000);
  const numFrames = Math.floor(pcm16k.length / frameSize);
  const energies = new Float32Array(numFrames);

  for (let f = 0; f < numFrames; f++) {
    let sumSq = 0;
    const offset = f * frameSize;
    for (let i = 0; i < frameSize; i++) {
      const s = pcm16k[offset + i];
      sumSq += s * s;
    }
    energies[f] = Math.sqrt(sumSq / frameSize);
  }

  // Estimate noise floor from 15th percentile of frame energies
  const sorted = Float32Array.from(energies).sort();
  const p15 = sorted[Math.floor(sorted.length * 0.15)] ?? 0;
  const p90 = sorted[Math.floor(sorted.length * 0.9)] ?? 0.05;
  const threshold = Math.max(0.008, Math.min(0.035, p15 * 2.4 + (p90 - p15) * 0.08));

  // Mark speech frames
  const isSpeech = new Uint8Array(numFrames);
  for (let f = 0; f < numFrames; f++) {
    isSpeech[f] = energies[f] >= threshold ? 1 : 0;
  }

  // Extract raw speech segments
  const rawRegions: Array<{ startFrame: number; endFrame: number }> = [];
  let inSpeech = false;
  let segStart = 0;

  for (let f = 0; f < numFrames; f++) {
    if (isSpeech[f] && !inSpeech) {
      inSpeech = true;
      segStart = f;
    } else if (!isSpeech[f] && inSpeech) {
      inSpeech = false;
      rawRegions.push({ startFrame: segStart, endFrame: f });
    }
  }
  if (inSpeech) {
    rawRegions.push({ startFrame: segStart, endFrame: numFrames });
  }

  // If almost nothing or everything detected, return untouched audio safely
  if (rawRegions.length === 0) {
    return {
      audio: pcm16k,
      regions: [{ origStart: 0, origEnd: originalDuration, compStart: 0, compEnd: originalDuration }],
      stats: {
        originalDuration,
        speechDuration: originalDuration,
        savedPercent: 0,
        regionsCount: 1,
      },
    };
  }

  const padFrames = Math.ceil(paddingMs / frameMs);
  const minSilenceFrames = Math.ceil(minSilenceMs / frameMs);
  const minSpeechFrames = Math.ceil(minSpeechMs / frameMs);

  // Merge regions separated by less than minSilenceMs and pad edges
  const merged: Array<{ startFrame: number; endFrame: number }> = [];
  for (const r of rawRegions) {
    const start = Math.max(0, r.startFrame - padFrames);
    const end = Math.min(numFrames, r.endFrame + padFrames);

    if (merged.length === 0) {
      merged.push({ startFrame: start, endFrame: end });
    } else {
      const prev = merged[merged.length - 1];
      if (start - prev.endFrame <= minSilenceFrames) {
        prev.endFrame = Math.max(prev.endFrame, end);
      } else {
        merged.push({ startFrame: start, endFrame: end });
      }
    }
  }

  // Filter ultra-short blips
  const filtered = merged.filter((r) => r.endFrame - r.startFrame >= minSpeechFrames);
  if (filtered.length === 0) {
    return {
      audio: pcm16k,
      regions: [{ origStart: 0, origEnd: originalDuration, compStart: 0, compEnd: originalDuration }],
      stats: {
        originalDuration,
        speechDuration: originalDuration,
        savedPercent: 0,
        regionsCount: 1,
      },
    };
  }

  // Concatenate kept regions with a tiny 120ms silence gap between distinct regions so Whisper inserts punctuation cleanly
  const gapSamples = Math.floor(WHISPER_SAMPLE_RATE * 0.12);
  let totalSamples = 0;
  for (let i = 0; i < filtered.length; i++) {
    const r = filtered[i];
    totalSamples += (r.endFrame - r.startFrame) * frameSize;
    if (i < filtered.length - 1) totalSamples += gapSamples;
  }

  // If VAD saved less than 8%, keep original audio intact for absolute fidelity
  const savedRatio = 1 - totalSamples / pcm16k.length;
  if (savedRatio < 0.08) {
    return {
      audio: pcm16k,
      regions: [{ origStart: 0, origEnd: originalDuration, compStart: 0, compEnd: originalDuration }],
      stats: {
        originalDuration,
        speechDuration: originalDuration,
        savedPercent: 0,
        regionsCount: 1,
      },
    };
  }

  const compacted = new Float32Array(totalSamples);
  const regions: SpeechRegion[] = [];
  let cursor = 0;

  for (let i = 0; i < filtered.length; i++) {
    const r = filtered[i];
    const origStartSample = r.startFrame * frameSize;
    const origEndSample = Math.min(pcm16k.length, r.endFrame * frameSize);
    const len = origEndSample - origStartSample;

    compacted.set(pcm16k.subarray(origStartSample, origEndSample), cursor);
    regions.push({
      origStart: origStartSample / WHISPER_SAMPLE_RATE,
      origEnd: origEndSample / WHISPER_SAMPLE_RATE,
      compStart: cursor / WHISPER_SAMPLE_RATE,
      compEnd: (cursor + len) / WHISPER_SAMPLE_RATE,
    });

    cursor += len;
    if (i < filtered.length - 1) {
      cursor += gapSamples; // zeros already present in Float32Array
    }
  }

  const speechDuration = totalSamples / WHISPER_SAMPLE_RATE;
  return {
    audio: compacted,
    regions,
    stats: {
      originalDuration,
      speechDuration,
      savedPercent: Math.max(0, Math.round(savedRatio * 100)),
      regionsCount: regions.length,
    },
  };
}

/**
 * Remaps a timestamp (seconds) from VAD-compacted audio back onto the original audio timeline.
 */
export function mapVadTimestampToOriginal(compTime: number, regions: SpeechRegion[]): number {
  if (!regions || regions.length === 0) return compTime;
  for (const r of regions) {
    if (compTime >= r.compStart && compTime <= r.compEnd) {
      return r.origStart + (compTime - r.compStart);
    }
    if (compTime < r.compStart) {
      return r.origStart;
    }
  }
  const last = regions[regions.length - 1];
  return last.origEnd;
}

/**
 * Check if a channel has meaningful voice energy (used to skip silent stereo channel in meetings).
 */
export function hasMeaningfulSpeech(pcm16k: Float32Array): boolean {
  if (!pcm16k || pcm16k.length === 0) return false;
  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < pcm16k.length; i += 4) {
    const a = Math.abs(pcm16k[i]);
    if (a > peak) peak = a;
    sumSq += a * a;
  }
  const rms = Math.sqrt(sumSq / (pcm16k.length / 4));
  return peak > 0.025 && rms > 0.0025;
}
