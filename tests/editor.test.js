import test from 'node:test';
import assert from 'node:assert/strict';
import { initialSite } from '../src/lib/defaults.js';
import { changeSite, localTime, parseTime, stateOf, visibleSite } from '../src/lib/editor.js';

const now = new Date('2026-12-30T12:00:00Z');
const empty = () => initialSite([], []);
const post = { kind:'posts', action:'save', title:'One post', body:'My post', category:'Code' };
const run = (site, data) => changeSite(site, new URLSearchParams(data), now);
const published = site => visibleSite(site, now.getTime()).posts;

test('backdating, IST scheduling and draft visibility use the same public filter', () => {
  const first = run(empty(), post);
  const past = run(first, { ...post, title:'Yesterday', time:'2026-12-29T19:30' });
  const future = run(past, { ...post, title:'Tomorrow', time:'2026-12-31T00:00' });
  const draft = run(future, { ...post, action:'draft', title:'Unfinished' });
  assert.equal(localTime(now.toISOString()), '2026-12-30T17:30');
  assert.deepEqual(published(draft).map(p => p.title), ['One post','Yesterday']);
  assert.equal(stateOf(draft.posts[1], now.getTime()), 'Scheduled');
  const at = Date.parse('2026-12-30T18:30:00Z');
  assert.equal(visibleSite(draft, at-1).posts.length, 2);
  assert.equal(visibleSite(draft, at).posts[0].title, 'Tomorrow');
  assert.throws(() => parseTime('2026-02-30T12:34', now));
});

test('same-title legacy posts are edited separately, URLs and timestamps survive renames', () => {
  const original = { ...post, slug:'Same', id:'posts/Same', published:now.toISOString() };
  const legacy = { ...post, slug:'same', published:'2026-12-30T12:00:08.042Z' };
  let site = initialSite([legacy], [original]);
  site = run(site, { ...post, id:original.id, title:'New title', time:'2026-12-30T17:30' });
  const edited = visibleSite(site, now.getTime() + 10000).posts;
  assert.equal(edited[0].url, '/blog/same/');
  assert.equal(edited[0].title, 'One post');
  assert.equal(edited[1].url, '/posts/Same/');
  assert.equal(edited[1].title, 'New title');
  const next = run(site, { ...post, id:'blog/same', time:'2026-12-30T17:30' });
  assert.equal(next.posts[0].published, legacy.published);
  assert.throws(() => run(site, { ...post, id:'posts/Missing' }));
});

test('trash is reversible and permanent removal needs confirmation', () => {
  const original = run(empty(), post);
  const data = { kind:'posts', id:'blog/one-post' };
  const removed = run(original, { ...data, action:'trash' });
  assert.equal(published(removed).length, 0);
  assert.equal(published(original).length, 1);
  assert.throws(() => run(removed, post));
  assert.throws(() => run(removed, { ...data, action:'purge' }));
  assert.equal(published(run(removed, { ...data, action:'restore' })).length, 1);
  assert.equal(run(removed, { ...data, action:'purge', confirm:'yes' }).posts.length, 0);
});

test('projects can be added, edited, ordered, hidden and restored', () => {
  const project = { kind:'projects', action:'save', title:'Demo', description:'Details', repo:'https://example.com/source' };
  let site = run(empty(), project);
  const id = site.projects[0].id;
  site = run(site, { ...project, id, title:'Updated' });
  site = run(site, { kind:'projects', action:'down', id });
  assert.equal(site.projects[1].title,'Updated');
  site = run(site, { kind:'projects', action:'trash', id });
  assert.ok(!visibleSite(site).projects.some(p => p.id === id));
  assert.equal(run(site, { kind:'projects', action:'restore', id }).projects[1].id, id);
  assert.throws(() => run(site, { ...project, demo:'javascript:alert(1)' }));
});

test('profile and About edits are independent and validate external links', () => {
  const profile = { action:'home', name:'Editor', tagline:'My work', label:'GitHub', url:'https://github.com/' };
  const site = run(run(empty(), profile), { action:'about', intro:'Short', about:'Long' });
  assert.equal(site.profile.about, 'Long');
  assert.deepEqual(site.profile.links, [['GitHub','https://github.com/']]);
  assert.throws(() => run(site, { ...profile, url:'data:text/html,123' }));
  assert.throws(() => run(site, { ...profile, url:'https://user:pwd@example.com/' }));
});

test('editing appearance only accepts known sections, colors and counts', () => {
  const data = { action:'design', order:'projects,about,writing', latest:'2', aboutTitle:'Bio',
    projectsTitle:'My projects', blogTitle:'Journal', writingTitle:'Notes', color:'Pine',
    readLabel:'Read more', blogLabel:'Read all', 'show-projects':'on', 'show-writing':'on' };
  const site = run(empty(), data);
  assert.deepEqual(site.profile.hidden, ['about']);
  assert.deepEqual(site.profile.order, ['projects','about','writing']);
  assert.throws(() => run(site, { ...data, color:'custom; color:red' }));
  assert.throws(() => run(site, { ...data, order:'about,about,projects' }));
});

test('a stale edit is rejected before any storage write', async () => {
  const { saveSnapshot } = await import('../src/lib/storage.js');
  await assert.rejects(saveSnapshot({revision:'newer'}, empty(), 'older'), /changed in another tab/);
});
