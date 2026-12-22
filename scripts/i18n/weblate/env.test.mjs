import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DEFAULT_WEBLATE_PROJECT,
  DEFAULT_WEBLATE_URL,
  LIBRE_WORKSPACE_NEEDED,
  normalizeToken,
  PODVERSE_WORKSPACE_UUID,
  redactSecret,
  resolveWeblateConfig,
  resolveWeblateConnection,
  resolveWeblateWorkspace,
} from './env.mjs';

test('resolveWeblateConnection defaults the Hosted Weblate URL and MetaBoost project slug', () => {
  assert.deepEqual(resolveWeblateConnection({ env: {} }), {
    url: DEFAULT_WEBLATE_URL,
    project: DEFAULT_WEBLATE_PROJECT,
  });
});

test('resolveWeblateConfig uses WEBLATE_API_TOKEN from the environment without prompting', async () => {
  let prompted = false;
  const config = await resolveWeblateConfig({
    env: { WEBLATE_API_TOKEN: 'wlu_env_token' },
    stdinIsTTY: true,
    promptToken: async () => {
      prompted = true;
      return 'wlu_prompt_token';
    },
  });
  assert.equal(config.token, 'wlu_env_token');
  assert.equal(prompted, false);
});

test('resolveWeblateConfig prompts for the token on a TTY when the environment is unset', async () => {
  const config = await resolveWeblateConfig({
    env: {},
    stdinIsTTY: true,
    promptToken: async () => 'wlu_prompt_token',
  });
  assert.equal(config.token, 'wlu_prompt_token');
});

test('resolveWeblateConfig refuses to prompt when stdin is not a TTY', async () => {
  await assert.rejects(
    () =>
      resolveWeblateConfig({
        env: {},
        stdinIsTTY: false,
        promptToken: async () => 'wlu_prompt_token',
      }),
    { message: 'WEBLATE_API_TOKEN is unset' }
  );
});

test('resolveWeblateWorkspace prompts for the UUID on a TTY when the environment is unset', async () => {
  const workspace = await resolveWeblateWorkspace({
    env: {},
    required: true,
    stdinIsTTY: true,
    promptWorkspace: async () => '11111111-1111-4111-8111-111111111111',
  });
  assert.equal(workspace, '11111111-1111-4111-8111-111111111111');
});

test('resolveWeblateWorkspace refuses the Podverse workspace UUID', async () => {
  await assert.rejects(
    () =>
      resolveWeblateWorkspace({
        env: { WEBLATE_WORKSPACE: PODVERSE_WORKSPACE_UUID },
        required: true,
        stdinIsTTY: false,
      }),
    { message: LIBRE_WORKSPACE_NEEDED }
  );
});

test('normalizeToken strips Token/Bearer prefix and bracketed paste escapes', () => {
  assert.equal(normalizeToken('Token wlu_prompt_token'), 'wlu_prompt_token');
  assert.equal(normalizeToken('Bearer wlu_prompt_token'), 'wlu_prompt_token');
  assert.equal(normalizeToken('\u001b[200~wlu_prompt_token\u001b[201~'), 'wlu_prompt_token');
});

test('normalizeToken rejects tokens that still contain spaces', () => {
  assert.throws(() => normalizeToken('wlu_first wlu_second'), {
    message: 'WEBLATE_API_TOKEN must not contain spaces. Paste only the token value.',
  });
});

test('redactSecret removes the token from error text', () => {
  assert.equal(
    redactSecret('Authorization Token wlu_secret failed', 'wlu_secret'),
    'Authorization Token [redacted] failed'
  );
});
