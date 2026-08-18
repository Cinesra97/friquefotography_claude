/**
 * Stage 1 — fingerprint every image asset in the repository.
 *
 * For each file records: path, dimensions, size, aspect, album, SHA-256 of the
 * bytes, SHA-256 of the EXIF-normalised decoded pixels, and three perceptual
 * hashes (pHash / dHash / aHash) plus a coarse colour signature used later to
 * pre-filter crop candidates.
 *
 * Output: <out>/fingerprints.json    (no repository files are modified)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = process.env.AUDIT_OUT || path.join(REPO, '.audit-cache');
const EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff', '.gif', '.ico', '.svg']);
const SKIP_DIRS = new Set(['.git', 'node_modules', '.next', '.audit-cache', 'reports']);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      walk(path.join(dir, e.name), out);
    } else if (EXTS.has(path.extname(e.name).toLowerCase())) {
      out.push(path.join(dir, e.name));
    }
  }
  return out;
}

/* ---------- perceptual hashes ---------- */

function bitsToHex(bits) {
  let hex = '';
  for (let i = 0; i < bits.length; i += 4) {
    hex += ((bits[i] << 3) | (bits[i + 1] << 2) | (bits[i + 2] << 1) | bits[i + 3]).toString(16);
  }
  return hex;
}

/** aHash: 8x8 grey, threshold at the mean. */
function aHash(g8) {
  const mean = g8.reduce((a, b) => a + b, 0) / g8.length;
  return bitsToHex([...g8].map((v) => (v > mean ? 1 : 0)));
}

/** dHash: 9x8 grey, compare each pixel with its right neighbour. */
function dHash(g9x8) {
  const bits = [];
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      bits.push(g9x8[y * 9 + x] < g9x8[y * 9 + x + 1] ? 1 : 0);
    }
  }
  return bitsToHex(bits);
}

/** 1-D DCT-II basis, cached. */
const dctCache = new Map();
function dctMatrix(N) {
  if (dctCache.has(N)) return dctCache.get(N);
  const m = [];
  for (let k = 0; k < N; k += 1) {
    const row = new Float64Array(N);
    const c = k === 0 ? Math.sqrt(1 / N) : Math.sqrt(2 / N);
    for (let n = 0; n < N; n += 1) row[n] = c * Math.cos(((2 * n + 1) * k * Math.PI) / (2 * N));
    m.push(row);
  }
  dctCache.set(N, m);
  return m;
}

/** pHash: 32x32 grey -> 2-D DCT -> top-left 8x8 (minus DC) -> median threshold. */
function pHash(g32) {
  const N = 32;
  const M = dctMatrix(N);
  // rows
  const tmp = new Float64Array(N * N);
  for (let y = 0; y < N; y += 1) {
    for (let k = 0; k < 8; k += 1) {
      let s = 0;
      for (let n = 0; n < N; n += 1) s += M[k][n] * g32[y * N + n];
      tmp[y * N + k] = s;
    }
  }
  // cols
  const co = new Float64Array(64);
  for (let k = 0; k < 8; k += 1) {
    for (let j = 0; j < 8; j += 1) {
      let s = 0;
      for (let n = 0; n < N; n += 1) s += M[k][n] * tmp[n * N + j];
      co[k * 8 + j] = s;
    }
  }
  const vals = [...co].slice(1); // drop DC
  const sorted = [...vals].sort((a, b) => a - b);
  const median = (sorted[31] + sorted[32]) / 2;
  const bits = [...co].map((v, i) => (i === 0 ? 0 : v > median ? 1 : 0));
  return bitsToHex(bits);
}

/** Coarse 4x4 RGB signature, used to pre-filter crop candidates cheaply. */
function colourSig(rgb4) {
  return [...rgb4].map((v) => Math.round(v / 8)).join(',');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const files = walk(REPO).sort();
  console.log(`fingerprinting ${files.length} image files...`);

  const records = [];
  let done = 0;
  for (const abs of files) {
    const rel = path.relative(REPO, abs).split(path.sep).join('/');
    const buf = fs.readFileSync(abs);
    const rec = {
      path: rel,
      file: path.basename(rel),
      ext: path.extname(rel).toLowerCase(),
      dir: path.dirname(rel),
      album: /public\/images\/galleries\/([^/]+)/.exec(rel)?.[1] ?? null,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    };

    try {
      const img = sharp(abs, { failOn: 'none' });
      const meta = await img.metadata();
      rec.width = meta.width ?? null;
      rec.height = meta.height ?? null;
      rec.format = meta.format ?? null;
      rec.exifOrientation = meta.orientation ?? null;
      rec.hasExif = !!meta.exif;
      rec.hasIcc = !!meta.icc;
      rec.aspect = rec.width && rec.height ? +(rec.width / rec.height).toFixed(4) : null;

      // .rotate() with no argument applies the EXIF orientation tag.
      const base = sharp(abs, { failOn: 'none' }).rotate();

      // Pixel hash: full-resolution decoded RGB, EXIF-normalised.
      const raw = await base.clone().toColourspace('srgb').raw({ depth: 'uchar' }).toBuffer({ resolveWithObject: true });
      rec.pixelW = raw.info.width;
      rec.pixelH = raw.info.height;
      rec.pixelChannels = raw.info.channels;
      rec.pixelSha256 = crypto.createHash('sha256').update(raw.data).digest('hex');

      // Perceptual hashes on greyscale.
      const g32 = await base.clone().greyscale().resize(32, 32, { fit: 'fill' }).raw().toBuffer();
      const g8 = await base.clone().greyscale().resize(8, 8, { fit: 'fill' }).raw().toBuffer();
      const g9x8 = await base.clone().greyscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer();
      rec.phash = pHash(g32);
      rec.ahash = aHash(g8);
      rec.dhash = dHash(g9x8);

      // Coarse colour signature + a 64x64 grey thumbnail (kept for crop matching).
      const rgb4 = await base.clone().resize(4, 4, { fit: 'fill' }).toColourspace('srgb').raw().toBuffer();
      rec.colourSig = colourSig(rgb4);
      const g64 = await base.clone().greyscale().resize(64, 64, { fit: 'fill' }).raw().toBuffer();
      rec.grey64 = g64.toString('base64');
    } catch (err) {
      rec.error = String(err.message || err).slice(0, 200);
    }

    records.push(rec);
    done += 1;
    if (done % 50 === 0) console.log(`  ${done}/${files.length}`);
  }

  fs.writeFileSync(path.join(OUT, 'fingerprints.json'), JSON.stringify(records));
  const failed = records.filter((r) => r.error);
  console.log(`done: ${records.length} records, ${failed.length} decode failures`);
  failed.forEach((r) => console.log(`  FAIL ${r.path}: ${r.error}`));
})();
