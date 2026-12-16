'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getDict, localeHref, switchLocalePath, type Locale } from '@/lib/i18n';
import { IconExternal } from '@/components/Icons';

type TabKey = 'home' | 'search' | 'references' | 'stats' | 'examples' | 'skill';

const TABS: { key: TabKey; pathPt: string; pathEn: string }[] = [
  { key: 'home', pathPt: '/', pathEn: '/' },
  { key: 'search', pathPt: '/busca', pathEn: '/busca' },
  { key: 'references', pathPt: '/referencias', pathEn: '/referencias' },
  { key: 'stats', pathPt: '/estatisticas', pathEn: '/estatisticas' },
  { key: 'examples', pathPt: '/exemplos', pathEn: '/examples' },
  { key: 'skill', pathPt: '/skill', pathEn: '/skill' },
];

/** Equivalent path in the other locale (example: /pt/exemplos <-> /en/examples). */
function switchLocaleFullPath(pathname: string, target: Locale): string {
  const swapped = switchLocalePath(pathname, target);
  if (target === 'en' && swapped.startsWith('/en/exemplos')) {
    return swapped.replace('/en/exemplos', '/en/examples');
  }
  if (target === 'pt' && swapped.startsWith('/pt/examples')) {
    return swapped.replace('/pt/examples', '/pt/exemplos');
  }
  return swapped;
}

export default function Topbar({ locale }: { locale: Locale }) {
  const pathname = usePathname() || `/${locale}`;
  const dict = getDict(locale);
  const path = pathname.replace(/^\/(pt|en)(?=\/|$)/, '') || '/';

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href={localeHref(locale, '/')} className="brand" aria-label="MarxistAI">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-title">MarxistAI</span>
          <span className="brand-sub">Marx · Engels · Lenin</span>
        </Link>

        <nav className="tab-bar" aria-label="Navegação principal">
          {TABS.map((t) => {
            const href = localeHref(locale, locale === 'pt' ? t.pathPt : t.pathEn);
            const isActive =
              t.key === 'home'
                ? path === '/'
                : t.key === 'examples'
                  ? path.startsWith('/exemplos') || path.startsWith('/examples')
                  : path.startsWith(t.pathPt);
            return (
              <Link
                key={t.key}
                href={href}
                className={`tab-btn${isActive ? ' active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                {dict.nav[t.key]}
              </Link>
            );
          })}
        </nav>

        <div className="top-actions">
          <div className="lang-switch" role="group" aria-label={dict.common.language}>
            {(['pt', 'en'] as const).map((l) => (
              <Link
                key={l}
                href={switchLocaleFullPath(pathname, l)}
                onClick={(e) => {
                  // Preserve search params (e.g. /pt/busca?q=...) when switching.
                  const search = window.location.search;
                  if (search) {
                    e.preventDefault();
                    window.location.assign(`${switchLocaleFullPath(pathname, l)}${search}`);
                  }
                }}
                className={`lang-btn${l === locale ? ' active' : ''}`}
                hrefLang={l === 'pt' ? 'pt-BR' : 'en'}
                aria-current={l === locale ? 'true' : undefined}
                aria-label={l === 'pt' ? 'Português' : 'English'}
              >
                {l.toUpperCase()}
              </Link>
            ))}
          </div>
          <a
            className="btn btn-sm top-source"
            href="https://www.marxists.org"
            target="_blank"
            rel="noreferrer"
          >
            marxists.org <IconExternal />
          </a>
        </div>
      </div>
    </header>
  );
}
