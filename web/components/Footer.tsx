import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <div className="brand footer-logo">
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-title">MarxistAI</span>
          </div>
          <p>
            Arquivo de pesquisa com as obras de Karl Marx, Friedrich Engels e V. I. Lenin em
            português e inglês, com busca full-text, leitura e recuperação aumentada por IA.
          </p>
          <p className="footer-mono">CORPUS LOCAL · SQLITE FTS5 → NEON POSTGRES + PGVECTOR</p>
        </div>

        <div className="footer-col">
          <h3>Seções</h3>
          <ul>
            <li><Link href="/">Início</Link></li>
            <li><Link href="/busca">Busca no corpus</Link></li>
            <li><Link href="/referencias">Referências</Link></li>
            <li><Link href="/estatisticas">Estatísticas</Link></li>
            <li><Link href="/chat">Chat RAG</Link></li>
          </ul>
        </div>

        <div className="footer-col">
          <h3>Fontes &amp; uso</h3>
          <ul>
            <li>
              <a href="https://www.marxists.org" target="_blank" rel="noreferrer">
                Marxists Internet Archive ↗
              </a>
            </li>
            <li>Textos: domínio público e licenças indicadas na ficha de cada obra.</li>
            <li>Projeto de pesquisa sem fins comerciais. Confira sempre a fonte original.</li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} MarxistAI</span>
        <span className="footer-mono">MARX · ENGELS · LENIN — PT + EN</span>
      </div>
    </footer>
  );
}
