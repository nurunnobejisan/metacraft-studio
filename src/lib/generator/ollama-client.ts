export interface OllamaGenerateOutput {
  keywordFocus: string;
  newTitle: string;
  newMetaDescription: string;
}

const DEFAULT_OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
const DEFAULT_OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen3.5:9b';

export async function callOllamaChat(
  systemPrompt: string,
  userPrompt: string,
  options?: { baseUrl?: string; model?: string; timeoutMs?: number }
): Promise<OllamaGenerateOutput | null> {
  const baseUrl = (options?.baseUrl || DEFAULT_OLLAMA_BASE_URL).replace(/\/+$/, '');
  const model = options?.model || DEFAULT_OLLAMA_MODEL;
  const timeoutMs = options?.timeoutMs ?? 25_000;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        stream: false,
        format: 'json',
        options: {
          temperature: 0.4,
        },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    clearTimeout(timer);
    if (!res.ok) return null;

    const data = (await res.json()) as { message?: { content?: string } };
    const content = data?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content) as Partial<OllamaGenerateOutput>;
    if (
      typeof parsed.keywordFocus === 'string' &&
      typeof parsed.newTitle === 'string' &&
      typeof parsed.newMetaDescription === 'string'
    ) {
      return {
        keywordFocus: parsed.keywordFocus.trim(),
        newTitle: parsed.newTitle.trim(),
        newMetaDescription: parsed.newMetaDescription.trim(),
      };
    }
    return null;
  } catch {
    clearTimeout(timer);
    return null;
  }
}
