import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import {products, usePortal, type LocalText, type Product} from '../products';

const descriptions: Record<Product, LocalText> = {
  qnest: [
    'Explore the typed Rust backend framework in the QNest 0.1.0 local candidate.',
    'راهنمای انگلیسی نسخهٔ آزمایشی ۰٫۱٫۰ چارچوب بک‌اند QNest برای Rust را بخوانید.',
  ],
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

const directory = ['console', 'cli', 'toolkit', 'prismode'] as const;

const starterLinks: {path: string; label: LocalText}[] = [
  {path: products.console.start, label: ['Get started with Console', 'شروع کار با کنسول']},
  {path: products.cli.featured, label: ['Install Qbit CLI', 'نصب خط فرمان کیوبیت']},
  {path: products.toolkit.start, label: ['Get started with AI Toolkit', 'شروع کار با جعبه‌ابزار هوش مصنوعی']},
];

function ProductTile({id}: {id: Product | 'prismode'}) {
  const {label, locale} = usePortal();
  const product = id === 'prismode' ? undefined : products[id];
  const name = product?.name ?? 'Prismode UI';
  const icon = useBaseUrl(product?.icon ?? '');
  const englishQnest = useBaseUrl('/en/qnest/');
  const description = id === 'prismode' ? label([
    'Explore the React component library and use it in your own interface.',
    'کتابخانهٔ کامپوننت‌های React را در رابط کاربری خود به‌کار بگیرید.',
  ]) : label(descriptions[id]);
  const cta = product ? label(['Read the docs', 'مطالعهٔ مستندات']) : label(['External docs', 'مستندات خارجی']);
  const content = (
    <>
      <span className="portal-tile-icon" aria-hidden="true">
        {icon ? <img src={icon} width="26" height="26" alt="" /> : <span className="portal-component-icon" />}
      </span>
      <span className="portal-tile-copy">
        <strong id={'product-' + id}><bdi dir="ltr">{name}</bdi></strong>
        <span className="portal-tile-description">{description}</span>
      </span>
      <span className="portal-tile-cta" id={'docs-' + id}>
        <span className="portal-visually-hidden">{cta}</span>
        <span aria-hidden="true" className={product ? 'portal-forward-icon' : 'portal-external-icon'} />
      </span>
    </>
  );
  const props = {
    className: id === 'qnest' ? 'portal-tile portal-tile-qnest' : 'portal-tile',
    'aria-labelledby': 'product-' + id + ' docs-' + id,
  };
  if (id === 'qnest' && locale === 'fa') return <a {...props} href={englishQnest}>{content}</a>;
  if (!product) return <a {...props} href="https://prismode-ui.qbit.click/">{content}</a>;
  return <Link {...props} to={product.home}>{content}</Link>;
}

export default function PortalHome() {
  const {locale, label, qnestPreview} = usePortal();
  const illustration = useBaseUrl('/brand/qbit-reference.webp');
  const title = label(['Qbit Developer Docs', 'مستندات توسعه‌دهندگان Qbit']);
  return (
    <Layout title={title}>
      <main className="portal-home">
        <section className="portal-home-heading" aria-labelledby="portal-home-title">
          <div className="portal-home-copy">
            <h1 id="portal-home-title">{locale === 'fa'
              ? <>مستندات <span>توسعه‌دهندگان <bdi dir="ltr">Qbit</bdi></span></>
              : <>Qbit <span>Developer Docs</span></>}</h1>
            <p>{label([
              'Guides and technical references for building with Qbit products.',
              'راهنماها و مراجع فنی برای ساخت و توسعه با محصولات کیوبیت.',
            ])}</p>
            <Link className="portal-search-shortcut" to="/search/all">
              <span className="portal-search-icon" aria-hidden="true" />
              {label(['Search all products', 'جست‌وجو در همه محصولات'])}
              <span className="portal-forward-icon" aria-hidden="true" />
            </Link>
          </div>
          <div className="portal-hero-art">
            <img src={illustration} width="1200" height="800" alt="" fetchPriority="high" />
          </div>
        </section>
        <section className="portal-directory" aria-labelledby="portal-directory-title">
          <h2 id="portal-directory-title">{label(['Explore products', 'مستندات محصولات'])}</h2>
          <div className="portal-product-grid">
            {directory.map((id) => <ProductTile key={id} id={id} />)}
            {qnestPreview && <ProductTile id="qnest" />}
          </div>
        </section>
        <section className="portal-start" aria-labelledby="portal-start-title">
          <h2 id="portal-start-title">{label(['Start here', 'شروع کار'])}</h2>
          <ul>
            {starterLinks.map(({path, label: text}) => <li key={path}>
              <Link to={path}>{label(text)} <span className="portal-forward-icon" aria-hidden="true" /></Link>
            </li>)}
          </ul>
        </section>
      </main>
    </Layout>
  );
}
