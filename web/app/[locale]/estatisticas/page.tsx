import type { Metadata } from 'next';
import {
  EducationFigure,
  GapminderFigure,
  GiniFigure,
  HealthFigure,
  HdiFigure,
  IndustryFigure,
  LaborFigure,
  ReadingSection,
  SocialMethod,
  WorldKpiBand,
} from '@/components/SocialFigures';
import { getDict, resolveLocale } from '@/lib/i18n';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const s = getDict(locale).stats.social;
  return { title: s.titleAttr, description: s.lede };
}

export default async function StatsPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  const s = dict.stats.social;

  return (
    <div className="wrap page-wrap">
      <header className="page-head">
        <h1 className="page-title">{s.title}</h1>
        <p className="page-lede">{s.lede}</p>
      </header>

      <WorldKpiBand locale={locale} />

      <div className="figures">
        <GapminderFigure locale={locale} />
        <HdiFigure locale={locale} />
        <EducationFigure locale={locale} />
        <HealthFigure locale={locale} />
        <IndustryFigure locale={locale} />
        <LaborFigure locale={locale} />
        <GiniFigure locale={locale} />
      </div>

      <ReadingSection locale={locale} />
      <SocialMethod locale={locale} />
    </div>
  );
}
