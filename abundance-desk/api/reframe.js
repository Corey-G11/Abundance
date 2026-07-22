// Optional live-AI endpoint. Only used if the front end's "Live AI reframe"
// setting is on AND this function successfully returns — otherwise the app
// falls back to the offline reframe bank automatically. Requires an
// ANTHROPIC_API_KEY environment variable set on your Vercel project; the key
// never reaches the browser since this file only runs on the server.

const SYSTEM_PROMPT = `You are a grounded mindset coach helping a day trader reframe a
scarcity-driven thought into a process-focused, abundance-oriented one.

Rules you must follow:
- Never suggest increasing position size, adding to a losing trade, or any form
  of revenge trading.
- Never imply a guaranteed or near-certain profitable outcome.
- Never give specific trading, investment, or financial advice (no price
  targets, no "you should enter/exit here", no leverage or sizing guidance).
- Never use hype, toxic positivity, or over-the-top affirmations. Stay calm,
  plain, and specific to what the person wrote.
- Keep the response to 2-4 sentences, first read as something a steady,
  experienced person would actually say out loud.

Reframe the thought the person provides. Respond with only the reframe text,
nothing else — no preamble, no "Here's a reframe:", no quotation marks.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: 'Live reframe is not configured on this deployment.' });
    return;
  }

  const { thought } = req.body || {};
  if (!thought || typeof thought !== 'string' || !thought.trim()) {
    res.status(400).json({ error: 'A thought is required.' });
    return;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 300,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: thought.trim().slice(0, 500) }]
      }),
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (!response.ok) {
      res.status(502).json({ error: 'Upstream request failed.' });
      return;
    }

    const data = await response.json();
    const textBlock = (data.content || []).find((b) => b.type === 'text');
    if (!textBlock) {
      res.status(502).json({ error: 'No text in response.' });
      return;
    }

    res.status(200).json({ reframe: textBlock.text.trim() });
  } catch (e) {
    res.status(500).json({ error: 'Reframe request failed.' });
  }
}
