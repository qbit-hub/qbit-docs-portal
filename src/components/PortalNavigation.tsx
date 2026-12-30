import {useEffect, useId, useRef, useState, type KeyboardEvent} from 'react';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import useBaseUrl, {useBaseUrlUtils} from '@docusaurus/useBaseUrl';
import {products, usePortal, type Product} from '../products';

export function ProductSwitcher({onNavigate}: {onNavigate?: () => void}) {
  const {product, availableProducts, qnestPreview, locale, label} = usePortal();
  const {pathname} = useLocation();
  const englishQnest = useBaseUrl('/en/qnest/');
  const productIcon = useBaseUrl(product && product !== 'qnest' ? products[product].icon : '');
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLUListElement>(null);
  const nextFocus = useRef<'first' | 'last' | null>(null);
  const [open, setOpen] = useState(false);
  const qnestInEnglish = qnestPreview && locale === 'fa';
  const entries: (Product | undefined)[] = [undefined, ...availableProducts];
  if (qnestInEnglish) entries.push('qnest');
  const allProducts = label(['All products', 'همه محصولات']);
  const current = product ? products[product].name : allProducts;

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const destination = nextFocus.current;
    nextFocus.current = null;
    if (destination) {
      const links = panel.current?.querySelectorAll<HTMLAnchorElement>('a[href]');
      (destination === 'first' ? links?.[0] : links?.[links.length - 1])?.focus();
    }
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [open]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      trigger.current?.focus();
      setOpen(false);
      return;
    }
    const direction = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!direction) return;
    event.preventDefault();
    if (!open) {
      nextFocus.current = direction === 1 ? 'first' : 'last';
      setOpen(true);
      return;
    }
    const links = Array.from(panel.current?.querySelectorAll<HTMLAnchorElement>('a[href]') ?? []);
    const focused = links.findIndex((link) => link === event.target);
    const next = focused === -1 ? (direction === 1 ? 0 : links.length - 1)
      : (focused + direction + links.length) % links.length;
    links[next]?.focus();
  }

  function chooseProduct() {
    trigger.current?.focus();
    setOpen(false);
    onNavigate?.();
  }

  return (
    <div className="portal-product-switcher" ref={root} onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
      <button type="button" className="portal-product-trigger" ref={trigger}
        aria-label={label(['Product', 'محصول']) + ' ' + current} aria-expanded={open} aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}>
        <span className="portal-product-label">
          {productIcon && <img className="portal-product-trigger-icon" src={productIcon} width="18" height="18" alt="" />}
          <bdi>{current}</bdi>
        </span>
        <span className="portal-product-chevron" aria-hidden="true" />
      </button>
      <ul className="portal-product-panel" id={panelId} ref={panel} hidden={!open}>
        {entries.map((id) => {
          const englishOnly = id === 'qnest' && qnestInEnglish;
          const option = {
            className: 'portal-product-option',
            'aria-current': id === product || undefined,
            onClick: chooseProduct,
          };
          const name = <bdi>{id ? products[id].name : allProducts}</bdi>;
          return (
            <li key={id ?? 'all'}>
              {englishOnly ? (
                <a {...option} href={englishQnest} hrefLang="en">
                  {name}<span className="portal-product-language">انگلیسی</span>
                </a>
              ) : <Link {...option} to={id ? products[id].home : '/'}>{name}</Link>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ProductLinks({mobile, onNavigate}: {mobile?: boolean; onNavigate?: () => void}) {
  const {product, label} = usePortal();
  const {pathname} = useLocation();
  const {withBaseUrl} = useBaseUrlUtils();
  const currentPath = pathname.replace(/\/$/, '');
  if (!product) return null;
  return products[product].links.map(({path, label: text}) => (
    <Link key={path} to={path} className={mobile ? 'menu__link' : 'portal-context-link'}
      aria-current={withBaseUrl(path).replace(/\/$/, '') === currentPath ? 'page' : undefined} onClick={onNavigate}>
      {label(text)}
    </Link>
  ));
}
