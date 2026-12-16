import type { Metadata } from 'next';
import { Barlow_Condensed, Inter, JetBrains_Mono, Source_Serif_4 } from 'next/font/google';
import Topbar from '@/components/Topbar';
import Footer from '@/components/Footer';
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
  metadataBase: new URL('https://marxistai.vercel.app'),
  title: {
    default: 'MarxistAI — Arquivo Marx, Engels & Lenin',
    template: '%s · MarxistAI',
  },
  description:
    'Arquivo digital com busca full-text, leitor, estatísticas e chat com RAG sobre as obras de Marx, Engels e Lenin em português e inglês.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.variable} ${barlow.variable} ${mono.variable} ${serif.variable}`}>
        <Topbar />
        <main className="site-main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
