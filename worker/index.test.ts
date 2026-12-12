import { expect, test } from 'bun:test';
import { parseState, serializeState } from '../src/share-state';
import worker from './index';
import { cardPath } from './metadata';

const origin = 'https://receipt.example';
const template = Bun.file(new URL('../index.html', import.meta.url));
const env = {
  ASSETS: {
    async fetch(request: Request) {
      if (new URL(request.url).pathname !== '/') return new Response('No asset', { status: 404 });
      if (request.headers.get('If-None-Match') === '"shell"') return new Response(null, { status: 304 });
      return new Response(request.method === 'HEAD' ? null : await template.text(), {
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'ETag': '"shell"', 'Content-Length': String(template.size) },
      });
    },
  },
};
const ctx = { waitUntil() {} } as ExecutionContext;

test('action counts accept only empty same-origin posts to known paths', async () => {
  const send = (path: string, from = origin, body?: string) => worker.fetch(
    new Request(origin + '/events/' + path, { method: 'POST', headers: { Origin: from }, body }), env, ctx,
  );
  expect((await send('breakdown')).status).toBe(204);
  const empty = new Request(origin + '/events/compare', {
    method: 'POST', headers: { Origin: origin, 'Content-Length': '0' }, body: new Uint8Array(0),
  });
  expect((await worker.fetch(empty, env, ctx)).status).toBe(204);
  expect((await send('unknown')).status).toBe(404);
  expect((await send('compare?rent=5')).status).toBe(400);
  expect((await send('copy', 'https://other.example')).status).toBe(400);
  expect((await send('guide', origin, 'salary')).status).toBe(400);
});

test('analytics only measures production page loads and excludes offer fields from the script', async () => {
  const token = 'a'.repeat(32);
  const live = 'https://london.carlosmezquita.dev';
  const load = (host: string, value?: string) => worker.fetch(
    new Request(host + '/?s=87654&rent=3179&loan=2'), {...env, WEB_ANALYTICS_TOKEN: value}, ctx,
  );
  const response = await load(live, token);
  expect(response.headers.get('Referrer-Policy')).toBe('strict-origin');
  expect(response.headers.get('Content-Security-Policy')).toContain('https://cloudflareinsights.com/cdn-cgi/rum');
  const scripts = (await response.text()).match(/<script[^>]*data-cf-beacon[^>]*>/g);
  expect(scripts).toHaveLength(1);
  expect(scripts![0]).toContain(JSON.stringify({ token, spa: false }));
  expect(scripts![0]).not.toMatch(/87654|3179|loan/);
  for (const page of [await load(origin, token), await load(live), await load(live, "invalid'")]) {
    expect(await page.text()).not.toContain('cloudflareinsights.com');
    expect(page.headers.get('Referrer-Policy')).toBe('no-referrer');
  }
});

async function readShare(path: string) {
  const request = new Request(origin + path, {
    headers: { 'User-Agent': 'Twitterbot/1.0', 'If-None-Match': '"shell"' },
  });
  const page = await worker.fetch(request, env, ctx);
  expect(page.status).toBe(200);
  expect(page.headers.has('ETag')).toBe(false);
  expect(page.headers.has('Content-Length')).toBe(false);
  expect(page.headers.get('Cache-Control')).toContain('no-store');
  expect(page.headers.get('Referrer-Policy')).toBe('no-referrer');
  expect(page.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
  expect(page.headers.get('Content-Security-Policy')).toContain("default-src 'self'");
  expect(page.headers.get('X-Content-Type-Options')).toBe('nosniff');
  const tags: Record<string, string | null> = {};
  await new HTMLRewriter()
    .on('head meta', {
      element(element) {
        const key = element.getAttribute('property') ?? element.getAttribute('name');
        if (key) tags[key] = element.getAttribute('content');
      },
    })
    .on('head link[rel="canonical"]', { element(element) { tags.canonical = element.getAttribute('href'); } })
    .transform(page).text();
  for (const key of ['title', 'description', 'image', 'image:alt']) {
    expect(tags['twitter:' + key]).toBe(tags['og:' + key]);
  }
  expect(tags.description).toBe(tags['og:description']);
  expect(tags.canonical).toBe('https://london.carlosmezquita.dev/');
  return tags;
}

test('only the clean homepage is indexable and agents can read both estimates without JS', async () => {
  const home = await worker.fetch(new Request(origin), env, ctx);
  expect(home.headers.has('X-Robots-Tag')).toBe(false);
  const res = await worker.fetch(new Request(origin + '/?s=65000&rent=1255&cmp=1&s2=80000&rent2=2015'), env, ctx);
  expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
  const html = await res.text();
  const json = html.match(/id="monthly-estimate" type="application\/json">([^<]+)/)![1];
  expect(JSON.parse(json)).toMatchObject({ a: {left: 258645}, b: {left: 255145} });
  expect(html.match(/<noscript>([\s\S]*?)<\/noscript>/)![1]).toContain('£35 more a month with A');
});

test('the short comparison link opens the two offers from the launch video', async () => {
  const response = await worker.fetch(new Request(origin + '/compare'), env, ctx);
  expect(response.status).toBe(302);
  const target = new URL(response.headers.get('Location')!);
  expect(target.origin).toBe(origin);
  const tags = await readShare(target.pathname + target.search);
  expect(tags['og:title']).toBe('£65,000 vs £80,000 · £35 more a month with A');
  expect(tags['og:description']).toContain('£2,586.45 for A and £2,551.45 for B');
});

test('a crawler sees the shared salary, monthly net pay and balance in the initial document', async () => {
  const tags = await readShare('/?s=150000');
  expect(tags['og:title']).toContain('£150,000');
  expect(tags['og:title']).toContain('£5,927.20');
  expect(tags['og:description']).toContain('£7,607.20');
  expect(tags['og:image:alt']).toContain('£1,500 rent');
  const expected = '?s=150000&v=none&p=0&r=2026&cmp=0';
  expect(tags['og:url']).toBe(origin + '/' + expected);
  expect(tags['og:image']).toBe(origin + cardPath + expected);
});

test('both independent offers appear in a comparison preview with a canonical image address', async () => {
  const query = '?s=85000.55&p=2000.99&v=small-3yr&r=2029&cmp=1&s2=150000&v2=student-3yr&p2=0&r2=2026';
  const tags = await readShare('/index.html' + query + '&utm_source=unrelated');
  const normalized = '?' + serializeState(parseState(query));
  expect(tags['og:url']).toBe(origin + '/' + normalized);
  expect(tags['og:image']).toBe(origin + cardPath + normalized);
  expect(tags['og:title']).toBe('£85,000.55 vs £150,000 · £2,715.77 more a month with B');
  for (const total of ['£3,211.43', '£5,927.20']) {
    expect(tags['og:description']).toContain(total);
    expect(tags['og:image:alt']).toContain(total);
  }
  const changed = await readShare('/' + query.replace('v2=student-3yr', 'v2=none'));
  expect(changed['og:image']).not.toBe(tags['og:image']);
});

test('zero and malformed legacy inputs follow the same fallbacks as the calculator', async () => {
  const tags = await readShare('/?s=0&p=999&v=bad&r=bad&cmp=1&s2=0.01&extra=example');
  expect(tags['og:title']).toContain('£0 vs £0.01 · Same monthly balance');
  expect(tags['twitter:creator']).toBe('@jcarlosmez');
  expect(tags['twitter:card']).toBe('summary_large_image');
  expect((await readShare('/?s=0'))['og:title']).toContain('£1,680 short a month');
  expect(tags['og:image']).toBe(origin + cardPath + '?s=0&v=none&p=0&r=2026&cmp=1&s2=0.01&v2=none&p2=0&r2=2026');
  const single = await readShare('/?s=150000&s2=0.01&cmp=false');
  expect(single['og:image']).not.toContain('s2=');
});

test('HEAD avoids rendering, unsupported methods get 405, and unknown assets pass through', async () => {
  for (const path of ['/?s=99000', cardPath + '?s=99000']) {
    const res = await worker.fetch(new Request(origin + path, { method: 'HEAD' }), env, ctx);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('');
  }
  const post = await worker.fetch(new Request(origin + cardPath, { method: 'POST' }), env, ctx);
  expect(post.status).toBe(405);
  expect(post.headers.get('Allow')).toBe('GET, HEAD');
  const missing = await worker.fetch(new Request(origin + '/missing-image.png'), env, ctx);
  expect(missing.status).toBe(404);
  expect(await missing.text()).toBe('No asset');
});
