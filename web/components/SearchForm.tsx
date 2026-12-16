import { getDict, localeHref, type Locale } from '@/lib/i18n';
import { IconSearch } from '@/components/Icons';

type Props = {
  locale: Locale;
  defaultValue?: string;
  variant?: 'hero' | 'compact';
  autoFocus?: boolean;
};

export default function SearchForm({
  locale,
  defaultValue = '',
  variant = 'hero',
  autoFocus = false,
}: Props) {
  const dict = getDict(locale);
  return (
    <form
      className={`search-form search-form-${variant}`}
      action={localeHref(locale, '/referencias/')}
      method="get"
      role="search"
    >
      <label className="search-field">
        <span className="sr-only">{dict.nav.search}</span>
        <IconSearch className="search-icon" />
        <input
          type="search"
          name="q"
          defaultValue={defaultValue}
          placeholder={dict.common.searchPlaceholder}
          autoComplete="off"
          autoFocus={autoFocus}
          aria-label={dict.nav.search}
        />
      </label>
      <button type="submit" className="btn btn-primary search-submit">
        {dict.common.search}
      </button>
    </form>
  );
}
