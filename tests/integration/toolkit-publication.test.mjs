import {readFileSync, readdirSync} from 'node:fs';
import {join, relative, resolve} from 'node:path';
import {expect, test} from 'bun:test';
import {load} from 'cheerio';

const stage = resolve('.stage/content');
const build = resolve(process.env.DOCS_OUT_DIR ?? 'build');
const base = process.env.DOCS_BASE_PATH ?? '/';
const sources = JSON.parse(readFileSync(new URL('../../sources.json', import.meta.url), 'utf8'));
const legacy = JSON.parse(readFileSync(new URL('../../legacy-routes.json', import.meta.url), 'utf8'));
const read = (root, path) => readFileSync(join(root, path), 'utf8');
const json = (root, path) => JSON.parse(read(root, path));
const isInternalRoute = (path) => /^(?:\/en)?\/ai-toolkit\/ai-tooling(?:\/|$)/.test(path);

function stagedToolkitDocs(path) {
  const root = join(stage, path);
  return readdirSync(root, {recursive: true, withFileTypes: true})
    .filter((entry) => entry.isFile() && /\.mdx?$/.test(entry.name))
    .map(({parentPath, name}) => relative(root, join(parentPath, name)).replaceAll('\\', '/'))
    .sort();
}

test('stages exactly the approved Toolkit documents in both locales', () => {
  for (const [path, entries] of [
    ['i18n/en/docusaurus-plugin-content-docs-toolkit/current', sources.toolkit.docs],
    ['docs/toolkit', sources.toolkit.translations],
  ]) {
    const staged = stagedToolkitDocs(path);
    expect(staged).toHaveLength(42);
    expect(staged).toEqual(entries.map(([, destination]) => destination).sort());
    expect(staged.filter((file) => file.startsWith('ai-tooling/'))).toEqual([]);
  }
});

test('stages only public Toolkit sidebar items and keeps their order and locale labels', () => {
  const sidebar = json(stage, 'sidebars/toolkit.json');
  expect(Object.keys(sidebar)).toEqual(['overview', 'promptEngineering', 'aiTools', 'mcp', 'agentsAndSkills', 'engineering']);
  expect(sidebar.aiTools.map((item) => typeof item === 'string' ? item : item.label)).toEqual([
    'ai-tools/index', 'Implementation guides', 'CodexPro', 'ai-tools/codex-chatgpt-web',
    'Codex AI Tooling installer', 'Setup & reusable assets',
  ]);
  expect(JSON.stringify(sidebar)).not.toContain('ai-tooling/');
  const labels = json(stage, 'i18n/fa/docusaurus-plugin-content-docs-toolkit/current.json');
  expect(labels).not.toHaveProperty(['sidebar.aiTools.category.Repository tooling']);
  expect(labels['sidebar.aiTools.category.Implementation guides'].message).toBe('راهنماهای پیاده‌سازی');
});

for (const locale of ['fa', 'en']) {
  const directory = locale === 'fa' ? '' : 'en/';
  const localePrefix = locale === 'fa' ? '' : '/en';

  test(`${locale} builds the public Toolkit routes, anchors, navigation and sitemap`, () => {
    const sitemap = read(build, directory + 'sitemap.xml');
    expect(sitemap).not.toContain('/ai-toolkit/ai-tooling');
    const routes = new Set([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)]
      .map(([, url]) => '/' + new URL(url).pathname.slice(base.length)));
    const toolkitRoutes = [...routes].filter((path) =>
      path === localePrefix + '/ai-toolkit' || path.startsWith(localePrefix + '/ai-toolkit/'));
    expect(toolkitRoutes.filter(isInternalRoute)).toEqual([]);

    const publicRows = legacy.filter(({target, locale: rowLocale}) => rowLocale === locale &&
      (target === localePrefix + '/ai-toolkit' || target.startsWith(localePrefix + '/ai-toolkit/')));
    expect(publicRows.length).toBeGreaterThan(40);
    for (const {target, anchors = []} of publicRows) {
      const route = target.replace(/\/$/, '');
      if (route === localePrefix + '/ai-toolkit/search') {
        expect(routes).not.toContain(route);
        expect(routes).toContain(localePrefix + '/search/ai-toolkit');
      } else {
        expect(routes).toContain(route);
      }
      const $ = load(read(build, route.slice(1) + '.html'));
      const ids = new Set($('[id]').map((_, element) => $(element).attr('id')).get());
      for (const anchor of anchors) expect(ids.has(anchor)).toBe(true);
      const hrefs = $('a[href]').map((_, element) => $(element).attr('href')).get();
      expect(hrefs.filter((href) => {
        const path = new URL(href, 'https://docs.qbit.click' + base).pathname;
        return isInternalRoute(path.startsWith(base) ? '/' + path.slice(base.length) : path);
      })).toEqual([]);
    }

    const article = read(build, directory + 'ai-toolkit/ai-tools/codex-ai-tooling-installer.html');
    expect(article).not.toContain('installer-rollout');
    const sourcePath = locale === 'en'
      ? 'docs/ai-tools/codex-ai-tooling-installer.md'
      : 'website/i18n/fa/docusaurus-plugin-content-docs/current/ai-tools/codex-ai-tooling-installer.md';
    expect(article).toContain('https://github.com/qbit-hub/qbit-ai-toolkit/edit/main/' + sourcePath);
  });

  test(`${locale} indexes 64 public documents and excludes all internal Toolkit paths`, () => {
    const indexes = Object.fromEntries(['all', 'console', 'cli', 'toolkit']
      .map((scope) => [scope, json(build, directory + 'search-index/' + scope + '.json')]));
    expect(indexes.all).toHaveLength(64);
    for (const [product, count] of [['console', 12], ['cli', 10], ['toolkit', 42]]) {
      expect(indexes[product]).toHaveLength(count);
      expect(indexes[product].every((item) => item.product === product)).toBe(true);
      expect(indexes.all.filter((item) => item.product === product)).toEqual(indexes[product]);
    }
    expect(indexes.all.filter(({path}) => isInternalRoute(path))).toEqual([]);
  });
}
