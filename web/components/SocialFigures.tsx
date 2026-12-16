import type { ReactNode } from 'react';
import BubbleScatter, { type BubbleHighlightLite } from './BubbleScatter';
import GiniBars from './GiniBars';
import EmploymentSmallMultiples from './EmploymentSmallMultiples';
import SocialLineChart from './SocialLineChart';
import UnionCoverageChart from './UnionCoverageChart';
import { IconExternal } from './Icons';
import { getDict, type Locale } from '@/lib/i18n';
import {
  COUNTRY_COLORS,
  DATA_GENERATED,
  HIGHLIGHTS,
  REGION_COLORS,
  educationSeries,
  employmentData,
  gapminderSnapshots,
  giniLatest,
  healthSnapshots,
  hdiSnapshots,
  highlightName,
  laborShareSeries,
  unionBargainingData,
  worldKpis,
} from '@/lib/indicators';

function highlights(locale: Locale): BubbleHighlightLite[] {
  return HIGHLIGHTS.map((code, i) => ({
    code,
    name: highlightName(code, locale),
    color: COUNTRY_COLORS[code],
    n: i + 1,
  }));
}

const AXIS = {
  pt: {
    income: 'Renda per capita (PPP, US$/ano)',
    life: 'Esperança de vida (anos)',
    hdi: 'IDH (0–1)',
    health: 'Gasto em saúde (PPP, US$/ano)',
    schooling: 'Anos médios de estudo',
    giniNoData: 'sem dado disponível',
    year: 'Ano',
  },
  en: {
    income: 'Income per person (PPP, US$/year)',
    life: 'Life expectancy (years)',
    hdi: 'HDI (0–1)',
    health: 'Health spending (PPP, US$/year)',
    schooling: 'Mean years of schooling',
    giniNoData: 'no data available',
    year: 'Year',
  },
} as const;

type MoreLink = { href: string; label: string };

function FigureShell({
  num,
  title,
  caption,
  source,
  moreLabel,
  more,
  children,
}: {
  num: number;
  title: string;
  caption: string;
  source: string;
  moreLabel?: string;
  more?: MoreLink[];
  children: ReactNode;
}) {
  return (
    <figure className="nfig" id={`fig-${num}`}>
      <header className="nfig-head">
        <span className="nfig-kicker">Fig. {num}</span>
        <h3 className="nfig-title">{title}</h3>
      </header>
      <div className="nfig-body">{children}</div>
      <figcaption className="nfig-caption">
        <span>{caption}</span>
        <span className="nfig-source">{source}</span>
      </figcaption>
      {more && more.length > 0 && (
        <p className="nfig-more">
          <span className="nfig-more-label">{moreLabel}</span>
          {more.map((m) => (
            <a key={m.href} href={m.href} target="_blank" rel="noreferrer">
              {m.label} <IconExternal size={11} />
            </a>
          ))}
        </p>
      )}
    </figure>
  );
}

function readingLinks(locale: Locale, indexes: number[]): MoreLink[] {
  const items = getDict(locale).stats.social.reading.items;
  return indexes.map((i) => ({ href: items[i].url, label: `${items[i].name} — ${items[i].title}` }));
}

function Panel({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  return (
    <div className="np">
      <div className="np-head">
        <span className="np-label">{label}</span>
        <span className="np-title">{title}</span>
      </div>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------

export function WorldKpiBand({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const s = dict.stats.social;
  const kpis = worldKpis();
  const tag = locale === 'pt' ? 'pt-BR' : 'en-US';

  function fmt(key: string, v: number) {
    if (key === 'income' || key === 'healthSpending') return `US$ ${Math.round(v).toLocaleString(tag)}`;
    if (key === 'life') return v.toLocaleString(tag, { maximumFractionDigits: 1 });
    return v.toLocaleString(tag, { maximumFractionDigits: 1 });
  }
  const labels: Record<string, string> = {
    life: s.kpi.life,
    income: s.kpi.income,
    schooling: s.kpi.schooling,
    healthSpending: s.kpi.health,
  };

  return (
    <section className="kpi-band kpi-band-social" aria-label={s.titleAttr}>
      {kpis.map((k) => (
        <div className="kpi" key={k.key}>
          <span className="kpi-num">{fmt(k.key, k.value)}</span>
          <span className="kpi-label">
            {labels[k.key]} · {k.year}
          </span>
        </div>
      ))}
    </section>
  );
}

export function GapminderFigure({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const s = dict.stats.social;
  const ax = AXIS[locale];
  return (
    <FigureShell num={1} title={s.fig1.title} caption={s.fig1.caption} source={s.fig1.source}>
      <BubbleScatter
        snapshots={gapminderSnapshots()}
        highlights={highlights(locale)}
        regionColors={REGION_COLORS}
        logX
        xTicks={[500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000]}
        yTicks={[30, 40, 50, 60, 70, 80, 90]}
        xFmt="int"
        yFmt="dec1"
        xTitle={ax.income}
        yTitle={ax.life}
        ariaLabel={s.fig1.title}
        locale={locale}
      />
    </FigureShell>
  );
}

export function HdiFigure({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const s = dict.stats.social;
  const ax = AXIS[locale];
  return (
    <FigureShell num={2} title={s.fig2.title} caption={s.fig2.caption} source={s.fig2.source}>
      <BubbleScatter
        snapshots={hdiSnapshots()}
        highlights={highlights(locale)}
        regionColors={REGION_COLORS}
        logX
        xTicks={[500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000]}
        yTicks={[0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]}
        xFmt="int"
        yFmt="dec2"
        xTitle={ax.income}
        yTitle={ax.hdi}
        ariaLabel={s.fig2.title}
        locale={locale}
      />
    </FigureShell>
  );
}

export function EducationFigure({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const s = dict.stats.social;
  const ax = AXIS[locale];
  return (
    <FigureShell num={3} title={s.fig3.title} caption={s.fig3.caption} source={s.fig3.source}>
      <SocialLineChart
        series={educationSeries(locale)}
        xDomain={[1970, 2020]}
        xTicks={[1970, 1980, 1990, 2000, 2010, 2020]}
        yDomain={[0, 14]}
        yTicks={[0, 2, 4, 6, 8, 10, 12, 14]}
        yFormat={(v) => String(v)}
        yTitle={ax.schooling}
        xTitle={ax.year}
        ariaLabel={s.fig3.title}
        minWidth={600}
      />
    </FigureShell>
  );
}

export function HealthFigure({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const s = dict.stats.social;
  const ax = AXIS[locale];
  return (
    <FigureShell num={4} title={s.fig4.title} caption={s.fig4.caption} source={s.fig4.source}>
      <BubbleScatter
        snapshots={healthSnapshots()}
        highlights={highlights(locale)}
        regionColors={REGION_COLORS}
        logX
        xTicks={[100, 200, 500, 1000, 2000, 5000, 10000, 20000]}
        yTicks={[30, 40, 50, 60, 70, 80, 90]}
        xFmt="int"
        yFmt="dec1"
        xTitle={ax.health}
        yTitle={ax.life}
        ariaLabel={s.fig4.title}
        locale={locale}
      />
    </FigureShell>
  );
}

export function IndustryFigure({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const s = dict.stats.social;
  return (
    <FigureShell num={5} title={s.fig5.title} caption={s.fig5.caption} source={s.fig5.source}>
      <EmploymentSmallMultiples data={employmentData(locale)} locale={locale} labels={s.fig5.labels} />
    </FigureShell>
  );
}

export function LaborFigure({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const s = dict.stats.social;
  const f = s.fig6;
  const ax = AXIS[locale];
  const { all, labelled } = unionBargainingData(locale);
  return (
    <FigureShell
      num={6}
      title={f.title}
      caption={f.caption}
      source={f.source}
      moreLabel={s.reading.more}
      more={readingLinks(locale, [0, 3, 4])}
    >
      <div className="nfig-grid nfig-grid-2">
        <Panel label="a" title={f.aTitle}>
          <UnionCoverageChart
            all={all}
            labelled={labelled}
            locale={locale}
            labels={{
              xTitle: f.xTitle,
              yTitle: f.yTitle,
              country: f.country,
              union: f.union,
              bargaining: f.bargaining,
              years: f.country,
              equalLine: f.equalLine,
            }}
          />
        </Panel>
        <Panel label="b" title={f.bTitle}>
          <SocialLineChart
            series={laborShareSeries(locale)}
            xDomain={[2004, 2024]}
            xTicks={[2004, 2008, 2012, 2016, 2020, 2024]}
            yDomain={[30, 70]}
            yTicks={[30, 40, 50, 60, 70]}
            yFormat={(v) => `${v}%`}
            yTitle={f.bTitle}
            xTitle={ax.year}
            ariaLabel={f.bTitle}
            minWidth={480}
            height={372}
          />
          <p className="nnote">
            {locale === 'pt'
              ? 'Sem dados para EUA, China e Rússia nesta série do ILOSTAT.'
              : 'No data for the US, China and Russia in this ILOSTAT series.'}
          </p>
        </Panel>
      </div>
    </FigureShell>
  );
}

export function GiniFigure({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const s = dict.stats.social;
  const ax = AXIS[locale];
  return (
    <FigureShell
      num={7}
      title={s.fig7.title}
      caption={s.fig7.caption}
      source={s.fig7.source}
      moreLabel={s.reading.more}
      more={readingLinks(locale, [0, 1, 5])}
    >
      <GiniBars rows={giniLatest(locale)} locale={locale} labels={{ noData: s.fig7.noData, year: ax.year }} />
    </FigureShell>
  );
}

export function HomeSocialPreview({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const s = dict.stats.social;
  const ax = AXIS[locale];
  const latest = gapminderSnapshots().slice(-1);
  const caption =
    locale === 'pt'
      ? 'Renda per capita × esperança de vida em 2022. Cada bolha é um país; o tamanho é a população.'
      : 'Income per person vs life expectancy in 2022. Each bubble is a country; size is population.';
  return (
    <FigureShell num={1} title={s.fig1.title} caption={caption} source={s.fig1.source}>
      <BubbleScatter
        snapshots={latest}
        highlights={highlights(locale)}
        regionColors={REGION_COLORS}
        logX
        xTicks={[500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000]}
        yTicks={[30, 40, 50, 60, 70, 80, 90]}
        xFmt="int"
        yFmt="dec1"
        xTitle={ax.income}
        yTitle={ax.life}
        ariaLabel={s.fig1.title}
        locale={locale}
      />
    </FigureShell>
  );
}

export function ReadingSection({ locale }: { locale: Locale }) {
  const r = getDict(locale).stats.social.reading;
  return (
    <section className="reading-section" id="ler-mais" aria-labelledby="reading-title">
      <div className="section-head">
        <h2 className="section-title section-title-sm" id="reading-title">
          {r.title}
        </h2>
      </div>
      <p className="reading-lede">{r.lede}</p>
      <div className="reading-grid">
        {r.items.map((item) => (
          <a
            key={item.url}
            className="reading-card"
            href={item.url}
            target="_blank"
            rel="noreferrer"
          >
            <span className="reading-card-top">
              <span className="reading-tag">{item.tag}</span>
              <span className="reading-name">{item.name}</span>
            </span>
            <strong className="reading-title">{item.title}</strong>
            <span className="reading-note">{item.note}</span>
            <span className="reading-go">
              {item.name} <IconExternal size={11} />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

export function SocialMethod({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const s = dict.stats.social;
  return (
    <section className="method-box">
      <h2 className="section-title section-title-sm">{s.methodTitle}</h2>
      <p className="method-text">
        {s.methodText} {DATA_GENERATED}.
      </p>
      <ul className="method-notes">
        {s.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </section>
  );
}
