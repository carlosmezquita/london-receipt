import { tool } from '../src/estimate';
import { capabilities, serverInfo } from './rpc';
import { receiptMetadata } from './metadata';
import { parseState } from '../src/share-state';

const host = 'london.carlosmezquita.dev';
const root = 'https://' + host;
const skillPath = '/.well-known/agent-skills/london-pay/SKILL.md';
const skill = `---
name: london-pay
description: Estimate monthly take-home pay and money left after rent and travel for one or two London offers.
---

Use estimate_london_pay in the browser for local calculations. Only submit figures
to a remote server with the user's permission. No identifying information is needed.

Supply offer a and optionally b. Each needs salary (annual gross), rent (monthly
share) and travel (monthly), all in pounds. Ask for missing values.

Example input

    {"a":{"salary":65000,"rent":1255,"travel":180},"b":{"salary":80000,"rent":2015,"travel":180}}

Divide returned pence by 100. A negative differenceBMinusA favours A. The example
leaves A £35 more per month. State the assumptions: England 2026/27, standard tax
and employee NI, no pension or loan deductions. Other bills are excluded.
See [assumptions](https://london.carlosmezquita.dev/uk-salary-and-benefits.md).
`;

export const links = [
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</openapi.json>; rel="service-desc"; type="application/vnd.oai.openapi+json"',
  '</llms.txt>; rel="service-doc"',
  '</.well-known/ai-catalog.json>; rel="alternate"; type="application/json"',
].join(', ');

const card = '/.well-known/mcp/server-card.json';
const resources = new Map<string, unknown>([
  ['/health', { status: 'ok' }],
  ['/openapi.json', {
    openapi: '3.1.0', info: { title: 'London Receipt', version: serverInfo.version },
    servers: [{ url: root }],
    paths: { '/api/estimate': { post: {
      operationId: tool.name, description: tool.description,
      requestBody: { required: true, content: { 'application/json': { schema: tool.inputSchema } } },
      responses: { '200': { description: 'Monthly integer pence for a and optional b, including differenceBMinusA.' },
        '400': { description: 'Invalid offer' } },
    } } },
  }],
  ['/.well-known/api-catalog', {
    linkset: [{
      anchor: root + '/api/estimate',
      'service-desc': [{ href: root + '/openapi.json', type: 'application/vnd.oai.openapi+json' }],
      'service-doc': [{ href: root + '/llms.txt', type: 'text/plain' }],
      status: [{ href: root + '/health', type: 'application/json' }],
    }],
  }],
  [card, {
    serverInfo, capabilities, endpoint: root + '/mcp',
    transport: { type: 'streamable-http', endpoint: root + '/mcp' }, tools: [tool],
  }],
  ['/.well-known/ai-catalog.json', {
    specVersion: '1.0', host: { displayName: 'London Receipt', identifier: 'did:web:' + host },
    entries: [{
      identifier: 'urn:air:' + host + ':server:london-pay', displayName: 'London pay calculator',
      type: 'application/mcp-server-card+json', url: root + card,
      representativeQueries: ['What is my monthly take-home in London?', 'Which offer leaves more after rent and travel?'],
    }],
  }],
]);

async function skillIndex() {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(skill));
  const hex = Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
  return {
    $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
    skills: [{ name: 'london-pay', type: 'skill-md', description: tool.description, url: skillPath, digest: 'sha256:' + hex }],
  };
}

const pages = [
  ['Salary calculator', '/', 'pay offers take home tax monthly national insurance student loan pension'],
  ['Compare two offers', '/compare', 'difference transport rent travel gross cost of living'],
  ['London salary and benefits guide', '/uk-salary-and-benefits.md', 'engineer jobs visa sponsorship Hackney Lewisham rents tax pension'],
  ['Calculator API', '/llms.txt', 'agent skill WebMCP JSON API estimate tools'],
];

function search(query: string) {
  const words = new Set(query.toLowerCase().match(/[a-z0-9]+/g));
  const matches = pages.map(([title, path, keywords]) => ({
    link: '- [' + title + '](' + root + path + ')',
    score: (title + ' ' + keywords).toLowerCase().split(' ').filter(word => words.has(word)).length,
  })).filter(item => item.score).sort((a,b) => b.score - a.score);
  return '# Search results for: "' + query.replace(/[^a-z0-9 £-]/gi, ' ') + '"\n\n' +
    (matches.map(m => m.link).join('\n') || 'No matches. Try salary, rent or visa.');
}

export function prefersMarkdown(accept: string) {
  let markdown = 0, html = 0;
  for (const item of accept.toLowerCase().split(',')) {
    const [type, ...params] = item.trim().split(';').map(s => s.trim());
    const q = Number(params.find(s => s.startsWith('q='))?.slice(2) ?? 1);
    if (type === 'text/markdown') markdown = q;
    if (type === 'text/html') html = q;
  }
  return markdown > 0 && markdown >= html;
}

export function markdown(url: URL) {
  const { title, description } = receiptMetadata(parseState(url.search), root);
  return `---
agent:
  endpoint: "${root}/.well-known/search?q={query}"
  method: GET
  instructions: "Search the calculator and guides by topic."
  documentation: "${root}/llms.txt"
---

# London Receipt

## ${title}

${description}

Estimates for England, 2026/27. Council tax, bills and food are excluded.

[Calculator](${root}/) · [Sources](${root}/uk-salary-and-benefits.md) · [API](${root}/llms.txt)
`;
}

export async function discover(request: Request, url: URL) {
  const path = url.pathname;
  const headers = new Headers({ 'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff' });
  let type = 'application/json', data = resources.get(path);
  if (path === '/.well-known/agent-skills/index.json') data = await skillIndex();
  if (path === '/.well-known/api-catalog') type = 'application/linkset+json';
  if (path === '/openapi.json') type = 'application/vnd.oai.openapi+json';
  if (path === skillPath) { type = 'text/markdown'; data = skill; }
  if (path === '/.well-known/search') {
    type = 'text/markdown';
    headers.set('Accept-Query', 'q');
    headers.set('Cache-Control', 'no-store');
    headers.set('X-Robots-Tag', 'noindex');
    data = search((url.searchParams.get('q') ?? '').slice(0, 160));
  }
  if (!data) return null;
  if (!['GET','HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  headers.set('Content-Type', type + '; charset=utf-8');
  const body = typeof data === 'string' ? data : JSON.stringify(data);
  return new Response(request.method === 'HEAD' ? null : body, { headers });
}
