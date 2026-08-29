# Frique Fotography — Project Handoff & Durability Notes

Living state document for the Next.js rebuild of
[friquefotography.com](https://www.friquefotography.com/) (portfolio of NYC
photographer Eden Buenaventura). See `README.md` for setup and deploy steps;
this file records project state, decisions, and known issues.

Last updated: 2026-08-29 (GitHub preservation audit).

---

## GitHub durability rules

This project has previously lost work by keeping it outside Git — a full
source tree was shipped as `friquefotography_claude.zip` and the ZIP was
later deleted from the repo, and `.gitignore` was deleted and never
restored. To prevent recurrence:

1. **Git is the only source of truth.** Never treat a ZIP, a chat
   transcript, an artifact, or a temp directory as storage for project work.
2. **Never commit ZIP archives of the source tree.** Commit the files
   themselves. A ZIP hides its contents from diffs, review, and history.
3. **Checkpoint early.** Commit and push a WIP checkpoint before ending a
   working session, and whenever a substantive file is created or changed.
   An unpushed commit is not durable — the working container is ephemeral.
4. **Push to `Cinesra97/friquefotography_claude`** and verify the commit
   exists on the remote before considering work preserved.
5. **Never commit** secrets, `.env*` files, `node_modules`, `.next`, `out`,
   `.vercel`, or build output. `.gitignore` covers these — keep it in place.
6. **Record decisions here,** not only in conversation. Anything explaining
   *why* the code looks the way it does belongs in this file.

---

## Architecture

- **Next.js 15 App Router** + React 19, TypeScript, no CSS framework.
- Path alias `@/*` → repo root (`tsconfig.json`).
- Fonts: Cormorant Garamond loaded via Google Fonts `<link>` in
  `app/layout.tsx`.
- Styling: one hand-written stylesheet, `app/globals.css`, built on an
  "abyssal / ethereal" palette exposed as CSS custom properties on `:root`
  (`--abyss`, `--mist`, `--foam`, …). Component styles are plain classes;
  there is no CSS-in-JS and no Tailwind.

### Routes

| Route      | File                    | Contents                          |
|------------|-------------------------|-----------------------------------|
| `/`        | `app/page.tsx`          | Full-bleed hero + featured albums |
| `/about`   | `app/about/page.tsx`    | Bio, club affiliation, cameras    |
| `/gallery` | `app/gallery/page.tsx`  | Album grid                        |
| `/contact` | `app/contact/page.tsx`  | Email link                        |

Shared chrome: `components/Header.tsx` (sticky nav) and
`components/Footer.tsx` (newsletter form + social links), both mounted in
`app/layout.tsx`.

---

## Images — currently hotlinked, not self-hosted

Every image on the site is a **remote hotlink to the original Squarespace
CDN**, not a local asset:

- Host: `images.squarespace-cdn.com`, whitelisted via `images.remotePatterns`
  in `next.config.js`. Removing that entry breaks all imagery.
- All URLs share the Squarespace site ID `69e6bf7a46fc6c1a500b3016`.
- Referenced from `app/page.tsx`, `app/gallery/page.tsx`, and
  `app/about/page.tsx` as string constants passed to `next/image`.

**Risk:** these URLs are outside our control. If the Squarespace site is
cancelled or its assets are re-keyed, the site loses every image at once.

**To self-host:** drop the files into `public/` (the directory exists and is
tracked via `public/.gitkeep`, currently empty) and change the `src` values
to root-relative paths such as `/hero.jpg`. The `remotePatterns` entry can
then be dropped.

---

## Known issues / not yet done

- **`package-lock.json` is out of sync with `package.json`.** The lockfile
  pins `next@15.1.0` / `react@19.0.0` / `react-dom@19.0.0`, while
  `package.json` declares `next@15.5.7` / `react@19.2.3` / `react-dom@19.2.3`
  (the dependency versions were bumped without regenerating the lock).
  `npm ci` fails on a mismatched lockfile, and Vercel uses `npm ci` when a
  lockfile is present — **this will break a clean production build.** Fix by
  running `npm install` and committing the regenerated `package-lock.json`.
  Left unfixed deliberately during the preservation audit so the checkpoint
  captured existing state rather than introducing a dependency change.
- **Newsletter form is a placeholder.** `components/Footer.tsx` posts to
  `action="#"`; it stores nothing. Wire up a real provider (Mailchimp,
  Resend, …) before promoting it as functional.
- **Gallery albums are placeholders.** The grid renders album cards, but
  there are no per-album routes behind them.
- **Commerce not recreated.** The original Squarespace "Donate" and cart
  pages were intentionally left out of this rebuild.
- **`next-env.d.ts` is tracked** even though `.gitignore` lists it (it was
  committed before `.gitignore` was restored, and Git keeps tracking files it
  already tracks). Harmless — Next.js regenerates it. To stop tracking it:
  `git rm --cached next-env.d.ts`.
- **No CI, no tests, no lint config** beyond the stock `next lint` script.

---

## Contact points referenced in the site

- Email: `friquefotography@gmail.com` (`/contact` and footer)
- Instagram: `https://www.instagram.com/friquefotography/` (footer)
