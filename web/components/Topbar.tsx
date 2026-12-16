'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/', num: '01', label: 'Início' },
  { href: '/busca', num: '02', label: 'Busca' },
  { href: '/referencias', num: '03', label: 'Referências' },
  { href: '/estatisticas', num: '04', label: 'Estatísticas' },
  { href: '/chat', num: '05', label: 'Chat RAG' },
];

export default function Topbar() {
  const pathname = usePathname() || '/';
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand" aria-label="MarxistAI — página inicial">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-text">
            <span className="brand-title">MarxistAI</span>
            <span className="brand-sub">Arquivo Marx · Engels · Lenin</span>
          </span>
        </Link>

        <nav className="tab-bar" aria-label="Navegação principal">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={`tab-btn${isActive(t.href) ? ' active' : ''}`}
              aria-current={isActive(t.href) ? 'page' : undefined}
            >
              <span className="tab-num">{t.num}</span>
              {t.label}
            </Link>
          ))}
        </nav>

        <div className="top-actions">
          <a
            className="btn btn-sm top-source"
            href="https://www.marxists.org"
            target="_blank"
            rel="noreferrer"
          >
            marxists.org <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </header>
  );
}
