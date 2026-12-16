export type Localized = { pt: string; en: string };

export type ExampleFile = {
  label: Localized;
  href: string;
  download?: boolean;
  external?: boolean;
};

export type ExampleItem = {
  slug: string;
  tag: Localized;
  title: Localized;
  desc: Localized;
  preview: string;
  previewHref?: string;
  files: ExampleFile[];
  prompt: Localized;
};

/** Finished pieces generated with the marxistai skill from verified corpus excerpts. */
export const EXAMPLES: ExampleItem[] = [
  {
    slug: 'panfleto-trabalho-mais-valia',
    tag: { pt: 'Panfleto A5 dobrado', en: 'Folded A5 pamphlet' },
    title: { pt: 'Trabalho e mais-valia', en: 'Labour and surplus value' },
    desc: {
      pt: 'Quatro páginas A5 em duas folhas A4: capa, dois trechos de Marx e Engels, lista “Para ler” e contracapa com QR.',
      en: 'Four A5 pages on two A4 sheets: cover, two Marx and Engels excerpts, a “To read” list and a back cover with QR.',
    },
    preview: '/examples/panfleto-trabalho-mais-valia/preview.png',
    files: [
      {
        label: { pt: 'PDF A5 (frente e verso)', en: 'A5 PDF (two-sided)' },
        href: '/examples/panfleto-trabalho-mais-valia/panfleto-a5-editorial.pdf',
        download: true,
      },
      {
        label: { pt: 'HTML', en: 'HTML' },
        href: '/examples/panfleto-trabalho-mais-valia/panfleto.html',
        external: true,
      },
    ],
    prompt: {
      pt: 'Use a skill marxistai, W9, para criar um panfleto A5 dobrado sobre trabalho e mais-valia, com trechos verificados de O Capital, Trabalho Assalariado e Capital e Salário, Preço e Lucro.',
      en: 'Use the marxistai skill, W9, to create a folded A5 pamphlet on labour and surplus value with verified excerpts from Capital, Wage-Labour and Capital and Value, Price and Profit.',
    },
  },
  {
    slug: 'cartaz-espectro',
    tag: { pt: 'Cartaz A3', en: 'A3 poster' },
    title: { pt: 'Anda um espectro pela Europa', en: 'A spectre is haunting Europe' },
    desc: {
      pt: 'Citação verificada do Manifesto Comunista em tipografia grande, com créditos e QR para a obra no arquivo.',
      en: 'Verified Communist Manifesto quote in large typography, with credits and a QR to the work in the archive.',
    },
    preview: '/examples/cartaz-espectro/preview.png',
    files: [
      {
        label: { pt: 'PDF A3', en: 'A3 PDF' },
        href: '/examples/cartaz-espectro/cartaz-a3.pdf',
        download: true,
      },
      {
        label: { pt: 'HTML', en: 'HTML' },
        href: '/examples/cartaz-espectro/cartaz.html',
        external: true,
      },
    ],
    prompt: {
      pt: 'Use a skill marxistai, W9, para criar um cartaz A3 com uma citação verificada do Manifesto Comunista e QR para a obra.',
      en: 'Use the marxistai skill, W9, to create an A3 poster with a verified Communist Manifesto quote and a QR code to the work.',
    },
  },
  {
    slug: 'figura-autores-tempo',
    tag: { pt: 'Figura 600 DPI', en: '600 DPI figure' },
    title: { pt: 'Autores no tempo', en: 'Authors over time' },
    desc: {
      pt: 'Gráfico de bolhas no estilo Gapminder: ano médio das obras, documentos e total de palavras de cada autor.',
      en: 'Gapminder-style bubble chart: average year of works, documents and total words per author.',
    },
    preview: '/examples/figura-autores-tempo/preview.png',
    files: [
      {
        label: { pt: 'PNG 600 DPI', en: 'PNG 600 DPI' },
        href: '/examples/figura-autores-tempo/figura-600dpi.png',
        download: true,
      },
      {
        label: { pt: 'PDF vetorial', en: 'Vector PDF' },
        href: '/examples/figura-autores-tempo/figura.pdf',
        download: true,
      },
      {
        label: { pt: 'SVG', en: 'SVG' },
        href: '/examples/figura-autores-tempo/figura.svg',
        download: true,
      },
    ],
    prompt: {
      pt: 'Use a skill marxistai, W4, para gerar uma figura 600 DPI de “autores no tempo” a partir do banco (ano médio × documentos × palavras).',
      en: 'Use the marxistai skill, W4, to generate a 600 DPI “authors over time” figure from the database (average year × documents × words).',
    },
  },
  {
    slug: 'carrossel-manifesto',
    tag: { pt: 'Carrossel 4:5', en: '4:5 carousel' },
    title: { pt: 'O Manifesto em 6 ideias', en: 'The Manifesto in 6 ideas' },
    desc: {
      pt: 'Seis lâminas para redes sociais: capa, quatro trechos com fonte e um convite final de leitura.',
      en: 'Six social slides: cover, four sourced excerpts and a closing invitation to read.',
    },
    preview: '/examples/carrossel-manifesto/preview.png',
    files: [
      {
        label: { pt: 'PDF (6 lâminas)', en: 'PDF (6 slides)' },
        href: '/examples/carrossel-manifesto/carrossel.pdf',
        download: true,
      },
      {
        label: { pt: 'PNGs (.zip)', en: 'PNGs (.zip)' },
        href: '/examples/carrossel-manifesto/carrossel-slides.zip',
        download: true,
      },
      {
        label: { pt: 'HTML', en: 'HTML' },
        href: '/examples/carrossel-manifesto/carrossel.html',
        external: true,
      },
    ],
    prompt: {
      pt: 'Use a skill marxistai, W9, para criar um carrossel 4:5 de 6 lâminas com o Manifesto Comunista em citações verificadas.',
      en: 'Use the marxistai skill, W9, to create a 4:5 carousel of 6 slides with verified Communist Manifesto excerpts.',
    },
  },
  {
    slug: 'ficha-o-capital',
    tag: { pt: 'Ficha de estudo A4', en: 'A4 study sheet' },
    title: { pt: 'Como ler O Capital', en: 'How to read Capital' },
    desc: {
      pt: 'Uma página com quatro passos de leitura, trechos citados, quiz com respostas e uma lista de leituras.',
      en: 'One page with four reading steps, cited excerpts, a quiz with answers and a reading list.',
    },
    preview: '/examples/ficha-o-capital/preview.png',
    files: [
      {
        label: { pt: 'PDF A4', en: 'A4 PDF' },
        href: '/examples/ficha-o-capital/ficha-a4.pdf',
        download: true,
      },
      {
        label: { pt: 'HTML', en: 'HTML' },
        href: '/examples/ficha-o-capital/ficha.html',
        external: true,
      },
    ],
    prompt: {
      pt: 'Use a skill marxistai, W8 + W9, para montar uma ficha de estudo de uma página de “Como ler O Capital”, com quiz e plano de leitura.',
      en: 'Use the marxistai skill, W8 + W9, to build a one-page “How to read Capital” study sheet with a quiz and reading plan.',
    },
  },
  {
    slug: 'video-manifesto',
    tag: { pt: 'Animação 9:16', en: '9:16 animation' },
    title: { pt: 'O Manifesto em 30 segundos', en: 'The Manifesto in 30 seconds' },
    desc: {
      pt: 'Cena vertical em HTML5 com legendas bilíngues, narração opcional do navegador e créditos no fim.',
      en: 'Vertical HTML5 piece with bilingual captions, optional browser narration and closing credits.',
    },
    preview: '/examples/video-manifesto/poster.png',
    previewHref: '/examples/video-manifesto/index.html',
    files: [
      {
        label: { pt: 'Abrir animação', en: 'Open animation' },
        href: '/examples/video-manifesto/index.html',
        external: true,
      },
      {
        label: { pt: 'Baixar HTML', en: 'Download HTML' },
        href: '/examples/video-manifesto/index.html',
        download: true,
      },
    ],
    prompt: {
      pt: 'Use a skill marxistai, W6, para criar um vídeo vertical 9:16 de 30 s sobre o Manifesto Comunista, com legendas PT/EN e cena final de leitura.',
      en: 'Use the marxistai skill, W6, to create a 30 s vertical 9:16 video about the Communist Manifesto with PT/EN captions and an end card.',
    },
  },
];
