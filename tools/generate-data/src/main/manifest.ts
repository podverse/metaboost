/**
 * Reads the shared corpus manifest that org-shared/dev-env writes
 * (`.data/corpus/manifest.json`). Podverse parses the same feeds, so MetaBoost buckets seeded
 * from it use the feed's podcast GUID, item GUIDs, and the bucket id the feed's
 * `podcast:metaBoost` tag names.
 */
import fs from 'fs';

export type CorpusManifestItem = {
  guid: string;
  title: string;
  pubDate: string;
};

export type CorpusManifestFeed = {
  directoryId: number;
  podcastGuid: string;
  feedUrl: string;
  title: string;
  bucketIdText: string;
  items: CorpusManifestItem[];
};

export type CorpusManifest = {
  seed: number;
  size: string;
  /** Feeds with a MetaBoost bucket; feeds without one are left out. */
  feeds: CorpusManifestFeed[];
};

type JsonObject = { [key: string]: unknown };

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringField(source: JsonObject, key: string, where: string): string {
  const value = source[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Corpus manifest: ${where}.${key} must be a non-empty string.`);
  }
  return value;
}

function integerField(source: JsonObject, key: string, where: string): number {
  const value = source[key];
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new Error(`Corpus manifest: ${where}.${key} must be an integer.`);
  }
  return value;
}

function readItems(feed: JsonObject, where: string): CorpusManifestItem[] {
  const items = feed.items;
  if (!Array.isArray(items)) {
    throw new Error(`Corpus manifest: ${where}.items must be an array.`);
  }
  return items.map((item, index) => {
    const itemWhere = `${where}.items[${index}]`;
    if (!isObject(item)) {
      throw new Error(`Corpus manifest: ${itemWhere} must be an object.`);
    }
    return {
      guid: stringField(item, 'guid', itemWhere),
      title: stringField(item, 'title', itemWhere),
      pubDate: stringField(item, 'pubDate', itemWhere),
    };
  });
}

function readFeed(feed: unknown, index: number): CorpusManifestFeed | null {
  const where = `feeds[${index}]`;
  if (!isObject(feed)) {
    throw new Error(`Corpus manifest: ${where} must be an object.`);
  }
  const metaboost = feed.metaboost;
  if (metaboost === null || metaboost === undefined) {
    return null;
  }
  if (!isObject(metaboost)) {
    throw new Error(`Corpus manifest: ${where}.metaboost must be an object or null.`);
  }
  return {
    directoryId: integerField(feed, 'directoryId', where),
    podcastGuid: stringField(feed, 'podcastGuid', where),
    feedUrl: stringField(feed, 'feedUrl', where),
    title: stringField(feed, 'title', where),
    bucketIdText: stringField(metaboost, 'bucketIdText', `${where}.metaboost`),
    items: readItems(feed, where),
  };
}

export function readCorpusManifest(manifestPath: string): CorpusManifest {
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `Corpus manifest not found at ${manifestPath}. Run \`make corpus\` in ../org-shared/dev-env first.`
    );
  }
  const parsed: unknown = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (!isObject(parsed) || !Array.isArray(parsed.feeds)) {
    throw new Error(`Corpus manifest at ${manifestPath} has no feeds array.`);
  }
  const feeds: CorpusManifestFeed[] = [];
  parsed.feeds.forEach((feed, index) => {
    const withBucket = readFeed(feed, index);
    if (withBucket !== null) {
      feeds.push(withBucket);
    }
  });
  return {
    seed: integerField(parsed, 'seed', 'manifest'),
    size: stringField(parsed, 'size', 'manifest'),
    feeds,
  };
}
