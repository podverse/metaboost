/**
 * Create or update Hosted Weblate project metaboost and the catalog components.
 * Run from repo root: node scripts/i18n/weblate/configure.mjs [--dry-run]
 */

import { isCliEntry } from '../lib.mjs';
import {
  inspectTask,
  isRecord,
  joinUrl,
  listPaginatedResults,
  pollTask,
  weblateDeleteAllow404,
  weblateGetAllow404,
  weblateJson,
} from './api.mjs';
import {
  assertMetaboostProject,
  assertMetaboostWorkspace,
  DEFAULT_WEBLATE_PROJECT,
  LIBRE_WORKSPACE_NEEDED,
  redactSecret,
  resolveWeblateConfig,
  resolveWeblateConnection,
  resolveWeblateWorkspace,
} from './env.mjs';

const PROJECT_NAME = 'MetaBoost';
const PROJECT_WEB = 'https://github.com/podverse/metaboost';
const REPO_URL = 'https://github.com/podverse/metaboost.git';
const REPO_BRANCH = 'develop';
const ADDON_NAMES = ['weblate.cleanup.blank', 'weblate.cleanup.generic'];
const COMMIT_POLICY_SKIP_NEEDS_EDITING = 20;
const LANGUAGE_CODE_STYLE = 'bcp_long';
const SOURCE_LANGUAGE = 'en_US';
const JSON_INDENT = 2;
const ACCESS_CONTROL_PUBLIC = 0;
const FILE_FORMAT_PARAMS = {
  json_indent: JSON_INDENT,
  json_indent_style: 'spaces',
};
const XML_CHECK_FLAGS = 'icu-message-format, icu-flags:xml';
const ICU_CHECK_FLAGS = 'icu-message-format, auto-safe-html';

const PROJECT_INSTRUCTIONS = [
  'Translate Shared, Consumer, Management, and Backend i18n.',
  'Yellow Needs editing strings are drafts.',
  'Confirming or editing a yellow string writes it to overrides/.',
  'Keep {placeholders} and XML tags intact.',
  'This project is MetaBoost only.',
].join(' ');

export const COMPONENTS = [
  {
    slug: 'shared',
    name: 'Shared',
    catalogPath: 'packages/i18n-catalog/shared',
    checkFlags: XML_CHECK_FLAGS,
    linked: false,
  },
  {
    slug: 'consumer',
    name: 'Consumer',
    catalogPath: 'packages/i18n-catalog/consumer',
    checkFlags: XML_CHECK_FLAGS,
    linked: true,
  },
  {
    slug: 'management',
    name: 'Management',
    catalogPath: 'packages/i18n-catalog/management',
    checkFlags: XML_CHECK_FLAGS,
    linked: true,
  },
  {
    slug: 'helpers-i18n',
    name: 'Backend i18n',
    catalogPath: 'packages/helpers-i18n/i18n',
    checkFlags: ICU_CHECK_FLAGS,
    linked: true,
  },
];

// Delete linked children first, then the GitHub parent. Leave helpers-i18n and glossary.
export const LEGACY_COMPONENT_SLUGS = ['management-web', 'web'];

const CREATE_WAIT_MS = 600_000;
const WAIT_LOG_MS = 15_000;

function defaultLog(message) {
  console.info(message);
}

function createSafeLog(log, token) {
  return (message) => {
    log(redactSecret(message, token));
  };
}

function elapsedSeconds(started) {
  return Math.max(0, Math.round((Date.now() - started) / 1000));
}

function componentBySlug(slug) {
  const component = COMPONENTS.find((item) => item.slug === slug);
  if (component === undefined) {
    throw new Error(`Unknown component ${slug}`);
  }
  return component;
}

function componentFilemask(component) {
  return `${component.catalogPath}/overrides/*.json`;
}

function componentTemplate(component) {
  return `${component.catalogPath}/originals/en-US.json`;
}

export function projectSettings() {
  return {
    name: PROJECT_NAME,
    web: PROJECT_WEB,
    instructions: PROJECT_INSTRUCTIONS,
    translation_review: false,
    commit_policy: COMMIT_POLICY_SKIP_NEEDS_EDITING,
    new_lang: 'contact',
    enable_hooks: true,
    license: 'AGPL-3.0-or-later',
    access_control: ACCESS_CONTROL_PUBLIC,
    use_shared_tm: false,
    contribute_shared_tm: false,
    use_workspace_tm: false,
    contribute_workspace_tm: false,
  };
}

export function projectCreatePayload(project, workspace) {
  return {
    ...projectSettings(),
    slug: project,
    workspace,
  };
}

function sharedComponentFields(component) {
  return {
    name: component.name,
    slug: component.slug,
    filemask: componentFilemask(component),
    template: componentTemplate(component),
    source_language: SOURCE_LANGUAGE,
    file_format: 'json-nested',
    file_format_params: FILE_FORMAT_PARAMS,
    edit_template: false,
    manage_units: false,
    new_base: '',
    merge_style: 'rebase',
    allow_translation_propagation: false,
    enable_suggestions: true,
    check_flags: component.checkFlags,
    language_code_style: LANGUAGE_CODE_STYLE,
    inherit_language_code_style: false,
  };
}

export function sharedCreatePayload() {
  const component = componentBySlug('shared');
  return {
    ...sharedComponentFields(component),
    vcs: 'github',
    vcs_params: { create_merge_request: true },
    repo: REPO_URL,
    branch: REPO_BRANCH,
    push_on_commit: true,
    push_on_update: false,
  };
}

export function linkedCreatePayload(slug, project) {
  const component = componentBySlug(slug);
  return {
    ...sharedComponentFields(component),
    repo: `weblate://${project}/shared`,
  };
}

function componentPatchPayload(component, existingVcs, project) {
  const payload = {
    name: component.name,
    filemask: componentFilemask(component),
    template: componentTemplate(component),
    file_format: 'json-nested',
    file_format_params: FILE_FORMAT_PARAMS,
    edit_template: false,
    manage_units: false,
    new_base: '',
    merge_style: 'rebase',
    allow_translation_propagation: false,
    enable_suggestions: true,
    check_flags: component.checkFlags,
    language_code_style: LANGUAGE_CODE_STYLE,
    inherit_language_code_style: false,
  };
  if (component.linked !== true) {
    if (existingVcs !== 'github-app') {
      payload.vcs = 'github';
    }
    payload.vcs_params = { create_merge_request: true };
    payload.push_on_commit = true;
    payload.push_on_update = false;
  } else {
    payload.repo = `weblate://${project}/shared`;
  }
  return payload;
}

function assertSafeLegacyDelete(project, slug) {
  if (project !== DEFAULT_WEBLATE_PROJECT) {
    throw new Error(
      `Refusing to delete Weblate components outside project ${DEFAULT_WEBLATE_PROJECT}`
    );
  }
  if (COMPONENTS.some((component) => component.slug === slug)) {
    throw new Error(`Refusing to delete current Weblate component ${slug}`);
  }
  if (!LEGACY_COMPONENT_SLUGS.includes(slug)) {
    throw new Error(`Refusing to delete Weblate component ${slug}`);
  }
}

function legacyComponentUrl(config, slug) {
  assertSafeLegacyDelete(config.project, slug);
  const url = joinUrl(
    config.url,
    `/api/components/${encodeURIComponent(config.project)}/${encodeURIComponent(slug)}/`
  );
  const expectedPath = `/api/components/${config.project}/${slug}/`;
  if (!url.includes(expectedPath) || url.includes('/api/components/podverse/')) {
    throw new Error(`Refusing to delete Weblate component at ${url}`);
  }
  return url;
}

function emptyToString(value) {
  if (value === null || value === undefined) {
    return '';
  }
  return String(value);
}

function alreadyPresent(error) {
  const message = error instanceof Error ? error.message : '';
  return /already exists/i.test(message) || /already installed/i.test(message);
}

function isLibreSlotRefusal(error) {
  const message = error instanceof Error ? error.message : '';
  return (
    /no valid billing/i.test(message) ||
    /limit exceeded/i.test(message) ||
    /no project slot/i.test(message) ||
    /\b403\b/.test(message)
  );
}

function addonComponentUrl(addon) {
  if (!isRecord(addon) || typeof addon.component !== 'string') {
    return '';
  }
  return addon.component.replace(/\/$/, '');
}

function addonMatches(addon, componentUrl, addonName) {
  if (!isRecord(addon) || addon.name !== addonName) {
    return false;
  }
  const listedComponent = addonComponentUrl(addon);
  if (listedComponent === '') {
    return true;
  }
  return listedComponent === componentUrl.replace(/\/$/, '');
}

async function componentHasAddon(
  componentUrl,
  componentPayload,
  addonName,
  config,
  fetchImpl,
  log
) {
  if (
    isRecord(componentPayload) &&
    Array.isArray(componentPayload.addons) &&
    componentPayload.addons.some((addon) => addonMatches(addon, componentUrl, addonName))
  ) {
    return true;
  }

  const listed = await listPaginatedResults(
    joinUrl(config.url, '/api/addons/'),
    apiOptions(config, fetchImpl, log)
  );
  return listed.some((addon) => addonMatches(addon, componentUrl, addonName));
}

function apiOptions(config, fetchImpl, log) {
  return {
    fetchImpl,
    token: config.token,
    onRetry: (status) => {
      if (status === 423) {
        log('Weblate repository is locked; retrying');
        return;
      }
      log('Weblate throttled a request; retrying');
    },
  };
}

function createdTaskUrl(payload) {
  if (!isRecord(payload) || typeof payload.task_url !== 'string') {
    return '';
  }
  return payload.task_url;
}

function isThrottled(error) {
  return error instanceof Error && error.message.includes('Weblate request failed (429)');
}

async function getComponentAllow404(url, config, fetchImpl, log) {
  const started = Date.now();
  let loggedThrottle = false;
  while (Date.now() - started < CREATE_WAIT_MS) {
    try {
      return await weblateGetAllow404(url, apiOptions(config, fetchImpl, log));
    } catch (error) {
      if (!isThrottled(error)) {
        throw error;
      }
      if (!loggedThrottle) {
        log('Weblate throttled a request; retrying');
        loggedThrottle = true;
      }
      await new Promise((resolve) => {
        setTimeout(resolve, 1000);
      });
    }
  }
  throw new Error(`Weblate request stayed throttled for ${url}`);
}

async function waitForCreatedComponent(
  createdPayload,
  componentUrl,
  label,
  config,
  fetchImpl,
  log
) {
  const taskUrl = createdTaskUrl(createdPayload);
  const started = Date.now();
  let lastLog = started;
  log(`Waiting for component ${label} to appear`);
  while (Date.now() - started < CREATE_WAIT_MS) {
    if (taskUrl !== '') {
      await inspectTask(taskUrl, config.token, fetchImpl);
    }
    const existing = await getComponentAllow404(componentUrl, config, fetchImpl, log);
    if (existing !== undefined) {
      log(`Component ${label} is available`);
      return;
    }
    if (Date.now() - lastLog >= WAIT_LOG_MS) {
      log(`Still waiting for component ${label} (${elapsedSeconds(started)}s)`);
      lastLog = Date.now();
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 1000);
    });
  }
  throw new Error(`Weblate resource did not appear: ${componentUrl}`);
}

async function waitForExisting(url, label, config, fetchImpl, log) {
  const started = Date.now();
  let lastLog = started;
  while (Date.now() - started < CREATE_WAIT_MS) {
    const existing = await getComponentAllow404(url, config, fetchImpl, log);
    if (existing !== undefined) {
      return existing;
    }
    if (Date.now() - lastLog >= WAIT_LOG_MS) {
      log(`Still waiting for component ${label} (${elapsedSeconds(started)}s)`);
      lastLog = Date.now();
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 1000);
    });
  }
  throw new Error(`Weblate resource did not appear: ${url}`);
}

async function waitForGone(url, label, config, fetchImpl, log) {
  const started = Date.now();
  let lastLog = started;
  log(`Waiting for component ${label} to disappear`);
  while (Date.now() - started < CREATE_WAIT_MS) {
    const existing = await getComponentAllow404(url, config, fetchImpl, log);
    if (existing === undefined) {
      log(`Component ${label} is gone`);
      return;
    }
    if (Date.now() - lastLog >= WAIT_LOG_MS) {
      log(`Still waiting for component ${label} to disappear (${elapsedSeconds(started)}s)`);
      lastLog = Date.now();
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 1000);
    });
  }
  throw new Error(`Weblate resource is still present: ${url}`);
}

function normalizeFlags(value) {
  return emptyToString(value)
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .join(', ');
}

function assertEqual(label, actual, expected) {
  if (actual !== expected) {
    throw new Error(`${label} is ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
  }
}

function workspaceFromPayload(payload) {
  if (!isRecord(payload)) {
    return '';
  }
  if (typeof payload.workspace === 'string') {
    return payload.workspace;
  }
  return '';
}

function verifyProject(payload, project, workspace) {
  if (!isRecord(payload)) {
    throw new Error('Weblate project GET returned a non-object');
  }
  assertEqual('project slug', payload.slug, project);
  assertEqual('project name', payload.name, PROJECT_NAME);
  assertEqual('project web', payload.web, PROJECT_WEB);
  assertEqual('translation_review', payload.translation_review, false);
  assertEqual('commit_policy', payload.commit_policy, COMMIT_POLICY_SKIP_NEEDS_EDITING);
  assertEqual('new_lang', payload.new_lang, 'contact');
  assertEqual('enable_hooks', payload.enable_hooks, true);
  assertEqual('license', payload.license, 'AGPL-3.0-or-later');
  assertEqual('access_control', payload.access_control, ACCESS_CONTROL_PUBLIC);
  assertEqual('use_shared_tm', payload.use_shared_tm, false);
  assertEqual('contribute_shared_tm', payload.contribute_shared_tm, false);
  assertEqual('use_workspace_tm', payload.use_workspace_tm, false);
  assertEqual('contribute_workspace_tm', payload.contribute_workspace_tm, false);
  const liveWorkspace = workspaceFromPayload(payload);
  if (liveWorkspace !== '') {
    assertMetaboostWorkspace(liveWorkspace);
    if (workspace !== undefined) {
      assertEqual('project workspace', liveWorkspace, workspace);
    }
  }
  const instructions = emptyToString(payload.instructions);
  if (!instructions.includes('Needs editing')) {
    throw new Error('project instructions are missing the Needs editing draft note');
  }
  if (!instructions.includes('overrides/')) {
    throw new Error('project instructions are missing the overrides/ write note');
  }
  if (!instructions.includes('{placeholders}')) {
    throw new Error('project instructions are missing the placeholder note');
  }
  if (!instructions.includes('MetaBoost only')) {
    throw new Error('project instructions are missing the MetaBoost-only note');
  }
}

function projectIsConfigured(payload, project, workspace) {
  try {
    verifyProject(payload, project, workspace);
    return true;
  } catch {
    return false;
  }
}

function verifyComponent(payload, component, project) {
  if (!isRecord(payload)) {
    throw new Error(`Weblate component ${component.slug} GET returned a non-object`);
  }
  assertEqual(`${component.slug} slug`, payload.slug, component.slug);
  assertEqual(`${component.slug} file_format`, payload.file_format, 'json-nested');
  if (!isRecord(payload.file_format_params)) {
    throw new Error(`${component.slug} file_format_params is missing`);
  }
  assertEqual(`${component.slug} json_indent`, payload.file_format_params.json_indent, JSON_INDENT);
  assertEqual(`${component.slug} filemask`, payload.filemask, componentFilemask(component));
  assertEqual(`${component.slug} template`, payload.template, componentTemplate(component));
  assertEqual(`${component.slug} edit_template`, payload.edit_template, false);
  assertEqual(`${component.slug} manage_units`, payload.manage_units, false);
  assertEqual(`${component.slug} new_base`, emptyToString(payload.new_base), '');
  assertEqual(`${component.slug} merge_style`, payload.merge_style, 'rebase');
  assertEqual(`${component.slug} push_on_commit`, payload.push_on_commit, true);
  assertEqual(`${component.slug} push_on_update`, payload.push_on_update, false);
  assertEqual(
    `${component.slug} allow_translation_propagation`,
    payload.allow_translation_propagation,
    false
  );
  assertEqual(`${component.slug} enable_suggestions`, payload.enable_suggestions, true);
  assertEqual(
    `${component.slug} check_flags`,
    normalizeFlags(payload.check_flags),
    component.checkFlags
  );
  assertEqual(
    `${component.slug} language_code_style`,
    payload.language_code_style,
    LANGUAGE_CODE_STYLE
  );
  assertEqual(
    `${component.slug} inherit_language_code_style`,
    payload.inherit_language_code_style,
    false
  );

  const filemask = emptyToString(payload.filemask);
  if (filemask.includes('originals/') || filemask.includes('compiled/')) {
    throw new Error(`${component.slug} filemask points at a forbidden path: ${filemask}`);
  }
  if (component.linked !== true) {
    const vcs = emptyToString(payload.vcs);
    if (vcs !== 'github' && vcs !== 'github-app') {
      throw new Error(
        `${component.slug} vcs is ${JSON.stringify(vcs)}, expected "github" or "github-app"`
      );
    }
    const linked = emptyToString(payload.linked_component).replace(/\/+$/, '');
    if (linked !== '') {
      throw new Error(`${component.slug} is linked to ${linked}, expected the GitHub parent`);
    }
  } else {
    const repo = emptyToString(payload.repo);
    const linked = emptyToString(payload.linked_component).replace(/\/+$/, '');
    const expectedRepo = `weblate://${project}/shared`;
    const linkedToShared =
      repo === expectedRepo ||
      linked === `${project}/shared` ||
      linked === 'shared' ||
      linked.endsWith('/shared');
    if (!linkedToShared) {
      throw new Error(`${component.slug} is not linked to ${expectedRepo}`);
    }
  }
}

function componentIsConfigured(payload, component, project) {
  try {
    verifyComponent(payload, component, project);
    return true;
  } catch {
    return false;
  }
}

async function setLock(url, locked, config, fetchImpl, log) {
  await weblateJson(url, {
    ...apiOptions(config, fetchImpl, log),
    method: 'POST',
    json: { lock: locked },
  });
}

async function ensureProject(config, workspace, fetchImpl, log) {
  const projectUrl = joinUrl(config.url, `/api/projects/${encodeURIComponent(config.project)}/`);
  log(`Looking up project ${config.project}`);
  const existing = await weblateGetAllow404(projectUrl, apiOptions(config, fetchImpl, log));
  if (existing === undefined) {
    log(`Creating project ${config.project} in the MetaBoost Libre workspace`);
    try {
      await weblateJson(joinUrl(config.url, '/api/projects/'), {
        ...apiOptions(config, fetchImpl, log),
        method: 'POST',
        json: projectCreatePayload(config.project, workspace),
      });
    } catch (error) {
      if (isLibreSlotRefusal(error)) {
        throw new Error(LIBRE_WORKSPACE_NEEDED, { cause: error });
      }
      throw error;
    }
  } else {
    const existingWorkspace = workspaceFromPayload(existing);
    if (existingWorkspace !== '') {
      assertMetaboostWorkspace(existingWorkspace);
    }
    log(`Project ${config.project} already exists`);
  }

  const current = await weblateJson(projectUrl, apiOptions(config, fetchImpl, log));
  if (isRecord(current.payload) && current.payload.locked === true) {
    log(`Unlocking project ${config.project}`);
    await setLock(joinUrl(projectUrl, '/lock/'), false, config, fetchImpl, log);
  }
  if (projectIsConfigured(current.payload, config.project, workspace)) {
    log(`Project ${config.project} settings already current`);
    return;
  }
  log(`Updating project ${config.project} settings`);
  await weblateJson(projectUrl, {
    ...apiOptions(config, fetchImpl, log),
    method: 'PATCH',
    json: projectSettings(),
  });
  const verified = await weblateJson(projectUrl, apiOptions(config, fetchImpl, log));
  verifyProject(verified.payload, config.project, workspace);
  log(`Project ${config.project} settings verified`);
}

async function unlockCatalogComponent(componentUrl, config, fetchImpl, log) {
  await setLock(joinUrl(componentUrl, '/lock/'), false, config, fetchImpl, log);
}

function catalogComponentUrl(config, slug) {
  return joinUrl(
    config.url,
    `/api/components/${encodeURIComponent(config.project)}/${encodeURIComponent(slug)}/`
  );
}

function linkedComponentSlug(payload) {
  if (!isRecord(payload)) {
    return '';
  }
  const linked = emptyToString(payload.linked_component).replace(/\/+$/, '');
  if (linked === '') {
    return '';
  }
  const parts = linked.split('/');
  return parts[parts.length - 1] ?? '';
}

async function pullRepository(componentUrl, config, fetchImpl, log) {
  log('Pulling Weblate repository from develop');
  const pulled = await weblateJson(joinUrl(componentUrl, '/repository/'), {
    ...apiOptions(config, fetchImpl, log),
    method: 'POST',
    json: { operation: 'pull' },
  });
  if (isRecord(pulled.payload) && typeof pulled.payload.task_url === 'string') {
    await pollTask(pulled.payload.task_url, config.token, fetchImpl);
  }
  if (isRecord(pulled.payload) && pulled.payload.result === false) {
    throw new Error('Weblate repository pull failed');
  }
}

async function deleteIncompleteShared(config, fetchImpl, log) {
  if (config.project !== DEFAULT_WEBLATE_PROJECT) {
    throw new Error(
      `Refusing to delete Weblate components outside project ${DEFAULT_WEBLATE_PROJECT}`
    );
  }
  const sharedUrl = catalogComponentUrl(config, 'shared');
  if (!sharedUrl.includes('/api/components/metaboost/shared/')) {
    throw new Error(`Refusing to delete Weblate component at ${sharedUrl}`);
  }
  const translations = await listPaginatedResults(
    joinUrl(sharedUrl, '/translations/'),
    apiOptions(config, fetchImpl, log)
  );
  const hasProgress = translations.some((translation) => {
    if (!isRecord(translation)) {
      return false;
    }
    const translated = typeof translation.translated === 'number' ? translation.translated : 0;
    const fuzzy = typeof translation.fuzzy === 'number' ? translation.fuzzy : 0;
    return translated > 0 || fuzzy > 0;
  });
  if (hasProgress) {
    throw new Error('Refusing to delete component shared because it already has translations');
  }
  log('Removing incomplete component shared linked to web');
  await unlockCatalogComponent(sharedUrl, config, fetchImpl, log);
  await weblateDeleteAllow404(sharedUrl, apiOptions(config, fetchImpl, log));
  await waitForGone(sharedUrl, 'shared', config, fetchImpl, log);
}

async function migrateLegacyWebParent(config, fetchImpl, log) {
  const webUrl = catalogComponentUrl(config, 'web');
  const web = await getComponentAllow404(webUrl, config, fetchImpl, log);
  if (web === undefined) {
    return false;
  }
  await pullRepository(webUrl, config, fetchImpl, log);
  const sharedUrl = catalogComponentUrl(config, 'shared');
  const shared = await getComponentAllow404(sharedUrl, config, fetchImpl, log);
  if (shared !== undefined) {
    const linked = linkedComponentSlug(shared);
    if (linked === 'web') {
      await deleteIncompleteShared(config, fetchImpl, log);
    } else {
      throw new Error('Component web still exists beside shared');
    }
  }
  log('Renaming component web to shared');
  const existingVcs = isRecord(web) && typeof web.vcs === 'string' ? web.vcs : undefined;
  await weblateJson(webUrl, {
    ...apiOptions(config, fetchImpl, log),
    method: 'PATCH',
    json: {
      ...componentPatchPayload(componentBySlug('shared'), existingVcs, config.project),
      slug: 'shared',
    },
  });
  await waitForExisting(sharedUrl, 'shared', config, fetchImpl, log);
  return true;
}

async function createSharedComponent(config, fetchImpl, componentUrl, log) {
  const createUrl = joinUrl(
    config.url,
    `/api/projects/${encodeURIComponent(config.project)}/components/`
  );
  try {
    log('Creating component shared from GitHub');
    const created = await weblateJson(createUrl, {
      ...apiOptions(config, fetchImpl, log),
      method: 'POST',
      json: sharedCreatePayload(),
    });
    await waitForCreatedComponent(created.payload, componentUrl, 'shared', config, fetchImpl, log);
  } catch (error) {
    if (!alreadyPresent(error)) {
      throw error;
    }
    log('Component shared already exists');
  }
}

async function ensureComponent(config, fetchImpl, component, log) {
  const componentUrl = joinUrl(
    config.url,
    `/api/components/${encodeURIComponent(config.project)}/${encodeURIComponent(component.slug)}/`
  );
  log(`Checking component ${component.slug}`);
  const existing = await getComponentAllow404(componentUrl, config, fetchImpl, log);
  if (existing === undefined) {
    if (component.linked !== true) {
      await createSharedComponent(config, fetchImpl, componentUrl, log);
    } else {
      try {
        log(`Creating component ${component.slug} linked to shared`);
        const created = await weblateJson(
          joinUrl(config.url, `/api/projects/${encodeURIComponent(config.project)}/components/`),
          {
            ...apiOptions(config, fetchImpl, log),
            method: 'POST',
            json: linkedCreatePayload(component.slug, config.project),
          }
        );
        await waitForCreatedComponent(
          created.payload,
          componentUrl,
          component.slug,
          config,
          fetchImpl,
          log
        );
      } catch (error) {
        if (!alreadyPresent(error)) {
          throw error;
        }
        log(`Component ${component.slug} already exists`);
      }
    }
    await waitForExisting(componentUrl, component.slug, config, fetchImpl, log);
  } else {
    log(`Component ${component.slug} already exists`);
  }

  const current = existing ?? (await getComponentAllow404(componentUrl, config, fetchImpl, log));
  let componentPayload = current;
  if (componentIsConfigured(current, component, config.project)) {
    log(`Component ${component.slug} settings already current`);
  } else {
    log(`Updating component ${component.slug} settings`);
    const existingVcs =
      isRecord(current) && typeof current.vcs === 'string' ? current.vcs : undefined;
    const patched = await weblateJson(componentUrl, {
      ...apiOptions(config, fetchImpl, log),
      method: 'PATCH',
      json: componentPatchPayload(component, existingVcs, config.project),
    });
    componentPayload = patched.payload;
  }

  const addonsUrl = joinUrl(componentUrl, '/addons/');
  for (const addonName of ADDON_NAMES) {
    let hasAddon = false;
    try {
      hasAddon = await componentHasAddon(
        componentUrl,
        componentPayload,
        addonName,
        config,
        fetchImpl,
        log
      );
    } catch (error) {
      log(`Could not list addons for ${component.slug}; will try installing ${addonName}`);
      if (!(error instanceof Error)) {
        throw error;
      }
    }
    if (!hasAddon) {
      try {
        log(`Installing addon ${addonName} on ${component.slug}`);
        await weblateJson(addonsUrl, {
          ...apiOptions(config, fetchImpl, log),
          method: 'POST',
          json: { name: addonName },
        });
      } catch (error) {
        if (!alreadyPresent(error)) {
          throw error;
        }
        log(`Addon ${addonName} already installed on ${component.slug}`);
      }
    } else {
      log(`Addon ${addonName} already installed on ${component.slug}`);
    }
  }

  const verified = await weblateJson(componentUrl, apiOptions(config, fetchImpl, log));
  verifyComponent(verified.payload, component, config.project);
  log(`Component ${component.slug} settings verified`);
  await unlockCatalogComponent(componentUrl, config, fetchImpl, log);
  log(`Component ${component.slug} unlocked`);
}

async function assertCurrentSetupReady(config, fetchImpl, log) {
  for (const component of COMPONENTS) {
    const payload = await getComponentAllow404(
      catalogComponentUrl(config, component.slug),
      config,
      fetchImpl,
      log
    );
    if (payload === undefined) {
      throw new Error(`Refusing to delete old Weblate components until ${component.slug} exists`);
    }
    if (!componentIsConfigured(payload, component, config.project)) {
      throw new Error(
        `Refusing to delete old Weblate components until ${component.slug} is configured`
      );
    }
  }
}

async function retireLegacyComponent(config, fetchImpl, slug, log) {
  const componentUrl = legacyComponentUrl(config, slug);
  const existing = await getComponentAllow404(componentUrl, config, fetchImpl, log);
  if (existing === undefined) {
    log(`Legacy component ${slug} is already gone`);
    return;
  }
  await assertCurrentSetupReady(config, fetchImpl, log);
  log(`Deleting legacy component ${slug} from project ${config.project}`);
  await unlockCatalogComponent(componentUrl, config, fetchImpl, log);
  await weblateDeleteAllow404(componentUrl, apiOptions(config, fetchImpl, log));
  await waitForGone(componentUrl, slug, config, fetchImpl, log);
  log(`Legacy component ${slug} deleted`);
}

async function retireLegacyComponents(config, fetchImpl, log) {
  if (config.project !== DEFAULT_WEBLATE_PROJECT) {
    throw new Error(
      `Refusing to delete Weblate components outside project ${DEFAULT_WEBLATE_PROJECT}`
    );
  }
  for (const slug of LEGACY_COMPONENT_SLUGS) {
    await retireLegacyComponent(config, fetchImpl, slug, log);
  }
}

export function plannedConfigure(options = {}) {
  const connection = resolveWeblateConnection(options);
  assertMetaboostProject(connection.project);
  const env = options.env ?? process.env;
  const workspaceValue = env.WEBLATE_WORKSPACE;
  const workspace =
    typeof workspaceValue === 'string' && workspaceValue.trim() !== ''
      ? workspaceValue.trim()
      : undefined;
  if (workspace !== undefined) {
    assertMetaboostWorkspace(workspace);
  }
  return {
    project: connection.project,
    url: connection.url,
    workspace,
    projectCreate:
      workspace === undefined ? undefined : projectCreatePayload(connection.project, workspace),
    projectSettings: projectSettings(),
    components: COMPONENTS.map((component) => ({
      slug: component.slug,
      name: component.name,
      filemask: componentFilemask(component),
      create:
        component.linked === true
          ? linkedCreatePayload(component.slug, connection.project)
          : sharedCreatePayload(),
    })),
    retire: [...LEGACY_COMPONENT_SLUGS],
  };
}

export async function configureWeblate(options = {}) {
  const plan = plannedConfigure(options);
  if (options.dryRun === true) {
    return plan;
  }

  const config = await resolveWeblateConfig(options);
  const workspace = await resolveWeblateWorkspace({ ...options, required: true });
  const fetchImpl = options.fetchImpl ?? fetch;
  const log = createSafeLog(options.log ?? defaultLog, config.token);
  log(`Configuring Weblate project ${config.project} at ${config.url}`);
  await ensureProject(config, workspace, fetchImpl, log);
  const pulledDuringMigrate = await migrateLegacyWebParent(config, fetchImpl, log);
  for (const component of COMPONENTS) {
    await ensureComponent(config, fetchImpl, component, log);
  }
  if (pulledDuringMigrate !== true) {
    const sharedUrl = catalogComponentUrl(config, 'shared');
    const shared = await getComponentAllow404(sharedUrl, config, fetchImpl, log);
    if (shared !== undefined) {
      await pullRepository(sharedUrl, config, fetchImpl, log);
    }
  }
  await retireLegacyComponents(config, fetchImpl, log);
  return plan;
}

function hasFlag(args, flag) {
  return args.includes(flag);
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = hasFlag(args, '--dry-run');

  try {
    const plan = await configureWeblate({ dryRun });
    if (dryRun) {
      console.info(`Dry run: would configure Weblate project ${plan.project} at ${plan.url}`);
      if (plan.workspace !== undefined) {
        console.info(`Workspace: ${plan.workspace}`);
      }
      for (const component of plan.components) {
        console.info(`- ${component.name} (${component.slug}): ${component.filemask}`);
      }
      console.info('- pull the Weblate clone of develop before updating templates');
      console.info('- rename component web to shared when web is still the GitHub parent');
      for (const slug of plan.retire) {
        console.info(`- delete legacy component ${slug} from project ${plan.project}`);
      }
      return;
    }
    console.info(`Configured Weblate project ${plan.project} at ${plan.url}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Weblate configure failed';
    console.error(message);
    process.exit(1);
  }
}

if (isCliEntry(import.meta.url)) {
  void main();
}
