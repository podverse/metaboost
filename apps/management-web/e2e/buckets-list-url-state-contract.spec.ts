import { expect, test } from '@playwright/test';

import { loginAsManagementSuperAdmin } from './helpers/advancedFixtures';
import { actionAndCapture, capturePageLoad } from './helpers/stepScreenshots';
import { setE2EUserContext } from './helpers/userContext';

test.describe('URL-state contracts for the management buckets-list page (search, page, sortBy, sortOrder)', () => {
  test('When the super-admin opens the buckets-list page with search, page, sortBy=name, and sortOrder=asc, the URL preserves the params and the buckets heading and table or empty state are visible.', async ({
    page,
  }, testInfo) => {
    setE2EUserContext(testInfo, 'super-admin');
    await loginAsManagementSuperAdmin(page);
    await actionAndCapture(
      page,
      testInfo,
      'User navigates to the buckets-list page with search=e2e, page=1, sortBy=name, and sortOrder=asc and sees the URL and list content.',
      async () => {
        await page.goto('/buckets?search=e2e&page=1&sortBy=name&sortOrder=asc');
        const url = new URL(page.url());
        expect(url.pathname).toBe('/buckets');
        expect(url.searchParams.get('search')).toBe('e2e');
        expect(url.searchParams.get('page')).toBe('1');
        expect(url.searchParams.get('sortBy')).toBe('name');
        expect(url.searchParams.get('sortOrder')).toBe('asc');
        await expect(page.getByRole('heading', { name: /buckets/i })).toBeVisible();
        const emptyState = page.getByText(/no buckets|no buckets yet/i);
        if ((await emptyState.count()) > 0) {
          await expect(emptyState.first()).toBeVisible();
        } else {
          await expect(page.getByRole('table')).toBeVisible();
        }
      }
    );
    const bucketsHeading = page.getByRole('heading', { name: /buckets/i });
    await capturePageLoad(
      page,
      testInfo,
      'The buckets-list page URL preserves search, page, sortBy, and sortOrder and the list or empty state is visible.',
      bucketsHeading
    );
  });
});
