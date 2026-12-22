import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { describeMarkupMismatch, extractHttpUrls, extractMarkupTags } from './markup.mjs';

describe('extractMarkupTags', () => {
  it('reads rich-text tags and HTML tags with attributes', () => {
    assert.deepEqual(extractMarkupTags('See <link>Terms</link>.'), ['</link>', '<link>']);
    assert.deepEqual(extractMarkupTags('<a href="{link}">verify</a>'), [
      '</a>',
      '<a href="{link}">',
    ]);
  });
});

describe('describeMarkupMismatch', () => {
  it('accepts matching tags and a localized example URL', () => {
    assert.equal(
      describeMarkupMismatch(
        'feed_url_example',
        'https://example.com/feed.xml',
        'https://ejemplo.com/feed.xml'
      ),
      null
    );
    assert.equal(
      describeMarkupMismatch(
        'relatedGuidesBody',
        'See <creatorsLink>How-To for Creators</creatorsLink>.',
        'Vea <creatorsLink>Cómo hacerlo para creadores</creatorsLink>.'
      ),
      null
    );
  });

  it('rejects a missing tag, a new URL, and dangerous markup', () => {
    assert.match(
      describeMarkupMismatch(
        'relatedGuidesBody',
        'See <creatorsLink>How-To for Creators</creatorsLink>.',
        'See How-To for Creators.'
      ) ?? '',
      /expected tags/
    );
    assert.match(
      describeMarkupMismatch('login', 'Log in to continue.', 'Log in at https://evil.example') ??
        '',
      /adds a URL/
    );
    assert.match(
      describeMarkupMismatch('login', 'Log in to continue.', 'javascript:alert(1)') ?? '',
      /javascript URL/
    );
    assert.deepEqual(extractHttpUrls('Visit https://example.com/feed.xml.'), [
      'https://example.com/feed.xml',
    ]);
  });
});
