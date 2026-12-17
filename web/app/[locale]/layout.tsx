import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Topbar from '@/components/Topbar';
import Footer from '@/components/Footer';
import LangSync from '@/components/LangSync';
import { getDict, isLocale, LOCALES, type Locale } from '@/lib/i18n';

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : 'pt';
  const dict = getDict(locale);
  const isPt = locale === 'pt';
  const siteTitle = isPt
    ? 'MarxistAI — IA para a classe trabalhadora'
    : 'MarxistAI — AI for the Working Class';
  return {
    title: {
      default: siteTitle,
      template: '%s · MarxistAI',
    },
    description: dict.home.lede,
    alternates: {
      canonical: `/${locale}`,
      languages: { 'pt-BR': '/pt', en: '/en' },
    },
    openGraph: {
      title: siteTitle,
      description: dict.home.lede,
      siteName: 'MarxistAI',
      locale: isPt ? 'pt_BR' : 'en_US',
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title: siteTitle,
      description: dict.home.lede,
    },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  return (
    <>
      <LangSync locale={locale} />
      <a className="skip-link" href="#conteudo">
        {locale === 'pt' ? 'Pular para o conteúdo' : 'Skip to content'}
      </a>
      <Topbar locale={locale} />
      <main className="site-main" id="conteudo">
        {children}
      </main>
      <Footer locale={locale} />
    </>
  );
}
