import { invoke } from '@tauri-apps/api/core';
import { save as saveDialog } from '@tauri-apps/plugin-dialog';
import { isTauriRuntime } from './storageAdapter';
import { buildFullDescription, buildUploadPackText, computeReadiness } from './readiness';
import { STATUS_LABELS, type ChannelMeta, type DiscoveredItem, type ReviewNote } from './schemas';

export type ExportFormat =
  | 'notion-md'
  | 'sheets-csv'
  | 'excel-xls'
  | 'pdf-print'
  | 'text'
  | 'backup-json';

export const EXPORT_FORMAT_OPTIONS: Array<{ value: ExportFormat; label: string; hint: string }> = [
  { value: 'notion-md', label: 'Notion Page (.md)', hint: 'Clean headings, tables & checklists' },
  { value: 'sheets-csv', label: 'Google Sheets / Excel (.csv)', hint: 'Spreadsheet ready for upload' },
  { value: 'excel-xls', label: 'Excel Multi-Tab Workbook (.xls)', hint: 'Separate tabs for summary & formats' },
  { value: 'pdf-print', label: 'Printable Report / PDF', hint: 'Perfect Hindi & Emoji print view' },
  { value: 'text', label: 'Plain Text Summary (.txt)', hint: 'Simple copy-paste handout' },
  { value: 'backup-json', label: 'Full Backup File (.json)', hint: 'Complete lossless copy' },
];

export interface ExportArtifact {
  fileName: string;
  mime: string;
  content: string;
  isPrintView?: boolean;
}

export interface ItemExportExtras {
  scriptText?: string;
  notes?: ReviewNote[];
}

const UTF8_BOM = '\uFEFF';

function safeFilePart(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'export'
  );
}

function csvCell(val: string | number | boolean | null | undefined): string {
  const s = val === null || val === undefined ? '' : String(val);
  // Neutralize spreadsheet formula injection for untrusted text fields
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function xmlEscape(val: string | number | null | undefined): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function htmlEscape(val: string | number | null | undefined): string {
  return xmlEscape(val).replace(/'/g, '&#39;');
}

function xlsRow(cells: Array<string | number | null | undefined>, styleId?: string): string {
  const styleAttr = styleId ? ` ss:StyleID="${styleId}"` : '';
  return `<Row>${cells
    .map((c) => {
      const isNum = typeof c === 'number' && Number.isFinite(c);
      return `<Cell${styleAttr}><Data ss:Type="${isNum ? 'Number' : 'String'}">${xmlEscape(c)}</Data></Cell>`;
    })
    .join('')}</Row>`;
}

function buildSpreadsheetXml(sheets: Array<{ name: string; rows: Array<Array<string | number | null | undefined>> }>): string {
  const worksheets = sheets
    .map((s) => {
      const header = s.rows[0] ? xlsRow(s.rows[0], 'Header') : '';
      const body = s.rows.slice(1).map((r) => xlsRow(r)).join('\n');
      return `<Worksheet ss:Name="${xmlEscape(s.name.slice(0, 31))}"><Table>${header}\n${body}</Table></Worksheet>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Header">
      <Font ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#18181B" ss:Pattern="Solid"/>
    </Style>
  </Styles>
  ${worksheets}
</Workbook>`;
}

function wrapPrintHtml(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${htmlEscape(title)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", "Nirmala UI", "Noto Sans Devanagari", system-ui, sans-serif; color: #111827; margin: 0; padding: 28px; line-height: 1.5; background: #fff; }
  h1 { font-size: 22px; margin: 0 0 6px; }
  h2 { font-size: 14px; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #e5e7eb; text-transform: uppercase; letter-spacing: 0.04em; color: #374151; }
  .meta { font-size: 12px; color: #4b5563; margin-bottom: 16px; }
  .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin: 14px 0; }
  .stat { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 12px; background: #f9fafb; }
  .stat .label { font-size: 10px; text-transform: uppercase; color: #6b7280; }
  .stat .val { font-size: 18px; font-weight: 700; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-top: 8px; }
  th, td { border: 1px solid #e5e7eb; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f3f4f6; font-weight: 600; }
  .pill { display: inline-block; padding: 2px 7px; border-radius: 999px; background: #f3f4f6; font-size: 10.5px; margin: 0 4px 4px 0; }
  .box { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; background: #f9fafb; white-space: pre-wrap; font-size: 12px; }
  .print-bar { display: flex; justify-content: flex-end; margin-bottom: 16px; }
  .print-btn { background: #111827; color: #fff; border: 0; border-radius: 6px; padding: 8px 14px; font-size: 12px; cursor: pointer; }
  @media print { .print-bar { display: none; } body { padding: 12px; } }
</style>
</head>
<body>
  <div class="print-bar"><button class="print-btn" onclick="window.print()">Print / Save as PDF</button></div>
  ${bodyHtml}
</body>
</html>`;
}

export function buildChannelExport(
  channel: ChannelMeta,
  items: DiscoveredItem[],
  format: ExportFormat,
): ExportArtifact {
  const base = `${safeFilePart(channel.slug)}-channel-export`;
  const today = new Date().toISOString().slice(0, 10);
  const videos = items.filter((i) => i.kind === 'video');
  const shorts = items.filter((i) => i.kind === 'short');
  const posts = items.filter((i) => i.kind === 'post');

  if (format === 'backup-json') {
    return {
      fileName: `${base}.json`,
      mime: 'application/json;charset=utf-8',
      content: JSON.stringify({ exportedAt: new Date().toISOString(), channel, items }, null, 2),
    };
  }

  if (format === 'sheets-csv') {
    const header = [
      'Title',
      'Type',
      'Stage',
      'Scheduled Date',
      'Tags',
      'Hashtags',
      'Audience',
      'Language',
      'Published Link',
      'Open Notes',
      'Checks Missing',
      'Folder',
    ];
    const rows = items.map((it) => [
      it.meta.title || it.slug,
      it.kind,
      STATUS_LABELS[it.meta.status],
      it.meta.scheduledFor ?? '',
      it.meta.tags.join(', '),
      it.meta.hashtags.join(' '),
      it.meta.madeForKids === null ? 'Not set' : it.meta.madeForKids ? 'Made for Kids' : 'General Audience',
      it.meta.language,
      it.meta.publishedUrl ?? '',
      it.unresolvedNotes,
      it.warnings.join(' | '),
      it.slug,
    ]);
    return {
      fileName: `${base}.csv`,
      mime: 'text/csv;charset=utf-8',
      content: UTF8_BOM + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n'),
    };
  }

  if (format === 'excel-xls') {
    const itemHeader = ['Title', 'Stage', 'Scheduled', 'Tags', 'Hashtags', 'Published Link', 'Missing Checks', 'Description'];
    const mapItems = (list: DiscoveredItem[]) => [
      itemHeader,
      ...list.map((it) => [
        it.meta.title || it.slug,
        STATUS_LABELS[it.meta.status],
        it.meta.scheduledFor ?? '',
        it.meta.tags.join(', '),
        it.meta.hashtags.join(' '),
        it.meta.publishedUrl ?? '',
        it.warnings.join(' · '),
        it.meta.description,
      ]),
    ];
    const summaryRows: Array<Array<string | number>> = [
      ['Channel Field', 'Value'],
      ['Channel Name', channel.name],
      ['Handle', channel.handle ?? ''],
      ['Language', channel.language],
      ['Default Made for Kids', channel.madeForKidsDefault ? 'Yes' : 'No'],
      ['Default Tags', channel.defaultTags.join(', ')],
      ['Default Description Footer', channel.defaultDescriptionFooter],
      ['Total Videos', videos.length],
      ['Total Shorts', shorts.length],
      ['Total Posts', posts.length],
      ['Exported On', today],
    ];
    return {
      fileName: `${base}.xls`,
      mime: 'application/vnd.ms-excel;charset=utf-8',
      content: buildSpreadsheetXml([
        { name: 'Summary', rows: summaryRows },
        { name: 'Videos', rows: mapItems(videos) },
        { name: 'Shorts', rows: mapItems(shorts) },
        { name: 'Posts', rows: mapItems(posts) },
      ]),
    };
  }

  if (format === 'notion-md') {
    const lines: string[] = [
      `# ${channel.name}`,
      '',
      `> **Handle:** ${channel.handle ?? `@${channel.slug}`} · **Language:** ${channel.language} · **Exported:** ${today}`,
      '',
      '## Channel Summary',
      `- **Videos:** ${videos.length}`,
      `- **Shorts:** ${shorts.length}`,
      `- **Posts:** ${posts.length}`,
      `- **Default Audience:** ${channel.madeForKidsDefault ? 'Made for Kids' : 'General Audience'}`,
      `- **Default Tags:** ${channel.defaultTags.length ? channel.defaultTags.join(', ') : 'None'}`,
      '',
    ];
    if (channel.defaultDescriptionFooter.trim()) {
      lines.push('## Default Description Footer', '', '```text', channel.defaultDescriptionFooter.trim(), '```', '');
    }
    lines.push('## Content Pipeline', '', '| Title | Format | Stage | Scheduled | Missing Checks | Link |', '| :--- | :--- | :--- | :--- | :--- | :--- |');
    for (const it of items) {
      const link = it.meta.publishedUrl ? `[Watch](${it.meta.publishedUrl})` : '—';
      const title = (it.meta.title || it.slug).replace(/\|/g, '\\|');
      const warn = it.warnings.length ? it.warnings.join(', ').replace(/\|/g, '\\|') : 'Ready';
      lines.push(`| ${title} | ${it.kind} | ${STATUS_LABELS[it.meta.status]} | ${it.meta.scheduledFor ?? '—'} | ${warn} | ${link} |`);
    }
    return {
      fileName: `${base}.md`,
      mime: 'text/markdown;charset=utf-8',
      content: lines.join('\n') + '\n',
    };
  }

  if (format === 'text') {
    const lines = [
      `${channel.name} (${channel.handle ?? `@${channel.slug}`})`,
      `Exported: ${today} | Videos: ${videos.length} | Shorts: ${shorts.length} | Posts: ${posts.length}`,
      `Default Tags: ${channel.defaultTags.join(', ') || 'None'}`,
      '='.repeat(64),
      '',
      ...items.map(
        (it, i) =>
          `${i + 1}. [${it.kind.toUpperCase()} · ${STATUS_LABELS[it.meta.status]}] ${it.meta.title || it.slug}\n   Scheduled: ${it.meta.scheduledFor ?? 'Not set'} | Tags: ${it.meta.tags.join(', ') || 'None'}\n   Checks: ${it.warnings.length ? it.warnings.join(' · ') : 'All clear'}\n`,
      ),
    ];
    return {
      fileName: `${base}.txt`,
      mime: 'text/plain;charset=utf-8',
      content: lines.join('\n'),
    };
  }

  // Printable Report / PDF
  const body = `
    <h1>${htmlEscape(channel.name)}</h1>
    <div class="meta">${htmlEscape(channel.handle ?? `@${channel.slug}`)} · Language: ${htmlEscape(channel.language)} · Exported ${today}</div>
    <div class="grid">
      <div class="stat"><div class="label">Total Items</div><div class="val">${items.length}</div></div>
      <div class="stat"><div class="label">Videos</div><div class="val">${videos.length}</div></div>
      <div class="stat"><div class="label">Shorts</div><div class="val">${shorts.length}</div></div>
      <div class="stat"><div class="label">Posts</div><div class="val">${posts.length}</div></div>
    </div>
    <h2>Default Tags</h2>
    <div>${channel.defaultTags.length ? channel.defaultTags.map((t) => `<span class="pill">${htmlEscape(t)}</span>`).join('') : '<span class="meta">None set</span>'}</div>
    ${channel.defaultDescriptionFooter.trim() ? `<h2>Default Description Footer</h2><div class="box">${htmlEscape(channel.defaultDescriptionFooter)}</div>` : ''}
    <h2>All Content (${items.length})</h2>
    <table>
      <thead><tr><th>Title</th><th>Type</th><th>Stage</th><th>Scheduled</th><th>Checks</th></tr></thead>
      <tbody>
        ${items
          .map(
            (it) =>
              `<tr><td><strong>${htmlEscape(it.meta.title || it.slug)}</strong></td><td>${htmlEscape(it.kind)}</td><td>${htmlEscape(STATUS_LABELS[it.meta.status])}</td><td>${htmlEscape(it.meta.scheduledFor ?? '—')}</td><td>${htmlEscape(it.warnings.length ? it.warnings.join(' · ') : 'Ready')}</td></tr>`,
          )
          .join('')}
      </tbody>
    </table>
  `;
  return {
    fileName: `${base}.html`,
    mime: 'text/html;charset=utf-8',
    content: wrapPrintHtml(`${channel.name} — Channel Report`, body),
    isPrintView: true,
  };
}

export function buildItemExport(
  item: DiscoveredItem,
  channel: ChannelMeta | undefined,
  format: ExportFormat,
  extras?: ItemExportExtras,
): ExportArtifact {
  const base = `${safeFilePart(item.slug)}-pack`;
  const fullDesc = buildFullDescription(item.meta.description, channel);
  const checks = computeReadiness(item);
  const notes = extras?.notes ?? [];
  const scriptText = extras?.scriptText?.trim() ?? '';

  if (format === 'backup-json') {
    return {
      fileName: `${base}.json`,
      mime: 'application/json;charset=utf-8',
      content: JSON.stringify({ exportedAt: new Date().toISOString(), item, checks, scriptText, notes }, null, 2),
    };
  }

  if (format === 'sheets-csv') {
    const header = ['Field', 'Value'];
    const rows = [
      ['Title', item.meta.title || item.slug],
      ['Type', item.kind],
      ['Stage', STATUS_LABELS[item.meta.status]],
      ['Channel', channel?.name ?? item.channelSlug],
      ['Scheduled Date', item.meta.scheduledFor ?? ''],
      ['Audience', item.meta.madeForKids === null ? 'Not set' : item.meta.madeForKids ? 'Made for Kids' : 'General Audience'],
      ['Category', item.meta.category],
      ['Language', item.meta.language],
      ['Description', fullDesc],
      ['Tags', item.meta.tags.join(', ')],
      ['Hashtags', item.meta.hashtags.join(' ')],
      ['Pinned Comment', item.meta.pinnedComment],
      ['Published Link', item.meta.publishedUrl ?? ''],
      ['Script', scriptText],
    ];
    return {
      fileName: `${base}.csv`,
      mime: 'text/csv;charset=utf-8',
      content: UTF8_BOM + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n'),
    };
  }

  if (format === 'excel-xls') {
    return {
      fileName: `${base}.xls`,
      mime: 'application/vnd.ms-excel;charset=utf-8',
      content: buildSpreadsheetXml([
        {
          name: 'Upload Details',
          rows: [
            ['Field', 'Value'],
            ['Title', item.meta.title || item.slug],
            ['Type', item.kind],
            ['Stage', STATUS_LABELS[item.meta.status]],
            ['Scheduled', item.meta.scheduledFor ?? ''],
            ['Description', fullDesc],
            ['Tags', item.meta.tags.join(', ')],
            ['Hashtags', item.meta.hashtags.join(' ')],
            ['Pinned Comment', item.meta.pinnedComment],
            ['Published Link', item.meta.publishedUrl ?? ''],
          ],
        },
        {
          name: 'Checklist',
          rows: [['Check', 'Passed', 'Required', 'Detail'], ...checks.map((c) => [c.label, c.passed ? 'Yes' : 'No', c.required ? 'Yes' : 'No', c.detail])],
        },
      ]),
    };
  }

  if (format === 'notion-md') {
    const lines = [
      `# ${item.meta.title || item.slug}`,
      '',
      `> **Channel:** ${channel?.name ?? item.channelSlug} · **Type:** ${item.kind} · **Stage:** ${STATUS_LABELS[item.meta.status]} · **Scheduled:** ${item.meta.scheduledFor ?? 'Not set'}`,
      '',
      '## Upload Checklist',
      ...checks.map((c) => `- [${c.passed ? 'x' : ' '}] **${c.label}** — ${c.detail}`),
      '',
      '## Description',
      '',
      '```text',
      fullDesc,
      '```',
      '',
      `## Tags\n${item.meta.tags.join(', ') || 'None'}`,
      '',
      `## Hashtags\n${item.meta.hashtags.join(' ') || 'None'}`,
      '',
    ];
    if (item.meta.pinnedComment.trim()) lines.push('## Pinned Comment', item.meta.pinnedComment, '');
    if (scriptText) lines.push('## Script', '', scriptText, '');
    if (notes.length > 0) {
      lines.push('## Review Notes', ...notes.map((n) => `- [${n.resolved ? 'x' : ' '}] \`${n.timestamp}\` ${n.text}`), '');
    }
    return {
      fileName: `${base}.md`,
      mime: 'text/markdown;charset=utf-8',
      content: lines.join('\n') + '\n',
    };
  }

  if (format === 'text') {
    return {
      fileName: `${base}.txt`,
      mime: 'text/plain;charset=utf-8',
      content: buildUploadPackText(item, channel) + (scriptText ? `\n\n--- SCRIPT ---\n${scriptText}\n` : ''),
    };
  }

  // Printable Report / PDF
  const body = `
    <h1>${htmlEscape(item.meta.title || item.slug)}</h1>
    <div class="meta">${htmlEscape(channel?.name ?? item.channelSlug)} · ${htmlEscape(item.kind.toUpperCase())} · Stage: ${htmlEscape(STATUS_LABELS[item.meta.status])} · Scheduled: ${htmlEscape(item.meta.scheduledFor ?? 'Not set')}</div>
    <h2>Description</h2>
    <div class="box">${htmlEscape(fullDesc || 'No description yet.')}</div>
    <h2>Tags &amp; Hashtags</h2>
    <div>${item.meta.tags.map((t) => `<span class="pill">${htmlEscape(t)}</span>`).join('')}${item.meta.hashtags.map((h) => `<span class="pill">${htmlEscape(h)}</span>`).join('')}</div>
    ${item.meta.pinnedComment.trim() ? `<h2>Pinned Comment</h2><div class="box">${htmlEscape(item.meta.pinnedComment)}</div>` : ''}
    <h2>Checklist</h2>
    <table>
      <thead><tr><th>Check</th><th>Status</th><th>Detail</th></tr></thead>
      <tbody>${checks.map((c) => `<tr><td>${htmlEscape(c.label)}</td><td>${c.passed ? 'Ready' : 'Missing'}</td><td>${htmlEscape(c.detail)}</td></tr>`).join('')}</tbody>
    </table>
    ${scriptText ? `<h2>Script</h2><div class="box">${htmlEscape(scriptText)}</div>` : ''}
  `;
  return {
    fileName: `${base}.html`,
    mime: 'text/html;charset=utf-8',
    content: wrapPrintHtml(item.meta.title || item.slug, body),
    isPrintView: true,
  };
}

/** Saves via native dialog inside desktop app (or browser download/print in preview). */
export async function deliverExportArtifact(artifact: ExportArtifact): Promise<'printed' | 'downloaded' | 'cancelled'> {
  if (isTauriRuntime()) {
    if (artifact.isPrintView) {
      await invoke('open_print_report', { fileName: artifact.fileName, html: artifact.content });
      return 'printed';
    }
    const ext = artifact.fileName.split('.').pop() ?? 'txt';
    const targetPath = await saveDialog({
      title: 'Save Export File',
      defaultPath: artifact.fileName,
      filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
    });
    if (!targetPath) return 'cancelled';
    await invoke('save_export_file', { targetPath, content: artifact.content });
    return 'downloaded';
  }

  if (artifact.isPrintView) {
    const blob = new Blob([artifact.content], { type: artifact.mime });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) {
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return 'printed';
    }
    URL.revokeObjectURL(url);
  }
  const blob = new Blob([artifact.content], { type: artifact.mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = artifact.fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
