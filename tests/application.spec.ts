import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import path from 'node:path';

const fixture = (name: string) => path.resolve('tests/fixtures', name);
const description =
  'We are looking for a Frontend Developer with 4 years of experience building React and TypeScript applications. Required skills include Git, responsive design, Docker, CI/CD, automated testing, and WCAG accessibility.';

async function openSample(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Take a look inside', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to ATS Buddy!' })).toBeVisible();
}

async function upload(page: Page, name: string) {
  await page.goto('/#/upload');
  await page.locator('input[type="file"]').setInputFiles(fixture(name));
  await expect(page.getByText('Selected & ready to analyse')).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your target role.', exact: true })).toBeVisible();
}

test('landing elements disappear in sequence without expanding the button or moving the logo', async ({
  page,
}) => {
  await page.goto('/');
  const brand = page.locator('.landing-brand');
  const before = await brand.boundingBox();
  const buttonBefore = await page.locator('.landing-start').boundingBox();
  await page.getByRole('button', { name: 'Get Started', exact: true }).click();
  await expect(page.locator('.journey')).toHaveClass(/is-leaving/);
  const exit = await page.evaluate(() => {
    const selectors = [
      '.landing-brand',
      '.landing-title',
      '.landing-description',
      '.landing-start',
    ];
    return selectors.map((selector) => {
      const element = document.querySelector(selector)!;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return {
        name: style.animationName,
        delay: parseFloat(style.animationDelay),
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
      };
    });
  });
  expect(exit.every((element) => element.name === 'landing-disappear')).toBe(true);
  expect(exit.map((element) => element.delay)).toEqual(
    [...exit.map((element) => element.delay)].sort((a, b) => a - b),
  );
  expect(exit[0].x).toBeCloseTo(before!.x, 0);
  expect(exit[0].y).toBeCloseTo(before!.y, 0);
  expect(exit[3].width).toBeCloseTo(buttonBefore!.width, 0);
  expect(exit[3].height).toBeCloseTo(buttonBefore!.height, 0);
  await expect(page.locator('.landing-morph')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'NO LOGIN. FREE ATS.' })).toBeVisible();
  await expect(page.locator('#curved')).toBeVisible();
  await expect(page.locator('.landing-screen')).toHaveCount(0);
});

test('reduced motion skips the staggered exit without blocking the flow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Get Started', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'NO LOGIN. FREE ATS.' })).toBeVisible();
  await expect(page.locator('.landing-morph')).toHaveCount(0);
});

test('invalid files are explained, and a valid selection can be removed', async ({ page }) => {
  await page.goto('/#/upload');
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles({
    name: 'resume.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Not a PDF'),
  });
  await expect(page.getByRole('alert')).toContainText('PDF or DOCX');
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
  await fileInput.setInputFiles({
    name: 'renamed.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('Not a PDF'),
  });
  await expect(page.getByRole('alert')).toContainText('valid PDF');
  await fileInput.setInputFiles(fixture('resume.pdf'));
  await expect(page.getByText('Selected & ready to analyse')).toBeVisible();
  await expect(page.getByText('resume.pdf', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Remove selected resume' }).click();
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
});

test('drag and drop validates a real file', async ({ page }) => {
  await page.goto('/#/upload');
  await page.locator('.dropzone').evaluate(async (element) => {
    const file = new File(['%PDF-1.4\nselected via drop'], 'dropped-resume.pdf', {
      type: 'application/pdf',
    });
    const transfer = new DataTransfer();
    transfer.items.add(file);
    element.dispatchEvent(new DragEvent('dragenter', { bubbles: true, dataTransfer: transfer }));
    element.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: transfer }));
  });
  await expect(page.getByText('dropped-resume.pdf', { exact: true })).toBeVisible();
  await expect(page.getByText('Selected & ready to analyse')).toBeVisible();
});

test('a real PDF produces local analysis and derived skill gaps without API requests', async ({
  page,
}) => {
  const apiRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/')) apiRequests.push(request.url());
  });
  await upload(page, 'resume.pdf');
  await page.getByRole('button', { name: 'Find my fit' }).click();
  await expect(page.getByRole('alert')).toContainText('at least 80 characters');
  await page.getByLabel('Job title', { exact: false }).fill('Frontend Developer');
  await page.getByLabel('Company', { exact: false }).fill('Example Target');
  await page.getByLabel('Job description', { exact: true }).fill(description);
  await page.getByRole('button', { name: 'Find my fit' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to ATS Buddy!' })).toBeVisible({
    timeout: 30000,
  });
  await expect(page.getByText('Analysed locally', { exact: true })).toBeVisible();
  await expect(page.locator('.context-file-name')).toHaveText('resume.pdf');
  await expect(page.getByRole('meter', { name: 'Job fit' })).toHaveAttribute(
    'aria-valuenow',
    /\d+/,
  );
  await page.getByRole('link', { name: 'Skill Analysis', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Understand your skill gap' })).toBeVisible();
  await page.getByRole('button', { name: /^Missing\s/ }).click();
  await expect(page.locator('.comparison-table tbody tr')).toHaveCount(2);
  await expect(page.locator('.comparison-table')).toContainText('Docker');
  await expect(page.locator('.comparison-table')).toContainText('CI/CD');
  await page.getByRole('link', { name: 'Job Recommendations', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Your next opportunity is out there.' }),
  ).toBeVisible();
  await expect(page.locator('.jobs-table')).toHaveCount(0);
  await expect(page.locator('.table-scroll-hint')).toHaveCount(0);
  await page.getByRole('button', { name: 'Preview sample opportunities' }).click();
  await expect(page.locator('.demo-jobs-notice')).toContainText(
    'These match scores aren’t based on your resume.',
  );
  expect(apiRequests).toEqual([]);
});

test('a real DOCX can skip matching for honest general readiness', async ({ page }) => {
  await upload(page, 'resume.docx');
  await page.getByRole('button', { name: 'Skip for general ATS readiness' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to ATS Buddy!' })).toBeVisible({
    timeout: 30000,
  });
  await expect(page.getByText('Analysed locally', { exact: true })).toBeVisible();
  await expect(page.getByText('General readiness', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'A little direction changes the picture.' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Skill Analysis', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'A clearer gap needs a direction.' }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: /A clearer next step/ })).toBeVisible();
  await expect(page.locator('.comparison-table')).toHaveCount(0);
});

test('an unreadable PDF produces an actionable error instead of fabricated scores', async ({
  page,
}) => {
  await page.goto('/#/upload');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'damaged.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\nNot a valid document'),
  });
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Skip for general ATS readiness' }).click();
  await expect(page.getByRole('alert')).toContainText('couldn’t be read', { timeout: 30000 });
  await expect(page.getByRole('heading', { name: 'Your target role.', exact: true })).toBeVisible();
  await expect(page.locator('.scorecards-grid')).toHaveCount(0);
});

test('Ollama does not pretend an unavailable model downloaded', async ({ page }) => {
  await page.goto('/#/upload');
  await page.getByRole('button', { name: 'Download Model', exact: true }).click();
  await expect(page.locator('.ollama-error')).toContainText('isn’t connected');
  await expect(page.locator('.ollama-bottom')).toContainText('Not connected');
  await expect(page.getByText('Installed', { exact: true })).toHaveCount(0);
});

test('documentation remains configurable, with no invented repository', async ({ page }) => {
  await page.goto('/#/upload');
  await page.getByRole('button', { name: 'View Docs' }).click();
  await expect(page.getByRole('dialog', { name: 'Project documentation' })).toBeVisible();
  await expect(page.getByLabel('GitHub repository URL')).toBeEmpty();
  await page.getByLabel('GitHub repository URL').fill('https://example.com/not-github');
  await page.getByRole('button', { name: 'Save link' }).click();
  await expect(page.getByRole('alert')).toContainText('valid HTTPS GitHub repository URL');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('job search, filtering, sorting, pagination, saved roles, and detail previews work', async ({
  page,
}) => {
  await openSample(page);
  await page.getByRole('link', { name: 'Job Recommendations', exact: true }).click();
  await expect(
    page.getByText('Sample opportunities, not live openings.', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.jobs-table tbody tr')).toHaveCount(6);
  await page.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(page.getByText('Page 2 of 2', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Previous page', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search job opportunities' }).fill('Forma');
  await expect(page.locator('.jobs-table tbody tr')).toHaveCount(1);
  await expect(page.locator('.jobs-table')).toContainText('Frontend Developer');
  await page.getByRole('button', { name: 'Clear search' }).click();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Work arrangement', { exact: true }).selectOption('Remote');
  await expect(page.locator('.jobs-table tbody tr')).toHaveCount(6);
  await page.getByLabel('Match score', { exact: true }).selectOption('90');
  await expect(page.locator('.jobs-table tbody tr')).toHaveCount(2);
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await page.getByLabel('Sort opportunities').selectOption('title-asc');
  await expect(page.locator('.job-title-cell strong').first()).toHaveText('Creative Developer');
  await page.getByLabel('Sort opportunities').selectOption('match-desc');
  await page.getByRole('button', { name: 'Save Frontend Developer at Forma', exact: true }).click();
  await page.getByRole('button', { name: /^Saved\s/ }).click();
  await expect(page.locator('.jobs-table tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'View Frontend Developer at Forma', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'A closer look at the role.' })).toBeVisible();
  await expect(page.locator('.job-detail-demo')).toContainText(
    'Sample opportunity · not a real vacancy',
  );
  await expect(page.getByRole('link', { name: 'View original listing' })).toHaveCount(0);
});

test('skill distribution comes from the comparison and learning uses honest empty states', async ({
  page,
}) => {
  await openSample(page);
  await page.getByRole('link', { name: 'Skill Analysis', exact: true }).click();
  await expect(page.locator('.distribution-metrics strong')).toHaveCount(3);
  const percentages = await page.locator('.distribution-metrics strong').allTextContents();
  expect(percentages.reduce((total, value) => total + parseInt(value), 0)).toBe(100);
  await page.getByRole('button', { name: /^Missing\s/ }).click();
  await expect(page.locator('.comparison-table tbody tr')).toHaveCount(2);
  await page.getByRole('button', { name: 'Docker', exact: true }).click();
  await expect(page.getByLabel('LEARNING FOR')).toHaveValue('Docker');
  await expect(page.locator('.learning-video')).toHaveCount(0);
  await expect(page.getByText('Learning service not connected', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Try connection' }).click();
  await expect(page.getByRole('status')).toContainText('Still not connected');
  await expect(page.getByRole('link', { name: 'Docker', exact: true })).toHaveAttribute(
    'href',
    /youtube\.com\/results\?search_query=/,
  );
  await page.getByRole('button', { name: /^All skills\s/ }).click();
  await page.getByRole('textbox', { name: 'Search skills' }).fill('TypeScript');
  await expect(page.locator('.comparison-table tbody tr')).toHaveCount(1);
});

test('reports export actual text and methodology is accessible', async ({ page }) => {
  await openSample(page);
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export report' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('ats-buddy-sample-report.txt');
  await page.getByRole('button', { name: 'ATS-readiness score definition' }).click();
  await expect(page.getByRole('tooltip')).toContainText('Not a score assigned by an ATS platform');
  await page.getByRole('button', { name: 'How it works', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Clarity, not a crystal ball.' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('mobile navigation, tablet rails, and contained scrolling have no page-wide overflow', async ({
  page,
}) => {
  await openSample(page);
  for (const width of [1440, 1280, 1024, 768, 600, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/upload', '/job-description', '/dashboard', '/jobs', '/skills']) {
      await page.goto(`/#${route}`);
      await expect(page.locator('#page-title')).toBeVisible();
      const dimensions = await page.evaluate(() => ({
        viewport: innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
      }));
      expect(dimensions.document, `${route} at ${width}px`).toBeLessThanOrEqual(
        dimensions.viewport,
      );
      expect(dimensions.body, `${route} at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/jobs');
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await expect(page.locator('#navbar')).toHaveCSS('width', '75px');
  await page.getByRole('link', { name: 'Skill Analysis', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Understand your skill gap' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Skill Analysis', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.locator('.mobile-bottom-nav')).toHaveCount(0);
  const region = page.getByRole('region', { name: 'Skill comparison', exact: true });
  expect(await region.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  await region.evaluate((element) => {
    element.scrollLeft = 250;
  });
  await expect
    .poll(async () => region.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
});

test('a full sample flow has no uncaught browser or console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await openSample(page);
  await page.getByRole('link', { name: 'Job Recommendations', exact: true }).click();
  await expect(page.locator('.jobs-table')).toBeVisible();
  await page.getByRole('link', { name: 'Skill Analysis', exact: true }).click();
  await expect(page.locator('.comparison-table')).toBeVisible();
  await page.getByRole('link', { name: 'Upload New Resume', exact: true }).click();
  await expect(page.locator('.dropzone')).toBeVisible();
  expect(errors).toEqual([]);
});
