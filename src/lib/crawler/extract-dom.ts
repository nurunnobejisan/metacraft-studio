import * as cheerio from 'cheerio';
import { CrawledPageData } from '../types';

export function extractDomData(
  html: string,
  finalUrl: string,
  httpStatus: number | null
): CrawledPageData {
  const $ = cheerio.load(html);

  const oldTitle = (
    $('title').first().text() ||
    $('meta[property="og:title"]').attr('content') ||
    $('meta[name="twitter:title"]').attr('content') ||
    ''
  )
    .replace(/\s+/g, ' ')
    .trim();
  const oldMetaDescription = (
    $('meta[name="description"]').attr('content') ||
    $('meta[property="og:description"]').attr('content') ||
    $('meta[name="twitter:description"]').attr('content') ||
    ''
  )
    .replace(/\s+/g, ' ')
    .trim();

  const h1 = $('h1').first().text().replace(/\s+/g, ' ').trim();

  const headings: string[] = [];
  $('h2, h3').each((_, el) => {
    const text = $(el).text().replace(/\s+/g, ' ').trim();
    if (text && headings.length < 10 && !headings.includes(text)) {
      headings.push(text);
    }
  });

  const breadcrumbs: string[] = [];
  $('[aria-label*="breadcrumb" i] a, [aria-label*="breadcrumb" i] span, .breadcrumb a, .breadcrumbs a').each(
    (_, el) => {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text && breadcrumbs.length < 6 && !breadcrumbs.includes(text)) {
        breadcrumbs.push(text);
      }
    }
  );

  const schemaTypes: string[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const raw = $(el).html();
      if (!raw) return;
      const parsed = JSON.parse(raw);
      collectSchemaTypes(parsed, schemaTypes);
    } catch {
      // Ignore malformed JSON-LD
    }
  });

  // Strip boilerplate before extracting body excerpt
  $('script, style, nav, footer, header, noscript, svg, iframe').remove();
  const mainEl = $('main').length ? $('main').first() : $('body');
  const rawText = mainEl.text().replace(/\s+/g, ' ').trim();
  const bodyExcerpt = rawText.slice(0, 1200);

  const detectedBrand = detectBrand($, oldTitle, finalUrl);
  const detectedLocation = detectLocation(bodyExcerpt, oldTitle, h1);

  return {
    status: 'measured',
    httpStatus,
    finalUrl,
    oldTitle,
    oldTitleLength: oldTitle.length,
    oldMetaDescription,
    oldMetaLength: oldMetaDescription.length,
    h1,
    headings,
    breadcrumbs,
    schemaTypes,
    bodyExcerpt,
    detectedBrand,
    detectedLocation,
  };
}

function collectSchemaTypes(node: unknown, out: string[]): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectSchemaTypes(item, out);
    return;
  }
  const obj = node as Record<string, unknown>;
  if (typeof obj['@type'] === 'string' && !out.includes(obj['@type'])) {
    out.push(obj['@type']);
  } else if (Array.isArray(obj['@type'])) {
    for (const t of obj['@type']) {
      if (typeof t === 'string' && !out.includes(t)) out.push(t);
    }
  }
  if (obj['@graph']) {
    collectSchemaTypes(obj['@graph'], out);
  }
}

function detectBrand($: cheerio.CheerioAPI, title: string, finalUrl: string): string {
  const ogSiteName = $('meta[property="og:site_name"]').attr('content')?.trim();
  if (ogSiteName) return ogSiteName;

  if (title.includes('|')) {
    return title.split('|').pop()?.trim() || '';
  }
  if (title.includes(' - ')) {
    return title.split(' - ').pop()?.trim() || '';
  }

  try {
    const host = new URL(finalUrl).hostname.replace(/^www\./, '');
    const base = host.split('.')[0] || '';
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return '';
  }
}

function detectLocation(bodyExcerpt: string, title: string, h1: string): string {
  const combined = `${title} ${h1} ${bodyExcerpt}`;
  const cityStateMatch = combined.match(/\b([A-Z][a-z]+(?:\s[A-Z][a-z]+)?,\s?[A-Z]{2})\b/);
  if (cityStateMatch) return cityStateMatch[1];

  const inCityMatch = combined.match(/\bin\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\b/);
  if (inCityMatch) return inCityMatch[1];

  return '';
}

export function createUnavailableCrawlData(url: string, httpStatus: number | null, error: string): CrawledPageData {
  return {
    status: 'unavailable',
    httpStatus,
    finalUrl: url,
    oldTitle: '',
    oldTitleLength: 0,
    oldMetaDescription: '',
    oldMetaLength: 0,
    h1: '',
    headings: [],
    breadcrumbs: [],
    schemaTypes: [],
    bodyExcerpt: '',
    detectedBrand: '',
    detectedLocation: '',
    error,
  };
}
