import Link from 'next/link';
import { getDict, localeHref, type Locale } from '@/lib/i18n';
import { IconExternal } from '@/components/Icons';

export default function Footer({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const links: { path: string; label: string }[] = [
    { path: '/', label: dict.nav.home },
    { path: '/referencias', label: dict.nav.references },
    { path: '/estatisticas', label: dict.nav.stats },
    { path: locale === 'pt' ? '/exemplos' : '/examples', label: dict.nav.examples },
    { path: '/skill', label: dict.nav.skill },
  ];
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <div className="brand footer-logo">
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-title">MarxistAI</span>
          </div>
          <p>{dict.footer.blurb}</p>
          <p className="footer-mono">{dict.footer.stack}</p>
        </div>

        <nav className="footer-col" aria-label={dict.footer.sections}>
          <h3>{dict.footer.sections}</h3>
          <ul>
            {links.map((l) => (
              <li key={l.path}>
                <Link href={localeHref(locale, l.path)}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="footer-col">
          <h3>{dict.footer.sources}</h3>
          <ul>
            <li>
              <a href="https://www.marxists.org" target="_blank" rel="noreferrer">
                {dict.footer.sourceLink} <IconExternal size={12} />
              </a>
            </li>
            <li>
              <a href="https://github.com/wapsyed/marxistAI" target="_blank" rel="noreferrer">
                {dict.footer.repoLink} <IconExternal size={12} />
              </a>
            </li>
            <li>{dict.footer.usage}</li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} MarxistAI</span>
        <span className="footer-mono">PT · EN</span>
      </div>
    </footer>
  );
}
