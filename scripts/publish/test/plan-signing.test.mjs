import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bumpPatch, isPublishPath, planSigningRelease } from '../plan-signing.mjs';

test('a patch publishes one step above npm when the package changed and version is not above npm', () => {
  assert.equal(bumpPatch('0.2.1'), '0.2.2');

  const stale = planSigningRelease({
    packageVersion: '0.1.16',
    npmVersion: '0.2.1',
    baseVersion: '0.1.16',
    changed: true,
  });
  assert.equal(stale.ok, true);
  assert.equal(stale.publish, true);
  assert.equal(stale.version, '0.2.2');
  assert.equal(stale.tag, 'metaboost-signing-v0.2.2');
  assert.equal(stale.reason, 'patch');

  const aligned = planSigningRelease({
    packageVersion: '0.2.1',
    npmVersion: '0.2.1',
    baseVersion: '0.1.16',
    changed: true,
  });
  assert.equal(aligned.ok, true);
  assert.equal(aligned.version, '0.2.2');
  assert.equal(aligned.reason, 'patch');
});

test('an unchanged package does not publish', () => {
  const planned = planSigningRelease({
    packageVersion: '0.2.1',
    npmVersion: '0.2.1',
    baseVersion: '0.2.1',
    changed: false,
  });
  assert.equal(planned.ok, true);
  assert.equal(planned.publish, false);
});

test('a version above npm publishes as written, and a version below npm does not', () => {
  const explicit = planSigningRelease({
    packageVersion: '0.3.0',
    npmVersion: '0.2.1',
    baseVersion: '0.2.1',
    changed: true,
  });
  assert.equal(explicit.ok, true);
  assert.equal(explicit.version, '0.3.0');
  assert.equal(explicit.reason, 'explicit');

  const below = planSigningRelease({
    packageVersion: '0.2.0',
    npmVersion: '0.2.1',
    baseVersion: '0.2.1',
    changed: true,
  });
  assert.equal(below.ok, false);
  assert.equal(below.publish, false);
  assert.match(below.errors[0], /not above npm/);
});

test('the first publish uses the package version when npm has no release', () => {
  const initial = planSigningRelease({
    packageVersion: '0.2.1',
    npmVersion: null,
    baseVersion: null,
    changed: true,
  });
  assert.equal(initial.ok, true);
  assert.equal(initial.version, '0.2.1');
  assert.equal(initial.reason, 'initial');
});

test('a missing tag for a version already on npm pushes that tag and does not publish again', () => {
  const planned = planSigningRelease({
    packageVersion: '0.2.1',
    npmVersion: '0.2.2',
    baseVersion: '0.2.1',
    changed: true,
    hasReleaseTag: false,
  });
  assert.equal(planned.ok, true);
  assert.equal(planned.publish, false);
  assert.equal(planned.version, '0.2.2');
  assert.equal(planned.tag, 'metaboost-signing-v0.2.2');
  assert.equal(planned.reason, 'tag');
});

test('publish paths skip markdown, tests, and the vitest config', () => {
  assert.equal(isPublishPath('src/index.ts'), true);
  assert.equal(isPublishPath('package.json'), true);
  assert.equal(isPublishPath('PACKAGES-METABOOST-SIGNING.md'), false);
  assert.equal(isPublishPath('src/sign/signAppAssertion.test.ts'), false);
  assert.equal(isPublishPath('vitest.config.ts'), false);
});
