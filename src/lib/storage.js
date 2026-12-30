import { createHash } from 'node:crypto';
import { get, head, put, BlobAccessError, BlobNotFoundError, BlobPreconditionFailedError,
  BlobServiceRateLimited, BlobStoreSuspendedError } from '@vercel/blob';
import { initialSite } from './defaults.js';

const sitePath = 'portfolio/site-v1.json';
const options = { access: 'private', useCache: false };
export const hasStore = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

async function read(path) {
  const result = await get(path, options);
  if (!result) return null;
  return { value: await new Response(result.stream).json(), etag: result.blob.etag };
}

export async function loadSnapshot(originals) {
  const saved = hasStore() ? await read(sitePath) : null;
  if (saved) {
    const { value: site, etag } = saved;
    if (site?.version !== 1 || !Array.isArray(site.posts) || !Array.isArray(site.projects) || !site.profile)
      throw new Error('Unsupported site data');
    return { site, revision: revisionOf(site), etag };
  }

  // Leave the previous blob intact. Once saved, the new snapshot is authoritative,
  // including intentional removals of the two original Markdown posts.
  const legacy = hasStore() ? await read('journal/posts.json') : null;
  if (legacy && !Array.isArray(legacy.value)) throw new Error('Invalid legacy posts');
  return { site: initialSite(legacy?.value ?? [], originals), revision: 'seed-' + (legacy?.etag || 'empty') };
}

// The form identifies the content the author edited. An HTTP download validator
// can vary with transport encoding, so only head() supplies the write condition.
function revisionOf(site) {
  return createHash('sha256').update(JSON.stringify(site)).digest('hex');
}

export class SaveError extends Error {
  constructor(message, status = 503) {
    super(message);
    this.status = status;
  }
}

function conflict() {
  return new SaveError('This site changed in another tab. Keep your edits here and open the latest version in a new tab before saving.', 409);
}

async function writeCondition(snapshot) {
  if (snapshot.revision.startsWith('seed-')) return { allowOverwrite: false };
  const metadata = await head(sitePath);
  if (!metadata.etag) throw new SaveError('Could not check the current version. No changes were sent. Try saving again.');
  if (metadata.etag !== snapshot.etag) {
    // Verify the payload after reading metadata. If another save occurs after
    // this read, the conditional write still rejects our outdated version.
    const current = await read(sitePath);
    if (!current || revisionOf(current.value) !== snapshot.revision) throw conflict();
  }
  return { allowOverwrite: true, ifMatch: metadata.etag };
}

export async function saveSnapshot(snapshot, site, revision) {
  // Keep open forms from the previous deployment usable if still current.
  if (!revision || (snapshot.revision !== revision && snapshot.etag !== revision)) throw conflict();
  const body = JSON.stringify(site);
  if (snapshot.revision === revisionOf(site)) return;
  try {
    const condition = await writeCondition(snapshot);
    await put(sitePath, body, {
      access: 'private', addRandomSuffix: false, contentType: 'application/json', ...condition,
    });
  } catch (error) {
    if (error instanceof SaveError) throw error;
    // A failed response doesn't prove the write failed. Never resubmit an
    // uncertain write or silently replace a concurrent author's changes.
    let current;
    try {
      current = await read(sitePath);
    } catch {
      throw new SaveError('Storage is unreachable. Keep this tab open and check the saved version before retrying.');
    }
    if (current && JSON.stringify(current.value) === body) return;
    if (current ? revisionOf(current.value) !== snapshot.revision : !snapshot.revision.startsWith('seed-')) {
      throw conflict();
    }
    if (error instanceof BlobAccessError || error instanceof BlobStoreSuspendedError) {
      throw new SaveError('Storage denied write access. Your changes were not saved. Check the Vercel Blob connection.');
    }
    if (error instanceof BlobServiceRateLimited) {
      throw new SaveError('Storage is busy. Your changes were not saved. Wait a minute and try again.', 429);
    }
    if (error instanceof BlobPreconditionFailedError || error instanceof BlobNotFoundError) {
      throw new SaveError('Storage rejected the version check. Your changes were not saved. Reopen the editor in a new tab.', 409);
    }
    throw new SaveError('The saved version is unchanged. Keep your edits here and try saving again.');
  }
}
