import type {ComponentProps} from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import OriginalComponents from '@theme-original/NavbarItem/ComponentTypes';
import {ProductLinks, ProductSwitcher} from '../../components/PortalNavigation';
import {products, usePortal} from '../../products';

function ProductNavigation({mobile, onClick}: {mobile?: boolean; onClick?: () => void}) {
  const {product, isSearch, label} = usePortal();
  if (!mobile) return <ProductSwitcher />;
  return (
    <li className="menu__list-item portal-product-mobile">
      <ProductSwitcher onNavigate={onClick} />
      <ProductLinks mobile onNavigate={onClick} />
      {!isSearch && product && (
        <Link className="menu__link" to={products[product].search} onClick={onClick}>
          {label(['Search this product', 'جست‌وجو در این محصول'])}
        </Link>
      )}
      {!isSearch && (
        <Link className="menu__link" to={product ? '/search/all?product=' + product : '/search/all'} onClick={onClick}>
          {label(['Search all products', 'جست‌وجو در همه محصولات'])}
        </Link>
      )}
    </li>
  );
}

function LocaleDropdown(props: ComponentProps<typeof OriginalComponents.localeDropdown>) {
  const {product, isSearch} = usePortal();
  const {i18n} = useDocusaurusContext();
  if (product !== 'qnest' || isSearch) return <OriginalComponents.localeDropdown {...props} />;
  return (
    <a href={i18n.localeConfigs.fa.baseUrl + 'search/qnest'} lang="fa-IR"
      className={props.mobile ? 'menu__link' : 'navbar__item navbar__link'}>فارسی</a>
  );
}

export default {...OriginalComponents, localeDropdown: LocaleDropdown, 'custom-product': ProductNavigation};
