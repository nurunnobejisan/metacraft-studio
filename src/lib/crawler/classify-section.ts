import sectionsConfig from '../../../config/sections.json';
import { CrawledPageData, SectionDefinition, SectionStrategy } from '../types';

const SECTIONS: SectionDefinition[] = sectionsConfig as SectionDefinition[];

export function classifySection(
  crawl: CrawledPageData | undefined,
  pageName: string,
  url: string
): SectionStrategy {
  let pathname = '/';
  try {
    pathname = new URL(url).pathname.toLowerCase();
  } catch {
    pathname = url.toLowerCase();
  }

  const combinedText = [
    pageName,
    crawl?.h1 || '',
    crawl?.oldTitle || '',
    ...(crawl?.headings || []),
    crawl?.bodyExcerpt || '',
  ]
    .join(' ')
    .toLowerCase();

  let bestSection: SectionDefinition = SECTIONS.find((s) => s.name === 'Other') || SECTIONS[SECTIONS.length - 1];
  let bestScore = 0;

  for (const sec of SECTIONS) {
    if (sec.name === 'Other') continue;
    let score = 0;

    for (const pattern of sec.urlPatterns) {
      if (pattern.startsWith('^')) {
        if (new RegExp(pattern, 'i').test(pathname)) {
          score += 10;
        }
      } else if (pathname.includes(pattern.toLowerCase())) {
        score += 6;
      } else if (pageName.toLowerCase().includes(pattern.toLowerCase())) {
        score += 4;
      }
    }

    for (const kw of sec.keywordSignals) {
      if (combinedText.includes(kw.toLowerCase())) {
        score += 2;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestSection = sec;
    }
  }

  return {
    section: bestSection.name,
    recommendation: bestSection.defaultRecommendation,
    userEdited: false,
  };
}

export function getAllSectionDefinitions(): SectionDefinition[] {
  return SECTIONS;
}
