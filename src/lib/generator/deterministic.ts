import { CrawledPageData, GuardrailsConfig, SectionStrategy, SheetInputRow } from '../types';
import { DEFAULT_GUARDRAILS, stripBannedTerms } from '../guardrails/banned-words';
import { detectPreferredCta } from '../guardrails/validator';

export interface DeterministicOutput {
  keywordFocus: string;
  newTitle: string;
  newMetaDescription: string;
}

export function deterministicFallback(
  input: SheetInputRow,
  crawl: CrawledPageData | undefined,
  strategy: SectionStrategy,
  guardrails: GuardrailsConfig = DEFAULT_GUARDRAILS,
  brandSuffix?: string,
  rowIndex = 0
): DeterministicOutput {
  const brand = stripBannedTerms(
    brandSuffix?.replace(/^[\s|–-]+/, '').trim() || crawl?.detectedBrand || 'Our Property',
    guardrails.bannedTerms
  );
  const location = stripBannedTerms(crawl?.detectedLocation || '', guardrails.bannedTerms);
  const rawPage = stripBannedTerms(input.pageName || 'Welcome', guardrails.bannedTerms);
  const section = strategy.section || 'Other';

  // 1. Keyword Focus
  let keywordFocus = strategy.pinnedKeyword
    ? stripBannedTerms(strategy.pinnedKeyword, guardrails.bannedTerms)
    : `${rawPage}${location ? ` ${location}` : ''} ${section !== 'Other' ? section : ''}`.trim();

  if (!keywordFocus) keywordFocus = `${section} ${brand}`.trim();

  // 2. New Title (target 50-60 chars)
  const suffix = brandSuffix ? ` ${brandSuffix.trim()}` : ` | ${brand}`;
  let titleCore = rawPage;
  if (section !== 'Other' && !rawPage.toLowerCase().includes(section.toLowerCase())) {
    titleCore = `${rawPage} - ${section}`;
  }
  if (location && (titleCore.length + location.length + suffix.length + 4) <= guardrails.titleMax) {
    titleCore = `${titleCore} in ${location}`;
  }

  let newTitle = `${titleCore}${suffix}`.replace(/\s{2,}/g, ' ').trim();
  newTitle = stripBannedTerms(newTitle, guardrails.bannedTerms);

  if (newTitle.length > guardrails.titleMax) {
    const maxCore = Math.max(15, guardrails.titleMax - suffix.length);
    newTitle = `${titleCore.slice(0, maxCore).replace(/\s+\S*$/, '').trim()}${suffix}`;
    if (newTitle.length > guardrails.titleMax) {
      newTitle = newTitle.slice(0, guardrails.titleMax).trim();
    }
  }
  const titleFillers = [
    location && !newTitle.includes(location) ? ` in ${location}` : '',
    ' | Official Site',
    ' & Suites',
    ' Today',
  ].filter(Boolean);
  for (const filler of titleFillers) {
    if (newTitle.length >= guardrails.titleMin) break;
    const candidate = `${newTitle}${filler}`.trim();
    if (candidate.length <= guardrails.titleMax) {
      newTitle = candidate;
    }
  }
  if (newTitle.length < guardrails.titleMin) {
    newTitle = `${newTitle} — Official Guide`.slice(0, guardrails.titleMax).trim();
  }

  // 3. New Meta Description (target 157-160 chars, natural hotel SEO copy + rotated CTA)
  const ctaPool =
    guardrails.primaryCtas.length > 1
      ? guardrails.primaryCtas
      : guardrails.preferredCtas.length > 0
      ? guardrails.preferredCtas
      : ['Discover', 'Enjoy', 'Explore', 'Experience'];
  const cta = ctaPool[rowIndex % ctaPool.length];
  const secondaryCta = ctaPool[(rowIndex + 1) % ctaPool.length];

  const locPhrase = location ? ` in ${location}` : '';
  const sectionCopyMap: Record<string, string> = {
    Home: `${cta} a refined retreat at ${brand}${locPhrase}. ${secondaryCta} thoughtfully designed guestrooms, welcoming dining, and convenient access to local attractions.`,
    'Rooms & Suites': `${cta} spacious accommodations at ${brand}${locPhrase}. ${secondaryCta} stylish guestrooms and suites with modern comforts, plush bedding, and inviting views.`,
    'Dining & Bar': `${cta} inspired flavors at ${brand}${locPhrase}. ${secondaryCta} chef-crafted dishes, signature cocktails, and a vibrant setting ideal for every gathering.`,
    'Meetings & Events': `${cta} versatile event spaces at ${brand}${locPhrase}. ${secondaryCta} modern venues, seamless audiovisual support, and tailored catering for memorable gatherings.`,
    Weddings: `${cta} timeless wedding spaces at ${brand}${locPhrase}. ${secondaryCta} elegant venues, boutique guestroom blocks, and personalized service for your special day.`,
    'Amenities & Wellness': `${cta} signature amenities at ${brand}${locPhrase}. ${secondaryCta} wellness spaces, modern fitness facilities, high-speed Wi-Fi, and thoughtful guest comforts.`,
    'Offers & Packages': `${cta} exclusive seasonal offers at ${brand}${locPhrase}. ${secondaryCta} curated packages, added dining perks, and memorable getaway value for your next stay.`,
    'Location & Things to Do': `${cta} the neighborhood around ${brand}${locPhrase}. ${secondaryCta} walkable dining, iconic local landmarks, and convenient access to everything nearby.`,
    Gallery: `${cta} the visual story of ${brand}${locPhrase}. ${secondaryCta} a closer look at our inviting guestrooms, stylish dining spaces, and signature property highlights.`,
    'Contact & Directions': `${cta} easy arrival details for ${brand}${locPhrase}. ${secondaryCta} direct address, parking, concierge support, and helpful directions for a smooth visit.`,
    'Blog / Guide': `${cta} local insights and travel tips from ${brand}${locPhrase}. ${secondaryCta} curated neighborhood guides, seasonal highlights, and insider ideas for your trip.`,
  };

  let meta =
    sectionCopyMap[section] ||
    `${cta} ${rawPage} at ${brand}${locPhrase}. ${secondaryCta} welcoming spaces, thoughtful hospitality, and effortless convenience designed for every guest.`;
  meta = stripBannedTerms(meta, guardrails.bannedTerms).replace(/\s{2,}/g, ' ').trim();

  if (!detectPreferredCta(meta, guardrails.preferredCtas)) {
    meta = `${cta} ${meta}`;
  }

  if (meta.length > guardrails.metaMax) {
    meta = meta.slice(0, guardrails.metaMax - 1).replace(/\s+\S*$/, '').trim() + '.';
  }
  const metaAdditions = [
    ` ${secondaryCta} a memorable stay designed around comfort and convenience.`,
    ' Thoughtful hospitality awaits every guest.',
    ' Experience tailored service.',
  ];
  for (const addition of metaAdditions) {
    if (meta.length >= guardrails.metaMin) break;
    if (meta.length + addition.length <= guardrails.metaMax) {
      meta += addition;
    } else {
      const targetLen = guardrails.metaMax - 1;
      const combined = `${meta}${addition}`;
      let trimmed = combined.slice(0, targetLen).replace(/\s+\S*$/, '').trim() + '.';
      if (trimmed.length < guardrails.metaMin) {
        trimmed = combined.slice(0, targetLen).trim() + '.';
      }
      meta = trimmed;
      break;
    }
  }

  return {
    keywordFocus,
    newTitle,
    newMetaDescription: meta,
  };
}
