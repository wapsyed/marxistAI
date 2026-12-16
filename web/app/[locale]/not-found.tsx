import Link from 'next/link';

export default function LocaleNotFound() {
  return (
    <div className="wrap page-wrap">
      <div className="nf">
        <p className="nf-code">404</p>
        <h1 className="page-title">Página não encontrada · Page not found</h1>
        <p className="page-lede">O endereço não existe. / The address does not exist.</p>
        <div className="hero-links">
          <Link href="/pt" className="btn btn-primary">Português</Link>
          <Link href="/en" className="btn">English</Link>
        </div>
      </div>
    </div>
  );
}
