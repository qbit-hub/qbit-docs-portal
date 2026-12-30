import {useDoc} from '@docusaurus/plugin-content-docs/client';
import ContentVisibility from '@theme/ContentVisibility';
import DocBreadcrumbs from '@theme/DocBreadcrumbs';
import DocContent from '@theme/DocItem/Content';
import DocFooter from '@theme/DocItem/Footer';
import DocPaginator from '@theme/DocItem/Paginator';
import DocVersionBadge from '@theme/DocVersionBadge';
import DocVersionBanner from '@theme/DocVersionBanner';
import TOC from '@theme/TOC';
import TOCItems from '@theme/TOCItems';
import type {Props} from '@theme/DocItem/Layout';
import {usePortal} from '../../../products';

export default function PortalArticle({children}: Props) {
  const {metadata, frontMatter, toc} = useDoc();
  const {label} = usePortal();
  const tocLabel = label(['On this page', 'در این صفحه']);
  const showTOC = !frontMatter.hide_table_of_contents && toc.length > 0;
  const tocProps = {
    toc,
    minHeadingLevel: frontMatter.toc_min_heading_level,
    maxHeadingLevel: frontMatter.toc_max_heading_level,
  };

  return (
    <div className="portal-reading-grid" data-outline={showTOC ? 'visible' : 'hidden'}>
      <article className="portal-article">
        <header className="portal-article-header">
          <DocBreadcrumbs />
          <ContentVisibility metadata={metadata} />
          <DocVersionBanner />
          <DocVersionBadge />
          {showTOC && (
            <details className="portal-outline-mobile">
              <summary>{tocLabel}</summary>
              <TOCItems {...tocProps} />
            </details>
          )}
        </header>
        <DocContent>{children}</DocContent>
        <DocFooter />
        <DocPaginator />
      </article>
      {showTOC && (
        <aside className="portal-outline-rail">
          <nav className="portal-outline" aria-label={tocLabel}>
            <p className="portal-outline-title">{tocLabel}</p>
            <TOC {...tocProps} />
          </nav>
        </aside>
      )}
    </div>
  );
}
