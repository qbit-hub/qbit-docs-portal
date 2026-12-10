import Link from '@docusaurus/Link';
import {products, usePortal} from '../../products';

export default function SearchBar() {
  const {product, label} = usePortal();
  return (
    <Link className="portal-search-shortcut" to={products[product].search}>
      {label(['Search this product', 'جست‌وجو در این محصول'])}
    </Link>
  );
}
