import {expect, test} from '@playwright/test';

test('all product entries and localized product navigation', async ({page}) => {
  for (const locale of ['', 'en/']) {
    expect((await page.goto(`./${locale}`))?.ok()).toBe(true);
    const root = page.locator('.portal-home');
    await expect(root.locator('h1')).toHaveText(locale ? 'Qbit Developer Docs' : 'مستندات توسعه‌دهندگان Qbit');
    await expect(page.locator('.navbar select')).toHaveValue('');
    await expect(page.locator('.navbar')).not.toContainText(locale ? 'Remote servers' : 'سرورهای ریموت');
    await expect(root.getByRole('link')).toHaveCount(5);
    const tiles = root.locator('.portal-product-grid').getByRole('link');
    const expected = [
      ['Qbit Console', 'console'], ['Qbit CLI', 'cli'], ['Qbit AI Toolkit', 'ai-toolkit'],
    ];
    for (const [name, path] of expected) {
      const link = tiles.filter({hasText: name});
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', new RegExp(`/${locale}${path}/?$`));
    }
    await expect(tiles.filter({hasText: 'Prismode UI'}))
      .toHaveAttribute('href', 'https://prismode-ui.qbit.click/');
    for (const [name, path] of expected) {
      expect((await page.goto(`./${locale}${path}/`))?.ok()).toBe(true);
      await expect(page.locator('.portal-landing .portal-product-name')).toHaveText(name);
      await expect(page.locator('html')).toHaveAttribute('dir', locale ? 'ltr' : 'rtl');
    }
  }
  await page.goto('./console/');
  await expect(page.locator('.navbar select')).toHaveValue('console');
  await expect(page.locator('.navbar .portal-search-shortcut')).toHaveAttribute('href', /\/search$/);
  const landings = page.locator('.dropdown__link[lang="en-US"]');
  await expect(landings).toHaveAttribute('href', /\/en\/console\/?$/);
  await page.locator('.navbar .dropdown').filter({has: landings}).locator(':scope > a').hover();
  await landings.click();
  await expect(page.locator('.portal-landing h1')).toHaveText('Manage your remote servers');
  await expect(page.locator('.navbar select')).toHaveValue('console');
  await expect(page.locator('.navbar .portal-search-shortcut')).toHaveAttribute('href', /\/en\/search$/);

  await page.goto('./en/ai-toolkit/');
  await expect(page.locator('nav').getByRole('link', {name: 'Prompt engineering'})).toBeVisible();
  await page.getByRole('combobox', {name: 'Product'}).selectOption('cli');
  await expect(page.locator('main')).toContainText('Qbit CLI');
  await expect(page.locator('nav').getByRole('link', {name: 'Installation'})).toBeVisible();
  await expect(page.locator('nav').getByRole('link', {name: 'Prompt engineering'})).toHaveCount(0);
  await page.locator('nav').getByRole('link', {name: 'Installation'}).click();
  await expect(page.locator('.theme-doc-sidebar-container')).toContainText('Troubleshooting');
  await expect(page.locator('.theme-doc-sidebar-container')).not.toContainText('Remote servers');
});

test('Console deep links and locale switching preserve the document', async ({page}) => {
  expect((await page.goto('./en/guide/remote-servers#add-a-server'))?.ok()).toBe(true);
  await expect(page.locator('.theme-doc-markdown h1')).toContainText('Remote');
  await expect(page.locator('[id="add-a-server"]')).toBeVisible();
  const fa = page.locator('a[lang="fa-IR"], a[lang="fa"]').first();
  const href = await fa.getAttribute('href');
  expect(href).toMatch(/\/guide\/remote-servers#add-a-server$/);
  expect(href).not.toContain('/en/');
  await page.locator('.navbar .dropdown').filter({has: fa}).locator(':scope > a').hover();
  await fa.click();
  await expect(page).toHaveURL(/\/guide\/remote-servers#add-a-server$/);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.goto('./guide/remote-servers#افزودن-سرور');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('[id="افزودن-سرور"]')).toBeVisible();
  await page.goto('./en/guide/workload-deployment');
  await expect(page.locator('.theme-doc-markdown pre').first()).toBeVisible();
});

test('Toolkit screenshots and Markdown render in both locales', async ({page}) => {
  for (const path of ['./ai-toolkit/ai-tools/codex-chatgpt-web', './en/ai-toolkit/ai-tools/codex-chatgpt-web']) {
    expect((await page.goto(path))?.ok()).toBe(true);
    await expect(page.locator('.theme-doc-markdown h1')).toContainText('Codex');
    const images = page.locator('.theme-doc-markdown img');
    await expect(images).toHaveCount(3);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
  }
});

test('local search stays in the active product and global mode preserves the query', async ({page}) => {
  await page.goto('./en/cli/guide/getting-started');
  await page.getByRole('link', {name: 'Search this product'}).first().click();
  await expect(page.getByRole('heading', {name: 'Search Qbit CLI'})).toBeVisible();
  const field = page.getByRole('searchbox');
  await field.fill('configuration');
  await field.press('Enter');
  const list = page.locator('.portal-search-results');
  await expect(list.locator('[data-product="cli"]').first()).toBeVisible();
  await expect(list.locator('[data-product="toolkit"], [data-product="console"]')).toHaveCount(0);
  await page.getByRole('link', {name: 'Search all products'}).click();
  await expect(field).toHaveValue('configuration');
  await expect(list.locator('[data-product="toolkit"]').first()).toBeVisible();
  await expect(list.locator('[data-product="console"]').first()).toBeVisible();
  await page.locator('main').getByRole('link', {name: 'Search this product'}).click();
  await expect(page.getByRole('heading', {name: 'Search Qbit CLI'})).toBeVisible();
  await expect(field).toHaveValue('configuration');
  await page.goto('./search?q=مانیتورینگ');
  await expect(page.locator('.portal-search-results [data-product="console"]').first()).toBeVisible();
  await page.goto('./en/search?q=monitoring');
  await expect(page.getByRole('heading', {name: 'Search Qbit Console'})).toBeVisible();
  await expect(page.locator('.portal-search-results [data-product="console"]').first()).toBeVisible();
  await page.goto('./en/');
  await page.getByRole('link', {name: 'Search all products'}).click();
  await expect(page.getByRole('heading', {name: 'Search All products'})).toBeVisible();
  await expect(page.getByRole('link', {name: 'Search this product'})).toHaveCount(0);

  const indexURL = new URL('../search-index/all.json', page.url());
  const response = await page.request.get(indexURL.href);
  expect(response.ok()).toBe(true);
  const items = await response.json() as {product: string; path: string}[];
  expect(items).toHaveLength(73);
  expect([...new Set(items.map(({product}) => product))].sort()).toEqual(['cli', 'console', 'toolkit']);
  expect(items.every(({path}) => !path.includes('prismode'))).toBe(true);
});
