import {expect, test} from '@playwright/test';

test('all product entries and localized product navigation', async ({page}) => {
  for (const [path, name] of [
    ['./', 'Qbit Console'], ['./cli/', 'Qbit CLI'], ['./ai-toolkit/', 'Qbit AI Toolkit'],
    ['./en/', 'Qbit Console'], ['./en/cli/', 'Qbit CLI'], ['./en/ai-toolkit/', 'Qbit AI Toolkit'],
  ]) {
    expect((await page.goto(path))?.ok(), path).toBe(true);
    await expect(page.locator('main')).toContainText(name);
    await expect(page.locator('html')).toHaveAttribute('dir', path.startsWith('./en/') ? 'ltr' : 'rtl');
  }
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
  expect((await page.goto('./guide/remote-servers#افزودن-سرور'))?.ok()).toBe(true);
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
});
