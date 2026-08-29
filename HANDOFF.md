# Frique Fotography — Project Handoff & Durability Notes

Living state document for the Next.js rebuild of
[friquefotography.com](https://www.friquefotography.com/) (portfolio of NYC
photographer Eden Buenaventura).

Last updated: 2026-08-29 (GitHub preservation audit).

---

## ⚠️ Read this first: two divergent site versions exist

The repository contains **two different, unmerged versions of the website**.
Confirm which one you are meant to work on before changing anything.

| Branch | Files | What it is |
|---|---|---|
| `main` | 17 | Early skeleton. 4 pages, one global stylesheet, all images hotlinked from the Squarespace CDN. |
| `faithful-site-rebuild` | 532 | The real, far more complete site: **443 self-hosted photos**, CSS modules, API routes, per-album pages, ESLint, plus a photo-duplicate audit toolchain. |

`faithful-site-rebuild` is **5 commits ahead of `main` and not merged into
it**. `main` is *not* the current state of the work — it is the older,
simpler draft. Both are pushed to GitHub, so neither is at risk of loss, but
anyone branching from `main` (as this audit branch did) starts from the
skeleton, not the finished site.

**Open decision for the maintainer:** whether `faithful-site-rebuild` should
be merged into `main` and become canonical. Until that happens, `main` and
any Vercel deployment tracking `main` serve the skeleton.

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
5. **Check every branch, not just the one you are on.** The most developed
   work in this repo lives on a branch that `git branch` does not show until
   you fetch it. Run `git fetch --all && git branch -a` before concluding
   that anything is missing.
6. **Never commit** secrets, `.env*` files, `node_modules`, `.next`, `out`,
   `.vercel`, or build output. `.gitignore` covers these — keep it in place.
7. **Record decisions here,** not only in conversation.

---

## Branch: `main` (17 files) — early skeleton

- Next.js 15 App Router + React 19, TypeScript, no CSS framework.
- Path alias `@/*` → repo root. Cormorant Garamond via a Google Fonts
  `<link>` in `app/layout.tsx`.
- One hand-written stylesheet, `app/globals.css`, on an "abyssal / ethereal"
  palette of CSS custom properties (`--abyss`, `--mist`, `--foam`, …).
- Routes: `/` (hero + featured albums), `/about`, `/gallery` (grid),
  `/contact`. Shared `components/Header.tsx` and `components/Footer.tsx`.

### Images are hotlinked here, not self-hosted

Every image is a remote hotlink to `images.squarespace-cdn.com`, whitelisted
via `images.remotePatterns` in `next.config.js`; all URLs share the
Squarespace site ID `69e6bf7a46fc6c1a500b3016`. **Risk:** these URLs are
outside our control — if the Squarespace site is cancelled or its assets are
re-keyed, the site loses every image at once. `faithful-site-rebuild` has
already solved this by self-hosting; `public/` on `main` is an empty
placeholder kept via `.gitkeep`.

### Known issues on `main`

- **`package-lock.json` is out of sync with `package.json`.** The lock pins
  `next@15.1.0` / `react@19.0.0` / `react-dom@19.0.0`, while `package.json`
  declares `next@15.5.7` / `react@19.2.3` / `react-dom@19.2.3` (versions were
  bumped without regenerating the lock). `npm ci` fails on a mismatched
  lockfile, and Vercel uses `npm ci` when a lockfile is present — **this
  breaks a clean production build.** Fix with `npm install` and commit the
  regenerated lock. Left unfixed during the preservation audit so the
  checkpoint captured existing state rather than introducing a dependency
  change. (`faithful-site-rebuild` does **not** have this problem — its
  lock and manifest agree at `next@15.5.23`.)
- Newsletter form in `components/Footer.tsx` posts to `action="#"` and stores
  nothing. Gallery album cards have no routes behind them.
- Squarespace "Donate" and cart pages were not recreated.
- `next-env.d.ts` is tracked even though `.gitignore` lists it (it was
  committed before `.gitignore` was restored, and Git keeps tracking files it
  already tracks). Harmless — Next.js regenerates it. To untrack:
  `git rm --cached next-env.d.ts`.
- No CI, no tests, no lint config beyond the stock `next lint` script.

---

## Branch: `faithful-site-rebuild` (532 files) — the complete site

A faithful recreation of the live Squarespace site. Adds over `main`:

- **Self-hosted imagery — 443 files under `public/images/`**, replacing the
  CDN hotlinks. Organised as `public/images/galleries/<slug>/` with a
  `cover.jpg` per album, plus `about/`, `home/`, `donate/`, and `site/`.
- **12 albums** defined in `data/albums.ts` (with `getAlbum` and
  `albumNeighbours` helpers): Italy 2026 (107 images), Landscapes, Ambiance,
  Animals, Concerts, Cityscapes, People, Honolulu Scuba 2025, Catalina Island
  2025, Microscopy, Plants, Macrophotography. Site-wide copy in `data/site.ts`;
  gallery logic in `lib/gallery.ts`.
- **Per-album routes** at `app/gallery/[slug]/page.tsx`, plus `/donate`,
  `/privacy-policy`, a custom `not-found`, and generated `robots.ts` and
  `sitemap.ts`. App icons (`app/icon.png`, `app/apple-icon.png`).
- **CSS Modules per component** instead of one global stylesheet.
- **Richer components:** Lightbox, MasonryGallery, StripsGallery,
  AlbumGallery, AlbumPagination, AlbumCard, Marquee, FluidSection,
  MobileNavigation, Navigation, CartIndicator, ContactForm, DonationForm,
  NewsletterSignup.
- **API routes** `app/api/contact/route.ts` and `app/api/newsletter/route.ts`.
- **ESLint** via `eslint.config.mjs`, with `lint` and `typecheck` scripts.
- **Photo duplicate audit** — five Node scripts in `scripts/photo-audit/`
  (fingerprint → analyse → crops → contact sheets → report) producing
  `reports/photo-duplicate-audit.{md,csv}` and annotated review crops in
  `reports/duplicate-review/`. Analysis only; no photos were changed.

### Runtime configuration (no secrets in the repo)

The API routes read optional environment variables — only the *names* appear
in the code and README; **no credential values are committed** and no `.env`
file is tracked. Set these in Vercel's project settings if the forms are to
go live:

- `CONTACT_ENDPOINT`, `CONTACT_API_KEY` (optional, sent as a Bearer token)
- `NEWSLETTER_ENDPOINT`, `NEWSLETTER_API_KEY` (optional, sent as a Bearer token)

Without an endpoint set, the corresponding form has no delivery target.

---

## Contact points referenced in the site

- Email: `friquefotography@gmail.com`
- Instagram: `https://www.instagram.com/friquefotography/`
