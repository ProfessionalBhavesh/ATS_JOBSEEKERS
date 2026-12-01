import { test, expect } from '@playwright/test';

const charcoal = 'rgb(32, 32, 32)';
const cream = 'rgb(246, 239, 218)';
const white = 'rgb(255, 255, 255)';

async function sample(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Take a look inside', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to ATS Buddy!' })).toBeVisible();
}

test('the landing page stays separate from the framed workspace', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveCSS('background-color', charcoal);
  await expect(page.locator('#curved')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'ATS SCORE', exact: true })).toHaveCSS(
    'color',
    cream,
  );
  const start = page.getByRole('button', { name: 'Get Started', exact: true });
  await expect(start).toHaveCSS('background-color', cream);
  await expect(start).toHaveCSS('color', charcoal);
  await start.click();
  await expect(page.locator('#curved')).toBeVisible();
  await expect(page.locator('#curved')).toHaveCSS('background-color', cream);
  await expect(page.locator('.landing-morph')).toHaveCount(0);
});

test('every application screen uses the shared cream canvas and readable light surfaces', async ({
  page,
}) => {
  await sample(page);
  for (const route of ['/upload', '/job-description', '/dashboard', '/jobs', '/skills']) {
    await page.goto(`/#${route}`);
    await expect(page.locator('#page-title')).toBeVisible();
    await expect(page.locator('#Main')).toHaveCSS('background-color', charcoal);
    await expect(page.locator('#navbar')).toHaveCSS('background-color', charcoal);
    await expect(page.locator('#curved')).toHaveCSS('background-color', cream);
    await expect(page.locator('#curved')).toHaveCSS('color', charcoal);
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    for (const panel of await page.locator('.panel').all()) {
      await expect(panel).toHaveCSS('background-color', white);
    }
  }
});

test('the reference frame geometry and active navigation indicator are preserved', async ({
  page,
}) => {
  await sample(page);
  const bounds = await page.locator('#curved').boundingBox();
  const rail = await page.locator('#navbar').boundingBox();
  const viewport = page.viewportSize()!;
  expect(rail!.width).toBeCloseTo(viewport.width * 0.1, 0);
  expect(bounds!.x).toBeCloseTo(rail!.width, 0);
  expect(bounds!.y).toBeCloseTo(viewport.height * 0.025, 0);
  expect(bounds!.height).toBeCloseTo(viewport.height * 0.95, 0);
  await expect(page.locator('#curved')).toHaveCSS('border-radius', '16px');
  const active = page.getByRole('link', { name: 'Dashboard', exact: true });
  await expect(active).toHaveCSS('background-color', 'rgb(53, 53, 53)');
  await expect(active).toHaveCSS('color', cream);
  const indicator = await active.evaluate((element) => {
    const style = getComputedStyle(element, '::before');
    return {
      color: style.backgroundColor,
      width: style.width,
      left: style.left,
      height: parseFloat(style.height),
      itemHeight: element.getBoundingClientRect().height,
    };
  });
  expect(indicator.color).toBe(cream);
  expect(indicator.width).toBe('4px');
  expect(indicator.left).toBe('-12px');
  expect(indicator.height).toBeCloseTo(indicator.itemHeight * 0.6, 0);
  const github = await page.locator('.github-link').boundingBox();
  expect(github!.y).toBeGreaterThan(viewport.height - 90);
  await expect(page.locator('.sidebar-note, .sidebar-collapse, .mobile-bottom-nav')).toHaveCount(0);
});

test('the bottom GitHub control stays configurable and dialogs inherit the cream workspace theme', async ({
  page,
}) => {
  await page.goto('/#/upload');
  await expect(page.getByRole('link', { name: 'Upload New Resume', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.locator('a[href*="YOUR_USERNAME"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Configure GitHub repository' }).click();
  await expect(page.getByRole('dialog', { name: 'Project documentation' })).toHaveCSS(
    'background-color',
    white,
  );
  await expect(page.getByLabel('GitHub repository URL')).toBeEmpty();
  await expect(page.getByLabel('GitHub repository URL')).toHaveCSS('color-scheme', 'light');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'View Docs' }).click();
  await expect(page.getByRole('dialog', { name: 'Project documentation' })).toBeVisible();
});

test('page navigation resets the inner canvas while the frame and rail remain stationary', async ({
  page,
}) => {
  await sample(page);
  await page.getByRole('link', { name: 'Job Recommendations', exact: true }).click();
  await expect(page.locator('.jobs-table')).toBeVisible();
  const before = await page.locator('#curved').boundingBox();
  await page.locator('#curved').evaluate((element) => {
    element.scrollTop = 650;
  });
  await expect
    .poll(() => page.locator('#curved').evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to ATS Buddy!' })).toBeVisible();
  await expect.poll(() => page.locator('#curved').evaluate((element) => element.scrollTop)).toBe(0);
  const after = await page.locator('#curved').boundingBox();
  expect(after).toEqual(before);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
