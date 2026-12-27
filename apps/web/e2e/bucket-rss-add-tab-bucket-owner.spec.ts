import { expect, test } from '@playwright/test';

import { loginAsWebE2EUserAndExpectDashboard } from './helpers/advancedFixtures';
import { getE2EApiV1BaseUrl } from './helpers/apiBase';
import { actionAndCapture, capturePageLoad } from './helpers/stepScreenshots';
import { setE2EUserContext } from './helpers/userContext';

const E2E_WEB_BASE_URL = (
  process.env.E2E_WEB_BASE_URL ?? `http://localhost:${process.env.E2E_WEB_PORT ?? '4012'}`
).replace(/\/$/, '');
const RSS_FEED_URL = `${E2E_WEB_BASE_URL}/e2e/rss/mbrss-v1-channel-05.xml`;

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

test.describe('RSS add-to-rss tab for bucket-owner user', () => {
  test('When the bucket owner opens add-to-rss for an rss-channel bucket, the expected snippet, copy action, and verify button are visible.', async ({
    page,
  }, testInfo) => {
    setE2EUserContext(testInfo, 'bucket-owner');
    await loginAsWebE2EUserAndExpectDashboard(page);
    const bucketIdText = await createTopLevelRssChannelBucket(page);

    await actionAndCapture(
      page,
      testInfo,
      'User opens the buckets tab before verification and sees guidance that item buckets appear after Add-to-RSS setup and verify.',
      async () => {
        await page.goto(`/bucket/${bucketIdText}?tab=buckets`);
        await expect(page).toHaveURL(new RegExp(`/bucket/${bucketIdText}\\?tab=buckets$`));
        await expect(page.getByText(/no rss item buckets yet/i)).toBeVisible();
        await expect(page.getByRole('link', { name: /open add to rss tab/i })).toBeVisible();
      }
    );

    await actionAndCapture(
      page,
      testInfo,
      'User opens the rss-channel bucket add-to-rss tab and sees the canonical snippet and verify controls.',
      async () => {
        await page.goto(`/bucket/${bucketIdText}?tab=add-to-rss`);
        await expect(page).toHaveURL(new RegExp(`/bucket/${bucketIdText}\\?tab=add-to-rss$`));
        await expect(page.getByRole('link', { name: /add to rss/i })).toBeVisible();
        await expect(page.getByText(/podcast:metaBoost standard="mbrss-v1"/i)).toBeVisible();
        await expect(
          page.getByText(new RegExp(`/v1/standard/mbrss-v1/boost/${bucketIdText}/`))
        ).toBeVisible();
        await expect(page.getByRole('button', { name: /copy snippet/i })).toBeVisible();
        await expect(page.getByRole('button', { name: /verify e2e web enabled/i })).toBeVisible();
      }
    );

    await capturePageLoad(
      page,
      testInfo,
      'The add-to-rss tab is visible with snippet copy controls and the verify button for the rss-channel bucket.'
    );
  });
});
