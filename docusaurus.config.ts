import {readFileSync} from 'node:fs';
import type {Options, ThemeConfig} from '@docusaurus/preset-classic';
import type {Config} from '@docusaurus/types';
import {themes} from 'prism-react-renderer';
import sources from './sources.json';
import type {LandingData, Locale, SourceProduct as Product} from './src/products';
import legacyLinks from './scripts/legacy-links.mjs';

const url = process.env.DOCS_SITE_URL ?? 'https://docs.qbit.click';
const baseUrl = process.env.DOCS_BASE_PATH ?? '/';
if (new URL(url).origin !== url || !/^\/(?:[A-Za-z0-9._-]+\/)*$/.test(baseUrl)) {
  throw new Error('DOCS_SITE_URL must be an origin and DOCS_BASE_PATH must begin and end with /');
}

const stage = './.stage/content';
const routes: Record<Product, string> = {console: 'guide', cli: 'cli/guide', toolkit: 'ai-toolkit'};

function docs(product: Product): Exclude<Options['docs'], undefined | false> {
  const source = sources[product];
  return {
    path: `${stage}/docs/${product}`,
    routeBasePath: routes[product],
    sidebarPath: `${stage}/sidebars/${product}.json`,
    beforeDefaultRemarkPlugins: [[legacyLinks, {product, siteBase: baseUrl, siteOrigin: url}]],
    editUrl: ({docPath, locale: docLocale}) => {
      const translated = docLocale !== source.defaultLocale;
      const path = (translated ? source.translations : source.docs)
        .find(([, destination]) => destination === docPath)?.[0]
        ?? source.docs.find(([, destination]) => destination === docPath)?.[0];
      return path && `${source.repository.replace(/\.git$/, '')}/edit/main/${path}`;
    },
  };
}

export default function configure(): Config {
  return {
    title: 'Qbit Developer Docs',
    url,
    baseUrl,
    favicon: 'brand/qbit-docs-mark.png',
    organizationName: 'qbit-hub',
    projectName: 'qbit-docs-portal',
    // Both Pages layouts can be built in the same checkout. Extracted CSS
    // must use the current build's asset base path.
    future: {v4: true, faster: {rspackPersistentCache: false}},
    trailingSlash: false,
    staticDirectories: [`${stage}/static`, './static'],
    onBrokenLinks: 'throw',
    onBrokenAnchors: 'throw',
    onDuplicateRoutes: 'throw',
    markdown: {hooks: {onBrokenMarkdownLinks: 'throw'}},
    i18n: {
      path: `${stage}/i18n`,
      defaultLocale: 'fa',
      locales: ['fa', 'en'],
      localeConfigs: {
        fa: {label: 'فارسی', direction: 'rtl', htmlLang: 'fa-IR', calendar: 'persian'},
        en: {label: 'English', direction: 'ltr', htmlLang: 'en-US'},
      },
    },
    presets: [['classic', {
      docs: docs('console'),
      blog: false,
      theme: {customCss: './src/custom.css'},
    } satisfies Options]],
    plugins: [
      ['@docusaurus/plugin-content-docs', {id: 'cli', ...docs('cli')}],
      ['@docusaurus/plugin-content-docs', {id: 'toolkit', ...docs('toolkit')}],
      () => ({
        name: 'qbit-native-css-layers',
        configurePostCss(options) {
          // Flattening separate CSS files loses the layer order between
          // Infima and the portal's unlayered styles.
          const preset = options.plugins.find(
            (plugin) => Array.isArray(plugin) && String(plugin[0]).includes('postcss-preset-env'),
          );
          if (Array.isArray(preset)) preset[1].features = {...preset[1].features, 'cascade-layers': false};
          return options;
        },
      }),
      ({i18n}) => ({
        name: 'qbit-source-content',
        async contentLoaded({actions}) {
          const content: Record<Product, {landing: Record<Locale, LandingData>}> =
            JSON.parse(readFileSync(`${stage}/catalog.json`, 'utf8'));
          actions.setGlobalData(Object.fromEntries(
            Object.entries(content).map(([id, source]) => [id, source.landing[i18n.currentLocale as Locale]]),
          ));
        },
      }),
    ],
    themeConfig: {
      navbar: {
        title: 'Qbit Developer Docs',
        logo: {alt: '', src: 'brand/qbit-docs-mark.png'},
        items: [
          {type: 'custom-product', position: 'left'},
          {type: 'search', position: 'right'},
          {type: 'localeDropdown', position: 'right'},
        ],
      },
      prism: {
        theme: themes.github,
        darkTheme: themes.dracula,
        additionalLanguages: ['bash', 'powershell', 'json', 'toml'],
      },
    } satisfies ThemeConfig,
  };
}
