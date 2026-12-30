import {useEffect} from 'react';
import {useHistory} from '@docusaurus/router';
import {useBaseUrlUtils} from '@docusaurus/useBaseUrl';
import NavbarItem from '@theme/NavbarItem';
import NavbarLogo from '@theme/Navbar/Logo';
import MobileToggle from '@theme/Navbar/MobileSidebar/Toggle';
import ColorModeToggle from '@theme/Navbar/ColorModeToggle';
import SearchBar from '@theme/SearchBar';
import {ProductLinks, ProductSwitcher} from '../../../components/PortalNavigation';
import {products, usePortal} from '../../../products';

export default function PortalNavbarContent() {
  const {product, isHome, isSearch, label} = usePortal();
  const {withBaseUrl} = useBaseUrlUtils();
  const history = useHistory();
  const searchPath = withBaseUrl(product ? products[product].search : '/search/all');

  useEffect(() => {
    function onShortcut(event: globalThis.KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.shiftKey || event.altKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      const input = document.getElementById('portal-query');
      if (input) input.focus();
      else history.push(searchPath, {focusSearch: true});
    }
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [history, searchPath]);

  return (
    <div className="portal-navbar-content" data-surface={isHome ? 'home' : 'interior'}>
      <div className="navbar__inner portal-topbar">
        <div className="portal-navbar-start">
          <MobileToggle />
          <NavbarLogo />
        </div>
        <div className="portal-navbar-scope"><ProductSwitcher /></div>
        {product && !isSearch && (
          <div className="portal-contextbar" role="group" aria-label={label(['Product shortcuts', 'دسترسی سریع محصول'])}>
            <ProductLinks />
          </div>
        )}
        <div className="portal-navbar-actions">
          <SearchBar />
          <div className="portal-navbar-utilities">
            <NavbarItem type="localeDropdown" position="right" items={[]} dropdownItemsBefore={[]} dropdownItemsAfter={[]} />
            <ColorModeToggle />
          </div>
        </div>
      </div>
    </div>
  );
}
