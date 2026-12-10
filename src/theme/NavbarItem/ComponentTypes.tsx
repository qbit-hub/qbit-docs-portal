import Link from '@docusaurus/Link';
import {useHistory} from '@docusaurus/router';
import {useBaseUrlUtils} from '@docusaurus/useBaseUrl';
import OriginalComponents from '@theme-original/NavbarItem/ComponentTypes';
import {products, usePortal, type Product} from '../../products';

function ProductNavigation({mobile, onClick}: {mobile?: boolean; onClick?: () => void}) {
  const {product, label} = usePortal();
  const {withBaseUrl} = useBaseUrlUtils();
  const history = useHistory();
  const className = mobile ? 'menu__link' : 'navbar__item navbar__link';
  const items = (
    <>
      <select
        className="portal-selector"
        aria-label={label(['Product', 'محصول'])}
        value={product}
        onChange={(event) => {
          history.push(withBaseUrl(products[event.target.value as Product].home));
          onClick?.();
        }}>
        {(Object.keys(products) as Product[]).map((id) => (
          <option value={id} key={id}>{products[id].name}</option>
        ))}
      </select>
      {products[product].links.map(({path, label: text}) => (
        <Link key={path} to={path} className={className} onClick={onClick}>{label(text)}</Link>
      ))}
      {mobile && <Link className={className} to={products[product].search} onClick={onClick}>
        {label(['Search this product', 'جست‌وجو در این محصول'])}
      </Link>}
      {mobile && <Link className={className} to={`/search/all?product=${product}`} onClick={onClick}>
        {label(['Search all products', 'جست‌وجو در همه محصولات'])}
      </Link>}
    </>
  );
  return mobile ? <li className="menu__list-item portal-product-mobile">{items}</li> : items;
}

export default {...OriginalComponents, 'custom-product': ProductNavigation};
