import assert from 'node:assert/strict';
import { test } from 'node:test';

import { seedOriginals, seedUploadUrl, weblateLanguageCode } from './seed-originals.mjs';

const TOKEN = 'wlu_seed_token_do_not_print';

test('weblateLanguageCode maps catalog locales onto Hosted Weblate language codes', () => {
  assert.equal(weblateLanguageCode('es'), 'es');
  assert.equal(weblateLanguageCode('pt-BR'), 'pt_BR');
  assert.equal(weblateLanguageCode('el-GR'), 'el');
  assert.equal(weblateLanguageCode('en-US'), 'en_US');
});

test('seedUploadUrl uses the mapped Weblate language code', () => {
  const config = { url: 'https://hosted.weblate.org', project: 'metaboost' };
  assert.equal(
    seedUploadUrl(config, 'shared', 'el-GR'),
    'https://hosted.weblate.org/api/translations/metaboost/shared/el/file/'
  );
  assert.equal(
    seedUploadUrl(config, 'management', 'pt-BR'),
    'https://hosted.weblate.org/api/translations/metaboost/management/pt_BR/file/'
  );
});

test('seed dry-run lists targets without a token and skips en-US', async () => {
  const targets = await seedOriginals({
    dryRun: true,
    component: 'shared',
    locale: 'es',
    env: {},
    stdinIsTTY: false,
  });
  assert.equal(targets.length, 1);
  assert.equal(targets[0]?.component, 'shared');
  assert.equal(targets[0]?.locale, 'es');

  const skipped = await seedOriginals({
    dryRun: true,
    component: 'helpers-i18n',
    locale: 'en-US',
    env: {},
    stdinIsTTY: false,
  });
  assert.equal(skipped.length, 0);
});

test('live seed refuses a missing token when stdin is not a TTY', async () => {
  await assert.rejects(
    () =>
      seedOriginals({
        component: 'shared',
        locale: 'es',
        env: {},
        stdinIsTTY: false,
      }),
    { message: 'WEBLATE_API_TOKEN is unset' }
  );
});

test('seed uploads fuzzy drafts with conflicts=ignore', async () => {
  let conflicts;
  let method;
  let uploadUrl;
  const fetchImpl = async (input, init) => {
    const url = String(input);
    if (url.includes('/api/tasks/')) {
      return new Response(JSON.stringify({ completed: true, result: { result: true } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if ((init?.method ?? 'GET') === 'GET') {
      return new Response(JSON.stringify({ detail: 'Not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    uploadUrl = url;
    const body = init?.body;
    if (body instanceof FormData) {
      const conflictsValue = body.get('conflicts');
      const methodValue = body.get('method');
      conflicts = typeof conflictsValue === 'string' ? conflictsValue : undefined;
      method = typeof methodValue === 'string' ? methodValue : undefined;
    }
    return new Response(
      JSON.stringify({ task_url: 'https://hosted.weblate.org/api/tasks/seed/' }),
      {
        status: 202,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  };
  await seedOriginals({
    component: 'shared',
    locale: 'el-GR',
    env: { WEBLATE_API_TOKEN: TOKEN },
    fetchImpl,
  });
  assert.equal(method, 'fuzzy');
  assert.equal(conflicts, 'ignore');
  assert.equal(uploadUrl, 'https://hosted.weblate.org/api/translations/metaboost/shared/el/file/');
});

test('seed uploads a translation that only has untranslated strings', async () => {
  let uploaded = false;
  const fetchImpl = async (input, init) => {
    const url = String(input);
    if (url.includes('/api/tasks/')) {
      return new Response(JSON.stringify({ completed: true, result: { result: true } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if ((init?.method ?? 'GET') === 'GET') {
      return new Response(JSON.stringify({ total: 12, translated: 0, fuzzy: 0 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    uploaded = true;
    return new Response(
      JSON.stringify({ task_url: 'https://hosted.weblate.org/api/tasks/seed/' }),
      {
        status: 202,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  };
  const uploadedTargets = await seedOriginals({
    component: 'shared',
    locale: 'es',
    env: { WEBLATE_API_TOKEN: TOKEN },
    fetchImpl,
  });
  assert.equal(uploaded, true);
  assert.equal(uploadedTargets.length, 1);
});

test('seed skips a translation that already has strings', async () => {
  let uploaded = false;
  const fetchImpl = async (input, init) => {
    const url = String(input);
    if (
      (init?.method ?? 'GET') === 'GET' &&
      url.endsWith('/api/translations/metaboost/shared/es/')
    ) {
      return new Response(JSON.stringify({ total: 12, translated: 0, fuzzy: 12 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    uploaded = true;
    return new Response(
      JSON.stringify({ task_url: 'https://hosted.weblate.org/api/tasks/seed/' }),
      {
        status: 202,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  };
  const uploadedTargets = await seedOriginals({
    component: 'shared',
    locale: 'es',
    env: { WEBLATE_API_TOKEN: TOKEN },
    fetchImpl,
  });
  assert.equal(uploaded, false);
  assert.equal(uploadedTargets.length, 0);
});

test('seed redacts the token from upload failures', async () => {
  const fetchImpl = async (input, init) => {
    if ((init?.method ?? 'GET') === 'GET') {
      return new Response(JSON.stringify({ detail: 'Not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(`upload failed for ${TOKEN}`, { status: 500 });
  };
  await assert.rejects(
    () =>
      seedOriginals({
        component: 'shared',
        locale: 'es',
        env: { WEBLATE_API_TOKEN: TOKEN },
        fetchImpl,
      }),
    (error) => {
      assert.equal(error instanceof Error, true);
      assert.match(error.message, /\[redacted\]/);
      assert.equal(error.message.includes(TOKEN), false);
      return true;
    }
  );
});
