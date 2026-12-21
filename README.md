# MetaCraft Studio

Section-Aware Meta Title & Description Engine with **Zero Hosted-LLM Egress**.

**Live App:** [https://metacraft-studio.vercel.app](https://metacraft-studio.vercel.app)

## Badges

[![CI](https://img.shields.io/github/actions/workflow/status/nurunnobejisan/metacraft-studio/ci.yml?style=flat-square&logo=githubactions&logoColor=white)](https://github.com/nurunnobejisan/metacraft-studio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-22c55e?style=flat-square)](LICENSE)

## Problem

Meta title and description guidelines are easy to get wrong: SERP snippets are cut off at fixed pixel widths, some keyword phrasings trigger the wrong CTA, and AI-overviews / search preference specific phrasing. MetaCraft Studio turns a list of pages into compliant, section-aware titles, descriptions, and recommendations.

## What it does

A 5-step workspace (import → crawl status → section editor → guardrails → results) plus API routes for page discovery, crawling, generation, sheet import, and XLSX export.

## How it works

- **Import / crawl:** pages are discovered and fetched locally (fetch + DOM extraction via `cheerio`/`papaparse`); results land in a crawl status view.
- **Section editor:** `config/sections.json` maps URL patterns to sections, keyword signals, and preferred CTAs.
- **Generation:** each section gets a meta title (≤ 580px) and meta description (≤ 1050px). Generation runs through local Ollama when available and falls back to a 100% deterministic rule-based generator otherwise — there is no hosted-LLM egress.
- **Guardrails:** `config/guardrails.json` enforces title/description pixel limits, banned terms, and preferred/primary CTAs.
- **Export:** results can be exported to XLSX and TSV.

## Quickstart

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Configuration

- [`config/sections.json`](config/sections.json) — sections, URL patterns, keyword signals, CTA preferences.
- [`config/guardrails.json`](config/guardrails.json) — title/description pixel limits, banned terms, preferred/primary CTAs.

## API routes

- `GET /api/discover-pages`
- `POST /api/crawl`
- `POST /api/generate`
- `POST /api/sheet-import`
- `GET /api/export/xlsx`

## Testing

```bash
npx tsc --noEmit && npm test && npm run build
```

## Limitations

- Ollama is optional; without it the deterministic generator is used.
- No hosted-LLM egress by design.

## SEO-Studio Integration

Mount `src/lib/` (crawler, guardrails, generator, export) and `config/` directly into `nurunnobejisan/SEO-Studio` or run `metacraft-studio` as a standalone Next.js App Router service.

## License

MIT. See [LICENSE](LICENSE).
