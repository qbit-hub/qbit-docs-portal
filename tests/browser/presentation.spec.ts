import {expect, test, type Page} from '@playwright/test';

async function assertNoOverflow(page: Page) {
  expect(await page.locator('html').evaluate((html) => html.scrollWidth - html.clientWidth)).toBeLessThanOrEqual(1);
}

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
          const ctas = Array.from(element.querySelectorAll('.portal-tile-cta'));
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
          await expect(page.locator('.table-of-contents__left-border')).toBeVisible();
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
  await expect(page.getByRole('searchbox')).toHaveCSS('font-family', /Vazirmatn Variable/);
  await expect(page.getByRole('button', {name: 'جست‌وجو', exact: true})).toHaveCSS('font-family', /Vazirmatn Variable/);
  await page.goto('./en/');
  await expect(page.locator('h1')).not.toHaveCSS('font-family', /Vazirmatn/);
});
