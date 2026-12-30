# Abhiraj Singh’s portfolio

The site runs on Astro and Vercel. The home page, [blog](https://abhiraj-singh.vercel.app/blog/) and RSS feed use the same list of published posts.

## Publishing

1. Open [the author page](https://abhiraj-singh.vercel.app/admin/) and enter the private author password.
2. Add a title, category and Markdown body. A summary is optional.
3. Choose **Preview** to check the article. Choose **Publish** to save it and open its public URL.

Preview does not save a draft. Keep a separate copy for longer writing sessions. Posts with the same generated URL are rejected to protect existing work. Sign out when finished.

The original posts are Markdown pages under `src/pages/posts/`. The editor adds new articles to `journal/posts.json` in a private Vercel Blob store. New posts appear without a rebuild. The editor does not modify the Git repository.

## Development

Use Node 22.12+ and run `npm ci`, `node --test` and `npm run build`. Start a local server with `npm run dev -- --background`. Stop it with `npm run dev -- stop`.

Without server credentials the original posts still work and the editor is disabled. For a local publishing test, use a separate private Blob store and set these server environment variables before starting Astro.

- `BLOB_READ_WRITE_TOKEN` for the private store
- `BLOG_ADMIN_PASSWORD` with a unique random value of at least 32 characters

Never commit credentials or expose them as client environment variables. Production credentials belong in the Vercel project's Production environment. Rotate the author password there and redeploy to invalidate existing sessions on that deployment. Sessions expire after eight hours.
