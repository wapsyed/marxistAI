'use client';

import Link from 'next/link';
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { getDict, localeHref, type Locale } from '@/lib/i18n';
import { authorSlug, formatNumberLocale, formatYear } from '@/lib/format';
import { IconArrow } from '@/components/Icons';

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

function RichText({
  text,
  sources,
  locale,
}: {
  text: string;
  sources?: Source[];
  locale: Locale;
}) {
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
                    href={localeHref(locale, src.pageUrl)}
                    title={src.title}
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
  locale,
  documentCount,
  chunkCount,
  embeddedCount,
}: {
  locale: Locale;
  documentCount: number;
  chunkCount: number;
  embeddedCount: number;
}) {
  const dict = getDict(locale);
  const t = dict.chat;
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
        body: JSON.stringify({
          locale,
          messages: [...history, { role: 'user', content: q }],
        }),
      });

      if (!res.ok || !res.body) {
        let message = t.errors.generic(res.status);
        try {
          const data = await res.json();
          if (data?.error) message = data.error;
        } catch {
          // keep generic message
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
              content: m.content + (m.content ? '\n\n' : '') + (evt.error || t.errors.interrupted),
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
          handleEvent(buffer.slice(0, idx));
          buffer = buffer.slice(idx + 2);
        }
      }
      if (buffer.trim()) handleEvent(buffer);
      if (!finished) updateLast((m) => ({ ...m, streaming: false }));
    } catch {
      updateLast((m) => ({ ...m, content: t.errors.network, streaming: false, error: true }));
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
          <h1 className="chat-title">{t.title}</h1>
          <p className="chat-lede">{t.lede}</p>

          <div className="chat-facts">
            <div>
              <span className="chat-fact-num">{formatNumberLocale(documentCount, locale)}</span>
              <span className="chat-fact-label">{t.facts.documents}</span>
            </div>
            <div>
              <span className="chat-fact-num">{formatNumberLocale(chunkCount, locale)}</span>
              <span className="chat-fact-label">{t.facts.chunks}</span>
            </div>
            <div>
              <span className="chat-fact-num">
                {semanticReady ? formatNumberLocale(embeddedCount, locale) : '0'}
              </span>
              <span className="chat-fact-label">{t.facts.embeddings}</span>
            </div>
          </div>

          <div className={`chat-mode ${semanticReady ? 'is-semantic' : 'is-lexical'}`}>
            <span className="chat-mode-dot" aria-hidden="true" />
            {semanticReady ? t.modeSemantic : t.modeLexical}
          </div>

          <Link href={localeHref(locale, '/busca')} className="backlink">
            {t.manualSearch}
          </Link>
        </aside>

        <section className="chat-panel" aria-label={t.panelTitle}>
          <header className="chat-panel-head">
            <div className="chat-panel-id">
              <span className="brand-mark" aria-hidden="true" />
              <div>
                <span className="chat-panel-title">{t.panelTitle}</span>
                <span className="chat-panel-sub">{t.panelSub}</span>
              </div>
            </div>
            {messages.length > 0 && (
              <button type="button" className="btn-mini" onClick={reset} disabled={busy}>
                {t.newChat}
              </button>
            )}
          </header>

          <div className="chat-scroll" ref={scrollRef}>
            {messages.length === 0 ? (
              <div className="chat-welcome">
                <h2 className="chat-welcome-title">{t.welcomeTitle}</h2>
                <p className="chat-welcome-text">{t.welcomeText}</p>
                <div className="chat-suggestions">
                  {t.suggestions.map((s) => (
                    <button
                      key={s.text}
                      type="button"
                      className="chat-suggestion"
                      onClick={() => ask(s.text)}
                    >
                      <span className="chat-suggestion-label">{s.label}</span>
                      <span className="chat-suggestion-text">{s.text}</span>
                      <IconArrow className="chat-suggestion-arrow" />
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
                      {m.role === 'user' ? t.you : t.assistant}
                    </div>
                    <div className="chat-msg-body">
                      {m.role === 'assistant' && !m.content && m.streaming ? (
                        <span className="chat-typing" aria-label={t.thinking}>
                          <i /><i /><i />
                        </span>
                      ) : m.role === 'assistant' && !m.error ? (
                        <RichText text={m.content} sources={m.sources} locale={locale} />
                      ) : (
                        <p className="chat-plain">{m.content}</p>
                      )}
                    </div>

                    {m.role === 'assistant' && m.sources && m.sources.length > 0 && (
                      <div className="chat-sources">
                        <div className="chat-sources-title">
                          {t.sourcesTitle}
                          {m.method === 'lexical' && (
                            <span className="chat-sources-mode">{t.sourceModeLexical}</span>
                          )}
                        </div>
                        <ol>
                          {m.sources.map((s) => (
                            <li key={s.n}>
                              <span className="chat-source-n">[{s.n}]</span>
                              <div>
                                <Link href={localeHref(locale, s.pageUrl)} className="chat-source-link">
                                  {s.title}
                                </Link>
                                <span className="chat-source-meta">
                                  {dict.authors[authorSlug(s.author) as keyof typeof dict.authors] ?? s.author} ·{' '}
                                  {formatYear(s.year, dict.common.yearUnknown)} · {s.lang.toUpperCase()}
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
              <span className="sr-only">{t.send}</span>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                rows={2}
                maxLength={1500}
                placeholder={t.askPlaceholder}
                disabled={busy}
              />
            </label>
            <button type="submit" className="btn btn-primary chat-send" disabled={busy || !input.trim()}>
              {busy ? t.sending : t.send}
            </button>
          </form>
          <p className="chat-disclaimer">{t.disclaimer}</p>
        </section>
      </div>
    </div>
  );
}
