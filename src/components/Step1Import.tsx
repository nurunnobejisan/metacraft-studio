'use client';

import React, { useState } from 'react';
import { FileSpreadsheet, Link2, Upload, ClipboardPaste, Loader2, AlertCircle } from 'lucide-react';
import { SheetInputRow } from '@/lib/types';

interface Step1ImportProps {
  onImported: (rows: SheetInputRow[]) => void;
}

export function Step1Import({ onImported }: Step1ImportProps) {
  const [singleUrl, setSingleUrl] = useState('');
  const [discoverAll, setDiscoverAll] = useState(true);
  const [sheetUrl, setSheetUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSingleUrlImport(e: React.FormEvent) {
    e.preventDefault();
    if (!singleUrl.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const endpoint = discoverAll ? '/api/discover-pages' : '/api/sheet-import';
      const payload = discoverAll
        ? { url: singleUrl.trim() }
        : { rawText: singleUrl.trim() };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to parse URL.');
        return;
      }
      onImported(data.rows);
    } catch {
      setError('Error importing URL.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSheetImport(e: React.FormEvent) {
    e.preventDefault();
    if (!sheetUrl.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/sheet-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ googleSheetUrl: sheetUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to import Google Sheet.');
        return;
      }
      if (!data.rows || data.rows.length === 0) {
        setError('No rows found in the sheet. Ensure columns "Pages" and "Url" exist.');
        return;
      }
      onImported(data.rows);
    } catch {
      setError('Network error importing Google Sheet.');
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/sheet-import', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to parse uploaded file.');
        return;
      }
      if (!data.rows || data.rows.length === 0) {
        setError('No valid rows found in the uploaded file.');
        return;
      }
      onImported(data.rows);
    } catch {
      setError('Error uploading file.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePasteImport() {
    if (!rawText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/sheet-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: rawText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to parse pasted text.');
        return;
      }
      onImported(data.rows);
    } catch {
      setError('Error parsing pasted text.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="studio-card animate-fade-slide-up rounded-2xl border border-[#e0e5ee] bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <FileSpreadsheet className="h-5 w-5 text-[#8ec612]" />
        <h2 className="text-lg font-semibold text-[#0e1422]">Step 1: Import Pages &amp; URLs</h2>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Single Website URL */}
        <form onSubmit={handleSingleUrlImport} className="flex flex-col gap-3 rounded-xl border border-[#e0e5ee] bg-[#f7f9fc] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0e1422]">
            <Link2 className="h-4 w-4 text-[#8ec612]" />
            Single Website URL
          </div>
          <input
            type="url"
            value={singleUrl}
            onChange={(e) => setSingleUrl(e.target.value)}
            placeholder="https://example.com"
            className="rounded-lg border border-[#c4ccda] bg-white px-3 py-2 text-sm text-[#0e1422] placeholder-[#768399] focus:border-[#8ec612] focus:outline-none"
          />
          <label className="flex items-center gap-2 text-xs text-[#4e5c73]">
            <input
              type="checkbox"
              checked={discoverAll}
              onChange={(e) => setDiscoverAll(e.target.checked)}
              className="rounded border-[#c4ccda]"
            />
            Discover all site pages (sitemap &amp; links)
          </label>
          <button
            type="submit"
            disabled={loading || !singleUrl.trim()}
            className="mt-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#8ec612] px-3 py-2 text-sm font-semibold text-[#121c00] hover:bg-[#7fb30f] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Import URL
          </button>
        </form>

        {/* Google Sheet URL */}
        <form onSubmit={handleGoogleSheetImport} className="flex flex-col gap-3 rounded-xl border border-[#e0e5ee] bg-[#f7f9fc] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0e1422]">
            <Link2 className="h-4 w-4 text-[#0ea5e9]" />
            Google Sheets Link
          </div>
          <input
            type="url"
            value={sheetUrl}
            onChange={(e) => setSheetUrl(e.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/..."
            className="rounded-lg border border-[#c4ccda] bg-white px-3 py-2 text-sm text-[#0e1422] placeholder-[#768399] focus:border-[#0ea5e9] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !sheetUrl.trim()}
            className="mt-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#0ea5e9] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0284c7] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Fetch Sheet
          </button>
        </form>

        {/* File Upload */}
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#c4ccda] bg-[#f7f9fc] p-4 text-center transition hover:border-[#8ec612] hover:bg-[#8ec612]/5">
          <Upload className="h-6 w-6 text-[#0ea5e9]" />
          <span className="text-sm font-semibold text-[#0e1422]">Upload .xlsx or .csv</span>
          <span className="text-xs text-[#4e5c73]">Auto-maps Pages &amp; Url columns</span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv,.tsv"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>

        {/* Paste Box */}
        <div className="flex flex-col gap-3 rounded-xl border border-[#e0e5ee] bg-[#f7f9fc] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0e1422]">
            <ClipboardPaste className="h-4 w-4 text-amber-500" />
            Paste CSV / TSV / URLs
          </div>
          <textarea
            rows={3}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={'Pages\tUrl\nHome\thttps://example.com/'}
            className="rounded-lg border border-[#c4ccda] bg-white px-3 py-2 text-xs text-[#0e1422] placeholder-[#768399] focus:border-amber-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handlePasteImport}
            disabled={loading || !rawText.trim()}
            className="mt-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#0e1422] px-3 py-2 text-sm font-semibold text-white hover:bg-[#1e293b] disabled:opacity-50"
          >
            Parse Pasted Data
          </button>
        </div>
      </div>
    </div>
  );
}
