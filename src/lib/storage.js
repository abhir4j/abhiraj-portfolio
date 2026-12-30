import { get, put } from '@vercel/blob';
import { initialSite } from './defaults.js';
import { InputError } from './editor.js';

const sitePath = 'portfolio/site-v1.json';
const options = { access: 'private', useCache: false };
export const hasStore = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

async function read(path) {
  const result = await get(path, options);
  if (!result) return null;
  if (!result.blob.etag) throw new Error('Missing storage revision');
  return { value: await new Response(result.stream).json(), etag: result.blob.etag };
}

export async function loadSnapshot(originals) {
  const saved = hasStore() ? await read(sitePath) : null;
  if (saved) {
    const { value: site, etag } = saved;
    if (site?.version !== 1 || !Array.isArray(site.posts) || !Array.isArray(site.projects) || !site.profile)
      throw new Error('Unsupported site data');
    return { site, revision: etag, etag };
  }

  // Leave the previous blob intact. Once saved, the new snapshot is authoritative,
  // including intentional removals of the two original Markdown posts.
  const legacy = hasStore() ? await read('journal/posts.json') : null;
  if (legacy && !Array.isArray(legacy.value)) throw new Error('Invalid legacy posts');
  return { site: initialSite(legacy?.value ?? [], originals), revision: 'seed-' + (legacy?.etag || 'empty') };
}

export async function saveSnapshot(snapshot, site, revision) {
  if (snapshot.revision !== revision) throw new InputError('This site changed in another tab. Copy any changes, then reopen the editor.');
  await put(sitePath, JSON.stringify(site), {
    access: 'private', addRandomSuffix: false, contentType: 'application/json',
    ...(snapshot.etag ? { ifMatch: snapshot.etag } : { allowOverwrite: false }),
  });
}
