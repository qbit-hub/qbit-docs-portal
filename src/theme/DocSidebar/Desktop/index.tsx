import {useState} from 'react';
import Link from '@docusaurus/Link';
import type {PropSidebarItem} from '@docusaurus/plugin-content-docs';
import DocSidebarItems from '@theme/DocSidebarItems';
import type {Props} from '@theme/DocSidebar/Desktop';
import {normalizeSearchText} from '../../../components/searchText';
import {products, usePortal} from '../../../products';

function filterSidebar(items: readonly PropSidebarItem[], query: string): PropSidebarItem[] {
  return items.flatMap<PropSidebarItem>((item) => {
    if (item.type === 'html') return [];
    const matches = normalizeSearchText(item.label).includes(query);
    if (item.type === 'link') return matches ? [item] : [];
    const children = filterSidebar(item.items, query);
    if (matches) return [{...item, collapsed: false}];
    return children.length ? [{...item, items: children, collapsed: false}] : [];
  });
}

export default function PortalDocSidebar({path, sidebar, onCollapse, isHidden}: Props) {
  const {product, label} = usePortal();
  const [filter, setFilter] = useState('');
  if (isHidden) return null;
  const query = normalizeSearchText(filter).trim();
  const visible = query ? filterSidebar(sidebar, query) : sidebar;
  const title = product ? products[product].name : label(['Documentation', 'مستندات']);
  const navLabel = label(['Document navigation', 'فهرست مستندات']);

  return (
    <div className="portal-sidebar-panel">
      <div className="portal-sidebar-head">
        <div className="portal-sidebar-product">
          {product ? <Link to={products[product].home}><bdi>{title}</bdi></Link> : <strong>{title}</strong>}
          <button type="button" onClick={onCollapse} data-sidebar-toggle
            aria-label={label(['Hide document navigation', 'جمع کردن فهرست مستندات'])}>
            <span className="portal-forward-icon" aria-hidden="true" />
          </button>
        </div>
        <label className="portal-sidebar-filter">
          <span className="portal-search-icon" aria-hidden="true" />
          <input type="search" dir="auto" value={filter} onChange={(event) => setFilter(event.target.value)}
            aria-label={label(['Filter pages', 'فیلتر صفحات'])}
            placeholder={label(['Filter pages', 'فیلتر صفحات'])} />
        </label>
      </div>
      <nav className="portal-sidebar-tree menu" aria-label={navLabel}>
        <ul className="theme-doc-sidebar-menu menu__list" key={query}>
          <DocSidebarItems items={visible} activePath={path} level={1} />
        </ul>
        {query && !visible.length && <p role="status">{label(['No pages match.', 'صفحه‌ای پیدا نشد.'])}</p>}
      </nav>
    </div>
  );
}
