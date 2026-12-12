import { estimate, tool, toolResult } from '../src/estimate';

export const serverInfo = { name: 'london-receipt', version: '1.0.0' };
export const capabilities = { tools: {} };
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

function reply(value: unknown, status = 200) {
  return Response.json(value, { status, headers });
}

function rpc(input: unknown) {
  const message = input as { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: Record<string, unknown> };
  const id = typeof message?.id === 'string' || Number.isSafeInteger(message?.id) ? message.id : null;
  const base = { jsonrpc: '2.0', id };
  const error = (code: number, message: string) => reply({ ...base, error: { code, message } });
  if (message?.jsonrpc !== '2.0' || typeof message.method !== 'string') return error(-32600, 'Invalid request');
  if (!('id' in message)) return new Response(null, { status: 202 });
  if (id === null) return error(-32600, 'Invalid id');
  const result = (result: unknown) => reply({ ...base, result });
  const params = message.params;
  switch (message.method) {
    case 'initialize': {
      const versions = ['2025-11-25', '2025-06-18', '2025-03-26'];
      const protocolVersion = versions.find(v => v === params?.protocolVersion) ?? versions[0];
      return result({ protocolVersion, capabilities, serverInfo });
    }
    case 'ping': return result({});
    case 'tools/list': return result({ tools: [tool] });
    case 'tools/call':
      if (params?.name !== tool.name) return error(-32602, 'Unknown tool');
      return result(toolResult(params.arguments));
    default: return error(-32601, 'Method not found');
  }
}

export async function calculate(request: Request, url: URL) {
  const origin = request.headers.get('Origin');
  if (origin !== null && origin !== url.origin) return new Response(null, { status: 403 });
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return new Response(null, { status: 415 });
  }
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let size = 0, body = '';
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 8192) {
      await reader.cancel();
      return new Response(null, { status: 413 });
    }
    body += decoder.decode(value, { stream: true });
  }
  const mcp = url.pathname === '/mcp';
  let input: unknown;
  try { input = JSON.parse(body + decoder.decode()); }
  catch {
    return reply(mcp ? { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }
      : { error: 'Invalid JSON' }, 400);
  }
  if (mcp) return rpc(input);
  const result = estimate(input);
  return result ? reply(result) : reply({ error: 'Invalid offer. See /llms.txt.' }, 400);
}
