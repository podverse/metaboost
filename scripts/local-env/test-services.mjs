#!/usr/bin/env node
/**
 * Container-safe test-service helpers used by Makefile test targets.
 *
 * Commands:
 *   valkey-flush
 *     Verify the shared Valkey service is reachable, then flush only the selected DB.
 *     Reads VALKEY_HOST, VALKEY_PORT, VALKEY_PASSWORD, VALKEY_DB, VALKEY_WAIT_SECONDS.
 *   require-tcp --label <label> --target <host:port> [--target <host:port> ...] [--timeout-ms <ms>]
 *     Verify one or more shared backing services are reachable from this runtime.
 */
import net from 'node:net';
import { pathToFileURL } from 'node:url';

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
    'Usage: test-services.mjs <valkey-flush | require-tcp --label <label> --target host:port ...>'
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  });
}
