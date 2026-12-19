# MetaCraft Studio

Section-Aware Meta Title & Description Engine with **Zero Hosted-LLM Egress**.

**Live App:** [https://metacraft-studio.vercel.app](https://metacraft-studio.vercel.app)

## Quickstart

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Local Ollama Setup (Optional)

MetaCraft Studio runs all AI generation through local Ollama (`OLLAMA_BASE_URL`, default `http://127.0.0.1:11434`, `OLLAMA_MODEL`, default `qwen3.5:9b`) and automatically falls back to a 100% deterministic rule-based generator when Ollama is offline.

```bash
ollama pull qwen3.5:9b
ollama serve
```

## Verification

```bash
npx tsc --noEmit && npm test && npm run build
```

## SEO-Studio Integration

Mount `src/lib/` (crawler, guardrails, generator, export) and `config/` (`guardrails.json`, `sections.json`) directly into `nurunnobejisan/SEO-Studio` or run `metacraft-studio` as a standalone Next.js App Router service.
