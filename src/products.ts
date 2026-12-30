import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {useLocation} from '@docusaurus/router';

export type SourceProduct = 'console' | 'cli' | 'toolkit';
export type Product = SourceProduct | 'qnest';
export type Locale = 'fa' | 'en';
export type LocalText = readonly [en: string, fa: string];

export type LandingData = {
  title: string;
  subtitle: string;
  primaryCta: string;
  githubCta: string;
  scopeTitle: string;
  domains: {title: string; description: string; path: string}[];
  currentTitle: string;
  currentDescription: string;
  currentLink?: string;
  principlesTitle: string;
  principles: {title: string; description: string}[];
};

type ProductConfig = {
  name: string;
  home: string;
  prefix: string;
  start: string;
  search: string;
  featured: string;
  icon: string;
  repo: string;
  links: {path: string; label: LocalText}[];
};

export const products: Record<Product, ProductConfig> = {
  console: {
    name: 'Qbit Console',
    home: '/console/',
    prefix: '',
    start: '/guide/getting-started',
    search: '/search/console',
    featured: '/guide/remote-servers',
    icon: '/favicon.svg',
    repo: 'qbit-console-user-docs',
    links: [
      {path: '/guide/getting-started', label: ['Guide', 'راهنما']},
      {path: '/guide/remote-servers', label: ['Remote servers', 'سرورهای ریموت']},
      {path: '/guide/monitoring', label: ['Monitoring', 'مانیتورینگ']},
    ],
  },
  cli: {
    name: 'Qbit CLI',
    home: '/cli/',
    prefix: '/cli',
    start: '/cli/guide/getting-started',
    search: '/search/cli',
    featured: '/cli/guide/download-install',
    icon: '/icon.svg',
    repo: 'qbit-cli',
    links: [
      {path: '/cli/guide/download-install', label: ['Installation', 'نصب']},
      {path: '/cli/guide/getting-started', label: ['Commands', 'دستورها']},
      {path: '/cli/guide/configuration', label: ['Configuration', 'پیکربندی']},
    ],
  },
  toolkit: {
    name: 'Qbit AI Toolkit',
    home: '/ai-toolkit/',
    prefix: '/ai-toolkit',
    start: '/ai-toolkit/getting-started',
    search: '/search/ai-toolkit',
    featured: '/ai-toolkit/codex-ai-tooling',
    icon: '/img/qbit-ai-toolkit-logo.svg',
    repo: 'qbit-ai-toolkit',
    links: [
      {path: '/ai-toolkit/prompt-engineering', label: ['Prompt engineering', 'مهندسی پرامپت']},
      {path: '/ai-toolkit/ai-tools', label: ['AI tools', 'ابزارهای AI']},
      {path: '/ai-toolkit/mcp', label: ['MCP', 'MCP']},
      {path: '/ai-toolkit/agents', label: ['Agents', 'ایجنت‌ها']},
      {path: '/ai-toolkit/engineering', label: ['Engineering', 'مهندسی']},
    ],
  },
  qnest: {
    name: 'QNest',
    home: '/qnest/',
    prefix: '/qnest',
    start: '/qnest/quickstart',
    search: '/search/qnest',
    featured: '/qnest/api-reference',
    icon: '/brand/qbit-docs-mark.png',
    repo: 'qnest',
    links: [
      {path: '/qnest/installation', label: ['Installation', 'نصب']},
      {path: '/qnest/quickstart', label: ['Quickstart', 'شروع سریع']},
      {path: '/qnest/api-reference', label: ['Runtime API', 'مرجع API']},
    ],
  },
};

export function usePortal() {
  const {siteConfig, i18n} = useDocusaurusContext();
  const {pathname, search} = useLocation();
  const basePath = siteConfig.baseUrl.replace(/\/$/, '');
  const path = pathname.slice(basePath.length).replace(/\/$/, '') || '/';
  const from = path === '/search/all' ? new URLSearchParams(search).get('product') : null;
  const qnestPreview = siteConfig.customFields?.qnestLocalPreview === true;
  const availableProducts = (Object.keys(products) as Product[])
    .filter((key) => key !== 'qnest' || (qnestPreview && i18n.currentLocale === 'en'));
  const product = availableProducts.find((key) => {
    const {home, search: searchPath} = products[key];
    return key === from || path === home.slice(0, -1) || path.startsWith(home) ||
      path === searchPath || (key === 'console' && path.startsWith('/guide/'));
  });
  return {
    product,
    availableProducts,
    qnestPreview,
    isHome: path === '/',
    isSearch: /^\/search(?:\/|$)/.test(path) || path === '/cli/search' || path === '/ai-toolkit/search',
    locale: i18n.currentLocale as Locale,
    label: ([en, fa]: LocalText) => i18n.currentLocale === 'en' ? en : fa,
  };
}
