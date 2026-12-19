'use client';

import React, { useState } from 'react';
import {
  Globe,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  Play,
  ExternalLink,
  Bookmark,
  ClipboardPaste,
  X,
} from 'lucide-react';
import { CrawledPageData, WorkspaceRow } from '@/lib/types';

interface Step2CrawlStatusProps {
  rows: WorkspaceRow[];
  crawling: boolean;
  onStartCrawl: () => void;
  onApplyManualCrawl: (id: string, data: Partial<CrawledPageData>) => void;
}

const BOOKMARKLET_CODE = `javascript:(function(){const d={url:location.href,title:document.title,metaDescription:(document.querySelector('meta[name="description"]')||{}).content||'',h1:(document.querySelector('h1')||{}).innerText||'',headings:Array.from(document.querySelectorAll('h2,h3')).slice(0,8).map(e=>e.innerText.trim()).filter(Boolean),bodyExcerpt:(document.body.innerText||'').replace(/\\s+/g,' ').slice(0,1200)};navigator.clipboard.writeText(JSON.stringify(d)).then(()=>alert('MetaCraft: Page data copied!')).catch(()=>prompt('Copy JSON:',JSON.stringify(d)));})();`;

export function Step2CrawlStatus({
  rows,
  crawling,
  onStartCrawl,
  onApplyManualCrawl,
}: Step2CrawlStatusProps) {
  const measuredCount = rows.filter((r) => r.crawl?.status === 'measured').length;
  const unavailableCount = rows.filter((r) => r.crawl?.status === 'unavailable').length;
  const pendingCount = rows.length - measuredCount - unavailableCount;

  const [pasteRowId, setPasteRowId] = useState<string | null>(null);
  const [pastePayload, setPastePayload] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);

  function handleSavePaste() {
    if (!pasteRowId || !pastePayload.trim()) return;
    setPasteError(null);
    try {
      const parsed = JSON.parse(pastePayload.trim()) as {
        title?: string;
        metaDescription?: string;
        h1?: string;
        headings?: string[];
        bodyExcerpt?: string;
        url?: string;
      };
      const oldTitle = (parsed.title || '').trim();
      const oldMeta = (parsed.metaDescription || '').trim();
      onApplyManualCrawl(pasteRowId, {
        status: 'measured',
        httpStatus: 200,
        finalUrl: parsed.url || '',
        oldTitle,
        oldTitleLength: oldTitle.length,
        oldMetaDescription: oldMeta,
        oldMetaLength: oldMeta.length,
        h1: (parsed.h1 || '').trim(),
        headings: Array.isArray(parsed.headings) ? parsed.headings : [],
        bodyExcerpt: (parsed.bodyExcerpt || '').trim(),
      });
      setPasteRowId(null);
      setPastePayload('');
    } catch {
      setPasteError('Invalid JSON payload. Use the Browser Grabber Bookmarklet to copy page data.');
    }
  }

  return (
    <div className="studio-card animate-fade-slide-up rounded-2xl border border-[#e0e5ee] bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-[#0ea5e9]" />
          <h2 className="text-lg font-semibold text-[#0e1422]">
            Step 2: Live URL Crawl &amp; Provenance
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={BOOKMARKLET_CODE}
            onClick={(e) => {
              e.preventDefault();
              navigator.clipboard?.writeText(BOOKMARKLET_CODE);
              alert(
                'Drag this button to your Bookmarks Bar (or bookmarklet code was copied to clipboard). Open any 403 page in your browser and click it to copy metadata JSON.'
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8ec612]/40 bg-[#8ec612]/15 px-3 py-1.5 text-xs font-semibold text-[#3b5700] hover:bg-[#8ec612]/25"
            title="Drag to bookmarks bar to grab metadata from any 403 page in your own browser"
          >
            <Bookmark className="h-3.5 w-3.5" />
            Browser Grabber
          </a>
          <span className="text-xs text-[#4e5c73]">
            Measured: <strong className="text-emerald-600">{measuredCount}</strong> | Unavailable:{' '}
            <strong className="text-red-600">{unavailableCount}</strong> | Pending:{' '}
            <strong className="text-[#0e1422]">{pendingCount}</strong>
          </span>
          <button
            type="button"
            onClick={onStartCrawl}
            disabled={crawling || rows.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0ea5e9] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0284c7] disabled:opacity-50"
          >
            {crawling ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {crawling ? 'Crawling (2x)...' : 'Crawl Live URLs'}
          </button>
        </div>
      </div>

      <div className="max-h-60 overflow-y-auto rounded-xl border border-[#e0e5ee]">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-[#f7f9fc] text-[#4e5c73]">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Page</th>
              <th className="px-3 py-2.5 font-semibold">URL</th>
              <th className="px-3 py-2.5 font-semibold">HTTP</th>
              <th className="px-3 py-2.5 font-semibold">Provenance</th>
              <th className="px-3 py-2.5 font-semibold">Old Title</th>
              <th className="px-2 py-2.5 text-center font-semibold">Bridge</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e0e5ee]">
            {rows.map((row) => {
              const status = row.crawl?.status;
              return (
                <tr key={row.input.id} className="hover:bg-[#f7f9fc]">
                  <td className="px-3 py-2 font-medium text-[#0e1422]">{row.input.pageName}</td>
                  <td className="max-w-[220px] px-3 py-2 text-[#4e5c73]">
                    <a
                      href={row.input.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 truncate text-[#0ea5e9] hover:underline"
                      title={`Open ${row.input.url}`}
                    >
                      <span className="truncate">{row.input.url}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </td>
                  <td className="px-3 py-2 text-[#0e1422]">{row.crawl?.httpStatus ?? '—'}</td>
                  <td className="px-3 py-2">
                    {status === 'measured' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> measured
                      </span>
                    )}
                    {status === 'estimated' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                        <AlertTriangle className="h-3 w-3" /> estimated
                      </span>
                    )}
                    {status === 'unavailable' && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-red-700"
                        title={row.crawl?.error}
                      >
                        <XCircle className="h-3 w-3" /> unavailable
                      </span>
                    )}
                    {!status && <span className="text-[#768399]">pending</span>}
                  </td>
                  <td className="max-w-[240px] truncate px-3 py-2 text-[#4e5c73]">
                    {row.crawl?.oldTitle || '—'}
                  </td>
                  <td className="px-2 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setPasteRowId(row.input.id);
                        setPastePayload('');
                        setPasteError(null);
                      }}
                      className="inline-flex items-center gap-1 rounded border border-[#c4ccda] bg-white px-2 py-0.5 text-[11px] font-medium text-[#0e1422] hover:bg-[#f7f9fc]"
                      title="Paste Browser Grabber JSON"
                    >
                      <ClipboardPaste className="h-3 w-3" /> Paste
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pasteRowId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#e0e5ee] bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0e1422]">
                Paste Browser Grabber Payload (JSON)
              </h3>
              <button
                type="button"
                onClick={() => setPasteRowId(null)}
                className="rounded p-1 text-[#4e5c73] hover:bg-[#f7f9fc]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-2 text-xs text-[#4e5c73]">
              Open the page in your browser, click the <strong>Browser Grabber</strong> bookmarklet,
              and paste the copied JSON below.
            </p>
            {pasteError && (
              <div className="mb-2 rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-700">
                {pasteError}
              </div>
            )}
            <textarea
              rows={5}
              value={pastePayload}
              onChange={(e) => setPastePayload(e.target.value)}
              placeholder='{"title":"...","metaDescription":"...","h1":"..."}'
              className="w-full rounded-lg border border-[#c4ccda] bg-white px-3 py-2 text-xs text-[#0e1422]"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasteRowId(null)}
                className="rounded-lg border border-[#c4ccda] px-3 py-1.5 text-xs font-medium text-[#4e5c73]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePaste}
                className="rounded-lg bg-[#8ec612] px-3 py-1.5 text-xs font-semibold text-[#121c00] hover:bg-[#7fb30f]"
              >
                Apply as Measured
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
