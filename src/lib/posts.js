import { loadSnapshot } from './storage.js';
import { visibleSite } from './editor.js';
import { initialSite } from './defaults.js';

const sources = import.meta.glob('../data/posts/*.md', { eager: true });
const originals = Object.entries(sources).map(([path, entry]) => {
  const slug = path.split('/').pop().slice(0, -3);
  const { date, title, category, excerpt } = entry.frontmatter;
  return { id: 'posts/' + slug, slug, title, category, excerpt, date,
    body: entry.rawContent().trim(), published: new Date(date + ' 00:00:00 GMT+0530').toISOString() };
});

export const loadEditor = () => loadSnapshot(originals);

export async function getPosts(response) {
  response?.headers.set('Cache-Control', 'no-store');
  try {
    const { site } = await loadEditor();
    return { ...visibleSite(site), unavailable: false };
  } catch {
    if (response) response.status = 503;
    // Never fall back to deleted, unpublished or rescheduled content on errors.
    console.error('Could not read the portfolio snapshot');
    return { ...visibleSite(initialSite([], [])), projects: [], unavailable: true };
  }
}
