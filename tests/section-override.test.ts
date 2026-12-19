import { describe, expect, it } from 'vitest';
import { generateMetadataForRow } from '../src/lib/generator/orchestrator';

describe('section-override authority', () => {
  it('uses user-edited Section and Recommendation in generated output', async () => {
    const result = await generateMetadataForRow(
      {
        id: '1',
        pageName: 'Rooftop Lounge',
        url: 'https://example.com/lounge',
      },
      undefined,
      {
        section: 'Dining & Bar',
        recommendation: 'Craft cocktails, wood-fired tapas, skyline views; CTA: Savor / Enjoy',
        pinnedKeyword: 'Miami Rooftop Bar',
        userEdited: true,
      },
      {
        useOllama: false,
      }
    );

    expect(result.engine).toBe('deterministic');
    expect(result.keywordFocus).toBe('Miami Rooftop Bar');
    expect(result.newTitle).toContain('Dining & Bar');
    expect(result.newMetaDescription.toLowerCase()).toContain('inspired flavors');
    expect(result.violations).toHaveLength(0);
  });
});
