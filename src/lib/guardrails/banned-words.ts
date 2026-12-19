import guardrailsConfig from '../../../config/guardrails.json';
import { GuardrailsConfig } from '../types';

export const DEFAULT_GUARDRAILS: GuardrailsConfig = guardrailsConfig as GuardrailsConfig;

export interface BannedMatch {
  term: string;
  matchedText: string;
  index: number;
}

export function findBannedTerms(
  text: string,
  bannedTerms: string[] = DEFAULT_GUARDRAILS.bannedTerms
): BannedMatch[] {
  if (!text) return [];
  const matches: BannedMatch[] = [];

  for (const rawTerm of bannedTerms) {
    const term = rawTerm.trim();
    if (!term) continue;

    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Use word boundaries for single words (e.g. "book", "cool", "booking")
    // and phrase boundaries for multi-word phrases
    const isSingleWord = !/\s/.test(term);
    const regex = isSingleWord
      ? new RegExp(`\\b${escaped}\\b`, 'gi')
      : new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, 'gi');

    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) {
      matches.push({
        term,
        matchedText: m[0],
        index: m.index,
      });
    }
  }

  return matches;
}

export function containsBannedTerms(
  text: string,
  bannedTerms: string[] = DEFAULT_GUARDRAILS.bannedTerms
): boolean {
  return findBannedTerms(text, bannedTerms).length > 0;
}

export function stripBannedTerms(
  text: string,
  bannedTerms: string[] = DEFAULT_GUARDRAILS.bannedTerms
): string {
  let cleaned = text;
  // Sort longest first so multi-word phrases are stripped before single words
  const sorted = [...bannedTerms].sort((a, b) => b.length - a.length);
  for (const rawTerm of sorted) {
    const term = rawTerm.trim();
    if (!term) continue;
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isSingleWord = !/\s/.test(term);
    const regex = isSingleWord
      ? new RegExp(`\\b${escaped}\\b`, 'gi')
      : new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, 'gi');
    cleaned = cleaned.replace(regex, '');
  }
  return cleaned.replace(/\s{2,}/g, ' ').replace(/\s+([.,!?;:])/g, '$1').trim();
}
