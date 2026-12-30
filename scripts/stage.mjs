import {execFileSync} from 'node:child_process';
import {lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, isAbsolute, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const staging = join(root, '.stage');
const manifest = JSON.parse(readFileSync(join(root, 'sources.json'), 'utf8'));
const products = ['console', 'cli', 'toolkit'];
const catalog = {
  console: 'qbit-console-user-docs',
  cli: 'qbit-cli',
  toolkit: 'qbit-ai-toolkit',
};
const sourceFields = ['repository', 'revision', 'defaultLocale', 'docs', 'translations', 'assets'];
const docsExtensions = /\.mdx?$/i;
const assetExtensions = /\.(png|jpe?g|gif|webp|svg|ico|avif|pdf|woff2?)$/i;
const internalToolkitDoc = /(?:^|\/)ai-tooling\/(?:README|architecture|continuity-v2|installer-rollout|maintenance|onboarding|project-local-vs-installer|troubleshooting|versions)\.mdx?$/i;
const internalToolkitGroup = 'Repository tooling';

function assertPath(path) {
  if (typeof path !== 'string' || path.split('/').some((part) =>
    !/^[\w][\w.-]*$/.test(part) || part.endsWith('.') ||
    /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))) {
    throw new Error(`Invalid source or output path: ${path}`);
  }
}

function validateEntries(entries, extensions) {
  if (!Array.isArray(entries)) throw new Error('Expected an explicit file allowlist');
  for (const entry of entries) {
    if (!Array.isArray(entry) || entry.length !== 2) throw new Error('Expected a source and output path');
    const [input, output] = entry;
    assertPath(input);
    assertPath(output);
    if (!extensions.test(input) || !extensions.test(output)) {
      throw new Error(`Unapproved file type: ${input} → ${output}`);
    }
  }
}

function validateSource(product, source) {
  if (Object.keys(source).length !== sourceFields.length || !sourceFields.every((field) => Object.hasOwn(source, field))) {
    throw new Error(`Expected only canonical content fields for ${product}`);
  }
  if (source.repository !== `https://github.com/qbit-hub/${catalog[product]}.git` ||
      !/^[0-9a-f]{40}$/.test(source.revision) ||
      source.defaultLocale !== (product === 'toolkit' ? 'en' : 'fa')) {
    throw new Error(`Invalid pinned source: ${product}`);
  }
  validateEntries(source.docs, docsExtensions);
  validateEntries(source.translations, docsExtensions);
  validateEntries(source.assets, assetExtensions);
  if (product === 'toolkit' && [...source.docs, ...source.translations, ...source.assets]
    .some(([input, output]) => internalToolkitDoc.test(input) || internalToolkitDoc.test(output))) {
    throw new Error('Internal AI Toolkit documentation is outside the Portal publication allowlist');
  }
}

function validateToolkitNavigation({sidebars, localeMetadata}) {
  function isInternalTarget(target) {
    if (typeof target !== 'string') return false;
    const path = target.split(/[?#]/, 1)[0].replace(/\/$/, '');
    return /(?:^|\/)ai-toolkit\/ai-tooling$/i.test(path) ||
      internalToolkitDoc.test(path) || internalToolkitDoc.test(path + '.md');
  }

  function visit(items) {
    for (const item of items) {
      const {id, label, href, link, items: children} = typeof item === 'string' ? {id: item} : item;
      if (label === internalToolkitGroup || [id, href, link?.id].some(isInternalTarget)) {
        throw new Error('Internal AI Toolkit documentation is outside the Portal navigation');
      }
      if (children) visit(children);
    }
  }

  Object.values(sidebars).forEach(visit);
  if (Object.values(localeMetadata).some((labels) =>
    Object.keys(labels).some((key) => key.endsWith(`.category.${internalToolkitGroup}`)),
  )) {
    throw new Error('Internal AI Toolkit category is outside the Portal locale metadata');
  }
}

function git(directory, ...args) {
  return execFileSync('git', ['-C', directory, ...args], {maxBuffer: 64 * 1024 * 1024});
}

function pinnedReader(scratch, product, source) {
  const repository = join(scratch, product);
  mkdirSync(repository);
  git(repository, 'init', '--bare', '--quiet');
  git(repository, 'fetch', '--quiet', '--depth=1', '--no-tags', source.repository, source.revision);
  if (git(repository, 'rev-parse', 'FETCH_HEAD').toString().trim() !== source.revision) {
    throw new Error(`Fetched an unexpected revision for ${product}`);
  }
  const tree = new Map(
    git(repository, 'ls-tree', '-r', '-z', source.revision).toString().split('\0').filter(Boolean)
      .map((entry) => {
        const [header, path] = entry.split('\t', 2);
        const [mode, type, blob] = header.split(' ');
        return [path, {mode, type, blob}];
      }),
  );
  return (path) => {
    const entry = tree.get(path);
    if (!entry || !['100644', '100755'].includes(entry.mode) || entry.type !== 'blob') {
      throw new Error(`Missing or non-regular approved file in ${product}: ${path}`);
    }
    return git(repository, 'cat-file', 'blob', entry.blob);
  };
}

function localReader(directory) {
  const checkout = realpathSync(directory);
  git(checkout, 'rev-parse', '--is-inside-work-tree');
  return (path) => {
    const file = join(checkout, path);
    const target = realpathSync(file);
    const fromCheckout = relative(checkout, target);
    if (fromCheckout.startsWith('..') || isAbsolute(fromCheckout) || !lstatSync(file).isFile() ||
        relative(file, target) !== '') {
      throw new Error(`Approved path must be a regular file inside the checkout: ${path}`);
    }
    return readFileSync(file);
  };
}

const overrides = new Map();
for (const arg of process.argv.slice(2)) {
  const match = /^--local=(console|cli|toolkit)=(.+)$/.exec(arg);
  if (!match || overrides.has(match[1])) throw new Error(`Invalid or repeated override: ${arg}`);
  overrides.set(match[1], resolve(match[2]));
}
if (Object.hasOwn(process.env, 'CI') && overrides.size) {
  throw new Error('Local checkout overrides are disabled in CI');
}
if (Object.keys(manifest).sort().join() !== [...products].sort().join()) {
  throw new Error('Expected exactly the three Qbit documentation sources');
}

const presentation = Object.fromEntries(products.map((product) => {
  validateSource(product, manifest[product]);
  const config = JSON.parse(readFileSync(join(root, 'config', 'products', `${product}.json`), 'utf8'));
  if (product === 'toolkit') validateToolkitNavigation(config);
  return [product, config];
}));

mkdirSync(staging, {recursive: true});
if (lstatSync(staging).isSymbolicLink()) throw new Error('The staging directory must be local');
const scratch = mkdtempSync(join(staging, 'import-'));
const content = join(scratch, 'content');
const outputs = new Set();
const catalogData = {};

function write(path, data) {
  assertPath(path);
  const key = path.toLowerCase();
  if (outputs.has(key)) throw new Error(`Duplicate staged path: ${path}`);
  outputs.add(key);
  const file = join(content, path);
  mkdirSync(dirname(file), {recursive: true});
  writeFileSync(file, data);
}

function transfer(reader, entries, destination) {
  for (const [source, path] of entries) {
    write(`${destination}/${path}`, reader(source));
  }
}

try {
  for (const product of products) {
    const source = manifest[product];
    const {landing, sidebars, localeMetadata} = presentation[product];
    const local = overrides.get(product);
    const reader = local ? localReader(local) : pinnedReader(scratch, product, source);
    const translated = source.defaultLocale === 'en' ? 'fa' : 'en';
    const plugin = product === 'console' ? 'docusaurus-plugin-content-docs' : `docusaurus-plugin-content-docs-${product}`;
    const primary = product === 'toolkit' ? `i18n/en/${plugin}/current` : `docs/${product}`;
    const secondary = product === 'toolkit' ? `docs/${product}` : `i18n/${translated}/${plugin}/current`;

    transfer(reader, source.docs, primary);
    if (product === 'toolkit') {
      // Docusaurus falls back from the portal's default Persian content. Seed
      // any approved document without a Persian translation with its English text.
      const translations = new Set(source.translations.map(([, path]) => path));
      transfer(reader, source.docs.filter(([, path]) => !translations.has(path)), secondary);
    }
    transfer(reader, source.translations, secondary);
    for (const [locale, labels] of Object.entries(localeMetadata)) {
      write(`i18n/${locale}/${plugin}/current.json`, JSON.stringify(labels, null, 2) + '\n');
    }
    transfer(reader, source.assets, 'static');
    write(`sidebars/${product}.json`, JSON.stringify(sidebars));
    catalogData[product] = {
      landing,
      assets: source.assets.map(([, path]) => path),
      revision: local ? git(local, 'rev-parse', 'HEAD').toString().trim() + ' (local checkout)' : source.revision,
    };
    console.log(`Staged ${product} at ${catalogData[product].revision}`);
  }
  write('catalog.json', JSON.stringify(catalogData));
  const destination = join(staging, 'content');
  // Keep the prior complete snapshot if staging fails before publication.
  try {
    renameSync(destination, join(scratch, 'previous'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  try {
    renameSync(content, destination);
  } catch (error) {
    try {
      renameSync(join(scratch, 'previous'), destination);
    } catch (restoreError) {
      if (restoreError.code !== 'ENOENT') throw new AggregateError([error, restoreError]);
    }
    throw error;
  }
} finally {
  if (dirname(scratch) !== staging) throw new Error('Invalid staging cleanup path');
  rmSync(scratch, {recursive: true, force: true});
}
