import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({ html: false });
export const renderBody = (body) => markdown.render(body);

export function readDraft(form) {
  const read = name => String(form.get(name) ?? '').trim();
  return {
    title: read('title'), category: read('category'), excerpt: read('excerpt'), body: read('body')
  };
}

export function validate(draft) {
  if (!draft.title || !draft.category || !draft.body) return 'Enter a title, category and post.';
  if (draft.title.length > 140 || draft.category.length > 60 ||
      draft.excerpt.length > 300 || draft.body.length > 60000) {
    return 'Shorten your title, category, summary or post to fit the limits.';
  }
}

export function makePost(draft, now = new Date()) {
  const slug = draft.title.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-|-$/g, '') || 'post-' + now.getTime();
  const plain = draft.body.replace(/[#*_~`>]/g, '').replace(/\s+/g, ' ').trim();
  const excerpt = draft.excerpt || (plain.length > 180 ? plain.slice(0, 177).trimEnd() + '…' : plain);
  return {
    ...draft, slug, excerpt, published: now.toISOString(),
    date: now.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'Asia/Kolkata' }),
    readTime: Math.max(1, Math.ceil(draft.body.split(/\s+/).length / 220)) + ' min read',
  };
}
