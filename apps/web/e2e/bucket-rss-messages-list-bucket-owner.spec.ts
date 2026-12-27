import { expect, test } from '@playwright/test';

import { loginAsWebE2EUserAndExpectDashboard, nextFixtureName } from './helpers/advancedFixtures';
import { getE2EApiV1BaseUrl } from './helpers/apiBase';
import { postMbrssV1Boost } from './helpers/postMbrssV1Boost';
import { actionAndCapture, capturePageLoad } from './helpers/stepScreenshots';
import { setE2EUserContext } from './helpers/userContext';

const E2E_WEB_BASE_URL = (
  process.env.E2E_WEB_BASE_URL ?? `http://localhost:${process.env.E2E_WEB_PORT ?? '4012'}`
).replace(/\/$/, '');
const RSS_FEED_URL = `${E2E_WEB_BASE_URL}/e2e/rss/mbrss-v1-channel-07.xml`;
const FEED_GUID = 'e2e-mbrss-v1-channel-07-guid';

async function createTopLevelRssChannelBucket(
  page: import('@playwright/test').Page
): Promise<{ idText: string }> {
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
  return { idText };
}

async function postBoostMessage(
  page: import('@playwright/test').Page,
  bucketIdText: string,
  body: string
): Promise<void> {
  await postMbrssV1Boost(page.request, bucketIdText, {
    feed_guid: FEED_GUID,
    feed_title: 'E2E mbrss-v1 Channel 07',
    action: 'boost',
    amount: 100,
    currency: 'USD',
    amount_unit: 'cents',
    app_name: 'E2E App',
    sender_name: 'E2E Sender',
    sender_guid: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    message: body,
  });
}

test.describe('RSS bucket messages list for bucket-owner user', () => {
  test('When the owner views messages, submitted boost messages appear in the list.', async ({
    page,
  }, testInfo) => {
    setE2EUserContext(testInfo, 'bucket-owner');
    await loginAsWebE2EUserAndExpectDashboard(page);
    const { idText: bucketIdText } = await createTopLevelRssChannelBucket(page);

    const firstBoostBody = nextFixtureName('e2e-boost-a');
    const secondBoostBody = nextFixtureName('e2e-boost-b');
    await postBoostMessage(page, bucketIdText, firstBoostBody);
    await postBoostMessage(page, bucketIdText, secondBoostBody);

    await actionAndCapture(
      page,
      testInfo,
      'Owner opens bucket messages and sees all submitted boost messages.',
      async () => {
        await page.goto(`/bucket/${bucketIdText}?tab=messages`);
        await expect(page.getByText(firstBoostBody)).toBeVisible();
        await expect(page.getByText(secondBoostBody)).toBeVisible();
      }
    );

    await capturePageLoad(page, testInfo, 'The messages tab lists both boost messages.');
  });
});
