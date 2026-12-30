import {execFileSync, spawnSync} from 'node:child_process';
import {copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'bun:test';

const root = fileURLToPath(new URL('../../', import.meta.url));
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const manifest = readJson(join(root, 'sources.json'));
const products = Object.keys(manifest);

function withPortalFixture(run) {
  const scratch = mkdtempSync(join(tmpdir(), 'qbit-portal-stage-'));
  const portal = join(scratch, 'portal');
  try {
    mkdirSync(join(portal, 'scripts'), {recursive: true});
    copyFileSync(join(root, 'scripts/stage.mjs'), join(portal, 'scripts/stage.mjs'));
    cpSync(join(root, 'config/products'), join(portal, 'config/products'), {recursive: true});
    copyFileSync(join(root, 'sources.json'), join(portal, 'sources.json'));
    run(portal, scratch);
  } finally {
    rmSync(scratch, {recursive: true, force: true});
  }
}

function stage(portal, overrides) {
  const env = {...process.env};
  delete env.CI;
  return spawnSync('node', ['scripts/stage.mjs', ...overrides], {cwd: portal, env, encoding: 'utf8'});
}

test('all manifests declare only immutable revisions and explicit content or asset pairs', () => {
  for (const [product, source] of Object.entries(manifest)) {
    expect(Object.keys(source).sort()).toEqual(['assets', 'defaultLocale', 'docs', 'repository', 'revision', 'translations']);
    expect(source.revision).toMatch(/^[a-f0-9]{40}$/);
    for (const field of ['docs', 'translations', 'assets']) {
      expect(source[field].length).toBeGreaterThan(0);
      for (const entry of source[field]) {
        expect(entry).toHaveLength(2);
        for (const path of entry) {
          expect(path).toMatch(/^[\w.-]+(?:\/[\w.-]+)*$/);
          expect(path).toMatch(field === 'assets' ? /\.(png|jpe?g|gif|webp|svg|ico|avif|pdf|woff2?)$/i : /\.mdx?$/i);
        }
      }
    }
    expect(existsSync(join(root, 'config/products', product + '.json'))).toBe(true);
  }
});

test('stages all three products from content-only checkouts using Portal presentation data', () => {
  withPortalFixture((portal, scratch) => {
    const overrides = [];
    for (const [product, source] of Object.entries(manifest)) {
      const checkout = join(scratch, product);
      // Borrow the fixture HEAD without staging or committing any fixture files.
      execFileSync('git', ['clone', '--quiet', '--shared', '--no-checkout', '--', root, checkout]);
      for (const [path] of [...source.docs, ...source.translations, ...source.assets]) {
        const file = join(checkout, path);
        mkdirSync(dirname(file), {recursive: true});
        writeFileSync(file, product + ':' + path);
      }
      overrides.push('--local=' + product + '=' + checkout);
    }

    const result = stage(portal, overrides);
    if (result.status !== 0) throw new Error(result.error?.message ?? result.stderr);
    const staged = join(portal, '.stage/content');
    const catalog = readJson(join(staged, 'catalog.json'));
    for (const [product, source] of Object.entries(manifest)) {
      const config = readJson(join(portal, 'config/products', product + '.json'));
      const checkout = join(scratch, product);
      const head = execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
      const plugin = product === 'console' ? 'docusaurus-plugin-content-docs' : 'docusaurus-plugin-content-docs-' + product;
      const english = 'i18n/en/' + plugin + '/current';
      const persian = 'docs/' + product;
      expect(catalog[product]).toEqual({
        landing: config.landing,
        assets: source.assets.map(([, output]) => output),
        revision: head + ' (local checkout)',
      });
      expect(readJson(join(staged, 'sidebars', product + '.json'))).toEqual(config.sidebars);
      for (const locale of ['en', 'fa']) {
        const metadata = join(staged, 'i18n', locale, plugin, 'current.json');
        if (Object.hasOwn(config.localeMetadata, locale)) {
          expect(readJson(metadata)).toEqual(config.localeMetadata[locale]);
        } else {
          expect(existsSync(metadata)).toBe(false);
        }
      }
      for (const [entries, folder] of [
        [source.docs, source.defaultLocale === 'en' ? english : persian],
        [source.translations, source.defaultLocale === 'en' ? persian : english],
        [source.assets, 'static'],
      ]) {
        for (const [input, output] of entries) {
          expect(readFileSync(join(staged, folder, output), 'utf8')).toBe(product + ':' + input);
        }
      }
    }
  });
}, 15000);

test.each([
  ['standalone website metadata fields', (sources) => { sources.console.sidebar = 'sidebars.ts'; }, 'Expected only canonical content fields'],
  ['an upstream metadata file presented as Markdown', (sources) => {
    sources.console.docs.push(['i18n/en/docusaurus-plugin-content-docs/current.json', 'extra.md']);
  }, 'Unapproved file type'],
  ['an internal canonical document under a different destination', (sources) => {
    sources.toolkit.docs.push(['docs/ai-tooling/architecture.md', 'internal-alias.md']);
  }, 'outside the Portal publication allowlist'],
  ['an internal Persian translation', (sources) => {
    sources.toolkit.translations.push([
      'website/i18n/fa/docusaurus-plugin-content-docs/current/ai-tooling/maintenance.md', 'maintenance.md',
    ]);
  }, 'outside the Portal publication allowlist'],
  ['an internal Toolkit destination for a public document', (sources) => {
    sources.toolkit.docs.push(['docs/architecture.md', 'ai-tooling/architecture.md']);
  }, 'outside the Portal publication allowlist'],
])('rejects %s before touching a source checkout', (_name, change, error) => {
  withPortalFixture((portal) => {
    const fixture = structuredClone(manifest);
    change(fixture);
    writeFileSync(join(portal, 'sources.json'), JSON.stringify(fixture));
    const result = stage(portal, products.map((product) => '--local=' + product + '=missing'));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(error);
    expect(existsSync(join(portal, '.stage'))).toBe(false);
  });
});

test.each([
  ['the internal category', ({sidebars}) => {
    sidebars.aiTools[1].items.push({type: 'category', label: 'Repository tooling', items: []});
  }, 'outside the Portal navigation'],
  ['an internal document ID', ({sidebars}) => {
    sidebars.aiTools[1].items.push('ai-tooling/continuity-v2');
  }, 'outside the Portal navigation'],
  ['the internal category translation', ({localeMetadata}) => {
    localeMetadata.fa['sidebar.aiTools.category.Repository tooling'] = {message: 'Internal tooling'};
  }, 'outside the Portal locale metadata'],
])('rejects Portal configuration that reintroduces %s', (_name, change, error) => {
  withPortalFixture((portal) => {
    const configPath = join(portal, 'config/products/toolkit.json');
    const config = readJson(configPath);
    change(config);
    writeFileSync(configPath, JSON.stringify(config));
    const result = stage(portal, products.map((product) => '--local=' + product + '=missing'));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(error);
    expect(existsSync(join(portal, '.stage'))).toBe(false);
  });
});
