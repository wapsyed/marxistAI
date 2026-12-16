'use client';

import Link from 'next/link';
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { authorName, formatNumber, formatYear } from '@/lib/format';

type Source = {
  n: number;
  id: number;
  title: string;
  author: string;
  lang: string;
  year: number | null;
  url: string;
  pageUrl: string;
  score: number;
};

type Msg = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
  streaming?: boolean;
  error?: boolean;
  method?: string;
};

const SUGGESTIONS = [
  {
    label: 'Conceito',
    text: 'O que é a mais-valia em O Capital, de Marx?',
  },
  {
    label: 'Manifesto',
    text: 'Como o Manifesto Comunista descreve a relação entre burguesia e proletariado?',
  },
  {
    label: 'Estado',
    text: 'O que Lenin defende em O Estado e a Revolução sobre a tomada do poder?',
  },
  {
    label: 'Método',
    text: 'O que Marx e Engels entendem por materialismo histórico?',
  },
];

function RichText({ text, sources }: { text: string; sources?: Source[] }) {
  const paragraphs = text.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const byN = new Map((sources ?? []).map((s) => [s.n, s]));
  return (
    <>
      {paragraphs.map((p, pi) => (
        <p key={pi}>
          {p.split(/(\*\*[^*]+\*\*|\[\d+\])/g).map((part, i) => {
            if (!part) return null;
            const bold = part.match(/^\*\*([^*]+)\*\*$/);
            if (bold) return <strong key={i}>{bold[1]}</strong>;
            const cite = part.match(/^\[(\d+)\]$/);
            if (cite) {
              const n = Number(cite[1]);
              const src = byN.get(n);
              if (src) {
                return (
                  <a
                    key={i}
                    className="cite"
                    href={src.pageUrl}
                    title={`${src.title} — ${authorName(src.author)}`}
                  >
                    [{n}]
                  </a>
                );
              }
              return <sup key={i} className="cite-missing">[{n}]</sup>;
            }
            return <span key={i}>{part}</span>;
          })}
        </p>
      ))}
    </>
  );
}

export default function ChatClient({
  documentCount,
  chunkCount,
  embeddedCount,
}: {
  documentCount: number;
  chunkCount: number;
  embeddedCount: number;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const idCounter = useRef(0);
  const nextId = () => `m${++idCounter.current}`;

  const semanticReady = embeddedCount > 0;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  function updateLast(updater: (m: Msg) => Msg) {
    setMessages((prev) => {
      if (!prev.length) return prev;
      const copy = [...prev];
      copy[copy.length - 1] = updater(copy[copy.length - 1]);
      return copy;
    });
  }

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const history = messages
      .filter((m) => !m.error && !m.streaming && m.content.trim())
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));
    const userMsg: Msg = { id: nextId(), role: 'user', content: q };
    const assistantId = nextId();
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: 'assistant', content: '', streaming: true },
    ]);
    setInput('');
    setBusy(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...history, { role: 'user', content: q }] }),
      });

      if (!res.ok || !res.body) {
        let message = `Falha ao consultar o chat (HTTP ${res.status}).`;
        try {
          const data = await res.json();
          if (data?.error) message = data.error;
        } catch {
          // keep default message
        }
        updateLast((m) => ({ ...m, content: message, streaming: false, error: true }));
        setBusy(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finished = false;

      const handleEvent = (raw: string) => {
        const line = raw
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l.startsWith('data:'))
          .map((l) => l.slice(5).trim())
          .join('');
        if (!line) return;
        try {
          const evt = JSON.parse(line);
          if (evt.type === 'sources') {
            updateLast((m) => ({ ...m, sources: evt.sources, method: evt.method }));
          } else if (evt.type === 'delta' && typeof evt.text === 'string') {
            updateLast((m) => ({ ...m, content: m.content + evt.text }));
          } else if (evt.type === 'error') {
            updateLast((m) => ({
              ...m,
              content: m.content + (m.content ? '\n\n' : '') + (evt.error || 'Erro durante a resposta.'),
              streaming: false,
              error: !m.content,
            }));
          } else if (evt.type === 'done') {
            finished = true;
            updateLast((m) => ({ ...m, streaming: false }));
          }
        } catch {
          // ignore malformed event
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf('\n\n')) !== -1) {
          const rawEvent = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 2);
          handleEvent(rawEvent);
        }
      }
      if (buffer.trim()) handleEvent(buffer);
      if (!finished) {
        updateLast((m) => ({ ...m, streaming: false }));
      }
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? `Não foi possível conectar ao chat: ${err.message}`
          : 'Não foi possível conectar ao chat. Verifique sua conexão e tente novamente.';
      updateLast((m) => ({ ...m, content: message, streaming: false, error: true }));
    } finally {
      setBusy(false);
      textareaRef.current?.focus();
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      ask(input);
    }
  }

  function reset() {
    if (busy) return;
    setMessages([]);
    setInput('');
    textareaRef.current?.focus();
  }

  return (
    <div className="wrap page-wrap">
      <div className="chat-layout">
        <aside className="chat-aside">
          <p className="kicker">05 · Chat RAG</p>
          <h1 className="chat-title">
            Pergunte
            <br />
            ao arquivo.
          </h1>
          <p className="chat-lede">
            O chat procura os trechos mais relevantes do corpus, entrega esse contexto ao modelo
            e responde com citações numeradas que levam direto à obra no leitor.
          </p>

          <div className="chat-facts">
            <div>
              <span className="chat-fact-num">{formatNumber(documentCount)}</span>
              <span className="chat-fact-label">documentos</span>
            </div>
            <div>
              <span className="chat-fact-num">{formatNumber(chunkCount)}</span>
              <span className="chat-fact-label">chunks</span>
            </div>
            <div>
              <span className="chat-fact-num">
                {semanticReady ? formatNumber(embeddedCount) : '0'}
              </span>
              <span className="chat-fact-label">embeddings</span>
            </div>
          </div>

          <div className={`chat-mode ${semanticReady ? 'is-semantic' : 'is-lexical'}`}>
            <span className="chat-mode-dot" aria-hidden="true" />
            {semanticReady
              ? 'Recuperação híbrida: semântica + full-text'
              : 'Recuperação lexical (full-text) · embeddings pendentes'}
          </div>

          <ol className="chat-steps">
            <li>
              <span>01</span>
              <div>
                <strong>Recuperação</strong>
                <p>Busca semântica por embeddings e full-text no Postgres encontram os trechos relevantes.</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>Contexto</strong>
                <p>Até sete passagens são enviadas ao modelo junto com a sua pergunta.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>Resposta citada</strong>
                <p>O modelo responde só com base no contexto e cita cada fonte como [1], [2]…</p>
              </div>
            </li>
          </ol>

          <p className="chat-aside-links">
            <Link href="/busca" className="text-link">Prefere buscar manualmente? →</Link>
          </p>
        </aside>

        <section className="chat-panel" aria-label="Chat com o corpus">
          <header className="chat-panel-head">
            <div className="chat-panel-id">
              <span className="brand-mark" aria-hidden="true" />
              <div>
                <span className="chat-panel-title">Chat RAG</span>
                <span className="chat-panel-sub">Marx · Engels · Lenin — PT + EN</span>
              </div>
            </div>
            {messages.length > 0 && (
              <button type="button" className="btn btn-mini" onClick={reset} disabled={busy}>
                Nova conversa
              </button>
            )}
          </header>

          <div className="chat-scroll" ref={scrollRef}>
            {messages.length === 0 ? (
              <div className="chat-welcome">
                <p className="kicker">Comece por uma pergunta</p>
                <h2 className="chat-welcome-title">O que você quer investigar?</h2>
                <p className="chat-welcome-text">
                  Pergunte em português ou inglês sobre conceitos, obras, autores ou passagens
                  específicas. As respostas trazem as fontes usadas.
                </p>
                <div className="chat-suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s.text}
                      type="button"
                      className="chat-suggestion"
                      onClick={() => ask(s.text)}
                    >
                      <span className="chat-suggestion-label">{s.label}</span>
                      <span className="chat-suggestion-text">{s.text}</span>
                      <span className="chat-suggestion-arrow" aria-hidden="true">→</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="chat-messages">
                {messages.map((m) => (
                  <article
                    key={m.id}
                    className={`chat-msg chat-msg-${m.role}${m.error ? ' chat-msg-error' : ''}`}
                  >
                    <div className="chat-msg-label">
                      {m.role === 'user' ? 'Você' : 'MarxistAI · Chat RAG'}
                    </div>
                    <div className="chat-msg-body">
                      {m.role === 'assistant' && !m.content && m.streaming ? (
                        <span className="chat-typing" aria-label="Gerando resposta">
                          <i /><i /><i />
                        </span>
                      ) : m.role === 'assistant' && !m.error ? (
                        <RichText text={m.content} sources={m.sources} />
                      ) : (
                        <p className="chat-plain">{m.content}</p>
                      )}
                    </div>

                    {m.role === 'assistant' && m.sources && m.sources.length > 0 && (
                      <div className="chat-sources">
                        <div className="chat-sources-title">
                          Fontes recuperadas
                          {m.method === 'lexical' && <span className="chat-sources-mode">lexical</span>}
                        </div>
                        <ol>
                          {m.sources.map((s) => (
                            <li key={s.n}>
                              <span className="chat-source-n">[{s.n}]</span>
                              <div>
                                <Link href={s.pageUrl} className="chat-source-link">
                                  {s.title}
                                </Link>
                                <span className="chat-source-meta">
                                  {authorName(s.author)} · {formatYear(s.year)} · {s.lang.toUpperCase()}
                                </span>
                              </div>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          <form className="chat-form" onSubmit={onSubmit}>
            <label className="chat-input-wrap">
              <span className="sr-only">Sua pergunta</span>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                rows={2}
                maxLength={1500}
                placeholder="Pergunte algo ao corpus… (Enter envia, Shift+Enter quebra linha)"
                disabled={busy}
              />
            </label>
            <button type="submit" className="btn btn-primary chat-send" disabled={busy || !input.trim()}>
              {busy ? 'Gerando…' : 'Perguntar'}
            </button>
          </form>
          <p className="chat-disclaimer">
            Respostas geradas por IA a partir dos trechos recuperados. Confira sempre as fontes
            citadas — o modelo pode cometer erros.
          </p>
        </section>
      </div>
    </div>
  );
}
