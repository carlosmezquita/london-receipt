import { parseState } from '../src/share-state';
import { cardPath, cardURL, receiptMetadata } from './metadata';
import { renderCard } from './render-card';
import { events } from '../src/event-names';
import { calculate } from './rpc';
import { discover, links, markdown, prefersMarkdown } from './discovery';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  WEB_ANALYTICS_TOKEN?: string;
}

async function serveCard(request: Request, url: URL, env: Env, ctx: ExecutionContext) {
  const headers = {
    'Content-Type': 'image/png',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  };
  if (request.method === 'HEAD') return new Response(null, { headers });

  const state = parseState(url.search);
  const cacheKey = new Request(cardURL(state, url.origin));
  const cache = caches.default;
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const bytes = await renderCard(state, env.ASSETS, url.origin);
  const response = new Response(bytes, { headers });
  ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}

async function servePage(request: Request, url: URL, env: Env) {
  // A validator for the unmodified shell must never produce a 304 for a share.
  const shell = await env.ASSETS.fetch(new Request(new URL('/', url), { method: request.method }));
  if (shell.status !== 200 || !shell.headers.get('Content-Type')?.includes('text/html')) return shell;

  const headers = new Headers(shell.headers);
  for (const header of ['ETag', 'Last-Modified', 'Content-Length', 'Content-Encoding', 'Content-Range', 'Accept-Ranges']) {
    headers.delete(header);
  }
  headers.set('Cache-Control', 'private, no-store');
  headers.set('Link', links);
  headers.append('Vary', 'Accept');
  if (url.search) headers.set('X-Robots-Tag', 'noindex');
  if (prefersMarkdown(request.headers.get('Accept') ?? '')) {
    headers.set('Content-Type', 'text/markdown; charset=utf-8');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'no-referrer');
    return new Response(request.method === 'HEAD' ? null : markdown(url), { headers });
  }
  const token = env.WEB_ANALYTICS_TOKEN;
  const analytics = url.origin === 'https://london.carlosmezquita.dev'
    && token && /^[a-f0-9]{32}$/.test(token);
  headers.set('Content-Security-Policy', [
    "default-src 'self'", "base-uri 'none'", "object-src 'none'",
    "frame-ancestors 'none'", "form-action 'none'", "img-src 'self' data:",
    ...(analytics ? [
      "script-src 'self' https://static.cloudflareinsights.com/beacon.min.js",
      "connect-src 'self' https://cloudflareinsights.com/cdn-cgi/rum",
    ] : []),
  ].join('; '));
  headers.set('Referrer-Policy', analytics ? 'strict-origin' : 'no-referrer');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  const response = new Response(shell.body, { headers });
  if (request.method === 'HEAD') return response;

  const meta = receiptMetadata(parseState(url.search), url.origin);
  const values: Record<string, string> = {
    'description': meta.description,
    'og:title': meta.title,
    'og:description': meta.description,
    'og:url': meta.url,
    'og:image': meta.image,
    'og:image:alt': meta.alt,
    'twitter:title': meta.title,
    'twitter:description': meta.description,
    'twitter:image': meta.image,
    'twitter:image:alt': meta.alt,
  };
  const rewriter = new HTMLRewriter();
  if (analytics) {
    // History updates reflect calculator edits, not page views.
    const config = JSON.stringify({ token, spa: false });
    rewriter.on('body', {
      element(element) {
        element.append(`<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${config}'></script>`, { html: true });
      },
    });
  }
  return rewriter
    .on('head meta', {
      element(element) {
        const key = element.getAttribute('property') ?? element.getAttribute('name');
        if (key && Object.hasOwn(values, key)) element.setAttribute('content', values[key]);
      },
    })
    .on('noscript', {
      element(element) { element.append(meta.alt); },
    })
    .on('#monthly-estimate', {
      element(element) { element.setInnerContent(JSON.stringify(meta.estimate)); },
    })
    .transform(response);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/estimate' || url.pathname === '/mcp') return calculate(request, url);
    if (url.pathname.startsWith('/.well-known/') || url.pathname === '/openapi.json' || url.pathname === '/health') {
      return await discover(request, url) ?? env.ASSETS.fetch(request);
    }
    if (url.pathname.startsWith('/events/')) {
      if (!events.some(name => url.pathname === '/events/' + name)) return new Response(null, { status: 404 });
      if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
      if (request.headers.get('Origin') !== url.origin || url.search) return new Response(null, { status: 400 });
      // Workers can expose an empty POST as a stream even with Content-Length: 0.
      if (request.body && request.headers.get('Content-Length') !== '0') return new Response(null, { status: 400 });
      return new Response(null, { status: 204 });
    }
    if (!['/', '/index.html', '/compare', cardPath, '/og/london-v4.png', '/og/london-v3.png', '/og/offer-v2.png'].includes(url.pathname)) return env.ASSETS.fetch(request);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    if (url.pathname === '/compare') {
      const example = '/?s=65000&rent=1255&travel=180&cmp=1&s2=80000&rent2=2015&travel2=180';
      return Response.redirect(new URL(example, url).href, 302);
    }
    if (url.pathname.endsWith('.png')) return serveCard(request, url, env, ctx);
    return servePage(request, url, env);
  },
};
