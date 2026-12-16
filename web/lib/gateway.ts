export const GATEWAY_BASE = 'https://ai-gateway.vercel.sh/v1';
export const EMBED_MODEL = process.env.EMBED_MODEL || 'openai/text-embedding-3-small';
export const CHAT_MODEL = process.env.CHAT_MODEL || 'openai/gpt-4.1-mini';

export function gatewayToken(): string | null {
  return process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || null;
}

export class GatewayError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function embedQuery(text: string): Promise<number[]> {
  const token = gatewayToken();
  if (!token) throw new GatewayError('Gateway sem credencial', 503, 'no_token');
  const res = await fetch(`${GATEWAY_BASE}/embeddings`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model: EMBED_MODEL, input: [text] }),
  });
  if (!res.ok) {
    let code: string | undefined;
    let detail = '';
    try {
      const data = await res.json();
      code = data?.error?.type;
      detail = data?.error?.message ?? JSON.stringify(data).slice(0, 200);
    } catch {
      detail = (await res.text()).slice(0, 200);
    }
    throw new GatewayError(detail || `HTTP ${res.status}`, res.status, code);
  }
  const data = await res.json();
  const vector = data?.data?.[0]?.embedding;
  if (!Array.isArray(vector)) throw new GatewayError('Resposta de embedding inválida', 502);
  return vector as number[];
}
