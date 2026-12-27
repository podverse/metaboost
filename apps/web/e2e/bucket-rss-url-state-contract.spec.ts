import { expect, test } from '@playwright/test';

import { loginAsWebE2EUserAndExpectDashboard } from './helpers/advancedFixtures';
import { getE2EApiV1BaseUrl } from './helpers/apiBase';
import { actionAndCapture, capturePageLoad } from './helpers/stepScreenshots';
import { setE2EUserContext } from './helpers/userContext';

const E2E_WEB_BASE_URL = (
  process.env.E2E_WEB_BASE_URL ?? `http://localhost:${process.env.E2E_WEB_PORT ?? '4012'}`
).replace(/\/$/, '');
const RSS_FEED_URL = `${E2E_WEB_BASE_URL}/e2e/rss/mbrss-v1-channel-10.xml`;

async function createTopLevelRssChannelBucket(
  page: import('@playwright/test').Page
): Promise<string> {
  const response = await page.request.post(`${getE2EApiV1BaseUrl()}/buckets`, {
    data: { type: 'rss-channel', rssFeedUrl: RSS_FEED_URL, isPublic: true },
  });
  expect(response.ok()).toBe(true);
  const data: unknown = await response.json();
  const bucket =
    typeof data === 'object' && data !== null && 'bucket' in data ? data.bucket : undefined;
  const idText =
    typeof bucket === 'object' &&
    bucket !== null &&
    'idText' in bucket &&
    typeof bucket.idText === 'string'
      ? bucket.idText
      : undefined;
  if (idText === undefined || idText === '') {
    throw new Error('Expected bucket idText from create rss-channel response');
  }
  return idText;
}

test.describe('URL-state contract for rss add-to-rss and messages filters', () => {
  test('When the user opens add-to-rss, refreshes, and navigates back and forward, tab=add-to-rss remains canonical and active.', async ({
    page,
  }, testInfo) => {
    setE2EUserContext(testInfo, 'bucket-owner');
    await loginAsWebE2EUserAndExpectDashboard(page);
    const bucketIdText = await createTopLevelRssChannelBucket(page);

    await actionAndCapture(
      page,
      testInfo,
      'User opens add-to-rss and verifies that tab=add-to-rss stays in URL across refresh and history navigation.',
      async () => {
        await page.goto(`/bucket/${bucketIdText}?tab=add-to-rss`);
        await expect(page).toHaveURL(new RegExp(`/bucket/${bucketIdText}\\?tab=add-to-rss$`));
        await expect(page.getByRole('link', { name: /add to rss/i })).toBeVisible();

        await page.reload();
        await expect(page).toHaveURL(new RegExp(`/bucket/${bucketIdText}\\?tab=add-to-rss$`));

        await page.getByRole('link', { name: /messages/i }).click();
        await expect(page).toHaveURL(new RegExp(`/bucket/${bucketIdText}$`));

        await page.goBack();
        await expect(page).toHaveURL(new RegExp(`/bucket/${bucketIdText}\\?tab=add-to-rss$`));
        await page.goForward();
        await expect(page).toHaveURL(new RegExp(`/bucket/${bucketIdText}$`));
      }
    );
    await capturePageLoad(
      page,
      testInfo,
      'The add-to-rss tab URL state stays canonical across refresh and browser history.'
    );
  });
});
