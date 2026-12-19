export interface FetchPageResult {
  ok: boolean;
  httpStatus: number | null;
  finalUrl: string;
  html: string;
  error?: string;
}

const DEFAULT_TIMEOUT_MS = 12_000;
const MAX_RETRIES = 2;

export async function fetchPage(url: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<FetchPageResult> {
  let normalizedUrl = url.trim();
  if (!/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = `https://${normalizedUrl}`;
  }

  let lastError = 'Unknown fetch error';
  let lastStatus: number | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(normalizedUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Upgrade-Insecure-Requests': '1',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
        },
      });

      clearTimeout(timer);
      lastStatus = response.status;

      if (response.ok) {
        const contentType = response.headers.get('content-type') || '';
        if (contentType && !contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
          return {
            ok: false,
            httpStatus: response.status,
            finalUrl: response.url || normalizedUrl,
            html: '',
            error: `Skipped non-HTML content (${contentType.split(';')[0]})`,
          };
        }
        const html = await response.text();
        return {
          ok: true,
          httpStatus: response.status,
          finalUrl: response.url || normalizedUrl,
          html,
        };
      }

      // Retry on 5xx errors
      if (response.status >= 500 && attempt < MAX_RETRIES) {
        lastError = `HTTP ${response.status}`;
        await delay(400 * (attempt + 1));
        continue;
      }

      return {
        ok: false,
        httpStatus: response.status,
        finalUrl: response.url || normalizedUrl,
        html: '',
        error: `HTTP ${response.status} ${response.statusText}`.trim(),
      };
    } catch (err) {
      clearTimeout(timer);
      const message = err instanceof Error ? err.message : String(err);
      lastError = message.includes('abort') ? `Timeout after ${timeoutMs}ms` : message;

      if (attempt < MAX_RETRIES) {
        await delay(400 * (attempt + 1));
        continue;
      }
    }
  }

  return {
    ok: false,
    httpStatus: lastStatus,
    finalUrl: normalizedUrl,
    html: '',
    error: lastError,
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
