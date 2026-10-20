/**
 * Stage 2 — group the fingerprints into duplicate classes and work out which
 * files the website actually renders.
 *
 * Classes (see reports/photo-duplicate-audit.md):
 *   A exact            identical SHA-256
 *   B pixel-identical  identical decoded pixels, different bytes
 *   C resized/recompressed
 *   D cropped/derived
 *   E likely duplicate
 *   F similar, probably not a duplicate
 *
 * Output: <out>/analysis.json    (no repository files are modified)
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = process.env.AUDIT_OUT || path.join(REPO, '.audit-cache');
const recs = JSON.parse(fs.readFileSync(path.join(OUT, 'fingerprints.json'), 'utf8'));
const byPath = new Map(recs.map((r) => [r.path, r]));

/* ---------- which files does the site actually render? ---------- */

const SRC_FILES = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!['node_modules', '.next', '.git'].includes(e.name)) walk(p); }
    else if (/\.(tsx?|jsx?|css|mjs)$/.test(e.name)) SRC_FILES.push(p);
  }
})(REPO);

/** path -> how many times it is referenced, and from where */
const refs = new Map();
function addRef(p, where) {
  const key = p.replace(/^\//, 'public/');
  if (!refs.has(key)) refs.set(key, []);
  refs.get(key).push(where);
}
for (const f of SRC_FILES) {
  const txt = fs.readFileSync(f, 'utf8');
  const rel = path.relative(REPO, f).split(path.sep).join('/');
  for (const m of txt.matchAll(/['"`](\/images\/[^'"`\s)]+)['"`]/g)) addRef(m[1], rel);
}
// Next.js file-convention icons are referenced by their location, not by import.
addRef('/app/icon.png', 'app/icon.png (file convention)');
addRef('/app/apple-icon.png', 'app/apple-icon.png (file convention)');
refs.set('app/icon.png', ['Next.js file convention']);
refs.set('app/apple-icon.png', ['Next.js file convention']);

/* ---------- per-album rendered order, straight from the album data ---------- */

const albumsSrc = fs.readFileSync(path.join(REPO, 'data', 'albums.ts'), 'utf8');
const albums = [];
for (const block of albumsSrc.split(/\n  \{\n/).slice(1)) {
  const slug = /slug: '([^']+)'/.exec(block)?.[1];
  if (!slug) continue;
  const title = /title: '([^']+)'/.exec(block)?.[1];
  const cover = /cover: '([^']+)'/.exec(block)?.[1];
  const photos = [...block.matchAll(/\{ src: '([^']+)'/g)].map((m) => m[1]);
  albums.push({ slug, title, cover, photos });
}

/* ---------- hamming distance on hex hashes ---------- */
const POP = new Uint8Array(256);
for (let i = 0; i < 256; i += 1) POP[i] = (i & 1) + POP[i >> 1];
function hamming(a, b) {
  if (!a || !b || a.length !== b.length) return 64;
  let d = 0;
  for (let i = 0; i < a.length; i += 2) {
    d += POP[parseInt(a.slice(i, i + 2), 16) ^ parseInt(b.slice(i, i + 2), 16)];
  }
  return d;
}

/* ---------- crop matching -------------------------------------------------
   Is B a crop of A? Slide a window of B's aspect over A's 64x64 greyscale at
   several scales/offsets and take the best normalised cross-correlation.     */

function grey(rec) {
  return Buffer.from(rec.grey64, 'base64'); // 64x64, row-major
}
function sample(g, x0, y0, w, h, n) {
  // average-pool the (x0,y0,w,h) window of the 64x64 buffer down to n x n
  const out = new Float64Array(n * n);
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const sx = x0 + (i * w) / n, ex = x0 + ((i + 1) * w) / n;
      const sy = y0 + (j * h) / n, ey = y0 + ((j + 1) * h) / n;
      let s = 0, c = 0;
      for (let y = Math.floor(sy); y < Math.min(64, Math.ceil(ey)); y += 1) {
        for (let x = Math.floor(sx); x < Math.min(64, Math.ceil(ex)); x += 1) { s += g[y * 64 + x]; c += 1; }
      }
      out[j * n + i] = c ? s / c : 0;
    }
  }
  return out;
}
function ncc(a, b) {
  const n = a.length;
  let ma = 0, mb = 0;
  for (let i = 0; i < n; i += 1) { ma += a[i]; mb += b[i]; }
  ma /= n; mb /= n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i += 1) {
    const x = a[i] - ma, y = b[i] - mb;
    num += x * y; da += x * x; db += y * y;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}
/** best NCC of B (whole) against any sub-window of A matching B's aspect */
function cropScore(A, B) {
  const ga = grey(A), gb = grey(B);
  const target = sample(gb, 0, 0, 64, 64, 12);
  const arA = A.pixelW / A.pixelH, arB = B.pixelW / B.pixelH;
  let best = -1, bestBox = null;
  for (const scale of [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.6, 0.5]) {
    // window in A's normalised space with B's aspect ratio
    let w, h;
    if (arB >= arA) { w = 64 * scale; h = w / (arB / arA); } else { h = 64 * scale; w = h * (arB / arA); }
    if (w > 64 || h > 64 || w < 8 || h < 8) continue;
    const steps = 6;
    for (let sy = 0; sy <= steps; sy += 1) {
      for (let sx = 0; sx <= steps; sx += 1) {
        const x0 = ((64 - w) * sx) / steps, y0 = ((64 - h) * sy) / steps;
        const s = ncc(sample(ga, x0, y0, w, h, 12), target);
        if (s > best) { best = s; bestBox = { x0: +x0.toFixed(1), y0: +y0.toFixed(1), w: +w.toFixed(1), h: +h.toFixed(1), scale }; }
      }
    }
  }
  return { score: +best.toFixed(4), box: bestBox };
}

/* ---------- classify ---------- */

const photos = recs.filter((r) => r.path.startsWith('public/images/'));
const nonPhoto = recs.filter((r) => !r.path.startsWith('public/images/'));
// branding / UI assets kept separate from photography
const BRAND = /public\/images\/site\//;
const photography = photos.filter((r) => !BRAND.test(r.path));
const branding = photos.filter((r) => BRAND.test(r.path));

const groups = [];   // {id, type, confidence, members:[paths], score, notes}
let gid = 0;
const seenPair = new Set();
const pairKey = (a, b) => [a, b].sort().join('|');

/* A — exact byte duplicates */
const bySha = new Map();
for (const r of recs) {
  if (!bySha.has(r.sha256)) bySha.set(r.sha256, []);
  bySha.get(r.sha256).push(r);
}
const exactGroups = [...bySha.values()].filter((g) => g.length > 1);
for (const g of exactGroups) {
  groups.push({ id: `G${++gid}`, type: 'A', confidence: 'certain', score: 0,
    members: g.map((r) => r.path), note: 'identical SHA-256 (byte-for-byte)' });
  for (let i = 0; i < g.length; i += 1) for (let j = i + 1; j < g.length; j += 1) seenPair.add(pairKey(g[i].path, g[j].path));
}

/* B — pixel-identical but different bytes */
const byPixel = new Map();
for (const r of recs) {
  if (!r.pixelSha256) continue;
  if (!byPixel.has(r.pixelSha256)) byPixel.set(r.pixelSha256, []);
  byPixel.get(r.pixelSha256).push(r);
}
for (const g of [...byPixel.values()].filter((x) => x.length > 1)) {
  const distinctBytes = new Set(g.map((r) => r.sha256));
  if (distinctBytes.size === 1) continue; // already class A
  groups.push({ id: `G${++gid}`, type: 'B', confidence: 'certain', score: 0,
    members: g.map((r) => r.path),
    note: 'decoded pixels identical after EXIF-orientation normalisation; file bytes differ (metadata/encoder)' });
  for (let i = 0; i < g.length; i += 1) for (let j = i + 1; j < g.length; j += 1) seenPair.add(pairKey(g[i].path, g[j].path));
}

/* C/E/F — perceptual pairs over photography + branding */
const cand = [...photography, ...branding];
const pairs = [];
for (let i = 0; i < cand.length; i += 1) {
  for (let j = i + 1; j < cand.length; j += 1) {
    const A = cand[i], B = cand[j];
    const dp = hamming(A.phash, B.phash);
    if (dp > 16) continue;
    const dd = hamming(A.dhash, B.dhash);
    const da = hamming(A.ahash, B.ahash);
    pairs.push({ A, B, dp, dd, da });
  }
}

for (const { A, B, dp, dd, da } of pairs) {
  const key = pairKey(A.path, B.path);
  if (seenPair.has(key)) continue;

  const sameDims = A.pixelW === B.pixelW && A.pixelH === B.pixelH;
  const sameAspect = Math.abs((A.aspect || 0) - (B.aspect || 0)) < 0.02;

  let type, confidence;
  if (dp <= 2 && dd <= 8) { type = sameDims ? 'C' : 'C'; confidence = 'very high'; }
  else if (dp <= 6 && dd <= 14) { type = 'C'; confidence = 'high'; }
  else if (dp <= 10 && dd <= 20) { type = 'E'; confidence = 'possible'; }
  else { type = 'F'; confidence = 'low'; }

  // A different aspect ratio with a strong perceptual match suggests a crop.
  let crop = null;
  if (!sameAspect && dp <= 12) {
    const big = (A.pixelW * A.pixelH) >= (B.pixelW * B.pixelH) ? A : B;
    const small = big === A ? B : A;
    crop = cropScore(big, small);
    if (crop.score >= 0.90) { type = 'D'; confidence = crop.score >= 0.96 ? 'very high' : 'high'; }
  }

  groups.push({
    id: `G${++gid}`, type, confidence,
    score: dp, dhashDist: dd, ahashDist: da,
    members: [A.path, B.path],
    crop,
    note: type === 'D'
      ? `different aspect (${A.aspect} vs ${B.aspect}); best crop correlation ${crop.score}`
      : sameDims ? `same dimensions; pHash distance ${dp}` : `different dimensions ${A.pixelW}x${A.pixelH} vs ${B.pixelW}x${B.pixelH}; pHash distance ${dp}`,
  });
  seenPair.add(key);
}

/* Explicit crop hunt: covers / home / about / donate vs every gallery photo,
   because those are the assets most likely to be re-cropped derivatives. */
const derivedCandidates = cand.filter((r) => /\/cover\.(jpg|png)$/.test(r.path) || /public\/images\/(home|about|donate|site)\//.test(r.path));
for (const D of derivedCandidates) {
  for (const P of photography) {
    if (P.path === D.path) continue;
    const key = pairKey(D.path, P.path);
    if (seenPair.has(key)) continue;
    // cheap gate: coarse colour signature must be in the same ballpark
    const cs1 = D.colourSig.split(',').map(Number), cs2 = P.colourSig.split(',').map(Number);
    let diff = 0;
    for (let i = 0; i < cs1.length; i += 1) diff += Math.abs(cs1[i] - cs2[i]);
    if (diff / cs1.length > 6) continue;
    const big = (D.pixelW * D.pixelH) >= (P.pixelW * P.pixelH) ? D : P;
    const small = big === D ? P : D;
    const c = cropScore(big, small);
    if (c.score >= 0.93) {
      groups.push({
        id: `G${++gid}`, type: 'D', confidence: c.score >= 0.96 ? 'very high' : 'high',
        score: hamming(D.phash, P.phash), members: [P.path, D.path], crop: c,
        note: `crop/derivative match (correlation ${c.score}); ${D.path} appears to be derived from ${P.path}`,
      });
      seenPair.add(key);
    }
  }
}

/* ---------- rendered-site duplication ---------- */

/** path (repo-relative) -> every place the site renders it, with 1-based position */
const appearances = new Map();
const addAppearance = (src, where) => {
  const key = src.replace(/^\//, 'public/');
  if (!appearances.has(key)) appearances.set(key, []);
  appearances.get(key).push(where);
};
for (const a of albums) {
  a.photos.forEach((src, i) => {
    addAppearance(src, { kind: 'gallery', album: a.slug, albumTitle: a.title, position: i + 1 });
  });
  if (a.cover) addAppearance(a.cover, { kind: 'cover', album: a.slug, albumTitle: a.title, position: null });
}
// Non-album render sites (home features, donate background, about, branding).
for (const [p, wheres] of refs.entries()) {
  if (!/^public\/images\//.test(p)) continue;
  if (/^public\/images\/galleries\//.test(p)) continue;
  const kind = /\/home\//.test(p) ? 'home feature'
    : /\/donate\//.test(p) ? 'donate background'
    : /\/about\//.test(p) ? 'about image'
    : /\/site\//.test(p) ? 'site asset' : 'other';
  addAppearance('/' + p.replace(/^public\//, ''), { kind, album: null, albumTitle: null, position: null, from: wheres[0] });
}

const rendered = [];
for (const a of albums) {
  const counts = new Map();
  for (const p of a.photos) counts.set(p, (counts.get(p) || 0) + 1);
  const repeatedPath = [...counts.entries()].filter(([, n]) => n > 1);

  // same photograph twice under different paths inside one album
  const pixelMap = new Map();
  for (const p of a.photos) {
    const r = byPath.get(p.replace(/^\//, 'public/'));
    if (!r) continue;
    const k = r.pixelSha256;
    if (!pixelMap.has(k)) pixelMap.set(k, []);
    pixelMap.get(k).push(p);
  }
  const repeatedPixels = [...pixelMap.values()].filter((v) => v.length > 1);

  const coverRec = byPath.get(a.cover.replace(/^\//, 'public/'));
  const coverAlsoInGallery = a.photos.filter((p) => {
    const r = byPath.get(p.replace(/^\//, 'public/'));
    return r && coverRec && r.pixelSha256 === coverRec.pixelSha256;
  });

  rendered.push({
    slug: a.slug, title: a.title, total: a.photos.length,
    uniquePaths: counts.size,
    uniquePhotos: pixelMap.size,
    repeatedPath, repeatedPixels, coverAlsoInGallery, cover: a.cover,
  });
}

/* ---------- findings: a group plus where the site actually shows it -------
   The pixel-hash "uniquePhotos" count above only catches byte/pixel-identical
   repeats. A resized or cropped second copy of the same photograph is just as
   visible to a visitor but has a different pixel hash, so in-album repeats are
   resolved here from the duplicate groups themselves, across every class.   */

const ROLE = (p) => {
  if (/\/galleries\/[^/]+\/cover\./.test(p)) return 'album cover';
  if (/\/home\//.test(p)) return 'home feature';
  if (/\/donate\//.test(p)) return 'donate background';
  if (/\/about\//.test(p)) return 'about image';
  if (/\/site\//.test(p)) return 'site asset';
  if (/\/galleries\//.test(p)) return 'gallery photograph';
  return 'other';
};

const findings = groups.map((g) => {
  const members = g.members.map((p) => {
    const r = byPath.get(p) || {};
    const app = appearances.get(p) || [];
    return {
      path: p,
      file: p.split('/').pop(),
      album: r.album || null,
      role: ROLE(p),
      width: r.pixelW ?? r.width ?? null,
      height: r.pixelH ?? r.height ?? null,
      bytes: r.bytes ?? null,
      sha256: r.sha256 || null,
      pixelSha256: r.pixelSha256 || null,
      appearances: app,
      galleryPositions: app.filter((x) => x.kind === 'gallery')
        .map((x) => ({ album: x.album, albumTitle: x.albumTitle, position: x.position })),
    };
  });

  // Which albums does this group occupy as *gallery* photographs, and how often?
  const perAlbum = new Map();
  for (const m of members) {
    for (const gp of m.galleryPositions) {
      if (!perAlbum.has(gp.album)) perAlbum.set(gp.album, []);
      perAlbum.get(gp.album).push({ position: gp.position, file: m.file, path: m.path });
    }
  }
  const inAlbum = [...perAlbum.entries()]
    .filter(([, v]) => v.length > 1)
    .map(([album, v]) => ({
      album,
      albumTitle: albums.find((a) => a.slug === album)?.title || album,
      positions: v.sort((x, y) => x.position - y.position),
    }));

  const roles = members.map((m) => m.role);
  const hasCover = roles.includes('album cover');
  const hasFeature = roles.some((r) => ['home feature', 'donate background', 'about image'].includes(r));
  const galleryAlbums = [...perAlbum.keys()];

  let scope;
  if (g.type === 'F' || g.type === 'E') scope = 'not-a-duplicate';
  else if (inAlbum.length) scope = 'in-album repeat';
  else if (hasCover || hasFeature) scope = 'cover-or-feature reuse';
  else if (galleryAlbums.length > 1) scope = 'cross-album reuse';
  else scope = 'other';

  const bytes = members.map((m) => m.bytes || 0);
  const redundantBytes = bytes.reduce((a, b) => a + b, 0) - Math.max(...bytes);

  return {
    id: g.id, type: g.type, confidence: g.confidence,
    phashDist: g.score ?? null, dhashDist: g.dhashDist ?? null, ahashDist: g.ahashDist ?? null,
    note: g.note, crop: g.crop || null,
    scope, inAlbum, galleryAlbums, hasCover, hasFeature,
    redundantBytes, members,
  };
});

/* ---------- unused files ---------- */
const unused = recs.filter((r) => !refs.has(r.path)).map((r) => r.path);

const countsByClass = {};
for (const k of ['A', 'B', 'C', 'D', 'E', 'F']) countsByClass[k] = groups.filter((g) => g.type === k).length;

const totalRendered = rendered.reduce((a, r) => a + r.total, 0);
const scopeCounts = {};
for (const f of findings) scopeCounts[f.scope] = (scopeCounts[f.scope] || 0) + 1;

fs.writeFileSync(path.join(OUT, 'analysis.json'), JSON.stringify({
  counts: {
    allImages: recs.length,
    photography: photography.length,
    branding: branding.length,
    nonPhoto: nonPhoto.length,
    // per-class group counts — consumed by stage 5 as counts.A … counts.F
    ...countsByClass,
  },
  countsByClass,
  totals: {
    renderedPhotographs: totalRendered,
    albums: albums.length,
    groups: groups.length,
    unused: unused.length,
  },
  scopeCounts,
  groups, findings, rendered, albums, unused,
  refs: Object.fromEntries([...refs.entries()].map(([k, v]) => [k, v.length])),
}, null, 1));

console.log('groups by class:', countsByClass);
console.log('findings by scope:', scopeCounts);
console.log('rendered photographs:', totalRendered, 'across', albums.length, 'albums');
console.log('unused files:', unused.length, unused.slice(0, 10));
for (const f of findings.filter((x) => x.scope === 'in-album repeat')) {
  for (const ia of f.inAlbum) {
    console.log(`  IN-ALBUM ${f.id} [${f.type}] ${ia.album}: positions ${ia.positions.map((p) => p.position).join(' & ')}`);
  }
}
