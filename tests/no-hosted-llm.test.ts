import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const FORBIDDEN_PACKAGES = ['openai', '@anthropic-ai/sdk', '@google/generative-ai'];

function walkDir(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkDir(full));
    } else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe('no-hosted-llm architectural constraint', () => {
  it('guarantees 0 external hosted LLM SDK imports in src/', () => {
    const srcDir = path.resolve(__dirname, '../src');
    const files = walkDir(srcDir);
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      for (const pkg of FORBIDDEN_PACKAGES) {
        const importRegex = new RegExp(`(?:from\\s+['"]${pkg}|require\\(['"]${pkg})`, 'i');
        expect(importRegex.test(content), `Found forbidden import ${pkg} in ${file}`).toBe(false);
      }
    }
  });
});
