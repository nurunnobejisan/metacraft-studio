import Papa from 'papaparse';
import ExcelJS from 'exceljs';
import { SheetInputRow } from './types';

export interface ParsedGoogleSheetUrl {
  spreadsheetId: string;
  gid: string;
  csvExportUrl: string;
}

export function parseGoogleSheetUrl(url: string): ParsedGoogleSheetUrl | null {
  const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) return null;
  const spreadsheetId = idMatch[1];

  const gidMatch = url.match(/[?&#]gid=(\d+)/);
  const gid = gidMatch ? gidMatch[1] : '0';

  return {
    spreadsheetId,
    gid,
    csvExportUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`,
  };
}

const PAGE_HEADER_ALIASES = new Set(['pages', 'page', 'page name', 'name']);
const URL_HEADER_ALIASES = new Set(['url', 'urls', 'link', 'page url']);

export function mapRawRowsToSheetInput(rawRows: Record<string, string>[]): SheetInputRow[] {
  if (!rawRows.length) return [];

  const firstKeys = Object.keys(rawRows[0]);
  let pageKey: string | undefined;
  let urlKey: string | undefined;

  for (const key of firstKeys) {
    const normalized = key.trim().toLowerCase();
    if (!pageKey && PAGE_HEADER_ALIASES.has(normalized)) {
      pageKey = key;
    }
    if (!urlKey && URL_HEADER_ALIASES.has(normalized)) {
      urlKey = key;
    }
  }

  return rawRows
    .map((row, idx) => {
      const urlVal = (urlKey ? row[urlKey] : '')?.trim() || '';
      const pageVal = (pageKey ? row[pageKey] : '')?.trim() || '';
      if (!urlVal && !pageVal) return null;

      const extraColumns: Record<string, string> = {};
      for (const [k, v] of Object.entries(row)) {
        if (k !== pageKey && k !== urlKey && v !== undefined && v !== '') {
          extraColumns[k] = String(v);
        }
      }

      const item: SheetInputRow = {
        id: `row-${idx + 1}-${Date.now()}`,
        pageName: pageVal || derivePageNameFromUrl(urlVal),
        url: urlVal,
        ...(Object.keys(extraColumns).length > 0 ? { extraColumns } : {}),
      };
      return item;
    })
    .filter((r): r is SheetInputRow => r !== null);
}

function derivePageNameFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const segments = u.pathname
      .replace(/\/+$/, '')
      .split('/')
      .filter(Boolean);
    if (segments.length === 0) return 'Home';
    let last = segments[segments.length - 1].replace(/\.[^.]+$/, '');
    if (last.toLowerCase() === 'index' && segments.length >= 2) {
      last = segments[segments.length - 2];
    }
    if (!last || last.toLowerCase() === 'index') return 'Home';
    return last
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  } catch {
    return 'Page';
  }
}

export function parseCsvOrTsvText(text: string): SheetInputRow[] {
  const result = Papa.parse<Record<string, string>>(text.trim(), {
    header: true,
    skipEmptyLines: true,
  });

  if (result.data && result.data.length > 0) {
    const mapped = mapRawRowsToSheetInput(result.data);
    if (mapped.length > 0 && mapped.some((r) => r.url)) {
      return mapped;
    }
  }

  // Fallback: raw list of URLs (one per line)
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, idx) => {
    const parts = line.split(/\t|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((p) => p.trim().replace(/^"|"$/g, ''));
    if (parts.length >= 2 && /^https?:\/\//i.test(parts[1])) {
      return {
        id: `row-${idx + 1}-${Date.now()}`,
        pageName: parts[0] || derivePageNameFromUrl(parts[1]),
        url: parts[1],
      };
    }
    return {
      id: `row-${idx + 1}-${Date.now()}`,
      pageName: derivePageNameFromUrl(parts[0]),
      url: parts[0],
    };
  });
}

export async function parseXlsxBuffer(buffer: ArrayBuffer | Buffer): Promise<SheetInputRow[]> {
  const workbook = new ExcelJS.Workbook();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await workbook.xlsx.load(buffer as any);
  const worksheet = workbook.worksheets[0];
  if (!worksheet) return [];

  const headers: string[] = [];
  const rawRows: Record<string, string>[] = [];

  worksheet.eachRow((row, rowNumber) => {
    const values = row.values as (string | number | { text?: string; result?: string | number } | null | undefined)[];
    if (rowNumber === 1) {
      for (let i = 1; i < values.length; i++) {
        headers[i] = cellToString(values[i]);
      }
    } else {
      const obj: Record<string, string> = {};
      for (let i = 1; i < headers.length; i++) {
        if (headers[i]) {
          obj[headers[i]] = cellToString(values[i]);
        }
      }
      rawRows.push(obj);
    }
  });

  return mapRawRowsToSheetInput(rawRows);
}

function cellToString(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val).trim();
  }
  if (typeof val === 'object') {
    const v = val as { text?: string; result?: unknown; richText?: { text: string }[] };
    if (v.text) return String(v.text).trim();
    if (v.result !== undefined) return String(v.result).trim();
    if (Array.isArray(v.richText)) {
      return v.richText.map((r) => r.text).join('').trim();
    }
  }
  return '';
}
