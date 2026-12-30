import Link from '@docusaurus/Link';
import {products, usePortal} from '../../products';

export default function SearchBar() {
  const {product, isSearch, label} = usePortal();
  if (isSearch) return null;
  const text = product ? label(['Search this product', 'جست‌وجو در این محصول']) :
    label(['Search developer docs', 'جست‌وجوی مستندات توسعه‌دهندگان']);
  return (
    <Link className="portal-search-shortcut portal-command-link"
      to={product ? products[product].search : '/search/all'} aria-label={text} aria-keyshortcuts="Control+k Meta+k">
      <span className="portal-search-icon" aria-hidden="true" />
      <span className="portal-search-label">{label(['Search', 'جست‌وجو'])}</span>
      <kbd className="portal-search-key" aria-hidden="true">Ctrl K</kbd>
    </Link>
  );
}
