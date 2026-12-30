import {useEffect, useRef, useState} from 'react';
import {useDocsSidebar} from '@docusaurus/plugin-content-docs/client';
import {useLocation} from '@docusaurus/router';
import BackToTopButton from '@theme/BackToTopButton';
import DocSidebar from '@theme/DocSidebar';
import type {Props} from '@theme/DocRoot/Layout';
import {usePortal} from '../../../products';

export default function PortalDocLayout({children}: Props) {
  const sidebar = useDocsSidebar();
  const {pathname} = useLocation();
  const {label} = usePortal();
  const [collapsed, setCollapsed] = useState(false);
  const sidebarRegion = useRef<HTMLElement>(null);
  const restoreFocus = useRef(false);

  function toggleSidebar() {
    restoreFocus.current = true;
    setCollapsed((current) => !current);
  }

  useEffect(() => {
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    sidebarRegion.current?.querySelector<HTMLButtonElement>('[data-sidebar-toggle]')?.focus();
  }, [collapsed]);

  return (
    <div className="portal-doc-shell" data-sidebar={sidebar ? (collapsed ? 'collapsed' : 'open') : 'none'}>
      <BackToTopButton />
      {sidebar && (
        <aside ref={sidebarRegion} className="theme-doc-sidebar-container portal-doc-sidebar">
          {collapsed && (
            <button type="button" className="portal-sidebar-restore" data-sidebar-toggle onClick={toggleSidebar}
              aria-label={label(['Show document navigation', 'نمایش فهرست مستندات'])}>
              <span className="portal-forward-icon" aria-hidden="true" />
            </button>
          )}
          <DocSidebar sidebar={sidebar.items} path={pathname} onCollapse={toggleSidebar} isHidden={collapsed} />
        </aside>
      )}
      <main className="portal-doc-main" id="portal-doc-main">{children}</main>
    </div>
  );
}
