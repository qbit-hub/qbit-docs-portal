import Link from '@docusaurus/Link';
import {usePluginData} from '@docusaurus/useGlobalData';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import {products, usePortal, type LandingData, type Product} from './products';

export default function Landing({product}: {product: Product}) {
  const {label} = usePortal();
  const data = (usePluginData('qbit-source-content') as Record<Product, LandingData>)[product];
  const {name, icon, start, prefix, featured, repo} = products[product];
  const logo = useBaseUrl(icon);
  return (
    <Layout title={name} description={data.subtitle}>
      <main className="portal-landing">
        <section className="portal-hero">
          <div className="container">
            <div className="portal-hero-copy">
              <img src={logo} alt="" width="58" height="58" />
              <p className="portal-product-name"><bdi dir="ltr">{name}</bdi></p>
              <h1>{data.title}</h1>
              <p className="portal-subtitle">{data.subtitle}</p>
              <div className="portal-actions">
                <Link className="button button--primary button--lg" to={start}>{data.primaryCta}</Link>
                <Link className="button button--outline button--primary button--lg"
                  href={`https://github.com/qbit-hub/${repo}`}>{data.githubCta}</Link>
              </div>
            </div>
          </div>
        </section>
        <section className="container portal-section">
          <h2>{data.scopeTitle}</h2>
          <div className="portal-cards">
            {data.domains.map(({title, description, path}) => (
              <Link className="portal-card" key={path} to={prefix + path}>
                <h3>{title}</h3>
                <p>{description}</p>
              </Link>
            ))}
          </div>
        </section>
        <section className="container portal-section portal-feature">
          <h2>{data.currentTitle}</h2>
          <p>{data.currentDescription}</p>
          <Link to={featured}>{data.currentLink ?? label(['Download and installation', 'دانلود و نصب'])}</Link>
        </section>
        <section className="container portal-section">
          <h2>{data.principlesTitle}</h2>
          <div className="portal-cards">
            {data.principles.map(({title, description}) => (
              <article className="portal-card" key={title}>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </Layout>
  );
}
