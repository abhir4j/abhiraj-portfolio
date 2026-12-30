import { get, put } from '@vercel/blob';

const path = 'journal/posts.json';

// Only published articles live in this file. Use the ETag to prevent two tabs
// from overwriting each other's posts. The first write must create a new blob.
export async function readJournal() {
  const result = await get(path, { access: 'private', useCache: false });
  if (!result) return { posts: [] };
  const posts = await new Response(result.stream).json();
  if (!Array.isArray(posts) || !result.blob.etag) throw new Error('Invalid journal');
  return { posts, etag: result.blob.etag };
}

export async function publish(post) {
  const { posts, etag } = await readJournal();
  if (posts.some(item => item.slug === post.slug)) return false;
  await put(path, JSON.stringify([post, ...posts]), {
    access: 'private', addRandomSuffix: false, contentType: 'application/json',
    ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
  });
  return true;
}
