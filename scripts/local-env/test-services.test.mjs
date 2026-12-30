import assert from 'node:assert/strict';
import net from 'node:net';
import test from 'node:test';

import { valkeyFlush, waitForTcp } from './test-services.mjs';

function parseRespCommand(chunk) {
  const lines = chunk.toString('utf8').split('\r\n');
  const count = Number(lines[0].slice(1));
  const args = [];
  let idx = 1;
  for (let i = 0; i < count; i += 1) {
    idx += 1; // skip $<length>
    args.push(lines[idx]);
    idx += 1;
  }
  return args;
}

function startFakeValkey({ password = 'secret' } = {}) {
  const commands = [];
  const server = net.createServer((socket) => {
    socket.on('data', (chunk) => {
      const args = parseRespCommand(chunk);
      commands.push(args);
      const command = args[0];
      if (command === 'AUTH') {
        socket.write(args[1] === password ? '+OK\r\n' : '-ERR invalid password\r\n');
      } else if (command === 'PING') {
        socket.write('+PONG\r\n');
      } else if (command === 'SELECT' || command === 'FLUSHDB') {
        socket.write('+OK\r\n');
      } else {
        socket.write('-ERR unknown command\r\n');
      }
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({ commands, server, port: address.port });
    });
  });
}

function closeServer(server) {
  return new Promise((resolve) => server.close(() => resolve()));
}

test('valkeyFlush authenticates, selects the slot test DB, and flushes only that DB', async () => {
  const { commands, server, port } = await startFakeValkey({ password: 'secret' });
  try {
    await valkeyFlush({
      host: '127.0.0.1',
      port,
      password: 'secret',
      db: 7,
      timeoutMs: 1000,
    });
    assert.deepEqual(commands, [['AUTH', 'secret'], ['PING'], ['SELECT', '7'], ['FLUSHDB']]);
  } finally {
    await closeServer(server);
  }
});

test('valkeyFlush reports authentication errors with the target service', async () => {
  const { server, port } = await startFakeValkey({ password: 'secret' });
  try {
    await assert.rejects(
      valkeyFlush({
        host: '127.0.0.1',
        port,
        password: 'wrong',
        db: 7,
        timeoutMs: 50,
        intervalMs: 10,
      }),
      /Valkey flush failed at 127\.0\.0\.1:\d+ db 7: ERR invalid password/
    );
  } finally {
    await closeServer(server);
  }
});

test('waitForTcp succeeds for a listening port and fails for a closed port', async () => {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  try {
    await waitForTcp({ host: '127.0.0.1', port, timeoutMs: 500 });
  } finally {
    await closeServer(server);
  }
  await assert.rejects(
    waitForTcp({ host: '127.0.0.1', port, timeoutMs: 100, intervalMs: 10 }),
    /is not reachable within 100ms/
  );
});
