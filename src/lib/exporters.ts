import type { SubtitleSettings, TranscriptionSession } from '../types/transcription';
import {
  buildSubtitleCues,
  formatSrtTime,
  formatTimestamp,
  formatVttTime,
  segmentsToPlainText,
} from './textProcessing';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function sanitizeFileName(title: string): string {
  return (
    title
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '')
      .replace(/\s+/g, '_')
      .slice(0, 64) || 'voznauta_transcripcion'
  );
}

export function exportAsTxt(session: TranscriptionSession, withTimestamps: boolean): void {
  const content = segmentsToPlainText(session.segments, {
    includeTimestamps: withTimestamps,
    includeSpeakers: true,
  });
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const suffix = withTimestamps ? '_timestamps' : '';
  triggerDownload(blob, `${sanitizeFileName(session.title)}${suffix}.txt`);
}

export function exportAsMarkdown(session: TranscriptionSession): void {
  const dateStr = new Date(session.createdAt).toLocaleString();
  const lines: string[] = [
    `# ${session.title}`,
    '',
    `- **Generado con:** VozNauta by JoApps (100% Local)`,
    `- **Fecha:** ${dateStr}`,
    `- **Duración:** ${formatTimestamp(session.duration)}`,
    `- **Idioma:** ${session.language.toUpperCase()}`,
    '',
    '---',
    '',
  ];

  for (const seg of session.segments) {
    const speaker = seg.speaker ? `**${seg.speaker}** ` : '';
    lines.push(`\`[${formatTimestamp(seg.start)}]\` ${speaker}${seg.text.trim()}`);
    lines.push('');
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFileName(session.title)}.md`);
}

export function exportAsSrt(session: TranscriptionSession, subSettings: SubtitleSettings): void {
  const cues = buildSubtitleCues(session.segments, subSettings);
  const srt = cues
    .map((cue) => {
      const prefix = cue.speaker ? `${cue.speaker}: ` : '';
      return `${cue.index}\n${formatSrtTime(cue.start)} --> ${formatSrtTime(cue.end)}\n${prefix}${cue.text}\n`;
    })
    .join('\n');

  const blob = new Blob([srt], { type: 'application/x-subrip;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFileName(session.title)}.srt`);
}

export function exportAsVtt(session: TranscriptionSession, subSettings: SubtitleSettings): void {
  const cues = buildSubtitleCues(session.segments, subSettings);
  const body = cues
    .map((cue) => {
      const prefix = cue.speaker ? `<v ${cue.speaker}>` : '';
      return `${formatVttTime(cue.start)} --> ${formatVttTime(cue.end)}\n${prefix}${cue.text}\n`;
    })
    .join('\n');

  const vtt = `WEBVTT\n\n${body}`;
  const blob = new Blob([vtt], { type: 'text/vtt;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFileName(session.title)}.vtt`);
}

export function exportAsJson(session: TranscriptionSession): void {
  const payload = {
    app: 'VozNauta by JoApps',
    title: session.title,
    createdAt: new Date(session.createdAt).toISOString(),
    duration: session.duration,
    language: session.language,
    engine: session.engine,
    modelId: session.modelId,
    segments: session.segments,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFileName(session.title)}.json`);
}

export function exportAsCsv(session: TranscriptionSession): void {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = [
    ['index', 'start_sec', 'end_sec', 'timestamp', 'speaker', 'text'].join(','),
    ...session.segments.map((seg, i) =>
      [
        i + 1,
        seg.start.toFixed(2),
        seg.end.toFixed(2),
        esc(formatTimestamp(seg.start)),
        esc(seg.speaker || ''),
        esc(seg.text.trim()),
      ].join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFileName(session.title)}.csv`);
}

export async function exportAsDocx(
  session: TranscriptionSession,
  includeTimestamps = true
): Promise<void> {
  const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await import('docx');
  const children: InstanceType<typeof Paragraph>[] = [
    new Paragraph({
      text: session.title,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 160 },
    }),
    new Paragraph({
      spacing: { after: 280 },
      children: [
        new TextRun({
          text: `VozNauta by JoApps  •  ${new Date(session.createdAt).toLocaleString()}  •  ${formatTimestamp(session.duration)}`,
          color: '666666',
          size: 20,
        }),
      ],
    }),
  ];

  for (const seg of session.segments) {
    const runs: InstanceType<typeof TextRun>[] = [];
    if (includeTimestamps) {
      runs.push(
        new TextRun({
          text: `[${formatTimestamp(seg.start)}] `,
          color: 'B45309',
          bold: true,
          size: 20,
        })
      );
    }
    if (seg.speaker) {
      runs.push(
        new TextRun({
          text: `${seg.speaker}: `,
          bold: true,
          size: 22,
        })
      );
    }
    runs.push(
      new TextRun({
        text: seg.text.trim(),
        size: 22,
      })
    );
    children.push(new Paragraph({ children: runs, spacing: { after: 140 } }));
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `${sanitizeFileName(session.title)}.docx`);
}

export async function exportAsPdf(session: TranscriptionSession, includeTimestamps = true): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = 56;

  // Title
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(17);
  pdf.setTextColor(15, 15, 18);
  const titleLines = pdf.splitTextToSize(session.title, maxWidth);
  pdf.text(titleLines, margin, y);
  y += titleLines.length * 22 + 4;

  // Meta bar
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(110, 110, 120);
  pdf.text(
    `VozNauta by JoApps  |  ${new Date(session.createdAt).toLocaleString()}  |  ${formatTimestamp(session.duration)}`,
    margin,
    y
  );
  y += 16;

  // Yellow divider accent
  pdf.setDrawColor(234, 179, 8);
  pdf.setLineWidth(1.5);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 22;

  pdf.setFontSize(11);
  for (const seg of session.segments) {
    const prefix = [
      includeTimestamps ? `[${formatTimestamp(seg.start)}]` : '',
      seg.speaker ? `${seg.speaker}:` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const fullLine = prefix ? `${prefix} ${seg.text.trim()}` : seg.text.trim();
    const wrapped = pdf.splitTextToSize(fullLine, maxWidth);
    const blockHeight = wrapped.length * 15 + 10;

    if (y + blockHeight > pageHeight - margin) {
      pdf.addPage();
      y = 54;
    }

    pdf.setTextColor(24, 24, 27);
    pdf.text(wrapped, margin, y);
    y += blockHeight;
  }

  pdf.save(`${sanitizeFileName(session.title)}.pdf`);
}
