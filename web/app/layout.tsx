import type { Metadata } from 'next';
import { Barlow_Condensed, Inter, JetBrains_Mono, Source_Serif_4 } from 'next/font/google';
import { SITE_URL } from '@/lib/paths';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const barlow = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-barlow',
  display: 'swap',
});
const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});
const serif = Source_Serif_4({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-source-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'LevantAI — IA para a classe trabalhadora',
    template: '%s · LevantAI',
  },
  description:
    'LevantAI é uma IA para a classe trabalhadora: acervo de Marx, Engels e Lenin, dados e figuras, vídeos, panfletos e kits para militar.',
  openGraph: {
    title: 'LevantAI — IA para a classe trabalhadora',
    description:
      'LevantAI é uma IA para a classe trabalhadora: acervo de Marx, Engels e Lenin, dados e figuras, vídeos, panfletos e kits para militar.',
    siteName: 'LevantAI',
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'LevantAI — IA para a classe trabalhadora',
    description:
      'LevantAI é uma IA para a classe trabalhadora: acervo de Marx, Engels e Lenin, dados e figuras, vídeos, panfletos e kits para militar.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.variable} ${barlow.variable} ${mono.variable} ${serif.variable}`}>
        {children}
      </body>
    </html>
  );
}
