import type { Album, Photograph } from '@/data/albums';

/** Site gutter as a fraction of the viewport, matching --gutter. */
const GUTTER_DESKTOP = 0.03;

/** Masonry gutters are authored in hundredths of a vw (gutter 20 → 1vw). */
export const masonryGapVw = (gutter: number) => gutter / 20;

/** At 768px and below a three-column masonry drops to two columns. */
export const masonryColumns = (album: Album, mobile = false) => {
  const desktop = album.columns ?? 2;
  return mobile ? Math.min(desktop, 2) : desktop;
};

/**
 * Gap height expressed as a multiple of the column width, so masonry packing
 * can be computed without knowing the pixel width of the viewport.
 */
function normalisedGap(album: Album, columns: number): number {
  const g = masonryGapVw(album.gutter) / 100;
  if (album.width === 'full-bleed') {
    return (g * columns) / (1 - (columns + 1) * g);
  }
  // 'full' and 'inset' both sit inside the page gutter at desktop widths.
  const available = 1 - 2 * GUTTER_DESKTOP;
  return (g * columns) / (available - (columns - 1) * g);
}

/**
 * Squarespace's masonry places each photograph in whichever column is currently
 * shortest, preferring the left-most on a tie. Reproduced here so the layout is
 * identical and can be rendered on the server.
 */
export function packMasonry(album: Album, columns: number): Photograph[][] {
  const gap = normalisedGap(album, columns);
  const buckets: Photograph[][] = Array.from({ length: columns }, () => []);
  const heights = new Array<number>(columns).fill(0);

  for (const photo of album.photos) {
    let target = 0;
    for (let i = 1; i < columns; i += 1) {
      if (heights[i] < heights[target] - 1e-9) target = i;
    }
    buckets[target].push(photo);
    heights[target] += photo.height / photo.width + (buckets[target].length > 1 ? gap : 0);
  }

  return buckets;
}

export interface StripRow {
  photos: Photograph[];
  /** Row height in px for the container width the row was computed against. */
  height: number;
}

/**
 * Justified-rows layout used by the "strips" galleries.
 *
 * A photograph joins the current row while doing so brings the row's scaled
 * height *closer* to the target; the row is committed as soon as adding the
 * next one would overshoot in the other direction. This reproduces the row
 * counts the live site produces at every width that was measured. The final
 * row is justified as well, matching the live behaviour.
 */
export function buildStripRows(
  photos: Photograph[],
  containerWidth: number,
  gutter: number,
  targetHeight: number,
): StripRow[] {
  const rows: StripRow[] = [];
  let current: Photograph[] = [];
  let aspectSum = 0;

  const rowHeight = (count: number, aspects: number) =>
    aspects > 0 ? (containerWidth - (count - 1) * gutter) / aspects : targetHeight;
  const distance = (height: number) => Math.abs(height - targetHeight);

  for (const photo of photos) {
    const aspect = photo.width / photo.height;
    if (current.length > 0) {
      const stay = distance(rowHeight(current.length, aspectSum));
      const grow = distance(rowHeight(current.length + 1, aspectSum + aspect));
      if (grow > stay) {
        rows.push({ photos: current, height: rowHeight(current.length, aspectSum) });
        current = [];
        aspectSum = 0;
      }
    }
    current.push(photo);
    aspectSum += aspect;
  }

  if (current.length > 0) {
    rows.push({ photos: current, height: rowHeight(current.length, aspectSum) });
  }

  return rows;
}

/** Alt text for a photograph — the live site only stores file names. */
export const photoAlt = (album: Album, photo: Photograph, index: number) =>
  photo.alt ?? `${album.title} — photograph ${index + 1} of ${album.photos.length}`;

/** `sizes` hint so next/image requests a sensible resolution. */
export function photoSizes(album: Album): string {
  if (album.layout === 'strips') {
    return '(max-width: 640px) 92vw, (max-width: 900px) 48vw, 33vw';
  }
  const columns = album.columns ?? 2;
  if (columns >= 3) return '(max-width: 767px) 50vw, 33vw';
  return '(max-width: 767px) 50vw, 50vw';
}
