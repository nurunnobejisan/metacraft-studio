'use client';

import React, { useState } from 'react';
import { Layers, Sparkles, Trash2 } from 'lucide-react';
import sectionsConfig from '../../config/sections.json';
import { SectionDefinition, WorkspaceRow } from '@/lib/types';

const SECTIONS = sectionsConfig as SectionDefinition[];

interface Step3SectionEditorProps {
  rows: WorkspaceRow[];
  onUpdateStrategy: (
    id: string,
    patch: Partial<{ section: string; recommendation: string; pinnedKeyword: string }>
  ) => void;
  onBulkApplySection: (sectionName: string) => void;
  onRemoveRow: (id: string) => void;
}

export function Step3SectionEditor({
  rows,
  onUpdateStrategy,
  onBulkApplySection,
  onRemoveRow,
}: Step3SectionEditorProps) {
  const [bulkSection, setBulkSection] = useState(SECTIONS[0]?.name || 'Home');

  return (
    <div className="studio-card animate-fade-slide-up rounded-2xl border border-[#e0e5ee] bg-white p-6 shadow-sm" style={{ animationDelay: '0.08s' }}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-[#8ec612]" />
          <h2 className="text-lg font-semibold text-[#0e1422]">
            Step 3: Section &amp; Recommendation Strategy
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={bulkSection}
            onChange={(e) => setBulkSection(e.target.value)}
            className="rounded-lg border border-[#c4ccda] bg-white px-2.5 py-1.5 text-xs text-[#0e1422]"
          >
            {SECTIONS.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onBulkApplySection(bulkSection)}
            className="rounded-lg border border-[#8ec612]/40 bg-[#8ec612]/15 px-3 py-1.5 text-xs font-semibold text-[#3b5700] hover:bg-[#8ec612]/25"
          >
            Bulk Apply Section
          </button>
        </div>
      </div>

      <div className="max-h-72 overflow-y-auto rounded-xl border border-[#e0e5ee]">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-[#f7f9fc] text-[#4e5c73]">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Page</th>
              <th className="px-3 py-2.5 font-semibold">Section (Editable)</th>
              <th className="px-3 py-2.5 font-semibold">Recommendation (Editable)</th>
              <th className="px-3 py-2.5 font-semibold">Pinned Keyword (Optional)</th>
              <th className="px-2 py-2.5 text-center font-semibold">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e0e5ee]">
            {rows.map((row) => (
              <tr key={row.input.id} className="hover:bg-[#f7f9fc]">
                <td className="px-3 py-2 font-medium text-[#0e1422]">
                  <div className="flex items-center gap-1.5">
                    <span>{row.input.pageName}</span>
                    {row.strategy.userEdited && (
                      <span title="User edited" className="text-[#8ec612]">
                        <Sparkles className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2">
                  <select
                    value={row.strategy.section}
                    onChange={(e) => {
                      const nextSec = e.target.value;
                      const def = SECTIONS.find((s) => s.name === nextSec);
                      onUpdateStrategy(row.input.id, {
                        section: nextSec,
                        recommendation: def?.defaultRecommendation || row.strategy.recommendation,
                      });
                    }}
                    className="w-full rounded-lg border border-[#c4ccda] bg-white px-2 py-1 text-xs text-[#0e1422]"
                  >
                    {SECTIONS.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    value={row.strategy.recommendation}
                    onChange={(e) =>
                      onUpdateStrategy(row.input.id, { recommendation: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#c4ccda] bg-white px-2 py-1 text-xs text-[#0e1422]"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    value={row.strategy.pinnedKeyword || ''}
                    placeholder="Auto"
                    onChange={(e) =>
                      onUpdateStrategy(row.input.id, { pinnedKeyword: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#c4ccda] bg-white px-2 py-1 text-xs text-[#0e1422] placeholder-[#768399]"
                  />
                </td>
                <td className="px-2 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => onRemoveRow(row.input.id)}
                    className="rounded p-1 text-red-500 hover:bg-red-50 hover:text-red-700"
                    title="Remove page"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
