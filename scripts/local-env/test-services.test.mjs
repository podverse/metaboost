import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import test from 'node:test';

import { containerMailpitUp, hostMailpitUp, valkeyFlush, waitForTcp } from './test-services.mjs';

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

function createFakeDocker({
  networkExists = true,
  running = false,
  exists = false,
  attachedNetworks = [],
  runResult = { status: 0, stdout: '', stderr: '' },
  startResult = { status: 0, stdout: '', stderr: '' },
} = {}) {
  const calls = [];
  const ok = { status: 0, stdout: '', stderr: '' };
  const run = (args) => {
    calls.push(args);
    if (args[0] === 'network' && args[1] === 'inspect') {
      return networkExists
        ? { status: 0, stdout: 'metaboost_local_network\n', stderr: '' }
        : { status: 1, stdout: '', stderr: 'network not found' };
    }
    if (args[0] === 'network' && args[1] === 'create') return ok;
    if (args[0] === 'ps' && args[1] === '-q') {
      return { status: 0, stdout: running ? 'running-id\n' : '', stderr: '' };
    }
    if (args[0] === 'ps' && args[1] === '-aq') {
      return { status: 0, stdout: running || exists ? 'container-id\n' : '', stderr: '' };
    }
    if (args[0] === 'inspect') {
      return {
        status: 0,
        stdout: attachedNetworks.length > 0 ? `${attachedNetworks.join('\n')}\n` : '',
        stderr: '',
      };
    }
    if (args[0] === 'run') return runResult;
    if (args[0] === 'start') return startResult;
    return ok;
  };
  return {
    calls,
    lines: () => calls.map((args) => args.join(' ')),
    run,
  };
}

test('hostMailpitUp creates the shared network and Mailpit attached to it with host ports', async () => {
  const docker = createFakeDocker({ networkExists: false });
  const logs = [];
  const tcpChecks = [];
  const httpChecks = [];
  await hostMailpitUp({
    smtpPort: 1026,
    httpPort: 8026,
    timeoutMs: 500,
    intervalMs: 25,
    run: docker.run,
    waitTcp: async (options) => {
      tcpChecks.push(options);
    },
    waitHttp: async (options) => {
      httpChecks.push(options);
    },
    log: (line) => logs.push(line),
  });

  const calls = docker.lines();
  assert.ok(calls.includes('network inspect metaboost_local_network'), calls.join('\n'));
  assert.ok(calls.includes('network create metaboost_local_network'), calls.join('\n'));
  const runCall = calls.find((line) => line.startsWith('run '));
  assert.ok(runCall, calls.join('\n'));
  assert.match(runCall, /--name metaboost_e2e_mailpit/);
  assert.match(runCall, /--network metaboost_local_network/);
  assert.match(runCall, /-p 127\.0\.0\.1:1026:1025/);
  assert.match(runCall, /-p 127\.0\.0\.1:8026:8025/);
  assert.match(runCall, /axllent\/mailpit$/);
  assert.equal(
    calls.some((line) => line.startsWith('network connect ')),
    false
  );
  assert.deepEqual(tcpChecks, [{ host: '127.0.0.1', port: 1026, timeoutMs: 500, intervalMs: 25 }]);
  assert.deepEqual(httpChecks, [
    { url: 'http://127.0.0.1:8026/api/v1/info', timeoutMs: 500, intervalMs: 25 },
  ]);
  assert.ok(logs.includes('Creating Docker network metaboost_local_network...'));
  assert.ok(logs.includes('E2E Mailpit ready (SMTP 1026, web UI 8026).'));
});

test('hostMailpitUp attaches an existing running Mailpit container to the shared network', async () => {
  const docker = createFakeDocker({
    running: true,
    exists: true,
    attachedNetworks: ['bridge'],
  });
  const logs = [];
  await hostMailpitUp({
    smtpPort: 1026,
    httpPort: 8026,
    run: docker.run,
    waitTcp: async () => {},
    waitHttp: async () => {},
    log: (line) => logs.push(line),
  });

  const calls = docker.lines();
  assert.ok(logs.includes('E2E Mailpit already running (metaboost_e2e_mailpit).'));
  assert.ok(
    logs.includes('Connecting metaboost_e2e_mailpit to Docker network metaboost_local_network...')
  );
  assert.ok(calls.includes('network connect metaboost_local_network metaboost_e2e_mailpit'));
  assert.equal(
    calls.some((line) => line.startsWith('network create ')),
    false
  );
  assert.equal(
    calls.some((line) => line.startsWith('start ') || line.startsWith('run ')),
    false
  );
});

test('hostMailpitUp skips network connect when Mailpit is already on the shared network', async () => {
  const docker = createFakeDocker({
    running: true,
    exists: true,
    attachedNetworks: ['bridge', 'metaboost_local_network'],
  });
  const logs = [];
  await hostMailpitUp({
    smtpPort: 1026,
    httpPort: 8026,
    run: docker.run,
    waitTcp: async () => {},
    waitHttp: async () => {},
    log: (line) => logs.push(line),
  });

  const calls = docker.lines();
  assert.ok(calls.some((line) => line.startsWith('inspect ')));
  assert.equal(
    calls.some((line) => line.startsWith('network connect ') || line.startsWith('network create ')),
    false
  );
});

test('hostMailpitUp starts an existing stopped Mailpit container and attaches it to the shared network', async () => {
  const docker = createFakeDocker({
    running: false,
    exists: true,
    attachedNetworks: ['bridge'],
  });
  const logs = [];
  await hostMailpitUp({
    smtpPort: 1026,
    httpPort: 8026,
    run: docker.run,
    waitTcp: async () => {},
    waitHttp: async () => {},
    log: (line) => logs.push(line),
  });

  const calls = docker.lines();
  const startIndex = calls.indexOf('start metaboost_e2e_mailpit');
  const inspectIndex = calls.findIndex((line) => line.startsWith('inspect '));
  const connectIndex = calls.indexOf(
    'network connect metaboost_local_network metaboost_e2e_mailpit'
  );
  assert.ok(logs.includes('Starting existing E2E Mailpit container (metaboost_e2e_mailpit)...'));
  assert.ok(startIndex !== -1, calls.join('\n'));
  assert.ok(inspectIndex > startIndex, calls.join('\n'));
  assert.ok(connectIndex > inspectIndex, calls.join('\n'));
  assert.equal(
    calls.some((line) => line.startsWith('run ')),
    false
  );
});

test('hostMailpitUp propagates container creation conflicts without reporting ready', async () => {
  const docker = createFakeDocker({
    runResult: {
      status: 125,
      stdout: '',
      stderr:
        'Error response from daemon: Conflict. The container name "/metaboost_e2e_mailpit" is already in use',
    },
  });
  const logs = [];
  await assert.rejects(
    hostMailpitUp({
      smtpPort: 1026,
      httpPort: 8026,
      run: docker.run,
      waitTcp: async () => {},
      waitHttp: async () => {},
      log: (line) => logs.push(line),
    }),
    /docker run .* failed: Error response from daemon: Conflict/
  );
  assert.equal(
    logs.some((line) => line.includes('ready')),
    false
  );
});

test('hostMailpitUp fails clearly when Mailpit readiness times out', async () => {
  const docker = createFakeDocker();
  const logs = [];
  await assert.rejects(
    hostMailpitUp({
      smtpPort: 1026,
      httpPort: 8026,
      run: docker.run,
      waitTcp: async () => {},
      waitHttp: async () => {
        throw new Error('http://127.0.0.1:8026/api/v1/info is not reachable within 500ms');
      },
      log: (line) => logs.push(line),
    }),
    /E2E Mailpit did not become ready \(run: docker logs metaboost_e2e_mailpit\)/
  );
  assert.equal(
    logs.some((line) => line.includes('ready')),
    false
  );
});

test('containerMailpitUp waits for shared Mailpit over the backing network ports', async () => {
  const tcpChecks = [];
  const httpChecks = [];
  const logs = [];
  await containerMailpitUp({
    smtpHost: 'metaboost_e2e_mailpit',
    smtpPort: 1025,
    httpHost: 'metaboost_e2e_mailpit',
    httpPort: 8025,
    timeoutMs: 500,
    intervalMs: 25,
    waitTcp: async (options) => {
      tcpChecks.push(options);
    },
    waitHttp: async (options) => {
      httpChecks.push(options);
    },
    log: (line) => logs.push(line),
  });

  assert.deepEqual(
    tcpChecks.map(({ host, port }) => ({ host, port })),
    [
      { host: 'metaboost_e2e_mailpit', port: 1025 },
      { host: 'metaboost_e2e_mailpit', port: 8025 },
    ]
  );
  assert.deepEqual(httpChecks, [
    {
      url: 'http://metaboost_e2e_mailpit:8025/api/v1/info',
      timeoutMs: 500,
      intervalMs: 25,
    },
  ]);
  assert.ok(
    logs.includes(
      'E2E Mailpit ready at metaboost_e2e_mailpit:8025 (SMTP metaboost_e2e_mailpit:1025, shared host service).'
    )
  );
});

test('containerMailpitUp fails clearly and does not report ready when shared Mailpit is unreachable', async () => {
  const logs = [];
  await assert.rejects(
    containerMailpitUp({
      smtpHost: 'metaboost_e2e_mailpit',
      smtpPort: 1025,
      httpHost: 'metaboost_e2e_mailpit',
      httpPort: 8025,
      waitTcp: async ({ host, port }) => {
        if (port === 1025) {
          throw new Error(`${host}:${port} is not reachable within 10000ms`);
        }
      },
      waitHttp: async () => {},
      log: (line) => logs.push(line),
    }),
    /metaboost_e2e_mailpit:1025 is not reachable within 10000ms/
  );
  assert.equal(
    logs.some((line) => line.includes('ready')),
    false
  );
});

test('containerMailpitUp succeeds against listening SMTP and HTTP endpoints', async () => {
  const smtpServer = net.createServer();
  const httpServer = http.createServer((req, res) => {
    if (req.url === '/api/v1/info') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end('{}');
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve) => smtpServer.listen(0, '127.0.0.1', resolve));
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  try {
    await containerMailpitUp({
      smtpHost: '127.0.0.1',
      smtpPort: smtpServer.address().port,
      httpHost: '127.0.0.1',
      httpPort: httpServer.address().port,
      timeoutMs: 1000,
      intervalMs: 20,
      log: () => {},
    });
  } finally {
    await closeServer(smtpServer);
    await closeServer(httpServer);
  }
});
