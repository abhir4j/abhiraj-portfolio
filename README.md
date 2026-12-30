# Abhiraj Singh’s portfolio

The [portfolio](https://abhiraj-singh.vercel.app/) runs on Astro and Vercel. Sign in to the [site editor](https://abhiraj-singh.vercel.app/admin/) with the private author password.

## Editing the site

- **Posts** lists published posts, scheduled posts and private drafts. The path under each title distinguishes posts that have the same title. Editing the title keeps that path.
- **New post** accepts Markdown. Preview shows unsaved changes. Save draft keeps the post private. Publish with a blank time to use the current time, choose an earlier time to backdate, or set a future time to schedule. The editor uses India Standard Time (UTC+05:30) on every device. Scheduled posts become visible on the first page request at or after that time.
- **Projects** manages the project name, description, tags, demo and source links. The first two public projects appear on the homepage. Use the arrows to reorder them.
- **Homepage** controls the name, tagline and social links. **About me** controls both the short homepage introduction and the full biography.
- **Appearance** controls the section order, visible homepage sections, headings, button labels, number of recent posts and accent color. Hiding a section on the homepage leaves its dedicated page available.
- **Trash** restores an item to its previous state or removes it permanently from the active site. Removal does not erase source files from Git history or backups.

## Storage and deployment

All content changes use server-rendered forms with same-origin validation and a signed author session. Keep the password private. Sessions expire after eight hours. Rotate the password in the Production environment and redeploy to invalidate sessions on the new deployment.

The first save seeds a private Vercel Blob snapshot at `portfolio/site-v1.json` from the existing `journal/posts.json` (if present), the original Markdown files in `src/data/posts/` and the portfolio defaults. Subsequent requests use the saved snapshot. The original blob remains as a backup. Writes check the revision shown by the form and the store's ETag to prevent stale edits. Reopen an old tab before editing if another tab has saved changes.

## Development

Use Node 22.12+ and run `npm ci`, `node --test` and `npm run build`. Run `npx astro dev --background` and stop with `npx astro dev stop`.

The editor is disabled without server credentials. Use a separate private development store and set `BLOB_READ_WRITE_TOKEN` and a unique random `BLOG_ADMIN_PASSWORD` of at least 32 characters in the server environment. Never commit credentials or expose them as client variables.
