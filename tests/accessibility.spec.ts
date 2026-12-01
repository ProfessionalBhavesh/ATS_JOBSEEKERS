import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [1440, 390]) {
  test(`all six screens pass automated WCAG checks at ${width}px`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.getByRole('button', { name: 'Take a look inside', exact: true }).click();
    for (const route of ['/', '/upload', '/job-description', '/dashboard', '/jobs', '/skills']) {
      await page.goto(`/#${route}`);
      await expect(page.locator('#page-title')).toBeVisible();
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(violations, `Accessibility findings for ${route} at ${width}px`).toEqual([]);
    }
  });
}
