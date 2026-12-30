import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';

// Exercise the installed Blob SDK against an isolated loopback HTTP service.
// The download response can carry a different validator than the storage API.
test('site storage handles real SDK requests for initial and subsequent saves', async t => {
  let stored = null;
  let tag = 0;
  let mode = 'normal';
  const etag = () => '"' + tag + '"';
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const metadata = () => ({ etag: etag(), pathname: 'portfolio/site-v1.json',
      uploadedAt: new Date().toISOString(), size: stored?.length ?? 0 });
    function json(status, value) {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(value));
    }
    if (url.pathname === '/portfolio/site-v1.json' && stored) {
      res.writeHead(200, { 'Content-Type': 'application/json', ETag: 'W/' + etag() });
      return res.end(stored);
    }
    if (req.method === 'GET' && url.searchParams.get('url') === 'portfolio/site-v1.json') {
      return json(200, metadata());
    }
    if (req.method === 'PUT' && url.searchParams.get('pathname') === 'portfolio/site-v1.json') {
      let value = '';
      for await (const chunk of req) value += chunk;
      if (mode === 'race') {
        stored = JSON.stringify({ ...JSON.parse(stored), concurrent: true });
        tag++;
      }
      if (stored && (req.headers['x-if-match'] !== etag() || req.headers['x-allow-overwrite'] !== '1')) {
        return json(412, { error: { code: 'precondition_failed' } });
      }
      if (mode === 'denied') return json(403, {error: { code: 'forbidden' }});
      stored = value;
      tag++;
      if (mode === 'lostReply') return json(400, { error: { code: 'unknown_error' } });
      return json(200, metadata());
    }
    json(404, { error: { code: 'not_found' } });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const root = 'http://127.0.0.1:' + server.address().port;
  const fetch = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', (input, init) => {
    const url = new URL(input);
    if (url.hostname === 'local.private.blob.vercel-storage.com') return fetch(root + url.pathname + url.search, init);
    assert.equal(url.origin, root);
    return fetch(input, init);
  });
  const original = process.env;
  process.env = { ...original, VERCEL_BLOB_API_URL: root, VERCEL_BLOB_RETRIES: '0',
    BLOB_READ_WRITE_TOKEN:'vercel_blob_rw_local_fake', BLOB_STORE_ID:'', VERCEL_OIDC_TOKEN:'' };
  t.after(() => { process.env = original; });
  const { loadSnapshot, saveSnapshot } = await import('../src/lib/storage.js');
  async function save(title) {
    const snapshot = await loadSnapshot([]);
    const site = structuredClone(snapshot.site);
    site.profile.name = title;
    await saveSnapshot(snapshot, site, snapshot.revision);
    assert.equal((await loadSnapshot([])).site.profile.name, title);
  }
  await save('First version');
  await save('Second version');
  await save('Third version');
  mode = 'lostReply';
  await save('Saved despite lost response');
  mode = 'race';
  await assert.rejects(save('Stale change'), /changed|another tab/i);
  assert.equal(JSON.parse(stored).concurrent, true);
  mode = 'denied';
  await assert.rejects(save('Denied change'), /access|denied|permission/i);
  assert.equal(JSON.parse(stored).profile.name, 'Saved despite lost response');
});
