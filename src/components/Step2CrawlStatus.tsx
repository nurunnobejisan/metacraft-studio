'use client';

import React from 'react';
import { Globe, CheckCircle2, AlertTriangle, XCircle, Loader2, Play, ExternalLink } from 'lucide-react';
import { WorkspaceRow } from '@/lib/types';

interface Step2CrawlStatusProps {
  rows: WorkspaceRow[];
  crawling: boolean;
  onStartCrawl: () => void;
}

export function Step2CrawlStatus({ rows, crawling, onStartCrawl }: Step2CrawlStatusProps) {
  const measuredCount = rows.filter((r) => r.crawl?.status === 'measured').length;
  const unavailableCount = rows.filter((r) => r.crawl?.status === 'unavailable').length;
  const pendingCount = rows.length - measuredCount - unavailableCount;

  return (
    <div className="rounded-2xl border border-[#e0e5ee] bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-[#0ea5e9]" />
          <h2 className="text-lg font-semibold text-[#0e1422]">Step 2: Live URL Crawl &amp; Provenance</h2>
        </div>
        <div className="flex items-center gap-3">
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
            {crawling ? 'Crawling (5x)...' : 'Crawl Live URLs'}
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
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-red-700" title={row.crawl?.error}>
                        <XCircle className="h-3 w-3" /> unavailable
                      </span>
                    )}
                    {!status && <span className="text-[#768399]">pending</span>}
                  </td>
                  <td className="max-w-[260px] truncate px-3 py-2 text-[#4e5c73]">
                    {row.crawl?.oldTitle || '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
