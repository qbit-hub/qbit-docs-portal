import {useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent} from 'react';
import Head from '@docusaurus/Head';
import useIsBrowser from '@docusaurus/useIsBrowser';
import Link from '@docusaurus/Link';
import {useHistory, useLocation} from '@docusaurus/router';
import useBaseUrl, {useBaseUrlUtils} from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import {normalizeSearchText as normalize} from './components/searchText';
import {products, usePortal, type LocalText, type Product} from './products';

type Entry = {path: string; product: Product; title: string; text: string};
type Scope = Product | 'all';
type SearchIndex = {url: string; entries: Entry[] | null};

const scopes = {
  all: {path: '/search/all', text: ['All products', 'همه محصولات']},
  console: {path: products.console.search, text: [products.console.name, 'کنسول کیوبیت']},
  cli: {path: products.cli.search, text: [products.cli.name, 'خط فرمان کیوبیت']},
  toolkit: {path: products.toolkit.search, text: [products.toolkit.name, 'جعبه‌ابزار هوش مصنوعی کیوبیت']},
  qnest: {path: '/search/qnest', text: ['QNest', 'QNest']},
} satisfies Record<Scope, {path: string; text: LocalText}>;
const listboxId = 'portal-search-suggestions';
const optionId = (position: number) => `${listboxId}-${position}`;

function results(entries: Entry[], normalizedQuery: string, limit: number) {
  if (!normalizedQuery) return [];
  const terms = normalizedQuery.split(/\s+/);
  return entries.flatMap((entry) => {
    const title = normalize(entry.title);
    const text = normalize(entry.text);
    if (!terms.every((term) => title.includes(term) || text.includes(term))) return [];
    const score = terms.filter((term) => title.includes(term)).length;
    return [{entry, score}];
  }).sort((left, right) => right.score - left.score).slice(0, limit).map(({entry}) => entry);
}

function withQuery(search: string, query: string) {
  const params = new URLSearchParams(search);
  if (query) params.set('q', query);
  else params.delete('q');
  return params.size ? '?' + params.toString() : '';
}

function excerpt(text: string, query: string) {
  const term = normalize(query).trim().split(/\s+/)[0];
  const index = normalize(text).indexOf(term);
  const start = index > 70 ? text.lastIndexOf(' ', index - 55) + 1 : 0;
  const end = text.length - start > 168 ? text.lastIndexOf(' ', start + 168) : text.length;
  return (start ? '…' : '') + text.slice(start, end > start ? end : start + 168).trim() +
    (end < text.length ? '…' : '');
}

export default function Search({scope, legacy = false}: {scope: Scope; legacy?: boolean}) {
  const {label, locale, qnestPreview} = usePortal();
  const {search, hash, state} = useLocation<{focusSearch?: boolean} | undefined>();
  const field = useRef<HTMLInputElement>(null);
  const englishQnest = useBaseUrl('/en/search/qnest');
  const history = useHistory();
  const isBrowser = useIsBrowser();
  const {withBaseUrl} = useBaseUrlUtils();
  // Pre-rendered HTML cannot see the URL query. Read it after hydration.
  const query = isBrowser ? new URLSearchParams(search).get('q') ?? '' : '';
  const [input, setInput] = useState(query);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState<SearchIndex>();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const canonicalPath = withBaseUrl(scopes[scope].path);
  const awaitingDocs = scope === 'qnest' && (!qnestPreview || locale !== 'en');
  const index = useBaseUrl(`/search-index/${scope}.json`);
  const entries = loaded?.url === index ? loaded.entries : undefined;
  const matches = useMemo(() => entries ? results(entries, normalize(query).trim(), 40) : [], [entries, query]);
  const suggestions = useMemo(() => {
    const normalized = normalize(input).trim();
    return entries && [...normalized].length >= 2 ? results(entries, normalized, 8) : [];
  }, [entries, input]);
  const expanded = open && suggestions.length > 0;
  const selected = expanded ? suggestions[active] : undefined;
  const activeId = selected ? optionId(active) : undefined;

  useEffect(() => {
    if (legacy) history.replace(canonicalPath + search + hash);
  }, [legacy, history, canonicalPath, search, hash]);

  useEffect(() => {
    if (!isBrowser) return;
    // Keep the static form disabled until React has applied the URL query.
    setInput(query);
    dismiss();
    setReady(true);
  }, [isBrowser, query, index]);
  useEffect(() => {
    if (ready && state?.focusSearch) field.current?.focus();
  }, [ready, state]);
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({block: 'nearest'});
  }, [activeId]);
  useEffect(() => {
    if (awaitingDocs) return;
    const controller = new AbortController();
    fetch(index, {signal: controller.signal})
      .then((response) => {
        if (!response.ok) throw new Error(`Search index HTTP ${response.status}`);
        return response.json() as Promise<Entry[]>;
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setLoaded({url: index, entries: scope === 'all' ? data : data.filter((entry) => entry.product === scope)});
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({url: index, entries: null});
      });
    return () => controller.abort();
  }, [awaitingDocs, index, scope]);

  const all = scope === 'all';
  const name = all ? label(['All products', 'همه محصولات']) : awaitingDocs ? 'QNest' : products[scope].name;
  const title = label([`Search ${name}`, `جست‌وجو در ${name}`]);
  const tabQuery = input === query ? search : withQuery(search, input);
  const resultCount = new Intl.NumberFormat(locale).format(matches.length);
  const heading = query ? label(["Results for", 'نتایج برای']) : label(['Search results', 'نتایج جست‌وجو']);

  function dismiss() {
    setOpen(false);
    setActive(-1);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    dismiss();
    const value = input.trim();
    setInput(value);
    history.push(canonicalPath + withQuery(search, value));
  }

  function choose(entry: Entry) {
    dismiss();
    history.push(withBaseUrl(entry.path));
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      dismiss();
    } else if (event.key === 'Enter' && selected) {
      event.preventDefault();
      choose(selected);
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && suggestions.length) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const last = suggestions.length - 1;
      setOpen(true);
      setActive(event.key === 'ArrowDown' ? Math.min(active + 1, last)
        : active < 0 ? last : Math.max(active - 1, 0));
    }
  }

  return (
    <Layout title={title}>
      {legacy && <Head><meta name="robots" content="noindex, follow" /></Head>}
      <main className="portal-search">
        <header className="portal-search-header">
          <h1>{title}</h1>
          <form role="search" onSubmit={submit}>
            <label htmlFor="portal-query" className="portal-visually-hidden">{label(['Search terms', 'عبارت جست‌وجو'])}</label>
            <div className="portal-search-controls">
              <div className="portal-search-field">
                <span className="portal-search-icon" aria-hidden="true" />
                <input ref={field}
                  id="portal-query" type="text" role="combobox" name="q" dir="auto" value={input} disabled={!ready}
                  placeholder={label(['Find a guide, command, or topic', 'راهنما، دستور یا موضوعی پیدا کنید'])}
                  autoComplete="off" enterKeyHint="search" aria-autocomplete="list" aria-expanded={expanded}
                  aria-controls={expanded ? listboxId : undefined} aria-activedescendant={activeId}
                  onChange={(event) => {
                    setInput(event.target.value);
                    setOpen(true);
                    setActive(-1);
                  }}
                  onFocus={() => setOpen(true)}
                  onBlur={dismiss}
                  onKeyDown={handleKeys}
                />
                {expanded && (
                  <ul className="portal-search-suggestions" id={listboxId} role="listbox" tabIndex={-1}
                    aria-label={label(['Suggested documents', 'مستندات پیشنهادی'])}>
                    {suggestions.map((entry, position) => (
                      <li key={entry.path} id={optionId(position)} role="option" aria-selected={position === active}
                        data-product={entry.product} onMouseDown={(event) => event.preventDefault()}
                        onClick={() => choose(entry)}>
                        <span dir="auto">{entry.title}</span>
                        {all && <bdi dir="ltr" className="portal-search-product">{products[entry.product].name}</bdi>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <button type="submit" disabled={!ready} className="button button--primary">
                {label(['Search', 'جست‌وجو'])}
              </button>
            </div>
          </form>
        </header>
        <div className="portal-search-body">
          <aside className="portal-search-filter">
            <h2>{label(['Products', 'محصولات'])}</h2>
            {/* Static HTML has no query string. Update link hrefs after hydration. */}
            <nav className="portal-search-scopes" aria-label={label(['Search scope', 'دامنه جست‌وجو'])}>
              {Object.entries(scopes).map(([id, {path, text}]) => (
                <Link key={id} to={path + (isBrowser ? tabQuery : '')} aria-current={id === scope ? 'page' : undefined}
                  onMouseDown={(event) => {
                    if (expanded && event.button === 0) event.preventDefault();
                  }}
                  onClick={dismiss}>
                  <span className="portal-scope-indicator" aria-hidden="true" />{label(text)}
                </Link>
              ))}
            </nav>
          </aside>
          <section className="portal-search-results" aria-live="polite" aria-labelledby="portal-results-title">
            <header className="portal-results-header">
              <h2 id="portal-results-title">{heading}{query && <> <bdi>«{query}»</bdi></>}</h2>
              {entries && query && <span>{label([resultCount + ' shown', resultCount + ' مورد'])}</span>}
            </header>
            {awaitingDocs && (qnestPreview ? <p>{label([
              'The QNest 0.1.0 candidate is available in English.',
              'مستندات نسخهٔ آزمایشی QNest در حال حاضر به انگلیسی در دسترس است.',
            ])}{' '}<a href={englishQnest + (isBrowser ? search : '')} lang="en">English search</a></p> : <p>{label([
              'QNest documentation is not available in the portal yet.',
              'مستندات QNest هنوز در پورتال در دسترس نیست.',
            ])}</p>)}
            {!awaitingDocs && entries === undefined && <p>{label(['Loading search…', 'در حال بارگیری جست‌وجو…'])}</p>}
            {entries === null && <p>{label(['Search is unavailable.', 'جست‌وجو در دسترس نیست.'])}</p>}
            {entries && !query && <p>{label(['Enter a term to find a page.', 'برای پیدا کردن صفحه، عبارتی وارد کنید.'])}</p>}
            {entries && query && !matches.length &&
              <p>{label(['No matching documentation.', 'مستندی برای این عبارت پیدا نشد.'])}</p>}
            {matches.length > 0 && (
              <ul className="portal-hit-list">
                {matches.map((entry) => (
                  <li key={entry.path} data-product={entry.product}>
                    <Link to={entry.path} className="portal-hit">
                      <span className="portal-hit-title" dir="auto">{entry.title}</span>
                      <span className="portal-hit-preview" dir="auto">{excerpt(entry.text, query)}</span>
                      <bdi dir="ltr" className="portal-search-product">{products[entry.product].name}</bdi>
                      <span className="portal-forward-icon" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </Layout>
  );
}
