import {copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join, relative, resolve} from 'node:path';
import {load} from 'cheerio';

const output = resolve(process.argv[2] ?? 'build');
const base = process.env.DOCS_BASE_PATH ?? '/';
const origin = process.env.DOCS_SITE_URL ?? 'https://docs.qbit.click';
const legacy = JSON.parse(readFileSync(new URL('../legacy-routes.json', import.meta.url), 'utf8'));
const sources = JSON.parse(readFileSync(new URL('../sources.json', import.meta.url), 'utf8'));
const assets = new Set(Object.values(sources).flatMap(({assets: files}) => files.map(([, path]) => path)));
const localAssets = new Set([
  'licenses/vazirmatn.txt',
  'brand/qbit-docs-mark.png',
  'brand/qbit-field-guide.webp',
  'brand/qbit-reference.webp',
]);
const productLandings = ['console', 'cli', 'ai-toolkit'];
const portalPages = new Set([
  '/console', '/search/all', '/search/console', '/search/cli', '/search/ai-toolkit', '/search/qnest',
]);
const locales = ['fa', 'en'];
const products = ['console', 'cli', 'toolkit'];
const errors = [];
const pages = new Map();
const outputFiles = new Set();
const indexes = Object.fromEntries(locales.map((locale) => [
  locale, Object.fromEntries(products.map((product) => [product, []])),
]));
const normalize = (path) => path.replace(/\/$/, '') || '/';
const prefix = (locale) => locale === 'en' ? 'en/' : '';
const inBase = (path) => base + path.replace(/^\//, '');

function classify(route) {
  const locale = route.startsWith('/en/') || route === '/en' ? 'en' : 'fa';
  const path = locale === 'en' ? route.slice(3) || '/' : route;
  const product = path.startsWith('/cli/') || path === '/cli' ? 'cli'
    : path.startsWith('/ai-toolkit/') || path === '/ai-toolkit' ? 'toolkit' : 'console';
  return {locale, product, path};
}

for (const path of readdirSync(output, {recursive: true, withFileTypes: true})) {
  if (!path.isFile()) continue;
  const diskPath = join(path.parentPath, path.name);
  const file = relative(output, diskPath).replaceAll('\\', '/');
  outputFiles.add(file);
  const unlocalized = file.replace(/^en\//, '');
  if (assets.has(unlocalized) || localAssets.has(unlocalized)) {
    const source = localAssets.has(unlocalized) ? 'static' : '.stage/content/static';
    if (!readFileSync(diskPath).equals(readFileSync(join(source, unlocalized)))) {
      errors.push(`Unexpected asset contents ${file}`);
    }
    continue;
  }
  if (/^assets\/(?:js|css|images|files|fonts)\//.test(unlocalized) || unlocalized === 'sitemap.xml') continue;
  if (!file.endsWith('.html')) {
    errors.push(`Unexpected public file ${file}`);
    continue;
  }
  const $ = load(readFileSync(diskPath, 'utf8'));
  if (unlocalized === '404.html') continue;
  const canonical = $('link[rel="canonical"]').attr('href');
  if (!canonical?.startsWith(origin + base)) {
    errors.push(`Missing or incorrect canonical URL in ${file}: ${canonical}`);
    continue;
  }
  const route = normalize('/' + new URL(canonical).pathname.slice(base.length));
  if (pages.has(route)) errors.push(`Duplicate built route ${route}`);
  const anchors = new Set($('[id]').map((_, el) => $(el).attr('id')).get());
  pages.set(route, {file, $, anchors});

  const {locale, product, path: localizedPath} = classify(route);
  const expectedDir = locale === 'en' ? 'ltr' : 'rtl';
  if ($('html').attr('dir') !== expectedDir) errors.push(`Incorrect text direction in ${route}`);
  const article = $('.theme-doc-markdown');
  if (article.length) {
    const title = article.find('h1').first().text().trim();
    article.find('.hash-link').remove();
    indexes[locale][product].push({
      path: localizedPath,
      product,
      title,
      text: article.text().replace(/\s+/g, ' ').trim(),
    });
    if (!title) errors.push(`Missing document heading in ${route}`);
  } else if (!legacy.some((row) => row.locale && normalize(row.target) === route) &&
      !portalPages.has(localizedPath)) {
    errors.push(`Unexpected standalone page ${route}`);
  }
}

for (const {old, target, anchors = [], locale} of legacy) {
  if (!locale) {
    if (!outputFiles.has(target.slice(1))) errors.push(`Missing legacy asset ${old} → ${target}`);
    continue;
  }
  const page = pages.get(normalize(target));
  if (!page) {
    errors.push(`Missing legacy route ${old} → ${target}`);
    continue;
  }
  for (const anchor of anchors) {
    if (!page.anchors.has(anchor)) errors.push(`Missing legacy fragment ${old}#${anchor}`);
  }
}

for (const [route, {$}] of pages) {
  for (const element of $('a[href], img[src], script[src], link[rel="stylesheet"], source[src]').toArray()) {
    const value = $(element).attr('href') ?? $(element).attr('src');
    const target = new URL(value, origin + inBase(route));
    if (target.origin !== origin) continue;
    if (!target.pathname.startsWith(base) && target.pathname !== base.slice(0, -1)) {
      errors.push(`Link outside the deployment base in ${route}: ${value}`);
      continue;
    }
    const path = decodeURIComponent(target.pathname.slice(base.length));
    const page = pages.get(normalize('/' + path));
    if (!page && !outputFiles.has(path)) {
      errors.push(`Missing internal target in ${route}: ${value}`);
    } else if (page && target.hash && !page.anchors.has(decodeURIComponent(target.hash.slice(1)))) {
      // Docusaurus adds this client-side skip target to every route.
      if (target.hash !== '#__docusaurus_skipToContent_fallback') {
        errors.push(`Missing internal fragment in ${route}: ${value}`);
      }
    }
  }
}

for (const locale of locales) {
  for (const product of products) {
    const {docs, translations, defaultLocale} = sources[product];
    if (locale !== defaultLocale && product !== 'toolkit' &&
        JSON.stringify(docs.filter(([, path]) => /\.mdx?$/.test(path)).map(([, path]) => path).sort()) !==
        JSON.stringify(translations.filter(([, path]) => /\.mdx?$/.test(path)).map(([, path]) => path).sort())) {
      errors.push(`Incomplete translated sources for ${product}`);
    }
    const expected = docs.filter(([, path]) => /\.mdx?$/.test(path)).length;
    if (indexes[locale][product].length !== expected) {
      errors.push(`Expected ${expected} ${product} documents in ${locale}, built ${indexes[locale][product].length}`);
    }
  }
}

if (errors.length) throw new Error(errors.join('\n'));

for (const locale of locales) {
  for (const section of productLandings) {
    // Keep the extensionless canonical URLs and serve the documented
    // trailing-slash entries on directory-based static hosts as well.
    const folder = join(output, prefix(locale), section);
    mkdirSync(folder, {recursive: true});
    copyFileSync(join(output, prefix(locale), section + '.html'), join(folder, 'index.html'));
  }
  const directory = join(output, prefix(locale), 'search-index');
  if (existsSync(directory)) throw new Error(`Unexpected existing search index in ${directory}`);
  mkdirSync(directory);
  const scoped = indexes[locale];
  for (const [id, documents] of Object.entries({...scoped, all: Object.values(scoped).flat()})) {
    documents.sort((left, right) => left.path.localeCompare(right.path));
    writeFileSync(join(directory, id + '.json'), JSON.stringify(documents));
  }
}

console.log(`Verified ${pages.size} routes, ${legacy.length} legacy URLs and ${legacy.flatMap(({anchors = []}) => anchors).length} legacy anchors at ${origin}${base}`);
console.log(`Indexed ${Object.values(indexes).flatMap(Object.values).flat().length} approved documents in product and global indexes.`);
