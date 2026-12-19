'use client';

import React, { useState } from 'react';
import { Monitor, Smartphone, X } from 'lucide-react';
import { WorkspaceRow } from '@/lib/types';

interface SerpPreviewModalProps {
  row: WorkspaceRow | null;
  onClose: () => void;
}

export function SerpPreviewModal({ row, onClose }: SerpPreviewModalProps) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');

  if (!row || !row.generated) return null;

  const { newTitle, newTitlePixels, newMetaDescription, newMetaPixels } = row.generated;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">
            Google SERP Preview — {row.input.pageName}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs ${
                device === 'desktop'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" /> Desktop
            </button>
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs ${
                device === 'mobile'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" /> Mobile
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ml-2 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          className={`rounded-lg bg-white p-5 text-left ${
            device === 'mobile' ? 'mx-auto max-w-[380px]' : 'w-full'
          }`}
        >
          <div className="truncate text-xs text-[#202124]">{row.input.url}</div>
          <div className="mt-1 text-[20px] leading-[1.3] font-normal text-[#1a0dab]">
            {newTitle}
          </div>
          <div className="mt-1 text-[14px] leading-[1.58] text-[#4d5156]">
            {newMetaDescription}
          </div>
        </div>

        <div className="mt-4 flex justify-between text-xs text-slate-400">
          <span>
            Title: {newTitle.length} chars / {newTitlePixels}px (max 580px)
          </span>
          <span>
            Meta: {newMetaDescription.length} chars / {newMetaPixels}px (max 920px)
          </span>
        </div>
      </div>
    </div>
  );
}
