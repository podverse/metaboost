import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';

import {
  configureWeblate,
  linkedCreatePayload,
  plannedConfigure,
  projectCreatePayload,
  sharedCreatePayload,
} from './configure.mjs';
import { LIBRE_WORKSPACE_NEEDED, PODVERSE_WORKSPACE_UUID } from './env.mjs';

const TOKEN = 'wlu_test_token_do_not_print';
const PROJECT = 'metaboost';
const WORKSPACE = '11111111-1111-4111-8111-111111111111';

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function emptyResponse(status) {
  return new Response(null, { status });
}

function projectPayload(overrides = {}) {
  return {
    slug: PROJECT,
    name: 'MetaBoost',
    web: 'https://github.com/podverse/metaboost',
    instructions:
      'Yellow Needs editing strings are drafts. Confirming or editing a yellow string writes it to overrides/. Keep {placeholders} and XML tags intact. This project is MetaBoost only.',
    translation_review: false,
    commit_policy: 20,
    new_lang: 'contact',
    enable_hooks: true,
    license: 'AGPL-3.0-or-later',
    access_control: 0,
    use_shared_tm: false,
    contribute_shared_tm: false,
    use_workspace_tm: false,
    contribute_workspace_tm: false,
    workspace: WORKSPACE,
    locked: false,
    ...overrides,
  };
}

function componentPayload(slug) {
  const flags =
    slug === 'helpers-i18n'
      ? 'icu-message-format, auto-safe-html'
      : 'icu-message-format, icu-flags:xml';
  const catalogPath =
    slug === 'helpers-i18n' ? 'packages/helpers-i18n/i18n' : `packages/i18n-catalog/${slug}`;
  return {
    slug,
    file_format: 'json-nested',
    file_format_params: { json_indent: 2, json_indent_style: 'spaces' },
    filemask: `${catalogPath}/overrides/*.json`,
    template: `${catalogPath}/originals/en-US.json`,
    edit_template: false,
    manage_units: false,
    new_base: '',
    merge_style: 'rebase',
    push_on_commit: true,
    push_on_update: false,
    allow_translation_propagation: false,
    enable_suggestions: true,
    check_flags: flags,
    language_code_style: 'bcp_long',
    inherit_language_code_style: false,
    repo:
      slug === 'shared'
        ? 'https://github.com/podverse/metaboost.git'
        : `weblate://${PROJECT}/shared`,
    vcs: 'github',
    linked_component:
      slug === 'shared' ? '' : `https://hosted.weblate.org/api/components/${PROJECT}/shared/`,
    addons: [],
  };
}

function legacyLinkedPayload(slug) {
  if (slug === 'helpers-i18n') {
    return {
      ...componentPayload('helpers-i18n'),
      repo: `weblate://${PROJECT}/web`,
      linked_component: `https://hosted.weblate.org/api/components/${PROJECT}/web/`,
    };
  }
  const catalogPath = slug === 'management-web' ? 'apps/management-web/i18n' : 'apps/web/i18n';
  return {
    ...componentPayload('shared'),
    slug,
    filemask: `${catalogPath}/overrides/*.json`,
    template: `${catalogPath}/originals/en-US.json`,
    repo: slug === 'web' ? 'https://github.com/podverse/metaboost.git' : `weblate://${PROJECT}/web`,
    linked_component:
      slug === 'web' ? '' : `https://hosted.weblate.org/api/components/${PROJECT}/web/`,
  };
}

function createMockFetch(options) {
  const calls = [];
  const created = new Set();
  const deleted = new Set();
  const installedAddons = new Map();
  const patchedRepos = new Map();
  let projectExists = options.projectExists === true;
  const legacySlugs = new Set(
    options.legacyComponentsExist === true ? ['web', 'management-web', 'helpers-i18n'] : []
  );
  if (options.incompleteSharedLinkedToWeb === true) {
    legacySlugs.add('shared');
  }
  const forwardSlugs = new Set(
    options.forwardComponentsExist === true
      ? ['shared', 'consumer', 'management', 'helpers-i18n']
      : []
  );
  const renamed = new Set();
  const pendingDeletes = new Map();

  const fetchImpl = async (input, init) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    calls.push({ method, url, body });

    if (url.includes('/api/tasks/')) {
      return jsonResponse(200, { completed: true, result: { result: true } });
    }

    const repositoryMatch = url.match(/\/api\/components\/metaboost\/([^/]+)\/repository\/$/);
    if (repositoryMatch !== null && method === 'POST') {
      return jsonResponse(200, { result: true });
    }

    if (url.endsWith('/api/projects/') && method === 'POST') {
      if (options.refuseProjectCreate === true) {
        return jsonResponse(403, { detail: 'No valid billing found or limit exceeded.' });
      }
      projectExists = true;
      created.add('project');
      return jsonResponse(201, projectPayload());
    }

    if (
      method === 'POST' &&
      url.includes(`/api/projects/${PROJECT}/`) &&
      url.endsWith('/components/')
    ) {
      const vcs = typeof body?.vcs === 'string' ? body.vcs : '';
      if (vcs === 'github-app') {
        return jsonResponse(400, {
          type: 'validation_error',
          errors: [
            {
              code: 'invalid',
              detail: 'This version control system requires an integration import.',
              attr: 'vcs',
            },
          ],
        });
      }
      const slug = typeof body?.slug === 'string' ? body.slug : 'created';
      const repo = typeof body?.repo === 'string' ? body.repo : '';
      if (repo.startsWith('weblate://') && body !== undefined) {
        if (
          'branch' in body ||
          'push' in body ||
          'push_branch' in body ||
          'push_on_commit' in body ||
          'push_on_update' in body
        ) {
          return jsonResponse(400, {
            type: 'validation_error',
            errors: [
              {
                code: 'invalid',
                detail:
                  'Option is not available for linked repositories. Setting from linked component will be used.',
                attr: 'branch',
              },
            ],
          });
        }
      }
      created.add(`component:${slug}`);
      return jsonResponse(201, {
        slug,
        task_url: 'https://hosted.weblate.org/api/tasks/abc/',
      });
    }

    const lockMatch = url.match(
      /\/api\/(?:projects|components)\/metaboost\/?(?:([^/]+)\/)?lock\/$/
    );
    if (lockMatch !== null) {
      return jsonResponse(200, { locked: method === 'POST' });
    }

    if (url.endsWith('/api/addons/') && method === 'GET') {
      const results = [];
      for (const [slug, names] of installedAddons) {
        for (const name of names) {
          results.push({
            name,
            component: `https://hosted.weblate.org/api/components/metaboost/${slug}/`,
          });
        }
      }
      return jsonResponse(200, { results, next: null });
    }

    const addonMatch = url.match(/\/api\/components\/metaboost\/([^/]+)\/addons\/$/);
    if (addonMatch !== null) {
      const slug = addonMatch[1] ?? '';
      if (method === 'GET') {
        return jsonResponse(405, {
          type: 'client_error',
          errors: [{ code: 'method_not_allowed', detail: 'Method "GET" not allowed.', attr: null }],
        });
      }
      if (method === 'POST') {
        const addonName = typeof body?.name === 'string' ? body.name : '';
        const names = installedAddons.get(slug) ?? new Set();
        if (names.has(addonName)) {
          return jsonResponse(400, { name: [`Add-on already installed: ${addonName}`] });
        }
        names.add(addonName);
        installedAddons.set(slug, names);
        return jsonResponse(201, { name: addonName });
      }
    }

    const translationsMatch = url.match(/\/api\/components\/metaboost\/([^/]+)\/translations\/$/);
    if (translationsMatch !== null && method === 'GET') {
      const translated = options.sharedHasTranslations === true ? 12 : 0;
      return jsonResponse(200, {
        results: [{ total: 12, translated, fuzzy: 0 }],
        next: null,
      });
    }

    const componentMatch = url.match(/\/api\/components\/metaboost\/([^/]+)\/$/);
    if (componentMatch !== null) {
      const slug = componentMatch[1] ?? '';
      const present =
        !deleted.has(slug) &&
        (created.has(`component:${slug}`) ||
          renamed.has(slug) ||
          options.componentsExist === true ||
          forwardSlugs.has(slug) ||
          legacySlugs.has(slug));
      if (method === 'GET' && pendingDeletes.has(slug)) {
        const remainingGets = pendingDeletes.get(slug) ?? 0;
        if (remainingGets <= 0) {
          pendingDeletes.delete(slug);
          deleted.add(slug);
          created.delete(`component:${slug}`);
          return jsonResponse(404, { detail: 'Not found' });
        }
        pendingDeletes.set(slug, remainingGets - 1);
      }
      if (method === 'GET' && !present) {
        return jsonResponse(404, { detail: 'Not found' });
      }
      if (method === 'DELETE') {
        if (!present) {
          return jsonResponse(404, { detail: 'Not found' });
        }
        if (options.delayedDeleteGets > 0) {
          pendingDeletes.set(slug, options.delayedDeleteGets);
          return emptyResponse(204);
        }
        deleted.add(slug);
        created.delete(`component:${slug}`);
        return emptyResponse(204);
      }
      if (method === 'PATCH' || method === 'GET') {
        created.add(`component:${slug}`);
        if (method === 'PATCH' && typeof body?.repo === 'string') {
          patchedRepos.set(slug, body.repo);
        }
        if (method === 'PATCH' && slug === 'web' && body?.slug === 'shared') {
          renamed.add('shared');
          deleted.add('web');
          deleted.delete('shared');
          legacySlugs.delete('web');
          legacySlugs.delete('shared');
          created.add('component:shared');
          return jsonResponse(200, {
            ...componentPayload('shared'),
            addons: [...(installedAddons.get('web') ?? [])].map((name) => ({ name })),
          });
        }
        const payload =
          slug === 'shared' && legacySlugs.has('shared') && !renamed.has('shared')
            ? {
                ...componentPayload('shared'),
                repo: `weblate://${PROJECT}/web`,
                linked_component: `https://hosted.weblate.org/api/components/${PROJECT}/web/`,
              }
            : legacySlugs.has(slug) && !patchedRepos.has(slug) && !renamed.has(slug)
              ? legacyLinkedPayload(slug)
              : componentPayload(slug);
        const repo = patchedRepos.get(slug);
        return jsonResponse(200, {
          ...payload,
          ...(typeof repo === 'string'
            ? {
                repo,
                linked_component:
                  repo === `weblate://${PROJECT}/shared`
                    ? `https://hosted.weblate.org/api/components/${PROJECT}/shared/`
                    : payload.linked_component,
              }
            : {}),
          addons: [...(installedAddons.get(slug) ?? [])].map((name) => ({ name })),
        });
      }
    }

    if (url.endsWith(`/api/projects/${PROJECT}/`)) {
      if (method === 'GET' && !projectExists) {
        return jsonResponse(404, { detail: 'Not found' });
      }
      return jsonResponse(200, projectPayload());
    }

    if (url.endsWith(`/api/projects/${PROJECT}/lock/`)) {
      return jsonResponse(200, { locked: false });
    }

    return jsonResponse(500, { detail: `Unhandled ${method} ${url}` });
  };

  return { fetchImpl, calls };
}

afterEach(() => {
  mock.restoreAll();
});

test('dry-run configure prints payloads without a token', async () => {
  const plan = await configureWeblate({
    dryRun: true,
    env: { WEBLATE_WORKSPACE: WORKSPACE },
    stdinIsTTY: false,
  });
  assert.deepEqual(plan, plannedConfigure({ env: { WEBLATE_WORKSPACE: WORKSPACE } }));
  assert.equal(plan.project, PROJECT);
  assert.deepEqual(plan.projectCreate, projectCreatePayload(PROJECT, WORKSPACE));
  assert.equal(plan.projectSettings.use_shared_tm, false);
  assert.equal(plan.projectSettings.contribute_shared_tm, false);
  assert.equal(plan.projectSettings.use_workspace_tm, false);
  assert.equal(plan.projectSettings.contribute_workspace_tm, false);
  assert.equal(plan.projectSettings.access_control, 0);
  assert.deepEqual(
    plan.components.map((component) => component.slug),
    ['shared', 'consumer', 'management', 'helpers-i18n']
  );
  assert.deepEqual(plan.components[0]?.create, sharedCreatePayload());
  assert.deepEqual(plan.components[1]?.create, linkedCreatePayload('consumer', PROJECT));
  assert.equal(plan.projectSettings.web, 'https://github.com/podverse/metaboost');
  assert.equal(plan.components[3]?.create.check_flags, 'icu-message-format, auto-safe-html');
  assert.equal('branch' in (plan.components[1]?.create ?? {}), false);
  assert.equal('push_on_commit' in (plan.components[1]?.create ?? {}), false);
  assert.deepEqual(plan.retire, ['management-web', 'web']);
});

test('dry-run configure refuses the Podverse workspace UUID', async () => {
  await assert.rejects(
    () =>
      configureWeblate({
        dryRun: true,
        env: { WEBLATE_WORKSPACE: PODVERSE_WORKSPACE_UUID },
        stdinIsTTY: false,
      }),
    { message: LIBRE_WORKSPACE_NEEDED }
  );
});

test('live configure refuses a missing token when stdin is not a TTY', async () => {
  await assert.rejects(
    () =>
      configureWeblate({
        env: { WEBLATE_WORKSPACE: WORKSPACE },
        stdinIsTTY: false,
      }),
    { message: 'WEBLATE_API_TOKEN is unset' }
  );
});

test('live configure creates project metaboost in the MetaBoost workspace', async () => {
  const mockFetch = createMockFetch({ projectExists: false, componentsExist: false });
  await configureWeblate({
    env: { WEBLATE_API_TOKEN: TOKEN, WEBLATE_WORKSPACE: WORKSPACE },
    fetchImpl: mockFetch.fetchImpl,
    log: () => undefined,
  });
  const projectCreates = mockFetch.calls.filter(
    (call) => call.method === 'POST' && call.url.endsWith('/api/projects/')
  );
  assert.equal(projectCreates.length, 1);
  assert.equal(projectCreates[0]?.body.workspace, WORKSPACE);
  assert.equal(projectCreates[0]?.body.slug, PROJECT);
  assert.equal(projectCreates[0]?.body.use_shared_tm, false);
  assert.equal(projectCreates[0]?.body.use_workspace_tm, false);
  assert.equal(
    mockFetch.calls.some((call) => call.url.includes('/api/projects/podverse')),
    false
  );
});

test('live configure creates shared first, then linked components', async () => {
  const mockFetch = createMockFetch({ projectExists: false, componentsExist: false });
  await configureWeblate({
    env: { WEBLATE_API_TOKEN: TOKEN, WEBLATE_WORKSPACE: WORKSPACE },
    fetchImpl: mockFetch.fetchImpl,
    log: () => undefined,
  });
  const componentCreates = mockFetch.calls.filter(
    (call) => call.method === 'POST' && call.url.endsWith('/api/projects/metaboost/components/')
  );
  assert.deepEqual(
    componentCreates.map((call) => call.body.slug),
    ['shared', 'consumer', 'management', 'helpers-i18n']
  );
  assert.equal(componentCreates[0]?.body.vcs, 'github');
  assert.deepEqual(componentCreates[0]?.body.vcs_params, { create_merge_request: true });
  assert.equal(componentCreates[0]?.body.repo, 'https://github.com/podverse/metaboost.git');
  assert.equal(componentCreates[1]?.body.repo, 'weblate://metaboost/shared');
  assert.equal('branch' in (componentCreates[1]?.body ?? {}), false);
  assert.equal('push_on_commit' in (componentCreates[3]?.body ?? {}), false);
  assert.equal(
    componentCreates.some((call) => call.body.vcs === 'github-app'),
    false
  );
  assert.equal(
    mockFetch.calls.some((call) => call.method === 'DELETE'),
    false
  );
  const addonInstalls = mockFetch.calls.filter(
    (call) =>
      call.method === 'POST' && /\/api\/components\/metaboost\/[^/]+\/addons\/$/.test(call.url)
  );
  assert.deepEqual([...new Set(addonInstalls.map((call) => call.body.name))].sort(), [
    'weblate.cleanup.blank',
    'weblate.cleanup.generic',
  ]);
  assert.equal(componentCreates[3]?.body.check_flags, 'icu-message-format, auto-safe-html');
});

test('live configure relinks helpers-i18n, then deletes only legacy MetaBoost components', async () => {
  const mockFetch = createMockFetch({
    projectExists: true,
    componentsExist: false,
    legacyComponentsExist: true,
  });
  await configureWeblate({
    env: { WEBLATE_API_TOKEN: TOKEN, WEBLATE_WORKSPACE: WORKSPACE },
    fetchImpl: mockFetch.fetchImpl,
    log: () => undefined,
  });
  const helpersPatch = mockFetch.calls.find(
    (call) =>
      call.method === 'PATCH' && call.url.endsWith('/api/components/metaboost/helpers-i18n/')
  );
  assert.equal(helpersPatch?.body.repo, 'weblate://metaboost/shared');
  const renamePatch = mockFetch.calls.find(
    (call) => call.method === 'PATCH' && call.url.endsWith('/api/components/metaboost/web/')
  );
  assert.equal(renamePatch?.body.slug, 'shared');
  assert.equal(
    mockFetch.calls.some(
      (call) =>
        call.method === 'POST' && call.url.endsWith('/api/components/metaboost/web/repository/')
    ),
    true
  );
  const deletes = mockFetch.calls.filter((call) => call.method === 'DELETE');
  assert.deepEqual(
    deletes.map((call) => call.url),
    ['https://hosted.weblate.org/api/components/metaboost/management-web/']
  );
  assert.equal(
    mockFetch.calls.some(
      (call) =>
        call.method === 'DELETE' &&
        (call.url.includes('/helpers-i18n/') ||
          call.url.includes('/glossary/') ||
          call.url.includes('/shared/') ||
          call.url.includes('/consumer/') ||
          call.url.includes('/management/') ||
          call.url.includes('/podverse/'))
    ),
    false
  );
});

test('live configure removes incomplete shared linked to web, then renames web', async () => {
  const mockFetch = createMockFetch({
    projectExists: true,
    componentsExist: false,
    legacyComponentsExist: true,
    incompleteSharedLinkedToWeb: true,
    delayedDeleteGets: 1,
  });
  await configureWeblate({
    env: { WEBLATE_API_TOKEN: TOKEN, WEBLATE_WORKSPACE: WORKSPACE },
    fetchImpl: mockFetch.fetchImpl,
    log: () => undefined,
  });
  const deletes = mockFetch.calls.filter((call) => call.method === 'DELETE');
  assert.deepEqual(
    deletes.map((call) => call.url),
    [
      'https://hosted.weblate.org/api/components/metaboost/shared/',
      'https://hosted.weblate.org/api/components/metaboost/management-web/',
    ]
  );
  const renameIndex = mockFetch.calls.findIndex(
    (call) =>
      call.method === 'PATCH' &&
      call.url.endsWith('/api/components/metaboost/web/') &&
      call.body.slug === 'shared'
  );
  const deleteSharedIndex = mockFetch.calls.findIndex(
    (call) => call.method === 'DELETE' && call.url.endsWith('/api/components/metaboost/shared/')
  );
  assert.equal(deleteSharedIndex >= 0 && renameIndex > deleteSharedIndex, true);
});

test('live configure re-run leaves the current MetaBoost components in place', async () => {
  const mockFetch = createMockFetch({
    projectExists: true,
    componentsExist: false,
    forwardComponentsExist: true,
  });
  await configureWeblate({
    env: { WEBLATE_API_TOKEN: TOKEN, WEBLATE_WORKSPACE: WORKSPACE },
    fetchImpl: mockFetch.fetchImpl,
    log: () => undefined,
  });
  assert.equal(
    mockFetch.calls.some((call) => call.method === 'DELETE'),
    false
  );
  assert.equal(
    mockFetch.calls.some(
      (call) => call.method === 'POST' && call.url.endsWith('/api/projects/metaboost/components/')
    ),
    false
  );
  assert.equal(
    mockFetch.calls.some((call) => call.method === 'PATCH'),
    false
  );
  assert.equal(
    mockFetch.calls.some(
      (call) =>
        call.method === 'DELETE' &&
        (call.url.includes('/shared/') ||
          call.url.includes('/consumer/') ||
          call.url.includes('/management/') ||
          call.url.includes('/helpers-i18n/') ||
          call.url.includes('/glossary/') ||
          call.url.includes('/podverse/'))
    ),
    false
  );
});

test('live configure refuses to delete shared when it already has translations', async () => {
  const mockFetch = createMockFetch({
    projectExists: true,
    componentsExist: false,
    legacyComponentsExist: true,
    incompleteSharedLinkedToWeb: true,
    sharedHasTranslations: true,
  });
  await assert.rejects(
    () =>
      configureWeblate({
        env: { WEBLATE_API_TOKEN: TOKEN, WEBLATE_WORKSPACE: WORKSPACE },
        fetchImpl: mockFetch.fetchImpl,
        log: () => undefined,
      }),
    { message: 'Refusing to delete component shared because it already has translations' }
  );
  assert.equal(
    mockFetch.calls.some((call) => call.method === 'DELETE'),
    false
  );
});

test('live configure stops when the Libre workspace has no project slot', async () => {
  const mockFetch = createMockFetch({
    projectExists: false,
    componentsExist: false,
    refuseProjectCreate: true,
  });
  await assert.rejects(
    () =>
      configureWeblate({
        env: { WEBLATE_API_TOKEN: TOKEN, WEBLATE_WORKSPACE: WORKSPACE },
        fetchImpl: mockFetch.fetchImpl,
        log: () => undefined,
      }),
    { message: LIBRE_WORKSPACE_NEEDED }
  );
});

test('configure errors redact the API token', async () => {
  const fetchImpl = async () => new Response(`denied for ${TOKEN}`, { status: 403 });
  await assert.rejects(
    () =>
      configureWeblate({
        env: { WEBLATE_API_TOKEN: TOKEN, WEBLATE_WORKSPACE: WORKSPACE },
        fetchImpl,
        log: () => undefined,
      }),
    (error) => {
      assert.equal(error instanceof Error, true);
      assert.match(error.message, /\[redacted\]/);
      assert.equal(error.message.includes(TOKEN), false);
      return true;
    }
  );
});
