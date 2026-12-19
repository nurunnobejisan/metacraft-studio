import { WorkspaceRow } from '../types';

export type ExportMode = '9-col' | 'full';

export const NINE_COL_HEADERS = [
  'Keyword Focus',
  'Old Title',
  'Length',
  'New Title',
  'Length',
  'Old Meta Description',
  'Length',
  'New Meta Description',
  'Length',
] as const;

export const FULL_AUDIT_HEADERS = [
  'Pages',
  'Url',
  ...NINE_COL_HEADERS,
] as const;

function sanitizeTsvCell(val: string | number | undefined | null): string {
  if (val === undefined || val === null) return '';
  return String(val).replace(/[\t\r\n]+/g, ' ').trim();
}

export function buildTsvString(rows: WorkspaceRow[], mode: ExportMode = '9-col'): string {
  const headers = mode === '9-col' ? NINE_COL_HEADERS : FULL_AUDIT_HEADERS;
  const lines: string[] = [headers.join('\t')];

  for (const row of rows) {
    const oldTitle = row.crawl?.oldTitle || '';
    const oldMeta = row.crawl?.oldMetaDescription || '';
    const kw = row.generated?.keywordFocus || '';
    const newTitle = row.generated?.newTitle || '';
    const newMeta = row.generated?.newMetaDescription || '';

    const nineCols = [
      sanitizeTsvCell(kw),
      sanitizeTsvCell(oldTitle),
      String(oldTitle.length),
      sanitizeTsvCell(newTitle),
      String(newTitle.length),
      sanitizeTsvCell(oldMeta),
      String(oldMeta.length),
      sanitizeTsvCell(newMeta),
      String(newMeta.length),
    ];

    if (mode === '9-col') {
      lines.push(nineCols.join('\t'));
    } else {
      const prefix = [
        sanitizeTsvCell(row.input.pageName),
        sanitizeTsvCell(row.input.url),
      ];
      lines.push([...prefix, ...nineCols].join('\t'));
    }
  }

  return lines.join('\n');
}
