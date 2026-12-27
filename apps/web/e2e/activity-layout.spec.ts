import { test as base, expect, chromium } from '@playwright/test';
import { CreateActivityRequestSchema } from '@activus/contracts';
import {
  editorFixture,
  validMeasurement,
} from '../test/support/activity-editor.js';
import { editorSection } from './editor-section.js';

const test = base.extend({
  // Chrome's settings page needs a persistent context to set real browser zoom.
  // Each test gets an isolated profile, leaving the user's browser untouched.
  page: async ({ colorScheme }, use, info) => {
    const context = await chromium.launchPersistentContext(
      info.outputPath('profile'),
      {
        channel: 'chrome',
        headless: true,
        colorScheme,
      },
    );
    try {
      await use(await context.newPage());
    } finally {
      await context.close();
    }
  },
});

const screens = [
  [390, 844],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
  [3440, 1440],
] as const;

// Run once per theme; this spec supplies its own viewport matrix.
// eslint-disable-next-line no-empty-pattern -- Playwright requires a destructured fixture argument.
test.beforeEach(({}, info) => {
  test.skip(info.project.name.startsWith('mobile-'));
});

for (const mode of ['new', 'edit'] as const) {
  for (const [width, height] of screens) {
    for (const zoom of [1, 1.25, 1.5]) {
      for (const extraFields of zoom === 1 && (width === 390 || width === 1280)
        ? [0, 20]
        : [0]) {
        test(`${mode} (${extraFields ? 'large' : 'standard'} configuration): ${width}x${height} at ${zoom * 100}% zoom`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height });
          await page.goto('chrome://settings/appearance');
          await page.evaluate((value) => {
            const settings = (
              window as unknown as {
                chrome: {
                  settingsPrivate: { setDefaultZoom: (zoom: number) => void };
                };
              }
            ).chrome.settingsPrivate;
            settings.setDefaultZoom(value);
          }, zoom);
          const f = await editorFixture();
          for (let i = 0; i < extraFields; i++) {
            await f.api.createKind({
              name: `Additional activity kind ${i + 1}`,
              iconName: 'activity',
              color: '#67318F',
              sortOrder: i + 1,
            });
            await f.deps.measurements.create(f.kind.id, {
              ...validMeasurement,
              name: `Additional measurement ${i + 1}`,
              sortOrder: i + 1,
            });
          }
          const activity = await f.api.createActivity(
            CreateActivityRequestSchema.parse({
              activityKindId: f.kind.id,
              activityDate: '2026-10-25',
              durationSeconds: 60,
              measurements: [
                {
                  measurementDefinitionId: f.distance.id,
                  valueType: 'decimal',
                  value: '1',
                },
              ],
              tagIds: [],
            }),
          );
          await page.route('**/api/**', async (route) => {
            const req = route.request(),
              url = new URL(req.url());
            const response = await f.app.request(url.pathname + url.search, {
              method: req.method(),
              headers: { 'Content-Type': 'application/json' },
              ...(req.postData() ? { body: req.postData()! } : {}),
            });
            await route.fulfill({
              status: response.status,
              headers: Object.fromEntries(response.headers),
              body: await response.text(),
            });
          });
          await page.goto(
            mode === 'new'
              ? '/activities/new'
              : `/activities/${activity.id}/edit`,
          );
          expect(await page.evaluate(() => devicePixelRatio)).toBeCloseTo(zoom);
          expect(
            Math.abs((await page.evaluate(() => innerWidth)) - width / zoom),
          ).toBeLessThanOrEqual(1);
          await editorSection(page, 'activity');
          await page
            .locator(`input[name="activityKind"][value="${f.kind.id}"]`)
            .check();
          await expect(page.locator('#activityVariantId')).toBeVisible();
          for (const section of [
            'activity',
            'timing',
            'measurements',
            'context',
          ] as const) {
            await editorSection(page, section);
            const panel = page.locator(`#${section}-panel`);
            if (section === 'measurements')
              await expect(panel.locator('.measurement')).toHaveCount(
                extraFields + 1,
              );
            if (section === 'context') await panel.locator('summary').click();
            await expect(panel).toBeVisible();
            // Check actual geometry, including fieldset legends and every control.
            const errors = await panel.evaluate((el) => {
              const box = el.getBoundingClientRect();
              const failures: string[] = [];
              for (const child of el.querySelectorAll(
                'legend, label, input, select, textarea, button',
              )) {
                const rect = child.getBoundingClientRect();
                if (!rect.width || !rect.height) continue;
                if (
                  rect.top < box.top - 1 ||
                  rect.bottom > box.bottom + 1 ||
                  rect.left < box.left - 1 ||
                  rect.right > box.right + 1
                )
                  failures.push(child.outerHTML);
              }
              const next = el
                .closest('section')
                ?.nextElementSibling?.querySelector('h2');
              if (next && box.bottom > next.getBoundingClientRect().top + 1)
                failures.push('Panel overlaps next header');
              if (el.scrollHeight > el.clientHeight + 1)
                failures.push('Panel clips content');
              return failures;
            });
            expect(errors).toEqual([]);
            const last = panel
              .locator('input:not([type=radio]), textarea, select')
              .last();
            await last.scrollIntoViewIfNeeded();
            await last.focus();
            await expect(last).toBeFocused();
            await expect(last).toBeInViewport();
            const save = page.getByRole('button', {
              name: mode === 'new' ? 'Save activity' : 'Save changes',
              exact: true,
            });
            await save.scrollIntoViewIfNeeded();
            await expect(save).toBeInViewport();
            expect(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
              ),
            ).toBe(true);
            await page.locator(`#${section}-trigger`).click();
            await expect(panel).toBeHidden();
          }
        });
      }
    }
  }
}
