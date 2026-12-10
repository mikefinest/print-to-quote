// Optional Serverless Backend Endpoint (Vercel / Node.js compatible)
// Keeps AI API keys server-side via environment variables (.env) when deployed with a Node backend.
// Strict rule: ONLY extracts printed blueprint specs — never returns setup_minutes or cycle_minutes.

const STRICT_PROMPT = `Extract ONLY specifications explicitly printed on this CNC engineering drawing.
NEVER guess setup minutes, cycle minutes, or prices. Return pure JSON with keys:
partName, partNumber, revision, customerName, material, stockDimensions, tolerances, surfaceFinish, finish, notes.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { imageDataUrl, extractedText = '', provider = 'openai' } = req.body || {};
    if (!imageDataUrl) {
      return res.status(400).json({ error: 'Missing imageDataUrl' });
    }

    if (provider === 'gemini' && process.env.GEMINI_API_KEY) {
      const [meta, base64Data] = imageDataUrl.split(',');
      const mimeType = meta.match(/data:(.*?);/)?.[1] || 'image/png';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: `${STRICT_PROMPT}\n${extractedText.slice(0, 3000)}` },
                { inline_data: { mime_type: mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: { temperature: 0, responseMimeType: 'application/json' },
        }),
      });
      const json = await r.json();
      const raw = json.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      return res.status(200).json({ extracted: JSON.parse(raw), provider: 'gemini' });
    }

    if (provider === 'anthropic' && process.env.ANTHROPIC_API_KEY) {
      const [meta, base64Data] = imageDataUrl.split(',');
      const mimeType = meta.match(/data:(.*?);/)?.[1] || 'image/png';
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1024,
          temperature: 0,
          system: STRICT_PROMPT,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'image', source: { type: 'base64', media_type: mimeType, data: base64Data } },
                { type: 'text', text: extractedText.slice(0, 3000) || 'Extract printed specs.' },
              ],
            },
          ],
        }),
      });
      const json = await r.json();
      const raw = json.content?.[0]?.text || '{}';
      return res.status(200).json({ extracted: JSON.parse(raw), provider: 'anthropic' });
    }

    if (process.env.OPENAI_API_KEY) {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          temperature: 0,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: STRICT_PROMPT },
            {
              role: 'user',
              content: [
                { type: 'text', text: extractedText.slice(0, 3000) || 'Extract printed specs.' },
                { type: 'image_url', image_url: { url: imageDataUrl, detail: 'high' } },
              ],
            },
          ],
        }),
      });
      const json = await r.json();
      const raw = json.choices?.[0]?.message?.content || '{}';
      return res.status(200).json({ extracted: JSON.parse(raw), provider: 'openai' });
    }

    return res.status(400).json({ error: 'No server-side AI API key configured in environment.' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Extraction failed' });
  }
}
