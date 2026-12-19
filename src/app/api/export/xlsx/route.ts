import { NextRequest, NextResponse } from 'next/server';
import { buildXlsxWorkbook } from '@/lib/export/xlsx-builder';
import { ExportMode } from '@/lib/export/tsv-builder';
import { WorkspaceRow } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { rows: WorkspaceRow[]; mode?: ExportMode };
    if (!Array.isArray(body.rows)) {
      return NextResponse.json({ error: 'INVALID_PAYLOAD' }, { status: 400 });
    }

    const mode: ExportMode = body.mode === 'full' ? 'full' : '9-col';
    const buffer = await buildXlsxWorkbook(body.rows, mode);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="metacraft-export-${mode}.xlsx"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Export failed';
    return NextResponse.json({ error: 'EXPORT_ERROR', message }, { status: 500 });
  }
}
