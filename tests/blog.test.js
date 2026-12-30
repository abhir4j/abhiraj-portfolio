import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { login, lifetime, sameOrigin, signedIn } from '../src/lib/auth.js';
import { makePost, readDraft, renderBody, validate } from '../src/lib/article.js';

const key = randomBytes(32).toString('base64url');

test('anonymous and misconfigured requests cannot sign in', () => {
  assert.equal(login('', undefined), null);
  assert.equal(login('short', 'short'), null);
  assert.equal(login('wrong', key), null);
  assert.equal(signedIn(undefined, key), false);
  assert.equal(signedIn('not.a.cookie', key), false);
});

test('a session expires and cannot be extended or reused after password rotation', () => {
  const session = login(key, key, 1000);
  assert.ok(signedIn(session, key, 1001));
  assert.equal(signedIn('9' + session, key, 1001), false);
  assert.equal(signedIn(session, key + 'changed', 1001), false);
  assert.equal(signedIn(session, key, 1000 + lifetime * 1000), false);
});

test('form submissions require the site origin', () => {
  const origin = 'https://portfolio.example';
  const accepts = headers => sameOrigin(new Request(origin, { headers }), origin);
  assert.ok(accepts({ origin }));
  assert.equal(accepts({}), false);
  assert.equal(accepts({ origin: origin + '.example' }), false);
  assert.equal(accepts({ origin, 'sec-fetch-site': 'cross-site' }), false);
});

test('only editor fields are accepted and the server generates post metadata', () => {
  const draft = readDraft(new URLSearchParams({
    title: ' Hello, World! ', category: 'Code', body: 'A short post', slug: '../', published: '1999'
  }));
  assert.equal(validate(draft), undefined);
  assert.ok(validate({ ...draft, title: '' }));
  assert.ok(validate({ ...draft, body: 'x'.repeat(60001) }));
  const post = makePost(draft, new Date('2026-07-15T20:00:00Z'));
  assert.equal(post.slug, 'hello-world');
  assert.equal(post.date, 'July 16, 2026');
  assert.equal(post.excerpt, 'A short post');
  assert.equal(post.readTime, '1 min read');
});

test('Markdown supports formatting without executing embedded HTML or scripts', () => {
  const html = renderBody('**Hello**\n\n<script>alert(1)</script>\n\n[x](javascript:alert(1))');
  assert.match(html, /<strong>Hello<\/strong>/);
  assert.doesNotMatch(html, /<script|href="javascript:/i);
});
