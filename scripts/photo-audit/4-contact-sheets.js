/**
 * Stage 4 — contact sheets for the cases that need a human eye.
 *
 * Deliberately skips the 18 byte-identical (class A) groups: an identical
 * SHA-256 needs no visual confirmation. Sheets are produced for crops,
 * resized/recompressed pairs, near-miss crop candidates and the perceptual
 * pairs whose hashes disagree with each other.
 *
 * Output: reports/duplicate-review/*.jpg
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = process.env.AUDIT_OUT || path.join(REPO, '.audit-cache');
const SHEETS = path.join(REPO, 'reports', 'duplicate-review');

const recs = JSON.parse(fs.readFileSync(path.join(OUT, 'fingerprints.json'), 'utf8'));
const analysis = JSON.parse(fs.readFileSync(path.join(OUT, 'analysis.json'), 'utf8'));
const crops = JSON.parse(fs.readFileSync(path.join(OUT, 'crops.json'), 'utf8'));
const M = new Map(recs.map((r) => [r.path, r]));

const TILE = 460;
const CAPTION = 96;
const PAD = 14;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function tile(rec) {
  const img = await sharp(path.join(REPO, rec.path), { failOn: 'none' }).rotate()
    .resize(TILE, TILE, { fit: 'contain', background: { r: 24, g: 24, b: 24 } })
    .jpeg({ quality: 88 }).toBuffer();
  const album = rec.album || rec.path.split('/').slice(-2, -1)[0];
  const svg = Buffer.from(
    `<svg width="${TILE}" height="${CAPTION}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#151515"/>
      <text x="10" y="24" font-family="monospace" font-size="15" fill="#eeeeee">${esc(rec.file.slice(0, 46))}</text>
      <text x="10" y="46" font-family="monospace" font-size="14" fill="#aedf1a">album: ${esc(album)}</text>
      <text x="10" y="67" font-family="monospace" font-size="14" fill="#bbbbbb">${rec.pixelW}x${rec.pixelH}  ${(rec.bytes / 1024).toFixed(0)} KB  ar ${rec.aspect}</text>
      <text x="10" y="87" font-family="monospace" font-size="12" fill="#888888">sha ${esc(rec.sha256.slice(0, 24))}…</text>
    </svg>`);
  return sharp({ create: { width: TILE, height: TILE + CAPTION, channels: 3, background: { r: 21, g: 21, b: 21 } } })
    .composite([{ input: img, top: 0, left: 0 }, { input: svg, top: TILE, left: 0 }])
    .jpeg({ quality: 88 }).toBuffer();
}

async function sheet(id, heading, subheading, paths, extraNote) {
  const tiles = [];
  for (const p of paths) {
    const r = M.get(p);
    if (r) tiles.push(await tile(r));
  }
  if (!tiles.length) return null;
  const cols = tiles.length;
  const HEAD = 78;
  const W = cols * TILE + (cols + 1) * PAD;
  const H = HEAD + TILE + CAPTION + 2 * PAD;
  const header = Buffer.from(
    `<svg width="${W}" height="${HEAD}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#0d0d0d"/>
      <text x="${PAD}" y="30" font-family="monospace" font-size="20" fill="#aedf1a">${esc(id)} — ${esc(heading)}</text>
      <text x="${PAD}" y="54" font-family="monospace" font-size="15" fill="#dddddd">${esc(subheading)}</text>
      ${extraNote ? `<text x="${PAD}" y="72" font-family="monospace" font-size="13" fill="#999999">${esc(extraNote)}</text>` : ''}
    </svg>`);
  const composite = [{ input: header, top: 0, left: 0 }];
  tiles.forEach((t, i) => composite.push({ input: t, top: HEAD + PAD, left: PAD + i * (TILE + PAD) }));
  const buf = await sharp({ create: { width: W, height: H, channels: 3, background: { r: 13, g: 13, b: 13 } } })
    .composite(composite).jpeg({ quality: 86 }).toBuffer();
  const file = path.join(SHEETS, `${id}.jpg`);
  fs.writeFileSync(file, buf);
  return path.relative(REPO, file).split(path.sep).join('/');
}

(async () => {
  fs.rmSync(SHEETS, { recursive: true, force: true });
  fs.mkdirSync(SHEETS, { recursive: true });
  const made = [];

  // 1. Confirmed crops (class D)
  for (const v of crops.dVerified) {
    const g = analysis.groups.find((x) => x.id === v.group);
    made.push(await sheet(`${v.group}-D-crop`, 'CROP / DERIVED (class D)',
      `full-resolution correlation ${v.fullResScore} — right image is a crop of left`,
      [v.source, v.derived],
      `crop region in source: left ${v.region.left}, top ${v.region.top}, ${v.region.width}x${v.region.height}` + (g ? `  |  pHash distance ${g.score}` : '')));
  }

  // 2. Resized / recompressed (class C)
  for (const g of analysis.groups.filter((x) => x.type === 'C')) {
    made.push(await sheet(`${g.id}-C-resized`, 'RESIZED / RECOMPRESSED (class C)',
      `pHash distance ${g.score}, dHash ${g.dhashDist} — ${g.confidence} confidence`,
      g.members, g.note));
  }

  // 3. Pixel-identical (class B) — worth one glance since the bytes differ
  for (const g of analysis.groups.filter((x) => x.type === 'B')) {
    made.push(await sheet(`${g.id}-B-pixel-identical`, 'PIXEL-IDENTICAL, DIFFERENT FILES (class B)',
      'decoded pixels match exactly; only encoding/metadata differs', g.members, g.note));
  }

  // 4. Perceptual pairs whose two hashes disagree — the genuinely ambiguous ones
  const ambiguous = analysis.groups
    .filter((x) => x.type === 'F' && x.dhashDist <= 10)
    .sort((a, b) => a.dhashDist - b.dhashDist);
  for (const g of ambiguous) {
    made.push(await sheet(`${g.id}-F-review`, 'SIMILAR — NEEDS HUMAN REVIEW (class F)',
      `pHash ${g.score} (far) but dHash ${g.dhashDist} (close) — hashes disagree`,
      g.members, 'likely the same scene or a burst frame rather than a duplicate'));
  }

  // 5. Near-miss crop candidates: highest full-res scores that still failed
  const nearMiss = (crops.verified || []).filter((v) => !v.confirmed && v.fullResScore >= 0.85)
    .sort((a, b) => b.fullResScore - a.fullResScore).slice(0, 6);
  for (const [i, v] of nearMiss.entries()) {
    made.push(await sheet(`N${i + 1}-crop-near-miss`, 'CROP CANDIDATE — REJECTED (class F)',
      `full-resolution correlation ${v.fullResScore} (below the 0.93 bar)`,
      [v.source, v.derived], 'thumbnail stage flagged this; full-resolution check says different photographs'));
  }

  const list = made.filter(Boolean);
  fs.writeFileSync(path.join(OUT, 'sheets.json'), JSON.stringify(list, null, 1));
  console.log(`contact sheets written: ${list.length}`);
  list.forEach((f) => console.log('  ' + f));
})();
