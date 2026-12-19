import {
  CrawledPageData,
  GeneratedMetadata,
  GuardrailsConfig,
  SectionStrategy,
  SheetInputRow,
} from '../types';
import { DEFAULT_GUARDRAILS } from '../guardrails/banned-words';
import { validateMetadataRow } from '../guardrails/validator';
import { callOllamaChat } from './ollama-client';
import { buildGenerationPrompt } from './prompt-builder';
import { deterministicFallback } from './deterministic';

export interface GenerateRowOptions {
  guardrails?: GuardrailsConfig;
  brandSuffix?: string;
  useOllama?: boolean;
  ollamaBaseUrl?: string;
  ollamaModel?: string;
  rowIndex?: number;
}

const MAX_OLLAMA_RETRIES = 2;

export async function generateMetadataForRow(
  input: SheetInputRow,
  crawl: CrawledPageData | undefined,
  strategy: SectionStrategy,
  options: GenerateRowOptions = {}
): Promise<GeneratedMetadata> {
  const guardrails = options.guardrails || DEFAULT_GUARDRAILS;
  const useOllama = options.useOllama ?? true;

  let previousViolations: string[] | undefined;

  if (useOllama) {
    for (let attempt = 0; attempt <= MAX_OLLAMA_RETRIES; attempt++) {
      const ctaPool =
        guardrails.primaryCtas.length > 0
          ? guardrails.primaryCtas
          : guardrails.preferredCtas;
      const assignedCta = ctaPool[(options.rowIndex ?? 0) % ctaPool.length];
      const { systemPrompt, userPrompt } = buildGenerationPrompt(
        input,
        crawl,
        strategy,
        guardrails,
        options.brandSuffix,
        previousViolations,
        assignedCta
      );

      const ollamaResult = await callOllamaChat(systemPrompt, userPrompt, {
        baseUrl: options.ollamaBaseUrl,
        model: options.ollamaModel,
      });

      if (!ollamaResult) {
        // Ollama unreachable or returned invalid JSON -> fall back immediately
        break;
      }

      const validation = validateMetadataRow(ollamaResult, guardrails);
      if (validation.valid) {
        return {
          keywordFocus: ollamaResult.keywordFocus,
          newTitle: ollamaResult.newTitle,
          newTitleLength: validation.newTitleLength,
          newTitlePixels: validation.newTitlePixels,
          newMetaDescription: ollamaResult.newMetaDescription,
          newMetaLength: validation.newMetaLength,
          newMetaPixels: validation.newMetaPixels,
          ctaUsed: validation.ctaUsed,
          engine: 'ollama',
          violations: [],
        };
      }

      previousViolations = validation.violations;
    }
  }

  // Deterministic rule-based fallback
  const fallback = deterministicFallback(
    input,
    crawl,
    strategy,
    guardrails,
    options.brandSuffix,
    options.rowIndex ?? 0
  );
  const validation = validateMetadataRow(fallback, guardrails);

  return {
    keywordFocus: fallback.keywordFocus,
    newTitle: fallback.newTitle,
    newTitleLength: validation.newTitleLength,
    newTitlePixels: validation.newTitlePixels,
    newMetaDescription: fallback.newMetaDescription,
    newMetaLength: validation.newMetaLength,
    newMetaPixels: validation.newMetaPixels,
    ctaUsed: validation.ctaUsed,
    engine: 'deterministic',
    violations: validation.violations,
  };
}
