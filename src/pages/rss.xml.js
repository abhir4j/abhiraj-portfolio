import rss from '@astrojs/rss';
import { getPosts } from '../lib/posts.js';

export const prerender = false;

export async function GET(context) {
  const { posts, profile, unavailable } = await getPosts();
  if (unavailable) return new Response('Please try again later', { status: 503 });
  return rss({
    title: profile.name,
    description: profile.tagline,
    site: context.site,
    items: posts.map(post => ({
      title: post.title,
      description: post.excerpt,
      pubDate: new Date(post.published),
      link: post.url,
    })),
  });
}
