import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import {products, usePortal, type LocalText, type Product} from '../products';

const descriptions: Record<Product, LocalText> = {
  console: [
    'Connect and manage remote servers, monitor resources, and configure alerts and access.',
    'سرورهای راه دور را متصل و مدیریت کنید، منابع را پایش کنید و هشدارها و دسترسی‌ها را تنظیم کنید.',
  ],
  cli: [
    'Set up development environments, install packages, and automate project tasks from your terminal.',
    'محیط توسعه را آماده کنید، بسته‌ها را نصب کنید و کارهای پروژه را از ترمینال خودکار کنید.',
  ],
  toolkit: [
    'Build AI-assisted development workflows with prompting guides, agent skills, and MCP.',
    'با راهنماهای مهندسی پرامپت، مهارت‌های عامل‌ها و MCP، گردش‌کار توسعه با هوش مصنوعی بسازید.',
  ],
};

function ProductTile({id}: {id: Product | 'prismode'}) {
  const {label} = usePortal();
  const product = id === 'prismode' ? undefined : products[id];
  const name = product?.name ?? 'Prismode UI';
  const icon = useBaseUrl(product?.icon ?? '');
  const description = id === 'prismode' ? label([
    'Explore the React component library and learn how to use it in your own interface.',
    'با کتابخانهٔ کامپوننت‌های React آشنا شوید و استفاده از آن‌ها را در رابط کاربری خود یاد بگیرید.',
  ]) : label(descriptions[id]);
  const cta = label(['Read the docs', 'مطالعهٔ مستندات']);
  const content = (
    <>
      <span className="portal-tile-icon" aria-hidden="true">
        {icon ? <img src={icon} width="26" height="26" alt="" /> : <span className="portal-component-icon" />}
      </span>
      <h2 id={`product-${id}`}><bdi dir="ltr">{name}</bdi></h2>
      <p>{description}</p>
      <span className="portal-tile-cta" id={`docs-${id}`}>{cta}
        {!product && <span aria-hidden="true" className="portal-external-icon" />}
      </span>
    </>
  );
  const props = {className: 'portal-tile', 'aria-labelledby': `product-${id} docs-${id}`};
  return product ? <Link {...props} to={product.home}>{content}</Link>
    : <a {...props} href="https://prismode-ui.qbit.click/">{content}</a>;
}

export default function PortalHome() {
  const {locale, label} = usePortal();
  const title = label(['Qbit Developer Docs', 'مستندات توسعه‌دهندگان Qbit']);
  return (
    <Layout title={title}>
      <main className="portal-home">
        <div className="portal-home-heading">
          <h1>{locale === 'fa' ? <>مستندات توسعه‌دهندگان <bdi dir="ltr">Qbit</bdi></> : title}</h1>
          <Link className="portal-search-shortcut" to="/search/all">
            <span className="portal-search-icon" aria-hidden="true" />
            {label(['Search all products', 'جست‌وجو در همه محصولات'])}
          </Link>
        </div>
        <div className="portal-product-grid">
          {(['console', 'cli', 'toolkit', 'prismode'] as const).map((id) => <ProductTile key={id} id={id} />)}
        </div>
      </main>
    </Layout>
  );
}
