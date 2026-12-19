import { describe, expect, it } from 'vitest';
import { estimateMetaPixels, estimateTitlePixels } from '../src/lib/guardrails/pixel-width';
import { validateMetadataRow } from '../src/lib/guardrails/validator';

describe('length and pixel-width checks', () => {
  it('computes exact string length and pixel-width estimates', () => {
    const title = 'Discover Oceanfront Suites in Miami | The Grand Hotel VIP';
    const meta =
      'Discover oceanfront suites at The Grand Hotel in Miami. Enjoy private balconies, coastal dining, and serene spa amenities designed for a memorable coastal stay.';

    const res = validateMetadataRow({
      keywordFocus: 'Miami Oceanfront Suites',
      newTitle: title,
      newMetaDescription: meta,
    });

    expect(res.newTitleLength).toBe(title.length);
    expect(res.newTitlePixels).toBe(estimateTitlePixels(title));
    expect(res.newMetaLength).toBe(meta.length);
    expect(res.newMetaPixels).toBe(estimateMetaPixels(meta));
    expect(res.newTitlePixels).toBeLessThanOrEqual(580);
    expect(res.newMetaPixels).toBeLessThanOrEqual(1050);
    expect(res.valid).toBe(true);
  });
});
