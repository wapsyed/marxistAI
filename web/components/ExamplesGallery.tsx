import Link from 'next/link';
import { EXAMPLES } from '@/lib/examples';
import { getDict, localeHref, type Locale } from '@/lib/i18n';
import { assetPath } from '@/lib/paths';
import { IconArrow, IconExternal } from '@/components/Icons';

export default function ExamplesGallery({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const t = dict.examples;

  return (
    <div className="wrap page-wrap">
      <header className="page-head">
        <h1 className="page-title">{t.title}</h1>
        <p className="page-lede">{t.lede}</p>
      </header>

      <div className="examples-grid">
        {EXAMPLES.map((ex) => (
          <article className="example-card" key={ex.slug}>
            <a
              className="example-preview"
              href={assetPath(ex.previewHref ?? ex.preview)}
              target="_blank"
              rel="noreferrer"
              aria-label={`${t.previewLabel}: ${ex.title[locale]}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={assetPath(ex.preview)} alt={ex.title[locale]} loading="lazy" />
            </a>
            <div className="example-body">
              <div className="example-head">
                <span className="chip chip-plain">{ex.tag[locale]}</span>
              </div>
              <h2 className="example-title">{ex.title[locale]}</h2>
              <p className="example-desc">{ex.desc[locale]}</p>

              <div className="example-files">
                {ex.files.map((file) => (
                  <a
                    key={file.href + (file.download ? '-dl' : '')}
                    className="example-file"
                    href={assetPath(file.href)}
                    {...(file.download ? { download: true } : {})}
                    {...(file.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                  >
                    {file.label[locale]}
                    {file.external ? <IconExternal size={12} /> : <IconArrow size={12} />}
                  </a>
                ))}
              </div>

              <div className="example-prompt">
                <span className="example-prompt-label">{t.promptLabel}</span>
                <code>{ex.prompt[locale]}</code>
              </div>
            </div>
          </article>
        ))}
      </div>

      <section className="examples-cta">
        <div>
          <h2 className="section-title section-title-sm">{t.ctaTitle}</h2>
          <p>{t.ctaText}</p>
        </div>
        <Link className="btn btn-primary" href={localeHref(locale, '/skill')}>
          {t.ctaButton} <IconArrow />
        </Link>
      </section>
    </div>
  );
}
