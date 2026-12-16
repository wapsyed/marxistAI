'use client';

import { useEffect } from 'react';
import { assetPath } from '@/lib/paths';

export default function RootPage() {
  useEffect(() => {
    window.location.replace(assetPath('/pt/'));
  }, []);
  return (
    <main style={{ padding: '48px 24px', fontFamily: 'sans-serif' }}>
      <p>
        <a href={assetPath('/pt/')}>Português</a> · <a href={assetPath('/en/')}>English</a>
      </p>
    </main>
  );
}
