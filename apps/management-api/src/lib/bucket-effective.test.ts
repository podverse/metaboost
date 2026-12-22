import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Bucket } from '@metaboost/orm';
import { Bucket as BucketEntity, BucketService, BucketSettings } from '@metaboost/orm';

import { getBucketAndEffective } from './bucket-effective.js';

vi.mock('@metaboost/orm', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@metaboost/orm')>();
  return {
    ...actual,
    BucketService: {
      findByIdText: vi.fn(),
      findById: vi.fn(),
    },
  };
});

function makeBucket(input: {
  id: string;
  idText: string;
  ownerId: string;
  parentBucketId: string | null;
  settings?: Bucket['settings'];
}): Bucket {
  const bucket = new BucketEntity();
  bucket.id = input.id;
  bucket.idText = input.idText;
  bucket.ownerId = input.ownerId;
  bucket.parentBucketId = input.parentBucketId;
  bucket.settings = input.settings ?? null;
  bucket.name = 'Bucket';
  bucket.type = 'mb-root';
  bucket.isPublic = false;
  bucket.createdAt = new Date(0);
  bucket.updatedAt = new Date(0);
  bucket.parentBucket = null;
  bucket.topics = [];
  return bucket;
}

function makeBucketSettings(bucketId: string): BucketSettings {
  const settings = new BucketSettings();
  settings.bucketId = bucketId;
  settings.messageBodyMaxLength = 500;
  settings.preferredCurrency = 'USD';
  settings.publicBoostDisplayMinimumMinor = 0;
  return settings;
}

describe('management getBucketAndEffective', () => {
  const findByIdText = vi.mocked(BucketService.findByIdText);
  const findById = vi.mocked(BucketService.findById);

  beforeEach(() => {
    findByIdText.mockReset();
    findById.mockReset();
  });

  it('falls back to id lookup when idText is not found', async () => {
    const root = makeBucket({
      id: '66666666-6666-4666-8666-666666666666',
      idText: 'root03',
      ownerId: 'owner-user',
      parentBucketId: null,
      settings: makeBucketSettings('66666666-6666-4666-8666-666666666666'),
    });
    findByIdText.mockResolvedValue(null);
    findById.mockResolvedValue(root);

    const result = await getBucketAndEffective('66666666-6666-4666-8666-666666666666');
    expect(result).not.toBeNull();
    expect(result?.effectiveBucket.id).toBe(root.id);
    expect(result?.isDescendant).toBe(false);
  });

  it('resolves descendant effective root from parent chain', async () => {
    const child = makeBucket({
      id: '77777777-7777-4777-8777-777777777777',
      idText: 'child03',
      ownerId: 'owner-user',
      parentBucketId: '88888888-8888-4888-8888-888888888888',
    });
    const root = makeBucket({
      id: '88888888-8888-4888-8888-888888888888',
      idText: 'root04',
      ownerId: 'owner-user',
      parentBucketId: null,
    });
    findByIdText.mockResolvedValue(child);
    findById.mockResolvedValue(root);

    const result = await getBucketAndEffective('child03');
    expect(result).not.toBeNull();
    expect(result?.bucket.id).toBe(child.id);
    expect(result?.effectiveBucket.id).toBe(root.id);
    expect(result?.isDescendant).toBe(true);
  });

  it('returns null when bucket cannot be found by idText or id', async () => {
    findByIdText.mockResolvedValue(null);
    findById.mockResolvedValue(null);

    const result = await getBucketAndEffective('missing-bucket');
    expect(result).toBeNull();
  });

  it('returns null when UUID-shaped id resolves via neither idText nor id lookup', async () => {
    const uuid = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    findByIdText.mockResolvedValue(null);
    findById.mockResolvedValue(null);

    const result = await getBucketAndEffective(uuid);
    expect(result).toBeNull();
  });
});
