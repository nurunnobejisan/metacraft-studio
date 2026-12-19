import { NextRequest, NextResponse } from 'next/server';
import {
  parseCsvOrTsvText,
  parseGoogleSheetUrl,
  parseXlsxBuffer,
} from '@/lib/sheet-parser';

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json({ error: 'NO_FILE', message: 'No file uploaded.' }, { status: 400 });
      }

      const fileName = file.name.toLowerCase();
      const buffer = await file.arrayBuffer();

      if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
        const rows = await parseXlsxBuffer(buffer);
        return NextResponse.json({ rows });
      }

      const text = new TextDecoder('utf-8').decode(buffer);
      const rows = parseCsvOrTsvText(text);
      return NextResponse.json({ rows });
    }

    const body = (await req.json()) as { googleSheetUrl?: string; rawText?: string };

    if (body.googleSheetUrl) {
      const parsed = parseGoogleSheetUrl(body.googleSheetUrl);
      if (!parsed) {
        return NextResponse.json(
          { error: 'INVALID_URL', message: 'Invalid Google Sheets URL.' },
          { status: 400 }
        );
      }

      const res = await fetch(parsed.csvExportUrl, {
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; MetaCraftStudio/1.0)',
        },
      });

      if (res.status === 401 || res.status === 403 || res.url.includes('accounts.google.com')) {
        return NextResponse.json(
          {
            error: 'PRIVATE_SHEET',
            message:
              "Sheet is private. Set sharing to 'Anyone with the link (Viewer)' or upload the .xlsx/.csv file directly.",
          },
          { status: 403 }
        );
      }

      if (!res.ok) {
        return NextResponse.json(
          { error: 'FETCH_FAILED', message: `Failed to fetch Google Sheet (HTTP ${res.status}).` },
          { status: 502 }
        );
      }

      const text = await res.text();
      if (text.trim().toLowerCase().startsWith('<!doctype html') || text.includes('<html')) {
        return NextResponse.json(
          {
            error: 'PRIVATE_SHEET',
            message:
              "Sheet is private. Set sharing to 'Anyone with the link (Viewer)' or upload the .xlsx/.csv file directly.",
          },
          { status: 403 }
        );
      }

      const rows = parseCsvOrTsvText(text);
      return NextResponse.json({ rows });
    }

    if (body.rawText) {
      const rows = parseCsvOrTsvText(body.rawText);
      return NextResponse.json({ rows });
    }

    return NextResponse.json(
      { error: 'BAD_REQUEST', message: 'Provide googleSheetUrl, rawText, or a file upload.' },
      { status: 400 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: 'INTERNAL_ERROR', message }, { status: 500 });
  }
}
