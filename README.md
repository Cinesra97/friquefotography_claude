# Frique Fotography

The coded version of **[friquefotography.com](https://www.friquefotography.com/)** — the portfolio of
NYC photographer Eden Buenaventura — rebuilt from the live Squarespace site as a Next.js application
so it can be hosted anywhere and edited directly.

Every page, album, photograph and piece of copy comes from the live site. Layout, typography, colours
and spacing were measured from it (DOM geometry and computed styles at 1440 / 1024 / 768 / 390 px) and
reproduced rather than reinterpreted.

---

## Technology

| | |
|---|---|
| Framework | Next.js 15 (App Router) |
| UI | React 19, TypeScript |
| Styling | Plain CSS — design tokens in `app/globals.css`, CSS Modules per component |
| Images | `next/image`, served from `public/images` (no Squarespace CDN dependency) |
| Fonts | `next/font/google` |
| Dependencies | Next, React, React DOM only |

### Fonts

| Role | Live site | Here |
|---|---|---|
| Headings, desktop site title | Agu Display | **Agu Display** (Google Fonts — same face) |
| Body copy, navigation | Alata | **Alata** (Google Fonts — same face) |
| Mobile header site title | Nunito Sans 900 | **Nunito Sans 900** (Google Fonts — same face) |
| Buttons | roc-grotesk 500 (Adobe Fonts) | **Archivo 500** — substitution, see below |

Button metrics (16px, 0.02em tracking, 54.8px control height) were tuned so Archivo occupies the same
box as roc-grotesk does on the live site.

`roc-grotesk` is licensed through Adobe Fonts and is only served to the Squarespace domain, so it cannot
be redistributed here. **Archivo** (Google Fonts) is used at the same weight and size as the closest
practical grotesque. Swap `Archivo` for `roc-grotesk` in `app/layout.tsx` if you take out an Adobe Fonts
web project.

---

## Local development

```bash
npm install
```

```bash
npm run dev
```

Then open <http://localhost:3000>.

Other scripts:

```bash
npm run build
```

```bash
npm run typecheck
```

```bash
npm run lint
```

---

## Deployment (Vercel)

The project is a stock Next.js App Router app with no unusual server requirements.

1. Import the repository in Vercel — the **Next.js** preset is detected automatically.
2. No environment variables are required for the site to build and render.
3. Deploy.

All photographs live in `public/images`, so nothing depends on Squarespace's CDN or on local-only paths.
Set `site.url` in `data/site.ts` to the production domain so canonical URLs, `sitemap.xml` and Open Graph
tags point at the right host.

---

## Pages

| Route | Notes |
|---|---|
| `/` | Logo, biography, scrolling "Featured Albums" marquee, three featured albums, link to the gallery |
| `/about` | Biography, first-camera photographs, "Let's work together" contact form |
| `/gallery` | Album index — 12 albums, two-column grid of 4:3 covers |
| `/gallery/[slug]` | One page per album, plus previous/next album links |
| `/contact` | Email address and contact form |
| `/donate` | Donation panel over the Colosseum background |
| `/privacy-policy` | Photography copyright, usage and privacy policy |
| `/sitemap.xml`, `/robots.txt` | Generated from the album data |

The Squarespace site served its gallery from `/galleryalt`. Those URLs are kept alive with permanent
redirects (`next.config.js`) to the cleaner `/gallery` paths, so existing links and search results
continue to work.

---

## Where the gallery data lives

Everything about the albums is in **`data/albums.ts`** — a plain, typed array. Components read from it;
none of them hard-code album content.

```ts
{
  slug: 'catalina-island-2025',      // URL: /gallery/catalina-island-2025
  title: 'Catalina Island 2025',
  legacyPath: '/galleryalt/catalinaisland2025',
  cover: '/images/galleries/catalina-island-2025/cover.jpg',
  layout: 'masonry',                 // 'masonry' | 'strips'
  gutter: 20,                        // masonry: hundredths of a vw; strips: pixels
  columns: 2,                        // masonry only (3 columns drop to 2 at ≤768px)
  width: 'full',                     // 'full-bleed' | 'full' | 'inset'
  photos: [
    { src: '/images/galleries/catalina-island-2025/01-....jpg', width: 4000, height: 3000 },
    …
  ],
}
```

Album order in the array is the order shown on `/gallery`, on the home page's featured section, and in
the previous/next links — matching the live site.

Optional per-photograph fields: `caption` (rendered under the photograph) and `alt` (otherwise alt text
falls back to `"<album title> — photograph N of M"`).

### Adding a new album

1. Put the photographs in `public/images/galleries/<slug>/`, named so they sort in display order
   (`01-…`, `02-…`), plus a `cover.jpg`.
2. Append an entry to `albums` in `data/albums.ts` with each photograph's `src`, `width` and `height`.
   The pixel dimensions are required — the layout engines use the aspect ratios and they prevent layout
   shift while images load.
3. Choose a layout:
   - `masonry` — photographs flow into `columns` columns, each one going into the shortest column.
   - `strips` — justified rows sized towards `rowHeight` pixels.
4. That is all: the route, the gallery card, the sitemap entry and the previous/next links follow.

### Adding photographs to an existing album

Add the files to that album's folder and add `{ src, width, height }` entries in the right position in
its `photos` array.

### Album pages with extra sections

The Italy 2026 album has a purple introduction above its photographs and a donation panel below, as on
the live site. Bespoke sections like these are registered by slug in `components/albums/extras.tsx`;
albums without an entry simply render their gallery.

---

## Project structure

```
app/                     routes, route handlers, global CSS, sitemap, robots, icons
components/              Header, Navigation, MobileNavigation, Footer, NewsletterSignup,
                         GalleryGrid, AlbumCard, AlbumGallery, MasonryGallery, StripsGallery,
                         Lightbox, AlbumPagination, ContactForm, DonationForm, Marquee,
                         FluidSection, CartIndicator
components/albums/       per-album extra sections
data/albums.ts           album + photograph data
data/site.ts             site name, contact details, navigation, newsletter copy
lib/gallery.ts           masonry packing and justified-row algorithms
public/images/           site/, home/, about/, donate/, galleries/<slug>/
```

`FluidSection` / `FluidBlock` reproduce Squarespace's "fluid engine" section grid (8 columns on mobile,
24 on desktop, each flanked by a gutter column), which is how the home, about, contact, donate, privacy
and footer sections are positioned — including the mobile block order, which the live site also uses.

---

## External integrations still required

Nothing is wired to a third-party account, and no keys are committed. Three things need connecting
before the site fully replaces Squarespace:

### 1. Contact form → `app/api/contact/route.ts`

Set in Vercel → Project → Settings → Environment Variables:

```
CONTACT_ENDPOINT=https://…      # Formspree, Resend, a Zapier hook, …
CONTACT_API_KEY=…               # optional, sent as a Bearer token
```

Until `CONTACT_ENDPOINT` is set the route replies `501` and the form tells visitors to email directly,
rather than silently discarding messages.

### 2. Newsletter sign-up → `app/api/newsletter/route.ts`

```
NEWSLETTER_ENDPOINT=https://…   # Mailchimp, Buttondown, …
NEWSLETTER_API_KEY=…            # optional, sent as a Bearer token
```

Same behaviour: unconfigured means an honest message, not a silent drop.

### 3. Donations → `components/DonationForm.tsx`

The Squarespace donation block is backed by Squarespace's own Stripe integration, which cannot be reused
off-platform. The form here reproduces the amounts, frequency, "cover the fee" arithmetic and totals, and
tells the visitor to email rather than pretending to take a payment. Connect Stripe Checkout (or another
processor) in the submit handler to make it live.

---

## What could not be reproduced exactly

- **`roc-grotesk`** — Adobe-licensed; substituted with Archivo (see Fonts above).
- **Donation payments** — needs a payment processor, as described above.
- **Header cart** — the Squarespace theme shows an always-empty cart icon. There is no store, so it is
  reproduced as a decorative, non-interactive element hidden from assistive technology rather than as a
  link to a page that does not exist.
- **Squarespace cookie banner and analytics** — deliberately not carried over.
- **Two broken links in the privacy policy** — the live page links "Contact Frique Fotography" to
  `#contact` and wraps a fragment of a sentence in an empty `href="#"`. The first now points to
  `/contact`; the second is rendered as plain text.
- **Page heights** land within 0.4 % of the live site at 1440px, 1.6 % at 1024px, 1.6 % at 390px and
  4.7 % at 768px, and the album galleries place every photograph in the same column, order and position
  (verified by comparing the rendered DOM of both sites). Section-by-section spacing on Donate, Contact
  and About was measured against the live page and matches to the pixel.
- **The footer is 20–40px shorter than the live one at 1024px and 768px** (it matches exactly at 1440px
  and 390px). Squarespace's newsletter block carries some extra internal padding that only becomes
  visible once the section's grid rows shrink at those widths. This is the largest remaining difference
  and is what drives the 4.7 % figure above.
- **The About page's mobile block order** is unusual on the live site (a caption appears before its
  photographs). It is reproduced as-is rather than silently corrected — reorder the `mobile` grid areas
  in `app/about/page.tsx` if you would rather fix it.
- **Horizontal overflow on small phones.** The live site scrolls sideways at 390px and below; this
  rebuild does not. That difference is deliberate.

## Known dependency advisories

`npm audit` reports three high-severity advisories in `postcss` and `sharp`, both pinned transitively by
Next.js 15.5.x. Clearing them requires upgrading to Next.js 16, which is a major version change and was
left out of this migration. On Vercel, image optimisation uses the platform's own `sharp` build.

---

## Content and copyright

All photographs and written content are © Frique Fotography. See
[Privacy Policy](https://www.friquefotography.com/privacy-policy) for usage terms.
