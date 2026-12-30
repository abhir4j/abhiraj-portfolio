import { randomUUID } from 'node:crypto';
import { readDraft, validate, makePost } from './article.js';
import { colors, sections } from './defaults.js';

export class InputError extends Error {}
function requireInput(test, message) {
  if (!test) throw new InputError(message);
}

export function localTime(iso) {
  return new Date(Date.parse(iso) + 330 * 60000).toISOString().slice(0, 16);
}

export function parseTime(value, fallback) {
  if (!value) return fallback;
  const date = new Date(value + ':00+05:30');
  requireInput(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) && Number.isFinite(date.getTime()) &&
    localTime(date.toISOString()) === value, 'Enter a valid date and time in IST.');
  return date;
}

export function stateOf(item, now = Date.now()) {
  if (item.deleted) return 'Trash';
  if (item.draft) return 'Draft';
  if (Date.parse(item.published) > now) return 'Scheduled';
  return 'Published';
}

export function visibleSite(site, now = Date.now()) {
  const visible = item => stateOf(item, now) === 'Published';
  return {
    profile: site.profile,
    projects: site.projects.filter(visible),
    posts: site.posts.filter(visible).sort(newest).map(post => ({ ...post, url: '/' + post.id + '/' })),
  };
}

export const newest = (a, b) => Date.parse(b.published) - Date.parse(a.published);

export function safeLink(value) {
  if (!value) return '';
  let url;
  try { url = new URL(value); } catch {}
  requireInput(url && ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password &&
    value.length <= 2000, 'Use a complete http or https link without embedded credentials.');
  return url.href;
}

function fields(form, limits) {
  return Object.fromEntries(Object.entries(limits).map(([key, max]) => {
    const value = String(form.get(key) ?? '').trim();
    requireInput(value && value.length <= max, 'Complete every required field within the length limits.');
    return [key, value];
  }));
}

export function changeSite(current, form, now = new Date()) {
  const site = structuredClone(current);
  const read = key => String(form.get(key) ?? '').trim();
  const action = read('action');
  const id = read('id');
  const profile = site.profile;
  if (action === 'home') {
    Object.assign(profile, fields(form, { name: 80, tagline: 320 }));
    const urls = form.getAll('url');
    profile.links = form.getAll('label').map((label, index) =>
      [String(label).trim(), safeLink(String(urls[index] || '').trim())]).filter(([name, url]) => name || url);
    requireInput(profile.links.length <= 20 && profile.links.every(([name, url]) => name && name.length <= 40 && url),
      'Each social link needs a label and URL. You can add up to 20.');
  } else if (action === 'about') {
    Object.assign(profile, fields(form, { intro: 4000, about: 30000 }));
  } else if (action === 'design') {
    Object.assign(profile, fields(form, { aboutTitle: 60, projectsTitle: 60, writingTitle: 60,
      blogTitle: 60, readLabel: 40, blogLabel: 40, color: 15 }));
    profile.order = read('order').split(',');
    profile.latest = Number(read('latest'));
    requireInput(Object.hasOwn(colors, profile.color) && profile.order.length === sections.length &&
      sections.every(s => profile.order.includes(s)) && [1, 2, 3, 5].includes(profile.latest), 'Invalid layout.');
    profile.hidden = sections.filter(s => !form.has('show-' + s));
  } else {
    const kind = read('kind');
    requireInput(kind === 'posts' || kind === 'projects', 'Unknown content type.');
    const items = site[kind];
    const i = items.findIndex(x => x.id === id);
    const old = items[i];
    requireInput(!id || old, 'This item no longer exists. Refresh the editor.');
    if (['trash', 'restore', 'purge'].includes(action)) {
      requireInput(old && !!old.deleted === (action !== 'trash'), 'Refresh the editor and try again.');
      if (action === 'trash') old.deleted = now.toISOString();
      if (action === 'restore') delete old.deleted;
      if (action === 'purge') {
        requireInput(form.get('confirm') === 'yes', 'Confirm permanent deletion.');
        items.splice(i, 1);
      }
    } else if (kind === 'projects' && ['up', 'down'].includes(action)) {
      requireInput(old && !old.deleted, 'Select an active project.');
      const step = action === 'up' ? -1 : 1;
      let j = i + step;
      while (items[j]?.deleted) j += step;
      if (items[j]) [items[i], items[j]] = [items[j], items[i]];
    } else {
      requireInput(['save', 'draft', 'preview'].includes(action) && !old?.deleted, 'Invalid action.');
      let item;
      if (kind === 'posts') {
        const draft = readDraft(form);
        const error = validate(draft);
        requireInput(!error, error);
        const time = read('time');
        const when = old && time === localTime(old.published) ? new Date(old.published) : parseTime(time, now);
        item = makePost(draft, when);
        if (old) item.slug = old.slug;
        item.id = old?.id ?? 'blog/' + item.slug;
        requireInput(old || !items.some(x => x.id === item.id), 'That post address is already in use. Check Trash or choose another title.');
      } else {
        item = { ...fields(form, { title: 100, description: 900 }), tags: read('tags'),
          demo: safeLink(read('demo')), repo: safeLink(read('repo')), id: old?.id ?? randomUUID() };
        requireInput(item.tags.length <= 180, 'Keep project tags within 180 characters.');
      }
      item.draft = action === 'draft';
      if (old) items[i] = item;
      else items.unshift(item);
    }
  }
  return site;
}
