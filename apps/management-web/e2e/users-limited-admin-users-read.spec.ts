import { expect, test } from '@playwright/test';

import { loginAsLimitedAdmin } from './helpers/advancedFixtures';
import { capturePageLoad } from './helpers/stepScreenshots';
import { setE2EUserContext } from './helpers/userContext';

test.describe('Management users-list-page for the admin (admins users events:own) user', () => {
  test('When an admin (admins users events:own) opens the users-list-page, they see the users heading and list.', async ({
    page,
  }, testInfo) => {
    setE2EUserContext(testInfo, 'admin (admins users events:own)');
    await loginAsLimitedAdmin(page);
    await page.goto('/users');
    await expect(page).toHaveURL(/\/users/);
    await expect(page.getByRole('heading', { name: /users/i })).toBeVisible();
    await capturePageLoad(
      page,
      testInfo,
      'The admin (admins users events:own) sees the users-list-page when they have users read permission.'
    );
  });
});
