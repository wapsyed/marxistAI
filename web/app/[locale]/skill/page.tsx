import type { Metadata } from 'next';
import { getDict, resolveLocale } from '@/lib/i18n';
import { INSTALL_PROMPT } from '@/lib/install-prompt';
import PromptCard from '@/components/PromptCard';
import { IconExternal } from '@/components/Icons';
import { assetPath } from '@/lib/paths';
import {
  AuthorsFigure,
  BubbleFigure,
  DecadesFigure,
  HistogramFigure,
  LanguageTimelineFigure,
} from '@/components/NatureFigures';
import { getCorpusStats, getDecadeLang } from '@/lib/queries';
import { getBubbleStats, getHistogramData } from '@/lib/charts-data';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const t = getDict(locale).skill;
  return { title: t.titleAttr, description: t.lede };
}

const LEVANTAI_REFS = [
  'corpus.md',
  'citacao.md',
  'figuras.md',
  'design.md',
  'videos.md',
  'ensino.md',
  'materiais.md',
  'referencias.md',
  'workflows.md',
  'kit_militar.md',
];

export default async function SkillPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  const t = dict.skill;
  const [stats, decadeLang, histogram, bubbles] = await Promise.all([
    getCorpusStats(),
    getDecadeLang(),
    getHistogramData(),
    getBubbleStats(),
  ]);

  return (
    <div className="wrap page-wrap">
      <header className="page-head">
        <h1 className="page-title">{t.title}</h1>
        <p className="page-lede">{t.lede}</p>
      </header>

      <PromptCard
        id="install-prompt"
        text={INSTALL_PROMPT}
        labels={{
          title: t.promptTitle,
          desc: t.promptDesc,
          copy: t.promptCopy,
          copied: t.promptCopied,
          show: t.promptShow,
          download: t.promptDownload,
        }}
      />

      <section className="skill-steps" aria-label={t.promptTitle}>
        <ol>
          {t.steps.map((step, i) => (
            <li key={step.title} className="skill-step">
              <span className="skill-step-num" aria-hidden="true">{i + 1}</span>
              <div>
                <strong>{step.title}</strong>
                <p>{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="skill-steps-note">{t.stepsNote}</p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title section-title-sm">{t.workflowsTitle}</h2>
        </div>
        <ol className="skill-workflows">
          {t.workflows.map((w) => (
            <li key={w.code}>
              <span className="skill-wf-code">{w.code}</span>
              <div>
                <h3>{w.title}</h3>
                <p>{w.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="skill-two-col">
        <section className="section">
          <div className="section-head">
            <h2 className="section-title section-title-sm">{t.promptsTitle}</h2>
          </div>
          <div className="skill-prompts">
            {t.prompts.map((prompt) => (
              <pre className="skill-prompt" key={prompt}><code>{prompt}</code></pre>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <h2 className="section-title section-title-sm">{t.helpTitle}</h2>
          </div>
          <p className="skill-help">{t.helpText}</p>
          <h3 className="skill-subtitle">{t.whatTitle}</h3>
          <p className="skill-help">{t.whatText}</p>
        </section>
      </div>

      <section className="section">
        <details className="skill-manual">
          <summary>
            <span className="section-title section-title-sm">{t.manualTitle}</span>
            <span className="acervo-hint">{t.manualHint}</span>
          </summary>
          <div className="skill-manual-body">
            <div className="skill-install-panel" aria-labelledby="install-title">
              <h3 className="skill-subtitle" id="install-title">{t.installTitle}</h3>
              <p>{t.installStep1}</p>
              <pre className="skill-code"><code>{t.installCmd}</code></pre>
              <p>{t.installStep2}</p>
              <p className="skill-alt">{t.installAlt}</p>
            </div>

            <div className="section-head">
              <h3 className="section-title section-title-sm">{t.skillsTitle}</h3>
            </div>
            <div className="skill-cards">
              <article className="skill-card">
                <div className="skill-card-head">
                  <h4 className="skill-name">{t.mName}</h4>
                  <span className="chip chip-lang">Skill</span>
                </div>
                <p className="skill-desc">{t.mDesc}</p>
                <div className="skill-actions">
                  <a className="btn btn-primary btn-sm" href={assetPath('/skills/levantai/SKILL.md')} download>
                    {t.mDownload}
                  </a>
                </div>
                <details className="skill-files">
                  <summary>{t.mRefs}</summary>
                  <ul>
                    {LEVANTAI_REFS.map((file) => (
                      <li key={file}>
                        <a href={assetPath(`/skills/levantai/references/${file}`)} download>{file}</a>
                      </li>
                    ))}
                  </ul>
                </details>
              </article>

              <article className="skill-card">
                <div className="skill-card-head">
                  <h4 className="skill-name">{t.bName}</h4>
                  <span className="chip chip-plain">Base</span>
                </div>
                <p className="skill-desc">{t.bDesc}</p>
                <div className="skill-actions">
                  <a className="btn btn-sm" href={assetPath('/skills/aesthetic-science/SKILL.md')} download>
                    {t.bDownload}
                  </a>
                  <a
                    className="btn btn-sm"
                    href={assetPath('/skills/aesthetic-science/assets/nature-news-and-views-style-skill.zip')}
                    download
                  >
                    {t.bZip}
                  </a>
                </div>
                <p className="skill-alt skill-base-note">
                  {t.baseExamples}{' '}
                  <a href="https://wapsyed.github.io/aesthetic-science/" target="_blank" rel="noreferrer">
                    {t.baseLink} <IconExternal size={11} />
                  </a>
                </p>
              </article>
            </div>

            <h3 className="skill-subtitle">{t.filesTitle}</h3>
            <pre className="skill-code skill-tree"><code>{t.tree}</code></pre>
            <p className="skill-alt skill-files-note">{t.filesNote}</p>
          </div>
        </details>
      </section>

      <section className="section acervo-section">
        <details className="acervo-details">
          <summary>
            <span className="section-title section-title-sm">{t.acervoTitle}</span>
            <span className="acervo-hint">{t.acervoIntro}</span>
          </summary>
          <div className="figures acervo-figures">
            <DecadesFigure stats={stats} locale={locale} dict={dict} />
            <AuthorsFigure stats={stats} locale={locale} dict={dict} />
            <LanguageTimelineFigure stats={stats} data={decadeLang} locale={locale} dict={dict} />
            <BubbleFigure data={bubbles} locale={locale} dict={dict} />
            <HistogramFigure data={histogram} locale={locale} dict={dict} />
          </div>
        </details>
      </section>
    </div>
  );
}
