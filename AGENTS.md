<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

- Admin record tables use the `admin-data-table` class with labeled cell wrappers so the same data and actions render as stacked records on phones and tables on larger screens.
- Shared dialogs constrain their size to the dynamic viewport and scroll internally so admin forms remain reachable on phones.
- Keep app images as regular files in src/assets imported directly (not Lovable CDN pointers), because the site is also hosted on Vercel where /__l5e URLs don't resolve.
- The backend is Neon Postgres, not Supabase. Browser code never queries the database: it calls the server functions in `src/lib/api/*.functions.ts`, which use `src/server/db.server.ts` and check the session in `src/server/auth.server.ts`. There is no row-level security, so every new server function must call `requireUser()` / `requireAdmin()` itself when it is not public, and public ones that write must call `rateLimit()`.
- Throw `PublicError` (from `src/lib/errors.ts`) for problems the visitor should read. Any other error is logged and replaced with a generic message before it reaches the browser.
- Public pages fetch in a route `loader` through `loadPublic()` and pass the result to their hook as initial data, so content is in the server-rendered HTML.
- The first admin is created with `npm run admin:grant -- email`; there is no way to become admin from the site without an existing admin.
- Schema changes go in a new numbered file in `db/migrations/` and are applied with `npm run db:migrate`. `DATABASE_URL` lives in `.env.local` (git-ignored) locally and in the host's secrets in production; never put it in the committed `.env`.
