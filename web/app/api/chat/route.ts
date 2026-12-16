import { NextRequest } from 'next/server';
import { CHAT_MODEL, GATEWAY_BASE, gatewayToken } from '@/lib/gateway';
import { getDict, resolveLocale, type Dict } from '@/lib/i18n';
import { buildContext, retrieveContext, SYSTEM_PROMPT, toCitations } from '@/lib/rag';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type ChatMessage = { role: 'user' | 'assistant'; content: string };

function jsonError(status: number, code: string, error: string) {
  return Response.json({ error, code }, { status });
}

function friendlyGatewayError(status: number, code: string | undefined, t: Dict['chat']['errors']): string {
  if (code === 'customer_verification_required') return t.cardRequired;
  if (status === 401 || status === 403) return t.gatewayAuth;
  if (status === 429) return t.rateLimit;
  if (code === 'insufficient_credits' || code === 'budget_exceeded') return t.credits;
  return t.unavailable(status);
}

export async function POST(req: NextRequest) {
  let body: { messages?: unknown; locale?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonError(400, 'bad_request', getDict('pt').chat.errors.badRequest);
  }
  const locale = resolveLocale(typeof body?.locale === 'string' ? body.locale : undefined);
  const t = getDict(locale).chat.errors;

  const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
  const history: ChatMessage[] = [];
  for (const m of rawMessages.slice(-8)) {
    if (!m || typeof m !== 'object') continue;
    const role = (m as { role?: unknown }).role;
    const content = (m as { content?: unknown }).content;
    if ((role === 'user' || role === 'assistant') && typeof content === 'string' && content.trim()) {
      history.push({ role, content: content.trim().slice(0, 4000) });
    }
  }
  const last = history[history.length - 1];
  if (!last || last.role !== 'user') return jsonError(400, 'bad_request', t.invalidQuestion);
  if (last.content.length < 2 || last.content.length > 1500) {
    return jsonError(400, 'bad_request', t.invalidQuestion);
  }

  const token = gatewayToken();
  if (!token) return jsonError(503, 'no_token', t.noToken);

  let context = '';
  let citations: ReturnType<typeof toCitations> = [];
  let method = 'lexical';
  try {
    const retrieval = await retrieveContext(last.content, 7);
    citations = toCitations(retrieval.chunks);
    context = buildContext(retrieval.chunks);
    method = retrieval.method;
  } catch (err) {
    console.error('[chat] retrieval failed:', err);
    return jsonError(500, 'retrieval_failed', t.retrievalFailed);
  }

  const system = `${SYSTEM_PROMPT}\n\nCORPUS EXCERPTS:\n${context || '(no relevant excerpts found)'}`;

  let upstream: Response;
  try {
    upstream = await fetch(`${GATEWAY_BASE}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: CHAT_MODEL,
        stream: true,
        temperature: 0.2,
        max_tokens: 900,
        messages: [{ role: 'system', content: system }, ...history],
      }),
    });
  } catch (err) {
    console.error('[chat] upstream fetch failed:', err);
    return jsonError(502, 'gateway_unreachable', t.unreachable);
  }

  if (!upstream.ok || !upstream.body) {
    let code: string | undefined;
    let detail = '';
    try {
      const data = await upstream.json();
      code = data?.error?.type ?? data?.error?.code;
      detail = data?.error?.message ?? JSON.stringify(data).slice(0, 300);
    } catch {
      detail = (await upstream.text().catch(() => '')).slice(0, 300);
    }
    console.warn('[chat] gateway error', upstream.status, code, detail.slice(0, 200));
    const status = upstream.status === 429 ? 429 : 503;
    return jsonError(status, code || `gateway_http_${upstream.status}`, friendlyGatewayError(upstream.status, code, t));
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      };
      send({ type: 'sources', sources: citations, method });
      let buffer = '';
      try {
        const reader = upstream.body!.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let idx: number;
          while ((idx = buffer.indexOf('\n')) !== -1) {
            const line = buffer.slice(0, idx).trim();
            buffer = buffer.slice(idx + 1);
            if (!line.startsWith('data:')) continue;
            const payload = line.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;
            try {
              const parsed = JSON.parse(payload);
              const delta = parsed?.choices?.[0]?.delta?.content;
              if (typeof delta === 'string' && delta) send({ type: 'delta', text: delta });
            } catch {
              // ignore keep-alive / partial fragments
            }
          }
        }
        send({ type: 'done' });
      } catch (err) {
        console.error('[chat] stream interrupted:', err);
        send({ type: 'error', error: t.interrupted });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
