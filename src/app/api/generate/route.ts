import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateMetadataForRow } from '@/lib/generator/orchestrator';
import { DEFAULT_GUARDRAILS } from '@/lib/guardrails/banned-words';
import { GuardrailsConfig, WorkspaceRow } from '@/lib/types';

const GenerateRequestSchema = z.object({
  rows: z.array(z.any()),
  guardrails: z.any().optional(),
  brandSuffix: z.string().optional(),
  defaultFocusKeyword: z.string().optional(),
  useOllama: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = GenerateRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_PAYLOAD', message: parsed.error.message },
        { status: 400 }
      );
    }

    const rows = parsed.data.rows as WorkspaceRow[];
    const guardrails: GuardrailsConfig = parsed.data.guardrails || DEFAULT_GUARDRAILS;
    const brandSuffix = parsed.data.brandSuffix;
    const defaultFocusKeyword = parsed.data.defaultFocusKeyword?.trim();
    const useOllama = parsed.data.useOllama ?? true;

    const updatedRows: WorkspaceRow[] = await Promise.all(
      rows.map(async (row, idx) => {
        const strategy =
          !row.strategy.pinnedKeyword && defaultFocusKeyword
            ? { ...row.strategy, pinnedKeyword: defaultFocusKeyword }
            : row.strategy;
        const generated = await generateMetadataForRow(row.input, row.crawl, strategy, {
          guardrails,
          brandSuffix,
          useOllama,
          rowIndex: idx,
        });
        return {
          ...row,
          generated,
        };
      })
    );

    return NextResponse.json({ rows: updatedRows });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown generation error';
    return NextResponse.json({ error: 'GENERATE_ERROR', message }, { status: 500 });
  }
}
