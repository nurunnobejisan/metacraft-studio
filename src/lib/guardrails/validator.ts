import { GuardrailsConfig } from '../types';
import { DEFAULT_GUARDRAILS, findBannedTerms } from './banned-words';
import { estimateMetaPixels, estimateTitlePixels } from './pixel-width';

export interface ValidationInput {
  keywordFocus: string;
  newTitle: string;
  newMetaDescription: string;
}

export interface ValidationResult {
  valid: boolean;
  violations: string[];
  newTitleLength: number;
  newTitlePixels: number;
  newMetaLength: number;
  newMetaPixels: number;
  ctaUsed: string | null;
}

export function validateMetadataRow(
  input: ValidationInput,
  config: GuardrailsConfig = DEFAULT_GUARDRAILS
): ValidationResult {
  const violations: string[] = [];

  const titleLen = input.newTitle.length;
  const titlePx = estimateTitlePixels(input.newTitle);
  const metaLen = input.newMetaDescription.length;
  const metaPx = estimateMetaPixels(input.newMetaDescription);

  if (!input.keywordFocus.trim()) {
    violations.push('Keyword Focus is empty.');
  }

  if (titleLen < config.titleMin) {
    violations.push(`New Title too short (${titleLen} chars, min ${config.titleMin}).`);
  }
  if (titleLen > config.titleMax) {
    violations.push(`New Title too long (${titleLen} chars, max ${config.titleMax}).`);
  }
  if (titlePx > config.titleMaxPixels) {
    violations.push(`New Title exceeds ${config.titleMaxPixels}px (${titlePx}px).`);
  }

  if (metaLen < config.metaMin) {
    violations.push(`New Meta Description too short (${metaLen} chars, min ${config.metaMin}).`);
  }
  if (metaLen > config.metaMax) {
    violations.push(`New Meta Description too long (${metaLen} chars, max ${config.metaMax}).`);
  }
  if (metaPx > config.metaMaxPixels) {
    violations.push(`New Meta Description exceeds ${config.metaMaxPixels}px (${metaPx}px).`);
  }

  // Check banned terms across all 3 generated fields
  const fields: Array<{ label: string; value: string }> = [
    { label: 'Keyword Focus', value: input.keywordFocus },
    { label: 'New Title', value: input.newTitle },
    { label: 'New Meta Description', value: input.newMetaDescription },
  ];

  for (const f of fields) {
    const matches = findBannedTerms(f.value, config.bannedTerms);
    for (const m of matches) {
      violations.push(`${f.label} contains banned term "${m.term}".`);
    }
  }

  const ctaUsed = detectPreferredCta(input.newMetaDescription, config.preferredCtas);
  if (!ctaUsed) {
    violations.push(
      `New Meta Description missing preferred CTA (${config.primaryCtas.join(' / ')} or similar).`
    );
  }

  return {
    valid: violations.length === 0,
    violations,
    newTitleLength: titleLen,
    newTitlePixels: titlePx,
    newMetaLength: metaLen,
    newMetaPixels: metaPx,
    ctaUsed,
  };
}

export function detectPreferredCta(meta: string, preferredCtas: string[]): string | null {
  for (const cta of preferredCtas) {
    const regex = new RegExp(`\\b${cta}\\b`, 'i');
    if (regex.test(meta)) {
      return cta;
    }
  }
  return null;
}
