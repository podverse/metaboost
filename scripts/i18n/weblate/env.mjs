/**
 * Hosted Weblate connection defaults, token prompt, workspace UUID, and secret redaction.
 */

export const DEFAULT_WEBLATE_URL = 'https://hosted.weblate.org';
export const DEFAULT_WEBLATE_PROJECT = 'metaboost';
export const PODVERSE_WEBLATE_PROJECT = 'podverse';
export const PODVERSE_WORKSPACE_UUID = '024f7732-767b-4be9-b45b-3b05f9fb7437';
export const LIBRE_WORKSPACE_NEEDED = 'MetaBoost needs its own Libre workspace.';

function readEnv(env, name) {
  const value = env[name];
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

export function resolveWeblateConnection(options = {}) {
  const env = options.env ?? process.env;
  return {
    url: readEnv(env, 'WEBLATE_URL') ?? DEFAULT_WEBLATE_URL,
    project: readEnv(env, 'WEBLATE_PROJECT') ?? DEFAULT_WEBLATE_PROJECT,
  };
}

export function redactSecret(text, secret) {
  if (secret === '') {
    return text;
  }
  return text.split(secret).join('[redacted]');
}

export function assertMetaboostProject(project) {
  if (project === PODVERSE_WEBLATE_PROJECT) {
    throw new Error(
      'Do not add MetaBoost components to project podverse. ' + LIBRE_WORKSPACE_NEEDED
    );
  }
}

export function assertMetaboostWorkspace(workspace) {
  if (workspace === PODVERSE_WORKSPACE_UUID) {
    throw new Error(LIBRE_WORKSPACE_NEEDED);
  }
}

export async function promptHiddenToken(stdin = process.stdin, stderr = process.stderr) {
  if (stdin.isTTY !== true) {
    throw new Error('WEBLATE_API_TOKEN is unset');
  }

  stderr.write('Weblate API token: ');
  const wasRaw = stdin.isRaw;
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding('utf8');

  return await new Promise((resolve, reject) => {
    let value = '';

    const cleanup = () => {
      stdin.off('data', onData);
      if (stdin.isTTY === true) {
        stdin.setRawMode(wasRaw);
      }
      stdin.pause();
    };

    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === '\n' || char === '\r' || char === '\u0004') {
          cleanup();
          stderr.write('\n');
          resolve(value);
          return;
        }
        if (char === '\u0003') {
          cleanup();
          stderr.write('\n');
          reject(new Error('Token prompt cancelled'));
          return;
        }
        if (char === '\u007f' || char === '\b') {
          value = value.slice(0, -1);
          continue;
        }
        value += char;
      }
    };

    stdin.on('data', onData);
  });
}

export async function promptWorkspaceUuid(stdin = process.stdin, stderr = process.stderr) {
  if (stdin.isTTY !== true) {
    throw new Error('WEBLATE_WORKSPACE is unset');
  }

  stderr.write('MetaBoost Libre workspace UUID: ');
  stdin.resume();
  stdin.setEncoding('utf8');

  return await new Promise((resolve, reject) => {
    let value = '';

    const cleanup = () => {
      stdin.off('data', onData);
      stdin.pause();
    };

    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === '\n' || char === '\r' || char === '\u0004') {
          cleanup();
          resolve(value);
          return;
        }
        if (char === '\u0003') {
          cleanup();
          stderr.write('\n');
          reject(new Error('Workspace prompt cancelled'));
          return;
        }
        if (char === '\u007f' || char === '\b') {
          value = value.slice(0, -1);
          continue;
        }
        value += char;
      }
    };

    stdin.on('data', onData);
  });
}

export async function resolveWeblateConfig(options = {}) {
  const env = options.env ?? process.env;
  const connection = resolveWeblateConnection(options);
  assertMetaboostProject(connection.project);
  const envToken = readEnv(env, 'WEBLATE_API_TOKEN');
  if (envToken !== undefined) {
    return { ...connection, token: envToken };
  }

  const stdinIsTTY = options.stdinIsTTY ?? process.stdin.isTTY === true;
  if (!stdinIsTTY) {
    throw new Error('WEBLATE_API_TOKEN is unset');
  }

  const promptToken = options.promptToken ?? promptHiddenToken;
  const prompted = (await promptToken()).trim();
  if (prompted === '') {
    throw new Error('WEBLATE_API_TOKEN is unset');
  }
  return { ...connection, token: prompted };
}

export async function resolveWeblateWorkspace(options = {}) {
  const env = options.env ?? process.env;
  const envWorkspace = readEnv(env, 'WEBLATE_WORKSPACE');
  if (envWorkspace !== undefined) {
    assertMetaboostWorkspace(envWorkspace);
    return envWorkspace;
  }

  if (options.required !== true) {
    return undefined;
  }

  const stdinIsTTY = options.stdinIsTTY ?? process.stdin.isTTY === true;
  if (!stdinIsTTY) {
    throw new Error('WEBLATE_WORKSPACE is unset');
  }

  const promptWorkspace = options.promptWorkspace ?? promptWorkspaceUuid;
  const prompted = (await promptWorkspace()).trim();
  if (prompted === '') {
    throw new Error('WEBLATE_WORKSPACE is unset');
  }
  assertMetaboostWorkspace(prompted);
  return prompted;
}
