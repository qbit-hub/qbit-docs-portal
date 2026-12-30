import {expect, test} from '@playwright/test';

test('all product entries and localized product navigation', async ({page}) => {
  const switcher = page.locator('.portal-topbar .portal-product-switcher');
  const trigger = switcher.getByRole('button');
  for (const locale of ['', 'en/']) {
    expect((await page.goto(`./${locale}`))?.ok()).toBe(true);
    const root = page.locator('.portal-home');
    await expect(root.locator('h1')).toHaveText(locale ? 'Qbit Developer Docs' : 'مستندات توسعه‌دهندگان Qbit');
    await expect(trigger).toHaveText(locale ? 'All products' : 'همه محصولات');
    await expect(page.locator('.navbar')).not.toContainText(locale ? 'Remote servers' : 'سرورهای ریموت');
    const tiles = root.locator('.portal-product-grid').getByRole('link');
    await expect(tiles).toHaveCount(4);
    await expect(root.locator('.portal-start').getByRole('link').first()).toHaveAttribute('href',
      new RegExp('/' + locale + 'guide/getting-started$'));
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
  await expect(trigger).toHaveText('Qbit Console');
  await expect(page.locator('.navbar .portal-search-shortcut')).toHaveAttribute('href', /\/search\/console$/);
  const landings = page.locator('.dropdown__link[lang="en-US"]');
  await expect(landings).toHaveAttribute('href', /\/en\/console\/?$/);
  await page.locator('.navbar .dropdown').filter({has: landings}).locator(':scope > a').hover();
  await landings.click();
  await expect(page.locator('.portal-landing h1')).toHaveText('Manage your remote servers');
  await expect(trigger).toHaveText('Qbit Console');
  await expect(page.locator('.navbar .portal-search-shortcut')).toHaveAttribute('href', /\/en\/search\/console$/);

  await page.goto('./en/ai-toolkit/');
  await expect(page.locator('nav').getByRole('link', {name: 'Prompt engineering'})).toBeVisible();
  await trigger.press('ArrowDown');
  await expect(switcher.getByRole('link', {name: 'All products', exact: true})).toBeFocused();
  await expect(switcher.getByRole('link', {name: 'Qbit AI Toolkit', exact: true})).toHaveAttribute('aria-current', 'true');
  await switcher.getByRole('link', {name: 'Qbit CLI', exact: true}).click();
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
  await expect(fa).toHaveAttribute('href', /\/guide\/remote-servers#add-a-server$/);
  await expect(fa).not.toHaveAttribute('href', /\/en\//);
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
  const field = page.getByRole('combobox', {name: 'Search terms'});
  const scopes = page.getByRole('navigation', {name: 'Search scope'});
  await field.fill('configuration');
  await expect(field).toHaveAttribute('aria-expanded', 'true');
  await expect(field).not.toHaveAttribute('aria-activedescendant');
  await field.press('Enter');
  const list = page.locator('.portal-search-results');
  await expect(list.locator('[data-product="cli"]').first()).toBeVisible();
  await expect(list.locator('[data-product="toolkit"], [data-product="console"]')).toHaveCount(0);
  await scopes.getByRole('link', {name: 'All products'}).click();
  await expect(field).toHaveValue('configuration');
  await expect(list.locator('[data-product="toolkit"]').first()).toBeVisible();
  await expect(list.locator('[data-product="console"]').first()).toBeVisible();
  await scopes.getByRole('link', {name: 'Qbit CLI'}).click();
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
  expect(items).toHaveLength(64);
  expect([...new Set(items.map(({product}) => product))].sort()).toEqual(['cli', 'console', 'toolkit']);
  expect(items.every(({path}) => !path.includes('prismode'))).toBe(true);
});

const searchScopes = [
  {id: 'all', path: 'search/all', en: 'All products', fa: 'همه محصولات'},
  {id: 'console', path: 'search/console', en: 'Qbit Console', fa: 'کنسول کیوبیت'},
  {id: 'cli', path: 'search/cli', en: 'Qbit CLI', fa: 'خط فرمان کیوبیت'},
  {id: 'toolkit', path: 'search/ai-toolkit', en: 'Qbit AI Toolkit', fa: 'جعبه‌ابزار هوش مصنوعی کیوبیت'},
  {id: 'qnest', path: 'search/qnest', en: 'QNest', fa: 'QNest'},
] as const;

for (const locale of ['en', 'fa'] as const) {
  test(`${locale} search scope links preserve the locale and input across all five scopes`, async ({page, baseURL}) => {
    const english = locale === 'en';
    const prefix = english ? './en/' : './';
    const term = english ? 'configuration' : 'تنظیم';
    await page.goto(prefix + 'search/all?source=docs');
    const scopes = page.getByRole('navigation', {name: english ? 'Search scope' : 'دامنه جست‌وجو'});
    const field = page.getByRole('combobox', {name: english ? 'Search terms' : 'عبارت جست‌وجو'});
    const results = page.locator('.portal-search-results');
    await expect(scopes.getByRole('link')).toHaveText(searchScopes.map((scope) => scope[locale]));
    await expect(scopes.getByRole('link', {name: searchScopes[0][locale], exact: true}))
      .toHaveAttribute('aria-current', 'page');
    await expect(page.locator('html')).toHaveAttribute('dir', english ? 'ltr' : 'rtl');

    await field.fill(term);
    await expect(page.getByRole('listbox')).toBeVisible();
    expect(new URL(page.url()).searchParams.has('q')).toBe(false);
    for (const scope of [...searchScopes.slice(1), searchScopes[0]]) {
      await scopes.getByRole('link', {name: scope[locale], exact: true}).click();
      await expect(page).toHaveURL(new URL(prefix + scope.path + '?' + new URLSearchParams({
        source: 'docs', q: term,
      }), baseURL).href);
      await expect(field).toHaveValue(term);
      await expect(scopes.locator('[aria-current="page"]')).toHaveText(scope[locale]);
      await expect(scopes.getByRole('link')).toHaveText(searchScopes.map((option) => option[locale]));

      if (scope.id === 'all') {
        for (const {id, en} of searchScopes.slice(1, -1)) {
          await expect(results.locator(`[data-product="${id}"] .portal-search-product`).first()).toHaveText(en);
        }
      } else if (scope.id === 'qnest') {
        await expect(results).toContainText(english ? 'QNest documentation is not available' : 'مستندات QNest هنوز');
        await expect(results.locator('li')).toHaveCount(0);
      } else {
        await expect(results.locator(`[data-product="${scope.id}"]`).first()).toBeVisible();
        await expect(results.locator(`li:not([data-product="${scope.id}"])`)).toHaveCount(0);
      }
    }
    await page.goBack();
    await expect(scopes.locator('[aria-current="page"]')).toHaveText('QNest');
    await page.reload();
    await expect(field).toHaveValue(term);
    const retainedQuery = new URLSearchParams({source: 'docs', q: term});
    const retainedLink = new URL(prefix + 'search/all?' + retainedQuery, baseURL);
    await expect(scopes.getByRole('link', {name: searchScopes[0][locale], exact: true}))
      .toHaveAttribute('href', retainedLink.pathname + retainedLink.search);
    await page.goForward();
    await expect(scopes.locator('[aria-current="page"]')).toHaveText(searchScopes[0][locale]);
    await expect(field).toHaveValue(term);
  });
}

test('legacy search URLs replace the address and retain query, locale, and fragment', async ({page, baseURL}) => {
  for (const locale of ['', 'en/']) {
    for (const [oldPath, newScope] of [['search', 'console'], ['cli/search', 'cli'], ['ai-toolkit/search', 'ai-toolkit']]) {
      const suffix = '?q=config&source=docs#portal-query';
      const response = await page.goto(`./${locale}${oldPath}${suffix}`);
      expect(response?.ok()).toBe(true);
      expect(await response?.text()).toContain('content="noindex, follow"');
      await expect(page).toHaveURL(new URL(`./${locale}search/${newScope}${suffix}`, baseURL).href);
      await expect(page.locator('#portal-query')).toHaveValue('config');
    }
  }
});

test('switching languages keeps a canonical search scope and query', async ({page, baseURL}) => {
  const hydrationErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && /onRecoverableError|hydration/i.test(message.text())) {
      hydrationErrors.push(message.text());
    }
  });
  const suffix = '?q=configuration&source=docs';
  await page.goto('./en/search/cli' + suffix);
  await expect(page.locator('.portal-hit').first()).toBeVisible();
  expect(hydrationErrors).toEqual([]);
  const fa = page.locator('.dropdown__link[lang="fa-IR"]');
  await expect(fa).toHaveAttribute('href', /\/search\/cli\?q=configuration&source=docs$/);
  await page.locator('.navbar .dropdown').filter({has: fa}).locator(':scope > a').hover();
  await fa.click();
  await expect(page).toHaveURL(new URL('./search/cli' + suffix, baseURL).href);
  await expect(page.locator('#portal-query')).toHaveValue('configuration');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('autocomplete uses the loaded global index, shows product names and opens the exact clicked document', async ({page, baseURL}) => {
  const indexRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.includes('/search-index/')) indexRequests.push(request.url());
  });
  await page.goto('./en/search/all');
  const field = page.getByRole('combobox', {name: 'Search terms'});
  const popup = page.getByRole('listbox', {name: 'Suggested documents'});
  const options = popup.getByRole('option');
  await field.fill('conf');
  await expect(popup).toBeVisible();
  await field.fill('configuration');
  await expect(options).toHaveCount(8);
  await expect(options.first()).toHaveAccessibleName('Qbit configuration Qbit CLI');
  for (const option of await options.all()) {
    await expect(option.locator('bdi[dir="ltr"]')).toHaveText(/^Qbit (Console|CLI|AI Toolkit)$/);
  }
  expect(indexRequests).toEqual([new URL('./en/search-index/all.json', baseURL).href]);
  await options.first().click();
  await expect(page).toHaveURL(new URL('./en/cli/guide/configuration', baseURL).href);
  await expect(page.locator('.theme-doc-markdown h1')).toContainText('Qbit configuration');
  await expect(popup).toHaveCount(0);
});

test('autocomplete keeps input focus and supports Arrow keys, Escape and Enter in a product scope', async ({page, baseURL}) => {
  let releaseScripts!: () => void;
  const scriptsReady = new Promise<void>((resolve) => { releaseScripts = resolve; });
  await page.route('**/assets/js/*.js', async (route) => {
    await scriptsReady;
    await route.continue();
  });
  const field = page.getByRole('combobox', {name: 'Search terms'});
  try {
    await page.goto('./en/search/console', {waitUntil: 'commit'});
    await expect(field).toBeDisabled();
    await expect(page.getByRole('button', {name: 'Search', exact: true})).toBeDisabled();
  } finally {
    releaseScripts();
  }
  const popup = page.getByRole('listbox', {name: 'Suggested documents'});
  const options = popup.getByRole('option');
  await field.fill('monitor');
  await expect(options.first()).toHaveText('Resource monitoring');
  await expect(popup.locator('[data-product]:not([data-product="console"])')).toHaveCount(0);
  await expect(field).toHaveAttribute('aria-controls', (await popup.getAttribute('id'))!);
  await expect(field).toHaveAttribute('aria-autocomplete', 'list');
  await expect(options.first()).toHaveAttribute('aria-selected', 'false');

  await field.press('ArrowDown');
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  await expect(field).toHaveAttribute('aria-activedescendant', (await options.first().getAttribute('id'))!);
  await field.press('ArrowDown');
  await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(options.first()).toHaveAttribute('aria-selected', 'false');
  await field.press('ArrowUp');
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  await expect(field).toBeFocused();

  await field.press('Escape');
  await expect(field).toHaveAttribute('aria-expanded', 'false');
  await expect(field).not.toHaveAttribute('aria-activedescendant');
  await expect(popup).toHaveCount(0);
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('monitor');
  await expect(page).toHaveURL(new URL('./en/search/console', baseURL).href);

  await field.press('ArrowDown');
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  await field.press('Enter');
  await expect(page).toHaveURL(new URL('./en/guide/monitoring', baseURL).href);
  await expect(page.locator('.theme-doc-markdown h1')).toContainText('Resource monitoring');
});

test('autocomplete waits for two normalized characters and an empty popup does not intercept form submission', async ({page}) => {
  await page.goto('./search/console');
  const field = page.getByRole('combobox', {name: 'عبارت جست‌وجو'});
  const popup = page.getByRole('listbox');
  await field.fill('مان');
  await expect(popup).toBeVisible();
  await field.fill(' مَ ');
  await expect(field).toHaveAttribute('aria-expanded', 'false');
  await expect(popup).toHaveCount(0);
  const missing = 'zxq-no-documents-98765';
  await field.fill(missing);
  await expect(field).toHaveAttribute('aria-expanded', 'false');
  await field.press('ArrowDown');
  await expect(popup).toHaveCount(0);
  await field.press('Enter');
  await expect(page).toHaveURL(new RegExp(`/search/console\\?q=${missing}$`));
  await expect(page.locator('.portal-search-results')).toContainText('مستندی برای این عبارت پیدا نشد.');
});

test('mobile search fits both directions and keeps tab focus visible in light and dark themes', async ({page}) => {
  for (const locale of ['en', 'fa'] as const) {
    const english = locale === 'en';
    await page.setViewportSize({width: 1280, height: 900});
    await page.goto(english ? './en/search/all' : './search/all');
    if (!english) {
      await page.getByRole('button', {name: /بین حالت تاریک و روشن سوئیچ کنید/}).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    } else {
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    }
    await page.setViewportSize({width: 320, height: 720});
    const field = page.getByRole('combobox', {name: english ? 'Search terms' : 'عبارت جست‌وجو'});
    const popup = page.getByRole('listbox');
    const scopes = page.getByRole('navigation', {name: english ? 'Search scope' : 'دامنه جست‌وجو'});
    await field.fill(english ? 'configuration' : 'تنظیم');
    await expect(popup).toBeVisible();
    const fieldBox = (await field.boundingBox())!;
    const popupBox = (await popup.boundingBox())!;
    const scopesBox = (await scopes.boundingBox())!;
    expect(popupBox.y).toBeGreaterThanOrEqual(fieldBox.y + fieldBox.height);
    expect(popupBox.width).toBeCloseTo(fieldBox.width);
    expect(scopesBox.y).toBeGreaterThanOrEqual(popupBox.y + popupBox.height);
    await expect(scopes).toHaveCSS('direction', english ? 'ltr' : 'rtl');
    expect(await page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);

    await field.press('Tab');
    await expect(popup).toHaveCount(0);
    await expect(page.getByRole('button', {name: english ? 'Search' : 'جست‌وجو', exact: true})).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(scopes.getByRole('link').first()).toBeFocused();
    await expect(scopes.getByRole('link').first()).toHaveCSS('outline-style', 'solid');
  }
});

test('the product disclosure works with the keyboard and inside the mobile drawer', async ({page, baseURL}) => {
  const desktop = page.locator('.portal-topbar .portal-product-switcher');
  const trigger = desktop.getByRole('button');
  for (const locale of ['en/', ''] as const) {
    await page.goto('./' + locale);
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await trigger.press('ArrowDown');
    const first = desktop.getByRole('link').first();
    const console = desktop.getByRole('link', {name: 'Qbit Console', exact: true});
    const cli = desktop.getByRole('link', {name: 'Qbit CLI', exact: true});
    const toolkit = desktop.getByRole('link', {name: 'Qbit AI Toolkit', exact: true});
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(await page.locator('html').evaluate((html) => html.scrollWidth - html.clientWidth)).toBeLessThanOrEqual(1);
    await expect(first).toBeFocused();
    await first.press('ArrowDown');
    await expect(console).toBeFocused();
    await console.press('ArrowDown');
    await expect(cli).toBeFocused();
    await cli.press('ArrowDown');
    await expect(toolkit).toBeFocused();
    await toolkit.press('ArrowUp');
    await expect(cli).toBeFocused();
    await cli.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await trigger.press('Enter');
    await page.locator('.portal-hero-art').click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  }
  await page.setViewportSize({width: 390, height: 844});
  await page.getByRole('button', {name: 'باز و بست منو'}).click();
  const mobile = page.locator('.navbar-sidebar .portal-product-switcher');
  await mobile.getByRole('button').click();
  await mobile.getByRole('link', {name: 'Qbit CLI', exact: true}).click();
  await expect(page.locator('.portal-product-name')).toHaveText('Qbit CLI');
  expect(new URL(page.url()).pathname.replace(/\/$/, '')).toBe(new URL('./cli', baseURL).pathname);
  await expect(page.locator('.navbar-sidebar--show')).toHaveCount(0);
});
