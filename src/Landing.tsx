import Link from '@docusaurus/Link';
import {usePluginData} from '@docusaurus/useGlobalData';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import {products, usePortal, type LandingData, type SourceProduct} from './products';

export default function Landing({product}: {product: SourceProduct}) {
  const {label} = usePortal();
  const data = (usePluginData('qbit-source-content') as Record<SourceProduct, LandingData>)[product];
  const {name, icon, start, prefix, featured, repo} = products[product];
  const logo = useBaseUrl(icon);

  return (
    <Layout title={name} description={data.subtitle}>
      <main className="portal-landing">
        <header className="portal-product-header">
          <div className="portal-product-title">
            <img src={logo} alt="" width="40" height="40" />
            <p className="portal-product-name"><bdi dir="ltr">{name}</bdi></p>
          </div>
          <h1>{data.title}</h1>
          <p className="portal-subtitle">{data.subtitle}</p>
          <div className="portal-actions">
            <Link className="button button--primary" to={start}>{data.primaryCta}</Link>
            <Link className="button button--secondary" href={'https://github.com/qbit-hub/' + repo}>
              {data.githubCta} <span className="portal-external-icon" aria-hidden="true" />
            </Link>
          </div>
        </header>
        <div className="portal-product-body">
          <section aria-labelledby="portal-product-scope">
            <h2 id="portal-product-scope">{data.scopeTitle}</h2>
            <ul className="portal-guide-list">
              {data.domains.map(({title, description, path}) => <li key={path}>
                <Link to={prefix + path}>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <span className="portal-forward-icon" aria-hidden="true" />
                </Link>
              </li>)}
            </ul>
          </section>
          <section className="portal-product-feature" aria-labelledby="portal-product-feature">
            <h2 id="portal-product-feature">{data.currentTitle}</h2>
            <p>{data.currentDescription}</p>
            <Link to={featured}>{data.currentLink ?? label(['Download and installation', 'دانلود و نصب'])}</Link>
          </section>
        </div>
        <section className="portal-product-principles" aria-labelledby="portal-product-principles">
          <h2 id="portal-product-principles">{data.principlesTitle}</h2>
          <ul>
            {data.principles.map(({title, description}) => <li key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>)}
          </ul>
        </section>
      </main>
    </Layout>
  );
}
