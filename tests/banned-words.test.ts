import { describe, expect, it } from 'vitest';
import { findBannedTerms } from '../src/lib/guardrails/banned-words';
import { validateMetadataRow } from '../src/lib/guardrails/validator';

describe('banned-words guardrails', () => {
  const bannedSamples = [
    'one of the best',
    'on of the best',
    'top hotel',
    'cool',
    'book',
    'Book Now',
    'booking',
  ];

  it('catches all banned terms in Keyword Focus, New Title, and New Meta Description', () => {
    for (const term of bannedSamples) {
      const res = validateMetadataRow({
        keywordFocus: `Luxury ${term} Miami`,
        newTitle: `Experience ${term} Downtown Miami | Grand Hotel Stay`,
        newMetaDescription: `Discover ${term} suites in Downtown Miami. Enjoy spacious rooms, rooftop dining, and thoughtful hospitality for every traveler.`,
      });
      expect(res.valid).toBe(false);
      expect(res.violations.some((v) => v.includes('banned term'))).toBe(true);
    }
  });

  it('does not false-positive on safe words like notebook or coolant', () => {
    expect(findBannedTerms('Bring a notebook and coolant for your trip')).toHaveLength(0);
  });
});
