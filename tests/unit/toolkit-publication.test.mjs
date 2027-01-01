import {readFileSync} from 'node:fs';
import {expect, test} from 'bun:test';
import legacyLinks from '../../scripts/legacy-links.mjs';

const sources = JSON.parse(readFileSync(new URL('../../sources.json', import.meta.url), 'utf8'));
const internalDocs = [
  'README.md',
  'architecture.md',
  'continuity-v2.md',
  'installer-rollout.md',
  'maintenance.md',
  'onboarding.md',
  'project-local-vs-installer.md',
  'troubleshooting.md',
  'versions.md',
];

test('all products import framework-neutral Markdown and assets', () => {
  for (const [product, source] of Object.entries(sources)) {
    const translatedLocale = product === 'toolkit' ? 'fa' : 'en';
    expect(source.docs.every(([path]) => path.startsWith("docs/"))).toBe(true);
    expect(source.translations.every(([path]) => path.startsWith("docs/i18n/" + translatedLocale + "/"))).toBe(true);
    expect(source.assets.every(([path]) => path.startsWith("docs/assets/"))).toBe(true);
  }
});
test('the Toolkit source allowlist excludes the nine internal documents and eight translations', () => {
  const {docs, translations} = sources.toolkit;
  expect(docs).toHaveLength(42);
  expect(translations).toHaveLength(42);
  expect(translations.every(([path]) => path.startsWith('docs/i18n/fa/'))).toBe(true);
  expect(sources.toolkit.assets.every(([path]) => path.startsWith('docs/assets/'))).toBe(true);
  for (const file of internalDocs) {
    expect(docs.some(([path, output]) => path === 'docs/ai-tooling/' + file || output === 'ai-tooling/' + file)).toBe(false);
    if (file !== 'installer-rollout.md') {
      const localized = 'docs/i18n/fa/ai-tooling/' + file;
      expect(translations.some(([path, output]) => path === localized || output === 'ai-tooling/' + file)).toBe(false);
    }
  }
});

test('the rendered installer citation retains its text and drops the internal destination', () => {
  const citation = {type: 'text', value: 'canonical rollout/onboarding runbook'};
  const publicLink = {
    type: 'link',
    url: './repository-owned-ai-tooling.md',
    children: [{type: 'text', value: 'Public implementation guide'}],
  };
  const paragraph = {
    type: 'paragraph',
    children: [
      {type: 'link', url: '../ai-tooling/installer-rollout.md', children: [citation]},
      publicLink,
    ],
  };
  const renderLinks = legacyLinks({product: 'toolkit', siteBase: '/', siteOrigin: 'https://docs.qbit.click'});
  renderLinks({type: 'root', children: [paragraph]}, {
    path: '/portal/.stage/content/i18n/en/docusaurus-plugin-content-docs-toolkit/current/ai-tools/codex-ai-tooling-installer.md',
  });
  expect(paragraph.children).toEqual([citation, publicLink]);
  expect(publicLink.url).toBe('./repository-owned-ai-tooling.md');
});
