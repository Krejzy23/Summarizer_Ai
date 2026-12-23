/* eslint-env node */
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

// Best-effort limit: the memory is per server instance and resets on cold start.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 5;
const hits = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  if (hits.size > 1000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) return true;
  hits.set(ip, [...recent, now]);
  return false;
}

export default async function handler(req, res) {
  const { url } = req.query;
  if (typeof url !== 'string' || url.length > 2000 || !/^https?:\/\/\S+$/i.test(url)) {
    return res.status(400).json({ error: 'Invalid article URL.' });
  }

  const ip = req.headers?.['x-real-ip'] || req.headers?.['x-forwarded-for'] || 'unknown';
  if (isRateLimited(ip)) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Too many requests. Try again in a minute.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not set on the server.' });
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Summarize the article at this URL in 3 short paragraphs, in the article's language. Plain text only. ${url}`,
            }],
          }],
          tools: [{ url_context: {} }],
        }),
      },
    );
    const data = await response.json();
    if (!response.ok) {
      console.error('Gemini error', response.status, data?.error?.message);
      return res.status(502).json({ error: data?.error?.message || 'Gemini request failed.' });
    }

    const candidate = data.candidates?.[0];
    const meta = candidate?.urlContextMetadata ?? candidate?.url_context_metadata;
    const pages = meta?.urlMetadata ?? meta?.url_metadata ?? [];
    const loaded = pages.some(
      (p) => (p.urlRetrievalStatus ?? p.url_retrieval_status) === 'URL_RETRIEVAL_STATUS_SUCCESS',
    );
    const summary = candidate?.content?.parts?.map((p) => p.text || '').join('').trim();

    // Without the page content the model could invent a summary from the URL alone.
    if (!loaded || !summary) {
      return res.status(422).json({ error: 'Could not read this article (paywall or blocked page?).' });
    }
    return res.status(200).json({ summary });
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: 'Summarization failed.' });
  }
}