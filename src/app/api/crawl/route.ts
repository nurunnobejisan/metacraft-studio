import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchPage } from '@/lib/crawler/fetch-page';
import { createUnavailableCrawlData, extractDomData } from '@/lib/crawler/extract-dom';
import { classifySection } from '@/lib/crawler/classify-section';
import { SheetInputRow, WorkspaceRow } from '@/lib/types';

const CrawlRequestSchema = z.object({
  rows: z.array(
    z.object({
      id: z.string(),
      pageName: z.string(),
      url: z.string(),
    })
  ),
});

const CONCURRENCY = 2;

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = CrawlRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_PAYLOAD', message: parsed.error.message },
        { status: 400 }
      );
    }

    const rows: SheetInputRow[] = parsed.data.rows;
    const results: WorkspaceRow[] = new Array(rows.length);

    let cursor = 0;
    async function worker() {
      while (cursor < rows.length) {
        const idx = cursor++;
        const input = rows[idx];

        const fetched = await fetchPage(input.url);
        const crawl = fetched.ok
          ? extractDomData(fetched.html, fetched.finalUrl, fetched.httpStatus)
          : createUnavailableCrawlData(
              fetched.finalUrl,
              fetched.httpStatus,
              fetched.error || 'Failed to fetch URL'
            );

        const strategy = classifySection(crawl, input.pageName, input.url);
        results[idx] = {
          input,
          crawl,
          strategy,
        };
      }
    }

    const workers = Array.from({ length: Math.min(CONCURRENCY, rows.length) }, () => worker());
    await Promise.all(workers);

    return NextResponse.json({ rows: results });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown crawl error';
    return NextResponse.json({ error: 'CRAWL_ERROR', message }, { status: 500 });
  }
}
