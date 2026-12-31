#!/usr/bin/env node
/**
 * Container-safe test-service helpers used by Makefile test targets.
 *
 * Commands:
 *   valkey-flush
 *     Verify the shared Valkey service is reachable, then flush only the selected DB.
 *     Reads VALKEY_HOST, VALKEY_PORT, VALKEY_PASSWORD, VALKEY_DB, VALKEY_WAIT_SECONDS.
 *   mailpit-up [--mode host|container] [--timeout-ms <ms>]
 *     Host: ensure metaboost_local_network, reuse/start/attach or create metaboost_e2e_mailpit,
 *     then wait for readiness. Container: verify the shared service over the backing network
 *     using runtime-resolved hosts/ports without calling Docker.
 *   require-tcp --label <label> --target <host:port> [--target <host:port> ...] [--timeout-ms <ms>]
 *     Verify one or more shared backing services are reachable from this runtime.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import { pathToFileURL } from 'node:url';

export const METABOOST_LOCAL_NETWORK = 'metaboost_local_network';
export const METABOOST_E2E_MAILPIT_CONTAINER = 'metaboost_e2e_mailpit';
export const DEFAULT_E2E_MAILPIT_IMAGE = 'axllent/mailpit';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function encodeRespCommand(args) {
  let out = `*${args.length}\r\n`;
  for (const arg of args) {
    const value = String(arg);
    out += `$${Buffer.byteLength(value)}\r\n${value}\r\n`;
  }
  return out;
}

function parseResp(buffer, offset = 0) {
  if (offset >= buffer.length) return null;
  const prefix = String.fromCharCode(buffer[offset]);
  const lineEnd = buffer.indexOf('\r\n', offset);
  if (lineEnd === -1) return null;
  const line = buffer.toString('utf8', offset + 1, lineEnd);
  if (prefix === '+' || prefix === '-') {
    return {
      error: prefix === '-',
      value: line,
      next: lineEnd + 2,
    };
  }
  if (prefix === ':') {
    return { error: false, value: Number(line), next: lineEnd + 2 };
  }
  if (prefix === '$') {
    const length = Number(line);
    if (length === -1) {
      return { error: false, value: null, next: lineEnd + 2 };
    }
    const start = lineEnd + 2;
    if (buffer.length < start + length + 2) return null;
    return {
      error: false,
      value: buffer.toString('utf8', start, start + length),
      next: start + length + 2,
    };
  }
  if (prefix === '*') {
    const count = Number(line);
    const items = [];
    let pos = lineEnd + 2;
    for (let i = 0; i < count; i += 1) {
      const child = parseResp(buffer, pos);
      if (!child) return null;
      if (child.error) return { error: true, value: child.value, next: child.next };
      items.push(child.value);
      pos = child.next;
    }
    return { error: false, value: items, next: pos };
  }
  throw new Error(`Unexpected RESP prefix: ${prefix}`);
}

function createRespClient(socket) {
  let buffer = Buffer.alloc(0);
  const pending = [];
  let failure = null;

  const failAll = (error) => {
    if (!failure) failure = error;
    while (pending.length > 0) {
      pending.shift().reject(error);
    }
  };

  socket.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    try {
      while (pending.length > 0) {
        const parsed = parseResp(buffer);
        if (!parsed) break;
        buffer = buffer.slice(parsed.next);
        const waiter = pending.shift();
        if (parsed.error) {
          waiter.reject(new Error(parsed.value));
        } else {
          waiter.resolve(parsed.value);
        }
      }
    } catch (error) {
      failAll(error);
    }
  });
  socket.on('error', failAll);
  socket.on('close', () => {
    if (pending.length > 0) failAll(new Error('Valkey connection closed before reply'));
  });

  return {
    send(args) {
      if (failure) return Promise.reject(failure);
      return new Promise((resolve, reject) => {
        pending.push({ resolve, reject });
        socket.write(encodeRespCommand(args));
      });
    },
  };
}

export function waitForTcp({
  host,
  port,
  timeoutMs = 10_000,
  intervalMs = 200,
  connectTimeoutMs = 1_000,
}) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      if (error) reject(error);
      else resolve();
    };

    const attempt = () => {
      if (Date.now() > deadline) {
        finish(new Error(`${host}:${port} is not reachable within ${timeoutMs}ms`));
        return;
      }
      const socket = net.createConnection({ host, port });
      let connected = false;
      const timer = setTimeout(() => {
        socket.destroy(new Error(`connect timed out after ${connectTimeoutMs}ms`));
      }, connectTimeoutMs);

      socket.once('connect', () => {
        connected = true;
        clearTimeout(timer);
        socket.end();
      });
      socket.once('error', () => {
        clearTimeout(timer);
        socket.destroy();
        if (!connected) {
          if (Date.now() >= deadline) {
            finish(new Error(`${host}:${port} is not reachable within ${timeoutMs}ms`));
          } else {
            setTimeout(attempt, intervalMs);
          }
        }
      });
      socket.once('close', () => {
        if (connected) finish();
      });
    };

    attempt();
  });
}

export function waitForHttp({
  url,
  timeoutMs = 10_000,
  intervalMs = 200,
  requestTimeoutMs = 1_000,
}) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      if (error) reject(error);
      else resolve();
    };

    const attempt = () => {
      if (Date.now() > deadline) {
        finish(new Error(`${url} is not reachable within ${timeoutMs}ms`));
        return;
      }
      let completed = false;
      const req = http.get(url, (res) => {
        res.resume();
        res.on('end', () => {
          if (completed) return;
          completed = true;
          if (res.statusCode >= 200 && res.statusCode < 300) {
            finish();
          } else if (Date.now() >= deadline) {
            finish(new Error(`${url} returned HTTP ${res.statusCode}`));
          } else {
            setTimeout(attempt, intervalMs);
          }
        });
      });
      req.setTimeout(requestTimeoutMs, () => {
        req.destroy(new Error(`request timed out after ${requestTimeoutMs}ms`));
      });
      req.on('error', () => {
        if (completed) return;
        completed = true;
        if (Date.now() >= deadline) {
          finish(new Error(`${url} is not reachable within ${timeoutMs}ms`));
        } else {
          setTimeout(attempt, intervalMs);
        }
      });
    };

    attempt();
  });
}

export function createDockerRunner(runCommand = spawnSync) {
  return (args) => {
    const result = runCommand('docker', args, { encoding: 'utf8' });
    if (result.error) throw result.error;
    return {
      status: typeof result.status === 'number' ? result.status : 1,
      stdout: result.stdout ?? '',
      stderr: result.stderr ?? '',
    };
  };
}

function runDockerChecked(run, args) {
  const result = run(args);
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    throw new Error(`docker ${args.join(' ')} failed${detail ? `: ${detail}` : ''}`);
  }
  return result;
}

export function detectRuntimeMode(env = process.env) {
  if (env.METABOOST_ENV_RUNTIME === 'container') return 'container';
  if (env.METABOOST_ENV_RUNTIME === 'host') return 'host';
  if (env.ORG_SANDBOX_CONTAINER === '1') return 'container';
  return existsSync('/.dockerenv') ? 'container' : 'host';
}

export async function hostMailpitUp({
  network = process.env.E2E_MAILPIT_NETWORK ?? METABOOST_LOCAL_NETWORK,
  containerName = process.env.E2E_MAILPIT_CONTAINER ?? METABOOST_E2E_MAILPIT_CONTAINER,
  image = process.env.E2E_MAILPIT_IMAGE ?? DEFAULT_E2E_MAILPIT_IMAGE,
  smtpPort = Number(process.env.MAILER_PORT ?? '1026'),
  httpPort = Number(process.env.MAILPIT_HTTP_PORT ?? '8026'),
  timeoutMs = 10_000,
  intervalMs = 200,
  run = createDockerRunner(),
  waitTcp = waitForTcp,
  waitHttp = waitForHttp,
  log = (line) => process.stdout.write(`${line}\n`),
} = {}) {
  const networkInspect = run(['network', 'inspect', network]);
  if (networkInspect.status !== 0) {
    log(`Creating Docker network ${network}...`);
    runDockerChecked(run, ['network', 'create', network]);
  }

  let existingContainer = false;
  const running = runDockerChecked(run, [
    'ps',
    '-q',
    '-f',
    `name=^/${containerName}$`,
  ]).stdout.trim();
  if (running) {
    existingContainer = true;
    log(`E2E Mailpit already running (${containerName}).`);
  } else {
    const existing = runDockerChecked(run, [
      'ps',
      '-aq',
      '-f',
      `name=^/${containerName}$`,
    ]).stdout.trim();
    if (existing) {
      existingContainer = true;
      log(`Starting existing E2E Mailpit container (${containerName})...`);
      runDockerChecked(run, ['start', containerName]);
    } else {
      log(`Starting E2E Mailpit (SMTP ${smtpPort}, HTTP ${httpPort})...`);
      runDockerChecked(run, [
        'run',
        '-d',
        '--name',
        containerName,
        '--network',
        network,
        '-p',
        `127.0.0.1:${smtpPort}:1025`,
        '-p',
        `127.0.0.1:${httpPort}:8025`,
        image,
      ]);
    }
  }

  if (existingContainer) {
    const inspect = runDockerChecked(run, [
      'inspect',
      '-f',
      '{{range $name, $_ := .NetworkSettings.Networks}}{{$name}}{{"\\n"}}{{end}}',
      containerName,
    ]);
    const attachedNetworks = inspect.stdout
      .split(/\r?\n/)
      .map((name) => name.trim())
      .filter(Boolean);
    if (!attachedNetworks.includes(network)) {
      log(`Connecting ${containerName} to Docker network ${network}...`);
      runDockerChecked(run, ['network', 'connect', network, containerName]);
    }
  }

  try {
    await Promise.all([
      waitTcp({ host: '127.0.0.1', port: smtpPort, timeoutMs, intervalMs }),
      waitHttp({
        url: `http://127.0.0.1:${httpPort}/api/v1/info`,
        timeoutMs,
        intervalMs,
      }),
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `E2E Mailpit did not become ready (run: docker logs ${containerName}): ${message}`,
      { cause: error }
    );
  }
  log(`E2E Mailpit ready (SMTP ${smtpPort}, web UI ${httpPort}).`);
}

export async function containerMailpitUp({
  smtpHost = process.env.MAILER_HOST ?? METABOOST_E2E_MAILPIT_CONTAINER,
  smtpPort = Number(process.env.MAILER_PORT ?? '1025'),
  httpHost = process.env.MAILPIT_HTTP_HOST ??
    process.env.MAILER_HOST ??
    METABOOST_E2E_MAILPIT_CONTAINER,
  httpPort = Number(process.env.MAILPIT_HTTP_PORT ?? '8025'),
  timeoutMs = 10_000,
  intervalMs = 200,
  waitTcp = waitForTcp,
  waitHttp = waitForHttp,
  log = (line) => process.stdout.write(`${line}\n`),
} = {}) {
  await Promise.all([
    waitTcp({ host: smtpHost, port: smtpPort, timeoutMs, intervalMs }),
    waitTcp({ host: httpHost, port: httpPort, timeoutMs, intervalMs }),
  ]);
  try {
    await waitHttp({
      url: `http://${httpHost}:${httpPort}/api/v1/info`,
      timeoutMs,
      intervalMs,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Shared E2E Mailpit at ${httpHost}:${httpPort} did not answer /api/v1/info: ${message}`,
      { cause: error }
    );
  }
  log(
    `E2E Mailpit ready at ${httpHost}:${httpPort} (SMTP ${smtpHost}:${smtpPort}, shared host service).`
  );
}

export async function mailpitUp(options = {}) {
  const mode = options.mode ?? detectRuntimeMode();
  if (mode === 'container') return containerMailpitUp(options);
  if (mode === 'host') return hostMailpitUp(options);
  throw new Error(`Unknown runtime mode: ${mode}`);
}

export async function valkeyFlush({
  host,
  port,
  password = '',
  db = 1,
  timeoutMs = 10_000,
  intervalMs = 200,
  connectTimeoutMs = 1_000,
}) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() <= deadline) {
    try {
      await new Promise((resolve, reject) => {
        const socket = net.createConnection({ host, port });
        const timer = setTimeout(() => {
          socket.destroy(new Error(`connect timed out after ${connectTimeoutMs}ms`));
        }, connectTimeoutMs);
        socket.once('error', (error) => {
          clearTimeout(timer);
          reject(error);
        });
        socket.once('connect', async () => {
          clearTimeout(timer);
          const client = createRespClient(socket);
          try {
            if (password) {
              const auth = await client.send(['AUTH', password]);
              if (auth !== 'OK') throw new Error(`AUTH returned ${String(auth)}`);
            }
            const pong = await client.send(['PING']);
            if (pong !== 'PONG') throw new Error(`PING returned ${String(pong)}`);
            const selected = await client.send(['SELECT', String(db)]);
            if (selected !== 'OK') throw new Error(`SELECT returned ${String(selected)}`);
            const flushed = await client.send(['FLUSHDB']);
            if (flushed !== 'OK') throw new Error(`FLUSHDB returned ${String(flushed)}`);
            socket.end();
            resolve();
          } catch (error) {
            socket.destroy();
            reject(error);
          }
        });
      });
      return;
    } catch (error) {
      lastError = error;
      if (Date.now() > deadline) break;
      await sleep(intervalMs);
    }
  }
  throw new Error(
    `Valkey flush failed at ${host}:${port} db ${db}: ${lastError?.message ?? 'timeout'}`
  );
}

function parseTargets(argv) {
  const targets = [];
  let label = 'service';
  let timeoutMs = 10_000;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--label') {
      label = argv[++i];
    } else if (arg === '--target') {
      const raw = argv[++i];
      const idx = raw.lastIndexOf(':');
      if (idx <= 0) throw new Error(`Invalid --target (expected host:port): ${raw}`);
      targets.push({ host: raw.slice(0, idx), port: Number(raw.slice(idx + 1)) });
    } else if (arg === '--timeout-ms') {
      timeoutMs = Number(argv[++i]);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (targets.length === 0) throw new Error('At least one --target host:port is required');
  return { label, targets, timeoutMs };
}

function parseMailpitUpArgs(argv) {
  const options = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--mode') {
      const mode = argv[++i];
      if (mode !== 'host' && mode !== 'container') {
        throw new Error(`Invalid --mode (expected host or container): ${mode}`);
      }
      options.mode = mode;
    } else if (arg === '--timeout-ms') {
      options.timeoutMs = Number(argv[++i]);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return options;
}

async function main() {
  const [command, ...argv] = process.argv.slice(2);
  if (command === 'valkey-flush') {
    const host = process.env.VALKEY_HOST ?? 'localhost';
    const port = Number(process.env.VALKEY_PORT ?? '6479');
    const password = process.env.VALKEY_PASSWORD ?? '';
    const db = Number(process.env.VALKEY_DB ?? '1');
    const waitSeconds = Number(process.env.VALKEY_WAIT_SECONDS ?? '10');
    await valkeyFlush({
      host,
      port,
      password,
      db,
      timeoutMs: waitSeconds * 1000,
    });
    process.stdout.write(`Valkey ready at ${host}:${port}; flushed DB ${db}.\n`);
    return;
  }
  if (command === 'mailpit-up') {
    await mailpitUp(parseMailpitUpArgs(argv));
    return;
  }
  if (command === 'require-tcp') {
    const { label, targets, timeoutMs } = parseTargets(argv);
    for (const target of targets) {
      await waitForTcp({ host: target.host, port: target.port, timeoutMs });
    }
    process.stdout.write(
      `${label} ready (${targets.map((target) => `${target.host}:${target.port}`).join(', ')}).\n`
    );
    return;
  }
  throw new Error(
    'Usage: test-services.mjs <valkey-flush | mailpit-up [--mode host|container] [--timeout-ms <ms>] | require-tcp --label <label> --target host:port ...>'
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  });
}
