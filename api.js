// netlify/functions/api.js
// Intercepts /api/* directly via export const config (no redirect needed)
// Path is available as url.pathname = /api/campaigns, /api/accounts, etc.

const INSTANTLY_BASE = 'https://api.instantly.ai/api/v2';

export default async (request, context) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  const API_KEY = Netlify.env.get('INSTANTLY_API_KEY') || '';
  if (!API_KEY) {
    return new Response(JSON.stringify({
      error: 'INSTANTLY_API_KEY not configured. Go to Netlify → Site settings → Environment variables and add it.'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  const url = new URL(request.url);

  // url.pathname = /api/campaigns  or  /api/campaigns/analytics  etc.
  // Strip the leading /api to get the Instantly v2 path
  const apiPath = url.pathname.replace(/^\/api/, '') || '/';

  const targetUrl = `${INSTANTLY_BASE}${apiPath}${url.search}`;
  console.log(`[proxy] ${request.method} ${url.pathname} → ${targetUrl}`);

  let body = undefined;
  if (request.method === 'POST') body = await request.text();

  try {
    const resp = await fetch(targetUrl, {
      method: request.method,
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body,
    });

    const text = await resp.text();
    console.log(`[proxy] ← ${resp.status}`);

    return new Response(text, {
      status: resp.status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
};

// This tells Netlify to intercept /api/* at the edge — no redirect needed
export const config = { path: '/api/*' };
