'use client';

import React, { useState } from 'react';
import { Copy, Download, Eye, Check, Table2 } from 'lucide-react';
import { WorkspaceRow } from '@/lib/types';
import { buildTsvString, ExportMode } from '@/lib/export/tsv-builder';
import { SerpPreviewModal } from './SerpPreviewModal';

interface Step5ResultsGridProps {
  rows: WorkspaceRow[];
  onEditGenerated: (
    id: string,
    field: 'keywordFocus' | 'newTitle' | 'newMetaDescription',
    value: string
  ) => void;
  onEditOld: (
    id: string,
    field: 'oldTitle' | 'oldMetaDescription',
    value: string
  ) => void;
}

export function Step5ResultsGrid({ rows, onEditGenerated, onEditOld }: Step5ResultsGridProps) {
  const [exportMode, setExportMode] = useState<ExportMode>('full');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [previewRow, setPreviewRow] = useState<WorkspaceRow | null>(null);

  async function handleCopyTsv() {
    const tsv = buildTsvString(rows, exportMode);
    await navigator.clipboard.writeText(tsv);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleDownloadXlsx() {
    setDownloading(true);
    try {
      const res = await fetch('/api/export/xlsx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows, mode: exportMode }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `metacraft-export-${exportMode}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="studio-card animate-fade-slide-up rounded-2xl border border-[#e0e5ee] bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Table2 className="h-5 w-5 text-[#8ec612]" />
          <h2 className="text-lg font-semibold text-[#0e1422]">
            Step 5: 9-Column Results &amp; Export
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[#e0e5ee] bg-[#f7f9fc] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setExportMode('9-col')}
              className={`rounded-md px-2.5 py-1 font-medium ${
                exportMode === '9-col' ? 'bg-white text-[#0e1422] shadow-sm' : 'text-[#4e5c73]'
              }`}
            >
              Exact 9 Columns
            </button>
            <button
              type="button"
              onClick={() => setExportMode('full')}
              className={`rounded-md px-2.5 py-1 font-medium ${
                exportMode === 'full' ? 'bg-white text-[#0e1422] shadow-sm' : 'text-[#4e5c73]'
              }`}
            >
              Full Audit Sheet
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyTsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#c4ccda] bg-white px-3 py-1.5 text-xs font-semibold text-[#0e1422] hover:bg-[#f7f9fc]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied TSV!' : 'Copy TSV'}
          </button>

          <button
            type="button"
            onClick={handleDownloadXlsx}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0ea5e9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0284c7] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading ? 'Exporting...' : 'Download .xlsx'}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#e0e5ee]">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#f7f9fc] text-[#4e5c73]">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Pages</th>
              <th className="px-3 py-2.5 font-semibold">Url</th>
              <th className="px-3 py-2.5 font-semibold">Keyword Focus</th>
              <th className="px-3 py-2.5 font-semibold">Old Title</th>
              <th className="px-2 py-2.5 text-center font-semibold">Length</th>
              <th className="px-3 py-2.5 font-semibold">New Title</th>
              <th className="px-2 py-2.5 text-center font-semibold">Length</th>
              <th className="px-3 py-2.5 font-semibold">Old Meta Description</th>
              <th className="px-2 py-2.5 text-center font-semibold">Length</th>
              <th className="px-3 py-2.5 font-semibold">New Meta Description</th>
              <th className="px-2 py-2.5 text-center font-semibold">Length</th>
              <th className="px-2 py-2.5 text-center font-semibold">SERP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e0e5ee]">
            {rows.map((row) => {
              const oldTitle = row.crawl?.oldTitle || '';
              const oldMeta = row.crawl?.oldMetaDescription || '';
              const kw = row.generated?.keywordFocus || '';
              const newTitle = row.generated?.newTitle || '';
              const newMeta = row.generated?.newMetaDescription || '';

              return (
                <tr key={row.input.id} className="align-top hover:bg-[#f7f9fc]">
                  <td className="min-w-[120px] px-2 py-2 font-medium text-[#0e1422]">
                    {row.input.pageName}
                  </td>
                  <td className="max-w-[180px] px-2 py-2">
                    <a
                      href={row.input.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block truncate text-[#0ea5e9] hover:underline"
                      title={row.input.url}
                    >
                      {row.input.url}
                    </a>
                  </td>
                  <td className="min-w-[150px] px-2 py-2">
                    <input
                      type="text"
                      value={kw}
                      onChange={(e) => onEditGenerated(row.input.id, 'keywordFocus', e.target.value)}
                      className="w-full rounded-lg border border-[#c4ccda] bg-white px-2 py-1 text-xs text-[#0e1422]"
                    />
                  </td>
                  <td className="min-w-[180px] px-2 py-2">
                    <textarea
                      rows={2}
                      value={oldTitle}
                      placeholder="— (paste if 403)"
                      onChange={(e) => onEditOld(row.input.id, 'oldTitle', e.target.value)}
                      className="w-full rounded-lg border border-[#c4ccda] bg-white px-2 py-1 text-xs text-[#4e5c73] placeholder-[#768399]"
                    />
                  </td>
                  <td className="px-2 py-2 text-center text-[#4e5c73]">{oldTitle.length}</td>
                  <td className="min-w-[220px] px-2 py-2">
                    <textarea
                      rows={2}
                      value={newTitle}
                      onChange={(e) => onEditGenerated(row.input.id, 'newTitle', e.target.value)}
                      className="w-full rounded-lg border border-[#c4ccda] bg-white px-2 py-1 text-xs text-[#0e1422]"
                    />
                  </td>
                  <td className="px-2 py-2 text-center">
                    <LengthBadge len={newTitle.length} min={56} max={60} />
                  </td>
                  <td className="min-w-[220px] px-2 py-2">
                    <textarea
                      rows={3}
                      value={oldMeta}
                      placeholder="— (paste if 403)"
                      onChange={(e) => onEditOld(row.input.id, 'oldMetaDescription', e.target.value)}
                      className="w-full rounded-lg border border-[#c4ccda] bg-white px-2 py-1 text-xs text-[#4e5c73] placeholder-[#768399]"
                    />
                  </td>
                  <td className="px-2 py-2 text-center text-[#4e5c73]">{oldMeta.length}</td>
                  <td className="min-w-[260px] px-2 py-2">
                    <textarea
                      rows={3}
                      value={newMeta}
                      onChange={(e) =>
                        onEditGenerated(row.input.id, 'newMetaDescription', e.target.value)
                      }
                      className="w-full rounded-lg border border-[#c4ccda] bg-white px-2 py-1 text-xs text-[#0e1422]"
                    />
                  </td>
                  <td className="px-2 py-2 text-center">
                    <LengthBadge len={newMeta.length} min={157} max={160} />
                  </td>
                  <td className="px-2 py-2 text-center">
                    <button
                      type="button"
                      disabled={!row.generated}
                      onClick={() => setPreviewRow(row)}
                      className="rounded-lg p-1.5 text-[#0ea5e9] hover:bg-[#e0e5ee]/50 disabled:opacity-30"
                      title="SERP Preview"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <SerpPreviewModal row={previewRow} onClose={() => setPreviewRow(null)} />
    </div>
  );
}

function LengthBadge({ len, min, max }: { len: number; min: number; max: number }) {
  let cls = 'bg-red-950 text-red-300 border-red-500/30';
  if (len >= min && len <= max) {
    cls = 'bg-emerald-950 text-emerald-300 border-emerald-500/30';
  } else if (len > 0 && ((len >= min - 10 && len < min) || (len > max && len <= max + 10))) {
    cls = 'bg-amber-950 text-amber-300 border-amber-500/30';
  }
  return (
    <span className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[11px] ${cls}`}>
      {len}
    </span>
  );
}
