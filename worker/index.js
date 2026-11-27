/**
 * ShopForge admin portal - Worker entry point.
 *
 * Serves the Vite build from the ASSETS binding and proxies `/api/*` to the
 * live NestJS API, so the admin bundle only ever talks to its own origin and
 * CORS never applies.
 *
 * Override the upstream with a Worker variable:
 *   API_ORIGIN = https://your-api.example.com
 */
const DEFAULT_API_ORIGIN = 'https://nestjs-microservices-i780.onrender.com';

// Hop-by-hop and Cloudflare-specific headers that must not be forwarded.
const STRIP_REQUEST_HEADERS = [
  'host',
  'connection',
  'content-length',
  'accept-encoding',
  'cf-connecting-ip',
  'cf-ipcountry',
  'cf-ray',
  'cf-visitor',
  'cf-worker',
  'x-forwarded-proto',
  'x-real-ip',
];

// Let Cloudflare handle framing and compression for the proxied response.
const STRIP_RESPONSE_HEADERS = [
  'connection',
  'content-encoding',
  'content-length',
  'keep-alive',
  'transfer-encoding',
];

function isApiPath(pathname) {
  return pathname === '/api' || pathname.startsWith('/api/');
}

async function proxyToApi(request, env, url) {
  const origin = (env.API_ORIGIN || DEFAULT_API_ORIGIN).replace(/\/+$/, '');

  // Strip the /api prefix: /api/products -> https://api.../products
  const path = url.pathname.replace(/^\/api\/?/, '');
  const target = new URL(`${origin}/${path}`);
  target.search = url.search;

  const headers = new Headers(request.headers);
  for (const name of STRIP_REQUEST_HEADERS) headers.delete(name);

  const init = {
    method: request.method,
    headers,
    redirect: 'manual',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    // Buffer rather than stream: avoids runtime-specific `duplex` handling.
    const body = await request.arrayBuffer();
    if (body.byteLength > 0) init.body = body;
  }

  let upstream;
  try {
    upstream = await fetch(target.toString(), init);
  } catch {
    return new Response(
      JSON.stringify({ statusCode: 502, message: 'API upstream unreachable' }),
      {
        status: 502,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      },
    );
  }

  const responseHeaders = new Headers(upstream.headers);
  for (const name of STRIP_RESPONSE_HEADERS) responseHeaders.delete(name);

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (isApiPath(url.pathname)) {
      return proxyToApi(request, env, url);
    }

    // Static assets, including the SPA fallback for client-side routes.
    return env.ASSETS.fetch(request);
  },
};
