'use client';

import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import guardrailsConfig from '../../config/guardrails.json';
import sectionsConfig from '../../config/sections.json';
import {
  GuardrailsConfig,
  SectionDefinition,
  SheetInputRow,
  WorkspaceRow,
} from '@/lib/types';
import { estimateMetaPixels, estimateTitlePixels } from '@/lib/guardrails/pixel-width';
import { Step1Import } from '@/components/Step1Import';
import { Step2CrawlStatus } from '@/components/Step2CrawlStatus';
import { Step3SectionEditor } from '@/components/Step3SectionEditor';
import { Step4GuardrailsBar } from '@/components/Step4GuardrailsBar';
import { Step5ResultsGrid } from '@/components/Step5ResultsGrid';

const SECTIONS = sectionsConfig as SectionDefinition[];

export default function HomePage() {
  const [rows, setRows] = useState<WorkspaceRow[]>([]);
  const [crawling, setCrawling] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [guardrails, setGuardrails] = useState<GuardrailsConfig>(
    guardrailsConfig as GuardrailsConfig
  );
  const [brandSuffix, setBrandSuffix] = useState('');
  const [defaultFocusKeyword, setDefaultFocusKeyword] = useState('');
  const [useOllama, setUseOllama] = useState(true);

  function handleImported(inputRows: SheetInputRow[]) {
    const initial: WorkspaceRow[] = inputRows.map((input) => ({
      input,
      strategy: {
        section: 'Other',
        recommendation: SECTIONS.find((s) => s.name === 'Other')?.defaultRecommendation || '',
        userEdited: false,
      },
    }));
    setRows(initial);
  }

  async function handleStartCrawl() {
    if (rows.length === 0) return;
    setCrawling(true);
    try {
      const res = await fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: rows.map((r) => r.input) }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.rows)) {
        setRows(data.rows);
      }
    } finally {
      setCrawling(false);
    }
  }

  function handleUpdateStrategy(
    id: string,
    patch: Partial<{ section: string; recommendation: string; pinnedKeyword: string }>
  ) {
    setRows((prev) =>
      prev.map((r) =>
        r.input.id === id
          ? {
              ...r,
              strategy: {
                ...r.strategy,
                ...patch,
                userEdited: true,
              },
            }
          : r
      )
    );
  }

  function handleBulkApplyKeywords(keywords: string[]) {
    setRows((prev) =>
      prev.map((r, idx) =>
        idx < keywords.length
          ? {
              ...r,
              strategy: {
                ...r.strategy,
                pinnedKeyword: keywords[idx],
                userEdited: true,
              },
            }
          : r
      )
    );
  }

  function handleBulkApplySection(sectionName: string) {
    const def = SECTIONS.find((s) => s.name === sectionName);
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        strategy: {
          ...r.strategy,
          section: sectionName,
          recommendation: def?.defaultRecommendation || r.strategy.recommendation,
          userEdited: true,
        },
      }))
    );
  }

  async function handleGenerateAll() {
    if (rows.length === 0) return;
    setGenerating(true);
    try {
      let currentRows = rows;
      const needsCrawl = currentRows.some((r) => !r.crawl);
      if (needsCrawl) {
        setCrawling(true);
        try {
          const crawlRes = await fetch('/api/crawl', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rows: currentRows.map((r) => r.input) }),
          });
          const crawlData = await crawlRes.json();
          if (crawlRes.ok && Array.isArray(crawlData.rows)) {
            currentRows = crawlData.rows;
            setRows(currentRows);
          }
        } finally {
          setCrawling(false);
        }
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rows: currentRows,
          guardrails,
          brandSuffix,
          defaultFocusKeyword,
          useOllama,
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.rows)) {
        setRows(data.rows);
      }
    } finally {
      setGenerating(false);
    }
  }

  function handleEditGenerated(
    id: string,
    field: 'keywordFocus' | 'newTitle' | 'newMetaDescription',
    value: string
  ) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.input.id !== id || !r.generated) return r;
        const nextGen = { ...r.generated, [field]: value };
        if (field === 'newTitle') {
          nextGen.newTitleLength = value.length;
          nextGen.newTitlePixels = estimateTitlePixels(value);
        }
        if (field === 'newMetaDescription') {
          nextGen.newMetaLength = value.length;
          nextGen.newMetaPixels = estimateMetaPixels(value);
        }
        return { ...r, generated: nextGen };
      })
    );
  }

  function handleEditOld(
    id: string,
    field: 'oldTitle' | 'oldMetaDescription',
    value: string
  ) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.input.id !== id) return r;
        const baseCrawl = r.crawl || {
          status: 'unavailable' as const,
          httpStatus: null,
          finalUrl: r.input.url,
          oldTitle: '',
          oldTitleLength: 0,
          oldMetaDescription: '',
          oldMetaLength: 0,
          h1: '',
          headings: [],
          breadcrumbs: [],
          schemaTypes: [],
          bodyExcerpt: '',
          detectedBrand: '',
          detectedLocation: '',
        };
        const nextCrawl = {
          ...baseCrawl,
          [field]: value,
          ...(field === 'oldTitle' ? { oldTitleLength: value.length } : {}),
          ...(field === 'oldMetaDescription' ? { oldMetaLength: value.length } : {}),
        };
        return { ...r, crawl: nextCrawl };
      })
    );
  }

  function handleApplyManualCrawl(id: string, data: Partial<WorkspaceRow['crawl']>) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.input.id !== id) return r;
        const base = r.crawl || {
          status: 'measured' as const,
          httpStatus: 200,
          finalUrl: r.input.url,
          oldTitle: '',
          oldTitleLength: 0,
          oldMetaDescription: '',
          oldMetaLength: 0,
          h1: '',
          headings: [],
          breadcrumbs: [],
          schemaTypes: [],
          bodyExcerpt: '',
          detectedBrand: '',
          detectedLocation: '',
        };
        return {
          ...r,
          crawl: { ...base, ...data, status: 'measured' },
        };
      })
    );
  }

  function handleRemoveRow(id: string) {
    setRows((prev) => prev.filter((r) => r.input.id !== id));
  }

  return (
    <main className="relative mx-auto max-w-7xl space-y-6 overflow-hidden px-4 py-8">
      {/* Ambient Animated Background Orbs */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="animate-drift-orb absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#8ec612]/15 blur-3xl" />
        <div
          className="animate-drift-orb absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-[#0ea5e9]/15 blur-3xl"
          style={{ animationDelay: '-4s' }}
        />
      </div>
      <header className="animate-fade-slide-up flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e0e5ee] bg-white/90 px-6 py-5 shadow-sm backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="animate-float-slow flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8ec612] to-[#0ea5e9] text-white shadow-md">
              <Sparkles className="h-4 w-4" />
            </span>
            <h1 className="bg-gradient-to-r from-[#0e1422] to-[#0ea5e9] bg-clip-text text-xl font-bold tracking-tight text-transparent">
              MetaCraft Studio
            </h1>
          </div>
          <p className="mt-1 text-xs text-[#4e5c73]">
            Section-Aware Meta Title &amp; Description Engine — SEO &amp; GEO Studio Theme
          </p>
        </div>
        <div className="animate-pulse-glow rounded-full border border-[#8ec612]/40 bg-[#8ec612]/15 px-3.5 py-1.5 text-xs font-semibold text-[#3b5700]">
          Local Ollama + Deterministic Fallback
        </div>
      </header>

      {/* Animated 5-Step Pipeline Indicator */}
      <nav className="animate-fade-slide-up grid grid-cols-5 gap-2 rounded-2xl border border-[#e0e5ee] bg-white/80 p-2.5 shadow-sm backdrop-blur-sm">
        {[
          { step: '1', label: 'Import', active: true, done: rows.length > 0 },
          { step: '2', label: 'Crawl', active: rows.length > 0, done: rows.some((r) => !!r.crawl) },
          { step: '3', label: 'Strategy', active: rows.length > 0, done: rows.some((r) => r.strategy.userEdited) },
          { step: '4', label: 'Generate', active: rows.length > 0, done: rows.some((r) => !!r.generated) },
          { step: '5', label: 'Export', active: rows.some((r) => !!r.generated), done: false },
        ].map((item) => (
          <div
            key={item.step}
            className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-xs font-semibold transition-all duration-300 ${
              item.done
                ? 'bg-[#8ec612]/15 text-[#3b5700] border border-[#8ec612]/30'
                : item.active
                ? 'bg-[#0ea5e9]/10 text-[#0369a1] border border-[#0ea5e9]/30'
                : 'bg-[#f7f9fc] text-[#768399] border border-transparent'
            }`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                item.done
                  ? 'bg-[#8ec612] text-[#121c00]'
                  : item.active
                  ? 'bg-[#0ea5e9] text-white'
                  : 'bg-[#e0e5ee] text-[#4e5c73]'
              }`}
            >
              {item.step}
            </span>
            <span className="hidden sm:inline">{item.label}</span>
          </div>
        ))}
      </nav>

      {/* Live Activity Progress Bar */}
      {(crawling || generating) && (
        <div className="overflow-hidden rounded-full bg-[#e0e5ee] p-0.5">
          <div className="animate-progress-slide h-1.5 w-1/3 rounded-full bg-gradient-to-r from-[#8ec612] via-[#0ea5e9] to-[#8ec612]" />
        </div>
      )}

      <Step1Import onImported={handleImported} />

      {rows.length > 0 && (
        <>
          <Step2CrawlStatus
            rows={rows}
            crawling={crawling}
            onStartCrawl={handleStartCrawl}
            onApplyManualCrawl={handleApplyManualCrawl}
          />
          <Step3SectionEditor
            rows={rows}
            onUpdateStrategy={handleUpdateStrategy}
            onBulkApplySection={handleBulkApplySection}
            onRemoveRow={handleRemoveRow}
          />
          <Step4GuardrailsBar
            guardrails={guardrails}
            brandSuffix={brandSuffix}
            defaultFocusKeyword={defaultFocusKeyword}
            useOllama={useOllama}
            generating={generating}
            onChangeGuardrails={setGuardrails}
            onChangeBrandSuffix={setBrandSuffix}
            onChangeDefaultFocusKeyword={setDefaultFocusKeyword}
            onBulkApplyKeywords={handleBulkApplyKeywords}
            onChangeUseOllama={setUseOllama}
            onGenerateAll={handleGenerateAll}
          />
          <Step5ResultsGrid
            rows={rows}
            onEditGenerated={handleEditGenerated}
            onEditOld={handleEditOld}
          />
        </>
      )}
    </main>
  );
}
