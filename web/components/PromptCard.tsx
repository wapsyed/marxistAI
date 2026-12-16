'use client';

import { useState } from 'react';
import { assetPath } from '@/lib/paths';

type Labels = {
  title: string;
  desc: string;
  copy: string;
  copied: string;
  show: string;
  download: string;
};

export default function PromptCard({ text, labels, id }: { text: string; labels: Labels; id?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="prompt-panel" id={id} aria-labelledby="prompt-title">
      <div className="prompt-head">
        <div>
          <h2 className="section-title section-title-sm" id="prompt-title">
            {labels.title}
          </h2>
          <p className="prompt-desc">{labels.desc}</p>
        </div>
        <div className="prompt-actions">
          <button type="button" className="btn btn-primary" onClick={handleCopy}>
            {copied ? labels.copied : labels.copy}
          </button>
          <a className="btn" href={assetPath('/skills/INSTALL_PROMPT.md')} download>
            {labels.download}
          </a>
        </div>
      </div>
      <details className="prompt-details">
        <summary>{labels.show}</summary>
        <pre className="prompt-text">{text}</pre>
      </details>
    </section>
  );
}
