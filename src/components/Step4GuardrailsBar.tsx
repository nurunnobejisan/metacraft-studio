'use client';

import React, { useState } from 'react';
import { ShieldAlert, Plus, X, Wand2, Loader2 } from 'lucide-react';
import { GuardrailsConfig } from '@/lib/types';

interface Step4GuardrailsBarProps {
  guardrails: GuardrailsConfig;
  brandSuffix: string;
  defaultFocusKeyword: string;
  useOllama: boolean;
  generating: boolean;
  onChangeGuardrails: (next: GuardrailsConfig) => void;
  onChangeBrandSuffix: (val: string) => void;
  onChangeDefaultFocusKeyword: (val: string) => void;
  onBulkApplyKeywords: (keywords: string[]) => void;
  onChangeUseOllama: (val: boolean) => void;
  onGenerateAll: () => void;
}

export function Step4GuardrailsBar({
  guardrails,
  brandSuffix,
  defaultFocusKeyword,
  useOllama,
  generating,
  onChangeGuardrails,
  onChangeBrandSuffix,
  onChangeDefaultFocusKeyword,
  onBulkApplyKeywords,
  onChangeUseOllama,
  onGenerateAll,
}: Step4GuardrailsBarProps) {
  const [newBanned, setNewBanned] = useState('');
  const [newCta, setNewCta] = useState('');
  const [bulkKeywordsText, setBulkKeywordsText] = useState('');

  function parseBulkKeywords(text: string): string[] {
    // Handle quoted multiline blocks like "hotels in nashville tn\n" and plain lines
    const cleaned = text.replace(/"([^"]*)"/g, (_, inner: string) => inner.replace(/\s+/g, ' ').trim() + '\n');
    return cleaned
      .split(/\r?\n/)
      .map((k) => k.replace(/^["'\s]+|["'\s]+$/g, '').trim())
      .filter(Boolean);
  }

  const parsedBulkKeywords = parseBulkKeywords(bulkKeywordsText);

  function handleApplyBulkKeywords() {
    if (parsedBulkKeywords.length === 0) return;
    onBulkApplyKeywords(parsedBulkKeywords);
  }

  function togglePrimaryCta(cta: string) {
    const exists = guardrails.primaryCtas.includes(cta);
    const nextPrimary = exists
      ? guardrails.primaryCtas.filter((c) => c !== cta)
      : [...guardrails.primaryCtas, cta];
    onChangeGuardrails({
      ...guardrails,
      primaryCtas: nextPrimary.length > 0 ? nextPrimary : [cta],
    });
  }

  function addCustomCta() {
    const t = newCta.trim();
    if (!t) return;
    const formatted = t.charAt(0).toUpperCase() + t.slice(1);
    if (!guardrails.preferredCtas.includes(formatted)) {
      onChangeGuardrails({
        ...guardrails,
        preferredCtas: [...guardrails.preferredCtas, formatted],
        primaryCtas: [...guardrails.primaryCtas, formatted],
      });
    }
    setNewCta('');
  }

  function addBannedTerm() {
    const t = newBanned.trim().toLowerCase();
    if (!t || guardrails.bannedTerms.includes(t)) return;
    onChangeGuardrails({
      ...guardrails,
      bannedTerms: [...guardrails.bannedTerms, t],
    });
    setNewBanned('');
  }

  function removeBannedTerm(term: string) {
    onChangeGuardrails({
      ...guardrails,
      bannedTerms: guardrails.bannedTerms.filter((t) => t !== term),
    });
  }

  return (
    <div className="studio-card animate-fade-slide-up rounded-2xl border border-[#e0e5ee] bg-white p-6 shadow-sm" style={{ animationDelay: '0.12s' }}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-amber-500" />
          <h2 className="text-lg font-semibold text-[#0e1422]">
            Step 4: Guardrails &amp; Local Generation
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[#4e5c73]">
            <input
              type="checkbox"
              checked={useOllama}
              onChange={(e) => onChangeUseOllama(e.target.checked)}
              className="rounded border-[#c4ccda] bg-white"
            />
            Use Local Ollama (auto-fallback if offline)
          </label>

          <button
            type="button"
            onClick={onGenerateAll}
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-lg bg-[#8ec612] px-4 py-2 text-sm font-semibold text-[#121c00] hover:bg-[#7fb30f] disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
            {generating ? 'Generating...' : 'Generate Metadata'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1.5 text-xs font-semibold text-[#4e5c73]">
            Banned Terms (0 allowed in Keyword, Title, or Meta)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {guardrails.bannedTerms.map((term) => (
              <span
                key={term}
                className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs text-red-700"
              >
                {term}
                <button
                  type="button"
                  onClick={() => removeBannedTerm(term)}
                  className="text-red-500 hover:text-red-800"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={newBanned}
              onChange={(e) => setNewBanned(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addBannedTerm()}
              placeholder="Add banned term..."
              className="rounded-lg border border-[#c4ccda] bg-white px-2.5 py-1 text-xs text-[#0e1422]"
            />
            <button
              type="button"
              onClick={addBannedTerm}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e0e5ee] bg-[#f7f9fc] px-2.5 py-1 text-xs font-medium text-[#0e1422] hover:bg-[#e0e5ee]"
            >
              <Plus className="h-3 w-3" /> Add
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1 text-xs font-semibold text-[#4e5c73]">
                Focus Keyword (Optional)
              </div>
              <input
                type="text"
                value={defaultFocusKeyword}
                onChange={(e) => onChangeDefaultFocusKeyword(e.target.value)}
                placeholder="e.g. Miami Beach Resort"
                className="w-full rounded-lg border border-[#c4ccda] bg-white px-3 py-1.5 text-xs text-[#0e1422]"
              />
            </div>
            <div>
              <div className="mb-1 text-xs font-semibold text-[#4e5c73]">
                Hotel / Brand Name (Optional)
              </div>
              <input
                type="text"
                value={brandSuffix}
                onChange={(e) => onChangeBrandSuffix(e.target.value)}
                placeholder="e.g. | The Grand Hotel"
                className="w-full rounded-lg border border-[#c4ccda] bg-white px-3 py-1.5 text-xs text-[#0e1422]"
              />
            </div>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-[#4e5c73]">
              <span>Bulk Focus Keywords (1 per line, quotes auto-cleaned)</span>
              {parsedBulkKeywords.length > 0 && (
                <span className="text-[#3b5700]">{parsedBulkKeywords.length} detected</span>
              )}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <textarea
                rows={3}
                value={bulkKeywordsText}
                onChange={(e) => setBulkKeywordsText(e.target.value)}
                placeholder={'hotels in nashville tn\nnashville suites\ndog friendly hotels nashville'}
                className="flex-1 rounded-lg border border-[#c4ccda] bg-white px-3 py-1.5 text-xs text-[#0e1422] placeholder-[#768399] focus:border-[#8ec612] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyBulkKeywords}
                disabled={parsedBulkKeywords.length === 0}
                className="shrink-0 rounded-lg border border-[#8ec612]/40 bg-[#8ec612]/15 px-3 py-2 text-xs font-semibold text-[#3b5700] hover:bg-[#8ec612]/25 disabled:opacity-40"
              >
                Apply {parsedBulkKeywords.length > 0 ? `${parsedBulkKeywords.length} ` : ''}to Rows
              </button>
            </div>
          </div>
          <div>
            <div className="mb-1 text-xs font-semibold text-[#4e5c73]">
              Preferred CTAs (Click to prioritize)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {guardrails.preferredCtas.map((cta) => {
                const isPrimary = guardrails.primaryCtas.includes(cta);
                return (
                  <button
                    key={cta}
                    type="button"
                    onClick={() => togglePrimaryCta(cta)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                      isPrimary
                        ? 'border border-[#8ec612] bg-[#8ec612]/20 text-[#3b5700] shadow-sm'
                        : 'border border-[#e0e5ee] bg-[#f7f9fc] text-[#4e5c73] hover:border-[#c4ccda]'
                    }`}
                  >
                    {cta}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={newCta}
                onChange={(e) => setNewCta(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCustomCta()}
                placeholder="Add custom CTA..."
                className="rounded-lg border border-[#c4ccda] bg-white px-2.5 py-1 text-xs text-[#0e1422]"
              />
              <button
                type="button"
                onClick={addCustomCta}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e0e5ee] bg-[#f7f9fc] px-2.5 py-1 text-xs font-medium text-[#0e1422] hover:bg-[#e0e5ee]"
              >
                <Plus className="h-3 w-3" /> Add CTA
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
