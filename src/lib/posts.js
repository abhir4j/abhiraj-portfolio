import { readJournal } from './storage.js';

const sources = import.meta.glob('../pages/posts/*.md', { eager: true });
const originals = Object.values(sources).map(({ frontmatter, url }) => ({
  ...frontmatter,
  url: url.replace(/\/?$/, '/'),
  published: new Date(frontmatter.date).toISOString(),
}));

export async function getPosts() {
  let posts = [];
  let unavailable = false;
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) {
    try {
      posts = (await readJournal()).posts.map(post => ({ ...post, url: '/blog/' + post.slug + '/' }));
    } catch {
      // A temporary storage outage should never take the portfolio offline.
      console.error('Could not load journal posts');
      unavailable = true;
    }
  }
  return {
    posts: [...posts, ...originals].sort((a, b) => Date.parse(b.published) - Date.parse(a.published)),
    unavailable,
  };
}
