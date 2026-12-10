import Link from '@docusaurus/Link';
import {products, usePortal} from '../../products';

export default function SearchBar() {
  const {product, isHome, label} = usePortal();
  if (isHome) return null;
  const text = product ? label(['Search this product', 'جست‌وجو در این محصول']) :
    label(['Search all products', 'جست‌وجو در همه محصولات']);
  return (
    <Link className="portal-search-shortcut" to={product ? products[product].search : '/search/all'}>
      <span className="portal-search-icon" aria-hidden="true" />
      <span className="portal-search-label">{text}</span>
    </Link>
  );
}
