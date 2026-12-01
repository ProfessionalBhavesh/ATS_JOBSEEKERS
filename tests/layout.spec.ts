import { test, expect } from '@playwright/test';

async function openSample(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Take a look inside', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to ATS Buddy!' })).toBeVisible();
}

test('help tooltips stay inside the rounded canvas at narrow widths', async ({ page }) => {
  await openSample(page);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/#/job-description');
    const trigger = page.getByRole('button', { name: 'Why we need a job description' });
    await trigger.click();
    const tooltip = page.getByRole('tooltip');
    await expect(tooltip).toBeVisible();
    const frame = await page.locator('#curved').boundingBox();
    const header = await page.locator('.workspace-header').boundingBox();
    const bounds = await tooltip.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(frame!.x + 8);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(frame!.x + frame!.width - 8);
    expect(bounds!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(frame!.y + frame!.height - 8);
    await trigger.press('Escape');
    await expect(tooltip).not.toBeVisible();
  }
});

test('only the cream workspace scrolls vertically and tables keep their own horizontal scrollbars', async ({
  page,
}) => {
  await openSample(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('link', { name: 'Job Recommendations', exact: true }).click();
  const canvas = page.locator('#curved');
  await expect(canvas).toHaveCSS('overflow-y', 'auto');
  await expect(canvas).toHaveCSS('scrollbar-width', 'thin');
  const listing = page.getByRole('region', { name: 'Scrollable job listings' });
  await expect(listing).toBeVisible();
  expect(await listing.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  await expect(listing).toHaveCSS('scrollbar-width', 'thin');
  const style = await listing.evaluate((element) => ({
    track: getComputedStyle(element, '::-webkit-scrollbar-track').backgroundColor,
    thumbRadius: getComputedStyle(element, '::-webkit-scrollbar-thumb').borderRadius,
  }));
  expect(style.track).toBe('rgba(0, 0, 0, 0)');
  expect(style.thumbRadius).toBe('100px');
  await listing.evaluate((element) => {
    element.scrollLeft = 500;
  });
  await expect.poll(() => listing.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  const sizes = await canvas.evaluate((element) => ({
    width: element.clientWidth,
    scroll: element.scrollWidth,
  }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.width + 1);
  expect(await page.evaluate(() => window.scrollX)).toBe(0);
});
