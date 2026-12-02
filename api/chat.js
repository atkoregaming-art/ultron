const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
const clients = new Map();

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export default async function handler(request) {
  if (request.method !== 'POST') return json(405, { error: 'Use POST for chat requests.' });
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (origin && host && new URL(origin).host !== host) return json(403, { error: 'Request origin was rejected.' });
  if (!process.env.GEMINI_API_KEY) return json(503, { error: 'Gemini is not configured yet. The site owner must add a server API key.' });
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const now = Date.now();
  const bucket = clients.get(ip);
  if (bucket && now - bucket.start < WINDOW_MS && bucket.count >= MAX_REQUESTS) {
    return json(429, { error: 'Too many requests. Please wait a minute and try again.' });
  }
  if (!bucket || now - bucket.start >= WINDOW_MS) clients.set(ip, { start: now, count: 1 });
  else bucket.count += 1;
  if (clients.size > 5000) for (const [key, value] of clients) if (now - value.start >= WINDOW_MS) clients.delete(key);
  let data;
  try { data = await request.json(); } catch { return json(400, { error: 'Request body must be valid JSON.' }); }
  if (!data || typeof data.message !== 'string' || data.message.trim().length < 1 || data.message.length > 4000 || typeof data.instructions !== 'string' || data.instructions.length > 8000) {
    return json(400, { error: 'Message must be 1–4,000 characters and instructions up to 8,000 characters.' });
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);
  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
      method: 'POST', signal: controller.signal,
      headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: `${data.instructions ? `Apply these private user instructions where relevant:\n${data.instructions}\n\n` : ''}User message:\n${data.message.trim()}` }] }] }),
    });
    if (!response.ok) return json(502, { error: 'Gemini could not answer this request. Please try again later.' });
    const result = await response.json();
    const answer = result.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
    if (!answer) return json(502, { error: 'Gemini returned no text. Please try again.' });
    return json(200, { answer });
  } catch {
    return json(502, { error: 'Gemini is temporarily unavailable. Please try again later.' });
  } finally { clearTimeout(timeout); }
}
