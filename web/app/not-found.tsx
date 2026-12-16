import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap page-wrap">
      <div className="not-found">
        <p className="kicker">Erro 404</p>
        <h1 className="page-title">Página não encontrada</h1>
        <p className="page-lede">
          O endereço não existe ou o documento saiu do arquivo. Volte ao início ou faça uma busca.
        </p>
        <div className="hero-cta-row">
          <Link href="/" className="btn btn-primary">Voltar ao início</Link>
          <Link href="/busca" className="btn">Buscar no corpus</Link>
        </div>
      </div>
    </div>
  );
}
