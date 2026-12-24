/**
 * Serverless proxy for Google Gemini API (Vercel / Netlify compatible).
 * Place this file at `api/gemini.js` next to `index.html`.
 *
 * Set your secret key in Vercel:
 * Project Settings -> Environment Variables -> Name: GEMINI_API_KEY
 */
export default async function handler(req, res) {
  // Only allow POST requests from the app
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Read the secret API key strictly from server environment variables
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server missing GEMINI_API_KEY environment variable' });
  }

  const model = 'gemini-3.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  // Speed up replies by keeping thinking minimal for conversational coaching
  const requestBody = {
    ...(req.body || {}),
    generationConfig: {
      ...(req.body?.generationConfig || {}),
      thinkingConfig: { thinkingBudget: 0 }
    }
  };

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      console.error('Gemini API error:', upstream.status, JSON.stringify(data));
    }
    return res.status(upstream.status).json(data);
  } catch (err) {
    console.error('Proxy error:', err);
    return res.status(500).json({
      error: 'Failed to reach Gemini API',
      details: err?.message || 'Unknown error'
    });
  }
}
