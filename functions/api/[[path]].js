/**
 * Same-origin API proxy for the ShopForge admin portal.
 *
 * Cloudflare Pages deploys this as a Worker that only runs for `/api/*`
 * (see public/_routes.json). The browser calls `/api/products`, this strips
 * the `/api` prefix and forwards the request to the live NestJS API, so the
 * admin bundle never makes a cross-origin request and CORS never applies.
 *
 * Override the upstream with a Pages environment variable:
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

export async function onRequest(context) {
  const { request, env, params } = context;
  const origin = (env.API_ORIGIN || DEFAULT_API_ORIGIN).replace(/\/+$/, '');

  // `[[path]]` is an optional catch-all, so params.path is a string array.
  const segments = params.path;
  const path = Array.isArray(segments) ? segments.join('/') : segments || '';

  const incoming = new URL(request.url);
  const target = new URL(`${origin}/${path}`);
  target.search = incoming.search;

  const headers = new Headers(request.headers);
  for (const name of STRIP_REQUEST_HEADERS) headers.delete(name);

  const init = {
    method: request.method,
    headers,
    redirect: 'manual',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    // Buffer the body instead of forwarding the stream: Workers and Node
    // disagree on whether a streamed body needs `duplex: 'half'`, and an
    // ArrayBuffer behaves the same in both. Admin payloads are small.
    const body = await request.arrayBuffer();
    if (body.byteLength > 0) init.body = body;
  }

  let upstream;
  try {
    upstream = await fetch(target.toString(), init);
  } catch {
    return new Response(
      JSON.stringify({
        statusCode: 502,
        message: 'API upstream unreachable',
      }),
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
