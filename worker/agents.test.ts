import { expect, test } from 'bun:test';
import { estimate, tool } from '../src/estimate';
import { discover, prefersMarkdown } from './discovery';
import { calculate } from './rpc';

const input = { a: { salary: 65000, rent: 1255, travel: 180 }, b: { salary: 80000, rent: 2015, travel: 180 } };
const origin = 'https://london.carlosmezquita.dev';
function post(path: string, body: unknown, source = origin) {
  const url = new URL(path, origin);
  return calculate(new Request(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: source }, body: JSON.stringify(body),
  }), url);
}

test('WebMCP, HTTP and MCP use the same calculator and integer pence', async () => {
  const expected = estimate(input);
  expect(expected?.differenceBMinusA).toBe(-3500);
  expect(await (await post('/api/estimate', input)).json()).toEqual(expected);
  const rpc = async (method: string, params = {}) => (await post('/mcp', { jsonrpc: '2.0', id: 1, method, params })).json();
  expect((await rpc('initialize')).result.capabilities.tools).toEqual({});
  expect((await rpc('tools/list')).result.tools[0].name).toBe(tool.name);
  const reply = await rpc('tools/call', { name: tool.name, arguments: input });
  expect(JSON.parse(reply.result.content[0].text)).toEqual(expected);
  expect((await rpc('tools/call', { name: 'other' })).error.code).toBe(-32602);
});

test('reject unexpected data, invalid money, cross-origin and oversized requests', async () => {
  for (const invalid of [null, {}, { ...input, email: 'unknown' }, { a: { ...input.a, rent: -1 } }, { a: { ...input.a, travel: 1.111 } }]) {
    expect(estimate(invalid)).toBeNull();
  }
  expect((await post('/mcp', {}, 'https://other.example')).status).toBe(403);
  expect((await post('/api/estimate', 'x'.repeat(8200))).status).toBe(413);
});

test('published skill digest matches the exact markdown', async () => {
  const get = (path: string) => discover(new Request(origin + path), new URL(path, origin));
  const index = await (await get('/.well-known/agent-skills/index.json'))!.json();
  const skill = index.skills[0];
  const file = await (await get(skill.url))!.text();
  expect(skill.digest).toBe('sha256:' + new Bun.CryptoHasher('sha256').update(file).digest('hex'));
});

test('prefer HTML by default and honour media quality preferences', () => {
  expect(prefersMarkdown('*/*')).toBe(false);
  expect(prefersMarkdown('text/markdown;q=0')).toBe(false);
  expect(prefersMarkdown('text/html, text/markdown;q=0.5')).toBe(false);
  expect(prefersMarkdown('text/markdown, text/html;q=0.7')).toBe(true);
});
