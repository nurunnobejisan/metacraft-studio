import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import { SheetInputRow } from '@/lib/types';

const MAX_DISCOVERED_PAGES = 50;

function derivePageName(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    const segments = u.pathname
      .replace(/\/+$/, '')
      .split('/')
      .filter(Boolean);
    if (segments.length === 0) return 'Home';
    let last = segments[segments.length - 1].replace(/\.[^.]+$/, '');
    if (last.toLowerCase() === 'index' && segments.length >= 2) {
      last = segments[segments.length - 2];
    }
    if (!last || last.toLowerCase() === 'index') return 'Home';
    return last
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  } catch {
    return 'Page';
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { url?: string };
    const rawUrl = body.url?.trim();
    if (!rawUrl) {
      return NextResponse.json({ error: 'INVALID_URL', message: 'URL is required.' }, { status: 400 });
    }

    const startUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const parsedStart = new URL(startUrl);
    const origin = parsedStart.origin;
    const basePath = parsedStart.pathname.replace(/\/+$/, '');
    const normalizeUrl = (u: string) => {
      try {
        const parsed = new URL(u);
        parsed.hash = '';
        for (const key of Array.from(parsed.searchParams.keys())) {
          if (/^(utm_|fbclid|gclid|mc_cid|mc_eid|ref)/i.test(key)) {
            parsed.searchParams.delete(key);
          }
        }
        return parsed.toString().replace(/\/+$/, '') || u;
      } catch {
        return u.replace(/#.*$/, '').replace(/\/+$/, '') || u;
      }
    };
    const discovered = new Map<string, string>([[normalizeUrl(startUrl), startUrl]]);

    const browserHeaders = {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    };

    // 1. Try sitemap.xml
    try {
      const sitemapRes = await fetch(`${origin}/sitemap.xml`, {
        redirect: 'follow',
        signal: AbortSignal.timeout(6000),
        headers: browserHeaders,
      });
      if (sitemapRes.ok) {
        const xml = await sitemapRes.text();
        const locMatches = xml.matchAll(/<loc>\s*(https?:\/\/[^<\s]+)\s*<\/loc>/gi);
        for (const m of locMatches) {
          const loc = m[1].trim();
          if (
            loc.startsWith(origin) &&
            (!basePath || basePath === '/' || loc.includes(basePath)) &&
            !/\.(xml|jpg|jpeg|png|webp|pdf|svg)$/i.test(loc)
          ) {
            discovered.set(normalizeUrl(loc), loc);
            if (discovered.size >= MAX_DISCOVERED_PAGES) break;
          }
        }
      }
    } catch {
      // Ignore sitemap errors and fall back to HTML link extraction
    }

    // 2. Also extract internal links from the startUrl HTML
    if (discovered.size < MAX_DISCOVERED_PAGES) {
      try {
        const pageRes = await fetch(startUrl, {
          redirect: 'follow',
          signal: AbortSignal.timeout(8000),
          headers: browserHeaders,
        });
        if (pageRes.ok) {
          const html = await pageRes.text();
          const $ = cheerio.load(html);
          // Prioritize header & navigation links first so only main site sections are discovered
          const headerLinks = $('header a[href], nav a[href]');
          const linkSelection = headerLinks.length >= 2 ? headerLinks : $('a[href]');
          linkSelection.each((_, el) => {
            if (discovered.size >= MAX_DISCOVERED_PAGES) return false;
            const href = $(el).attr('href')?.trim();
            if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
              return;
            }
            try {
              const abs = new URL(href, origin);
              if (
                abs.origin === origin &&
                (!basePath || basePath === '/' || abs.pathname.startsWith(basePath)) &&
                !/\.(jpg|jpeg|png|webp|gif|pdf|svg|css|js|xml)$/i.test(abs.pathname)
              ) {
                abs.hash = '';
                discovered.set(normalizeUrl(abs.toString()), abs.toString());
              }
            } catch {
              // Ignore malformed href
            }
          });
        }
      } catch {
        // Ignore fetch errors
      }
    }

    // 3. If WAF/403 blocked discovery (only 1 URL) on a hotel property URL,
    // automatically expand standard hotel sub-pages for that property.
    if (discovered.size === 1 && /\/hotels\/[^/]+/i.test(parsedStart.pathname)) {
      const hotelMatch = parsedStart.pathname.match(/^(.*\/hotels\/[^/]+)/i);
      if (hotelMatch) {
        const propertyBase = `${origin}${hotelMatch[1]}`;
        const host = parsedStart.hostname.toLowerCase();
        const slugs = host.includes('hilton.com')
          ? ['', 'rooms/', 'hotel-info/', 'offers/', 'gallery/', 'hotel-location/', 'dining/', 'events/']
          : host.includes('marriott.com')
          ? ['overview/', 'rooms/', 'dining/', 'experiences/', 'events/', 'photos/']
          : ['', 'rooms/', 'dining/', 'offers/', 'gallery/', 'events/', 'location/'];

        for (const slug of slugs) {
          const full = `${propertyBase}/${slug}`;
          discovered.set(normalizeUrl(full), full);
        }
      }
    }

    const rows: SheetInputRow[] = Array.from(discovered.values()).map((u, idx) => ({
      id: `disc-${idx + 1}-${Date.now()}`,
      pageName: derivePageName(u),
      url: u,
    }));

    return NextResponse.json({ rows });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Discovery failed';
    return NextResponse.json({ error: 'DISCOVER_ERROR', message }, { status: 500 });
  }
}
