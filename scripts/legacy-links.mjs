import {readFileSync} from 'node:fs';

const rows = JSON.parse(readFileSync(new URL('../legacy-routes.json', import.meta.url), 'utf8'));
const normalize = (path) => path.replace(/\/$/, '') || '/';
const routes = new Map(rows.map(({old, target}) => {
  const url = new URL(old);
  return [url.host + normalize(url.pathname), target];
}));
const legacyHosts = {
  console: 'docs.qbit.click',
  cli: 'cli.qbit.click',
  toolkit: 'ai-toolkit.qbit.click',
};
const githubPaths = {
  'qbit-console-user-docs': legacyHosts.console,
  'qbit-cli': legacyHosts.cli,
  'qbit-ai-toolkit': legacyHosts.toolkit,
};

export default function legacyLinks({product, siteBase, siteOrigin}) {
  return (tree, file) => {
    const locale = file.path.replaceAll('\\', '/').includes('/i18n/en/') ? 'en' : 'fa';
    const host = legacyHosts[product];
    const legacyDefault = product === 'toolkit' ? 'en' : 'fa';
    const localePrefix = locale === legacyDefault ? '' : `/${locale}`;

    function rewrite(value) {
      if (!value.startsWith('/') && !/^https?:\/\//i.test(value)) return value;
      const url = new URL(value, `https://${host}`);
      const rooted = value.startsWith('/') && !value.startsWith('//');
      let legacyHost = url.host;
      let path = url.pathname;
      if (legacyHost === 'qbit-hub.github.io') {
        const [, repo, ...segments] = path.split('/');
        if (!githubPaths[repo]) return value;
        legacyHost = githubPaths[repo];
        path = '/' + segments.join('/');
      }
      if (!Object.values(legacyHosts).includes(legacyHost)) return value;

      // Old Docusaurus Markdown made unprefixed root links locale-relative.
      if (rooted && !/^\/(en|fa)(\/|$)/.test(path)) {
        path = localePrefix + path;
      }
      const mapped = routes.get(legacyHost + normalize(path));
      if (!mapped) {
        if (rooted) {
          // Leave new product-local paths available to source authors. The
          // production build rejects missing route, asset and anchor targets.
          const routeBase = product === 'cli' ? '/cli' : product === 'toolkit' ? '/ai-toolkit' : '';
          const prefix = locale === 'en' ? '/en' : '';
          const tail = url.pathname.replace(/^\/(en|fa)(?=\/|$)/, '');
          return portalLink(prefix + routeBase + tail, url);
        }
        throw new Error(`Unknown legacy documentation link: ${value}`);
      }
      return portalLink(mapped, url);
    }

    function portalLink(path, url) {
      if (/\.(svg|png|jpe?g|gif|webp|ico|avif|pdf)$/i.test(path)) {
        // The default MDX loader resolves this to a verified static file.
        return path + url.search + url.hash;
      }
      const localeBase = locale === 'en' ? '/en' : '';
      if ((locale === 'en') === path.startsWith('/en/')) {
        return (path.slice(localeBase.length) || '/') + url.search + url.hash;
      }
      // Crossing locales requires a document navigation and the site base.
      return siteOrigin + siteBase.replace(/\/$/, '') + path + url.search + url.hash;
    }

    function visit(node) {
      if (['link', 'definition', 'image'].includes(node.type) && typeof node.url === 'string') {
        node.url = rewrite(node.url);
      }
      if (!node.children) return;
      if (product === 'toolkit') {
        // Keep the citation's text while withholding its internal destination.
        node.children = node.children.flatMap((child) =>
          child.type === 'link' && child.url === '../ai-tooling/installer-rollout.md'
            ? child.children : [child],
        );
      }
      for (const child of node.children) visit(child);
    }
    visit(tree);
  };
}
