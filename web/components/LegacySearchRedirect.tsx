'use client';

import { useEffect } from 'react';
import { assetPath } from '@/lib/paths';
import type { Locale } from '@/lib/i18n';

/** Old /busca URLs now live on /referencias; keep query params intact. */
export default function LegacySearchRedirect({ locale }: { locale: Locale }) {
  const target = assetPath(`/${locale}/referencias/`);
  useEffect(() => {
    window.location.replace(`${target}${window.location.search}`);
  }, [target]);
  return (
    <div className="wrap page-wrap">
      <p>
        <a href={`${target}${typeof window !== 'undefined' ? window.location.search : ''}`}>
          {locale === 'pt' ? 'Ir para Referências' : 'Go to References'}
        </a>
      </p>
    </div>
  );
}
