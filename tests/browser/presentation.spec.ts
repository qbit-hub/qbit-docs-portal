import {expect, test, type Page} from '@playwright/test';

async function assertNoOverflow(page: Page) {
  expect(await page.locator('html').evaluate((html) => html.scrollWidth - html.clientWidth)).toBeLessThanOrEqual(1);
}

test('the portal serves its own mark, favicon and field-guide illustration', async ({page, baseURL}) => {
  for (const locale of ['', 'en/']) {
    await page.goto(`./${locale}`);
    const mark = page.locator('.navbar__inner .portal-brand-mark img');
    const art = page.locator('.portal-hero-art img');
    await expect(mark).toBeVisible();
    await expect(art).toBeVisible();
    await expect(mark).toHaveAttribute('src', /\/brand\/qbit-docs-mark\.png$/);
    await expect(art).toHaveAttribute('src', /\/brand\/qbit-reference\.webp$/);
    await expect.poll(() => mark.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(192);
    await expect.poll(() => art.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1200);
    const favicon = await page.locator('link[rel="icon"]').first().getAttribute('href');
    expect(favicon).toMatch(/\/brand\/qbit-docs-mark\.png$/);
    expect((await page.request.get(new URL(favicon!, baseURL).href)).ok()).toBe(true);
    await page.locator('.portal-tile').first().click();
    await page.locator('.navbar__inner .portal-brand').click();
    await expect(page).toHaveURL(new URL(`./${locale}`, baseURL).href);
  }
});

for (const locale of ['fa', 'en'] as const) {
  test(`${locale} layout and keyboard focus at desktop and mobile widths in both themes`, async ({page}) => {
    const prefix = locale === 'fa' ? './' : './en/';
    await page.setViewportSize({width: 1440, height: 1050});
    await page.goto(prefix);
    const html = page.locator('html');
    const toggle = page.getByRole('button', {
      name: locale === 'fa' ? /بین حالت تاریک و روشن سوئیچ کنید/ : /Switch between dark and light mode/i,
    });
    const search = page.locator('.portal-home-heading a');

    for (const theme of ['light', 'dark']) {
      await expect(html).toHaveAttribute('data-theme', theme);
      for (const width of [1440, 1024, 390]) {
        await page.setViewportSize({width, height: 900});
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        await assertNoOverflow(page);
        const grid = await page.locator('.portal-product-grid').evaluate((element) => {
          const columns = getComputedStyle(element).gridTemplateColumns.split(' ').length;
          const ctas = Array.from(element.querySelectorAll('.portal-tile'));
          return {
            columns,
            ctaTops: ctas.map((cta) => cta.getBoundingClientRect().top),
            px: element.getBoundingClientRect().width,
          };
        });
        expect(grid.columns).toBe(width === 390 ? 1 : 2);
        expect(grid.px).toBeLessThanOrEqual(1056);
        if (grid.columns === 2) {
          expect(grid.ctaTops[0]).toBeCloseTo(grid.ctaTops[1], 0);
          expect(grid.ctaTops[2]).toBeCloseTo(grid.ctaTops[3], 0);
        }

        await page.goto(prefix + 'guide/workload-deployment');
        await expect(page.locator('.theme-doc-markdown h1')).toBeVisible();
        await expect(page.locator('.theme-doc-markdown .theme-admonition').first()).toBeVisible();
        await assertNoOverflow(page);
        const measure = await page.locator('.theme-doc-markdown').evaluate((article) => article.getBoundingClientRect().width);
        expect(measure).toBeLessThanOrEqual(704);
        await expect(page.locator('.theme-doc-markdown pre').first()).toHaveCSS('direction', 'ltr');
        if (width > 996) {
          await expect(page.locator('.theme-doc-sidebar-menu .menu__link--active')).toBeVisible();
          await expect(page.locator('.portal-outline-rail .table-of-contents__left-border')).toBeVisible();
        } else {
          await page.getByRole('button', {name: locale === 'fa' ? 'باز و بست منو' : 'Toggle navigation bar'}).click();
          await expect(page.locator('.navbar-sidebar .menu__link--active')).toBeVisible();
        }
        await page.goto(prefix);
      }

      for (let i = 0; i < 12 && !(await search.evaluate((el) => el === document.activeElement)); i++) {
        await page.keyboard.press('Tab');
      }
      await expect(search).toBeFocused();
      await expect(search).toHaveCSS('outline-style', 'solid');
      await expect(search).toHaveCSS('outline-width', '2px');
      await page.keyboard.press('Tab');
      const card = page.locator('.portal-tile').first();
      await expect(card).toBeFocused();
      await expect(card).toHaveCSS('outline-style', 'solid');
      await page.keyboard.press('Enter');
      await expect(page.locator('.portal-landing .portal-product-name')).toHaveText('Qbit Console');
      await page.goto(prefix);
      await page.setViewportSize({width: 1440, height: 1050});
      if (theme === 'light') {
        await toggle.click();
        if (await html.getAttribute('data-theme') === 'light') await toggle.click();
      }
    }
  });
}

test('Persian glyphs use the locally downloaded Vazirmatn WOFF2 in headings, navigation, body, and forms', async ({page}) => {
  const fontResponse = page.waitForResponse((response) =>
    response.url().includes('vazirmatn-arabic') && response.url().includes('.woff2') && response.ok(),
  );
  await page.goto('./guide/workload-deployment');
  const response = await fontResponse;
  expect(new URL(response.url()).origin).toBe(new URL(page.url()).origin);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const article = ['.theme-doc-markdown h1', '.theme-doc-markdown p', '.theme-doc-sidebar-menu .menu__link'];
  for (const selector of article) {
    const {root} = await cdp.send('DOM.getDocument');
    const {nodeId} = await cdp.send('DOM.querySelector', {nodeId: root.nodeId, selector});
    const {fonts} = await cdp.send('CSS.getPlatformFontsForNode', {nodeId});
    expect(fonts.some(({familyName, isCustomFont, glyphCount}) =>
      familyName.toLowerCase().includes('vazirmatn') && isCustomFont && glyphCount > 0),
    ).toBe(true);
  }
  await page.goto('./search');
  await expect(page.getByRole('combobox', {name: 'عبارت جست‌وجو'})).toHaveCSS('font-family', /Vazirmatn Variable/);
  await expect(page.getByRole('button', {name: 'جست‌وجو', exact: true})).toHaveCSS('font-family', /Vazirmatn Variable/);
  await page.goto('./en/');
  await expect(page.locator('h1')).not.toHaveCSS('font-family', /Vazirmatn/);
});

test('document navigation filters within the product and the command shortcut focuses scoped search', async ({page, baseURL}) => {
  await page.setViewportSize({width: 1440, height: 980});
  await page.goto('./en/guide/workload-deployment');
  const sidebar = page.getByRole('navigation', {name: 'Document navigation'});
  const filter = page.getByRole('searchbox', {name: 'Filter pages'});
  await expect(sidebar.getByRole('link', {name: 'Remote servers'})).toBeVisible();
  await filter.fill('remote');
  await expect(sidebar.getByRole('link', {name: 'Remote servers'})).toBeVisible();
  await expect(sidebar.getByRole('link', {name: /Resource monitoring/})).toHaveCount(0);
  await filter.fill('topic-that-does-not-exist');
  await expect(sidebar.getByRole('status')).toHaveText('No pages match.');
  const hide = page.getByRole('button', {name: 'Hide document navigation'});
  const show = page.getByRole('button', {name: 'Show document navigation'});
  await hide.click();
  await expect(sidebar).toHaveCount(0);
  await expect(show).toBeFocused();
  await show.press('Enter');
  await expect(hide).toBeFocused();
  await expect(filter).toHaveValue('topic-that-does-not-exist');
  await filter.clear();
  await expect(sidebar.getByRole('link', {name: 'Remote servers'})).toBeVisible();
  await expect(page.getByRole('navigation', {name: 'On this page'})).toBeVisible();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('combobox', {name: 'Search terms'});
  await expect(page).toHaveURL(new URL('./en/search/console', baseURL).href);
  await expect(search).toBeFocused();
  await search.fill('monitoring');
  await search.press('Enter');
  const hit = page.locator('.portal-hit').first();
  await expect(hit.locator('.portal-hit-title')).toContainText('monitoring', {ignoreCase: true});
  await expect(hit.locator('.portal-hit-preview')).not.toBeEmpty();
});

test('the header keeps product shortcuts in the command bar and adapts to narrow screens', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900});
  await page.goto('./en/cli/guide/download-install');
  const header = page.locator('.portal-topbar');
  const shortcuts = header.getByRole('group', {name: 'Product shortcuts'});
  const installation = shortcuts.getByRole('link', {name: 'Installation'});
  await expect(installation).toHaveAttribute('aria-current', 'page');
  const product = header.getByRole('button', {name: 'Product Qbit CLI'});
  const search = header.getByRole('link', {name: 'Search this product'});
  const wideProduct = (await product.boundingBox())!;
  const wideLink = (await installation.boundingBox())!;
  const wideSearch = (await search.boundingBox())!;
  expect(Math.abs(wideProduct.y + wideProduct.height / 2 - wideLink.y - wideLink.height / 2)).toBeLessThan(3);
  expect(wideLink.x + wideLink.width).toBeLessThan(wideSearch.x);
  await assertNoOverflow(page);
  await page.setViewportSize({width: 1080, height: 900});
  expect((await installation.boundingBox())!.y).toBeGreaterThan((await product.boundingBox())!.y);
  await assertNoOverflow(page);
  await page.setViewportSize({width: 390, height: 844});
  await expect(shortcuts).toBeHidden();
  await expect(search).toBeVisible();
  await expect(page.getByRole('button', {name: 'Toggle navigation bar'})).toBeVisible();
  await assertNoOverflow(page);
});

test('interior headers attach to the page and line up with the document sidebar', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900});
  const header = page.locator('.portal-navbar-content');
  const bar = header.locator('.portal-topbar');
  await page.goto('./en/');
  await expect(header).toHaveAttribute('data-surface', 'home');
  await expect(bar).not.toHaveCSS('box-shadow', 'none');

  for (const [path, edge] of [['./en/guide/workload-deployment', 'right'], ['./guide/workload-deployment', 'left']] as const) {
    await page.goto(path);
    await expect(header).toHaveAttribute('data-surface', 'interior');
    await expect(bar).toHaveCSS('box-shadow', 'none');
    const alignment = await bar.evaluate((el, side) => {
      const brand = el.querySelector('.portal-navbar-start')!.getBoundingClientRect();
      const sidebar = document.querySelector('.portal-doc-sidebar')!.getBoundingClientRect();
      return {delta: Math.abs(brand[side] - sidebar[side]), padding: sidebar.top - el.getBoundingClientRect().bottom};
    }, edge);
    expect(alignment.delta).toBeLessThan(1);
    expect(alignment.padding).toBeLessThanOrEqual(1);
    await assertNoOverflow(page);
  }

  for (const [path, content] of [['./en/cli/', '.portal-landing'], ['./en/search/all', '.portal-search']] as const) {
    await page.goto(path);
    await expect(header).toHaveAttribute('data-surface', 'interior');
    await expect(bar).toHaveCSS('border-radius', '0px');
    const alignment = await bar.evaluate((el, selector) =>
      Math.abs(el.getBoundingClientRect().left - document.querySelector(selector)!.getBoundingClientRect().left), content);
    expect(alignment).toBeLessThan(1);
  }
});
