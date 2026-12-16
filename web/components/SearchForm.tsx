type Props = {
  defaultValue?: string;
  variant?: 'hero' | 'compact';
  placeholder?: string;
  autoFocus?: boolean;
};

export default function SearchForm({
  defaultValue = '',
  variant = 'hero',
  placeholder = 'Ex.: luta de classes, mais-valia, imperialismo…',
  autoFocus = false,
}: Props) {
  return (
    <form className={`search-form search-form-${variant}`} action="/busca" method="get" role="search">
      <label className="search-field">
        <span className="sr-only">Buscar no corpus</span>
        <svg className="search-icon" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M13 13l4.2 4.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
        </svg>
        <input
          type="search"
          name="q"
          defaultValue={defaultValue}
          placeholder={placeholder}
          autoComplete="off"
          autoFocus={autoFocus}
          aria-label="Termo de busca"
        />
      </label>
      <button type="submit" className="btn btn-primary search-submit">
        Buscar
      </button>
    </form>
  );
}
