import { CrawledPageData, GuardrailsConfig, SectionStrategy, SheetInputRow } from '../types';

export interface PromptPair {
  systemPrompt: string;
  userPrompt: string;
}

export function buildGenerationPrompt(
  input: SheetInputRow,
  crawl: CrawledPageData | undefined,
  strategy: SectionStrategy,
  guardrails: GuardrailsConfig,
  brandSuffix?: string,
  previousViolations?: string[]
): PromptPair {
  const systemPrompt = `You are an expert hospitality and business SEO copywriter.
You MUST output ONLY valid JSON with this exact schema:
{
  "keywordFocus": "string",
  "newTitle": "string",
  "newMetaDescription": "string"
}

STRICT RULES:
1. USER AUTHORITY: Follow the user's Section ("${strategy.section}") and Recommendation ("${strategy.recommendation}") as your highest priority.${strategy.pinnedKeyword ? `\n   - Pinned Keyword Focus MUST be: "${strategy.pinnedKeyword}"` : ''}
2. BANNED TERMS (NEVER USE ANY OF THESE IN ANY FIELD):
   ${guardrails.bannedTerms.map((t) => `"${t}"`).join(', ')}
3. LENGTH TARGETS:
   - newTitle: ${guardrails.titleMin} to ${guardrails.titleMax} characters (max ${guardrails.titleMaxPixels}px).${brandSuffix ? ` Include brand suffix "${brandSuffix}" if it fits cleanly.` : ''}
   - newMetaDescription: ${guardrails.metaMin} to ${guardrails.metaMax} characters (max ${guardrails.metaMaxPixels}px).
4. CALL TO ACTION:
   - newMetaDescription MUST include "${guardrails.primaryCtas[0]}" or "${guardrails.primaryCtas[1]}" (or another preferred CTA: ${guardrails.preferredCtas.join(', ')}).`;

  const retryNote =
    previousViolations && previousViolations.length > 0
      ? `\n\nPREVIOUS ATTEMPT FAILED VALIDATION. FIX ALL OF THESE:\n- ${previousViolations.join('\n- ')}`
      : '';

  const userPrompt = `Generate SEO metadata for this page:
Page Name: ${input.pageName}
URL: ${input.url}
Section: ${strategy.section}
Recommendation: ${strategy.recommendation}
${strategy.pinnedKeyword ? `Pinned Keyword: ${strategy.pinnedKeyword}` : ''}
${crawl && crawl.status === 'measured' ? `
Crawled Old Title: ${crawl.oldTitle}
Crawled Old Meta: ${crawl.oldMetaDescription}
H1: ${crawl.h1}
Top Headings: ${crawl.headings.slice(0, 5).join(' | ')}
Detected Brand: ${crawl.detectedBrand}
Detected Location: ${crawl.detectedLocation}
Body Excerpt: ${crawl.bodyExcerpt.slice(0, 600)}
` : 'Note: Live crawl data unavailable; rely on Page Name, URL, Section, and Recommendation.'}${retryNote}`;

  return { systemPrompt, userPrompt };
}
