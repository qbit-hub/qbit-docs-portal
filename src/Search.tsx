import {useEffect, useState, type FormEvent} from 'react';
import Link from '@docusaurus/Link';
import {useHistory, useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import {products, usePortal, type Product} from './products';

type Entry = {path: string; product: Product; title: string; text: string};

function normalize(text: string) {
  return text.toLowerCase().normalize('NFKC').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[\u200c\u200d]/g, ' ').replace(/\p{M}/gu, '');
}

function results(entries: Entry[], query: string) {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return entries.flatMap((entry) => {
    const title = normalize(entry.title);
    const text = normalize(entry.text);
    if (!terms.every((term) => title.includes(term) || text.includes(term))) return [];
    const score = terms.filter((term) => title.includes(term)).length;
    return [{entry, score}];
  }).sort((left, right) => right.score - left.score).slice(0, 40);
}

export default function Search({scope}: {scope: Product | 'all'}) {
  const {product, label} = usePortal();
  const {search, pathname} = useLocation();
  const history = useHistory();
  const query = new URLSearchParams(search).get('q') ?? '';
  const [input, setInput] = useState(query);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const index = useBaseUrl(`/search-index/${scope}.json`);

  useEffect(() => setInput(query), [query]);
  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    fetch(index, {signal: controller.signal})
      .then((response) => {
        if (!response.ok) throw new Error(`Search index HTTP ${response.status}`);
        return response.json() as Promise<Entry[]>;
      })
      .then((data) => {
        setEntries(data);
        setStatus('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error');
      });
    return () => controller.abort();
  }, [index]);

  const all = scope === 'all';
  const name = all ? label(['All products', 'همه محصولات']) : products[scope].name;
  const title = label([`Search ${name}`, `جست‌وجو در ${name}`]);
  const matches = status === 'ready' ? results(entries, query) : [];
  const parameters = new URLSearchParams(query ? {q: query} : {});
  const scopedUrl = product ? products[product].search + (query ? '?' + parameters.toString() : '') : null;
  if (product) parameters.set('product', product);
  const globalUrl = '/search/all?' + parameters.toString();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const updated = new URLSearchParams();
    if (input.trim()) updated.set('q', input.trim());
    if (all && product) updated.set('product', product);
    history.push(pathname + (updated.size ? '?' + updated.toString() : ''));
  }

  return (
    <Layout title={title}>
      <main className="container portal-search">
        <h1>{title}</h1>
        <form role="search" onSubmit={submit}>
          <label htmlFor="portal-query">{label(['Search terms', 'عبارت جست‌وجو'])}</label>
          <div className="portal-search-controls">
            <input id="portal-query" type="search" value={input} dir="auto"
              onChange={(event) => setInput(event.target.value)} />
            <button type="submit" className="button button--primary">{label(['Search', 'جست‌وجو'])}</button>
          </div>
        </form>
        {all ? scopedUrl && <Link to={scopedUrl}>{label(['Search this product', 'جست‌وجو در این محصول'])}</Link>
          : <Link to={globalUrl}>{label(['Search all products', 'جست‌وجو در همه محصولات'])}</Link>}
        <div className="portal-search-results" aria-live="polite">
          {status === 'loading' && <p>{label(['Loading search…', 'در حال بارگیری جست‌وجو…'])}</p>}
          {status === 'error' && <p>{label(['Search is unavailable.', 'جست‌وجو در دسترس نیست.'])}</p>}
          {status === 'ready' && query && !matches.length &&
            <p>{label(['No matching documentation.', 'مستندی برای این عبارت پیدا نشد.'])}</p>}
          {matches.length > 0 && (
            <ul>
              {matches.map(({entry}) => (
                <li key={entry.path} data-product={entry.product}>
                  <Link to={entry.path}>{entry.title}</Link>
                  {all && <span><bdi dir="ltr">{products[entry.product].name}</bdi></span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </Layout>
  );
}
