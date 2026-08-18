/**
 * Stage 3 — broad crop sweep plus full-resolution verification.
 *
 * The perceptual pass in stage 2 only looks for crops among cover/home/about/
 * donate assets. This stage sweeps every photography pair through a cheap
 * colour gate and runs the sliding-window correlation on whatever survives, so
 * a crop hiding between two ordinary gallery photographs is still caught.
 *
 * Every surviving candidate is then re-verified by decoding the proposed crop
 * region from the source at real resolution and comparing it with the smaller
 * file, which is far stricter than the 64x64 thumbnail search.
 *
 * Output: <out>/crops.json    (no repository files are modified)
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = process.env.AUDIT_OUT || path.join(REPO, '.audit-cache');
const recs = JSON.parse(fs.readFileSync(path.join(OUT, 'fingerprints.json'), 'utf8'));
const analysis = JSON.parse(fs.readFileSync(path.join(OUT, 'analysis.json'), 'utf8'));

const photography = recs.filter((r) => r.path.startsWith('public/images/') && !/public\/images\/site\//.test(r.path));

const grey = (r) => Buffer.from(r.grey64, 'base64');

function sample(g, x0, y0, w, h, n) {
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
  for (let i = 0; i < n; i += 1) { const x = a[i] - ma, y = b[i] - mb; num += x * y; da += x * x; db += y * y; }
  return da && db ? num / Math.sqrt(da * db) : 0;
}
function bestCrop(A, B) {
  const ga = grey(A), gb = grey(B);
  const target = sample(gb, 0, 0, 64, 64, 12);
  const arA = A.pixelW / A.pixelH, arB = B.pixelW / B.pixelH;
  let best = -1, box = null;
  for (const scale of [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.5, 0.4]) {
    let w, h;
    if (arB >= arA) { w = 64 * scale; h = w / (arB / arA); } else { h = 64 * scale; w = h * (arB / arA); }
    if (w > 64.01 || h > 64.01 || w < 6 || h < 6) continue;
    const steps = 8;
    for (let sy = 0; sy <= steps; sy += 1) {
      for (let sx = 0; sx <= steps; sx += 1) {
        const x0 = ((64 - w) * sx) / steps, y0 = ((64 - h) * sy) / steps;
        const s = ncc(sample(ga, x0, y0, w, h, 12), target);
        if (s > best) { best = s; box = { x0, y0, w, h }; }
      }
    }
  }
  return { score: best, box };
}

/** Decode the proposed region from the source at real resolution and compare. */
async function verify(A, B, box) {
  const left = Math.max(0, Math.round((box.x0 / 64) * A.pixelW));
  const top = Math.max(0, Math.round((box.y0 / 64) * A.pixelH));
  const width = Math.min(A.pixelW - left, Math.max(8, Math.round((box.w / 64) * A.pixelW)));
  const height = Math.min(A.pixelH - top, Math.max(8, Math.round((box.h / 64) * A.pixelH)));
  const N = 96;
  const cropBuf = await sharp(path.join(REPO, A.path), { failOn: 'none' }).rotate()
    .extract({ left, top, width, height }).greyscale().resize(N, N, { fit: 'fill' }).raw().toBuffer();
  const refBuf = await sharp(path.join(REPO, B.path), { failOn: 'none' }).rotate()
    .greyscale().resize(N, N, { fit: 'fill' }).raw().toBuffer();
  const a = Float64Array.from(cropBuf), b = Float64Array.from(refBuf);
  return { score: +ncc(a, b).toFixed(4), region: { left, top, width, height } };
}

(async () => {
  // colour gate across every photography pair
  const sig = new Map(photography.map((r) => [r.path, r.colourSig.split(',').map(Number)]));
  const candidates = [];
  for (let i = 0; i < photography.length; i += 1) {
    for (let j = i + 1; j < photography.length; j += 1) {
      const A = photography[i], B = photography[j];
      if (Math.abs(A.aspect - B.aspect) < 0.02) continue;      // same aspect -> handled by the perceptual pass
      const s1 = sig.get(A.path), s2 = sig.get(B.path);
      let diff = 0;
      for (let k = 0; k < s1.length; k += 1) diff += Math.abs(s1[k] - s2[k]);
      if (diff / s1.length > 5) continue;                       // colours too different to be a crop
      candidates.push([A, B]);
    }
  }
  console.log(`colour gate: ${candidates.length} cross-aspect pairs to test for crops`);

  const hits = [];
  let n = 0;
  for (const [A, B] of candidates) {
    const big = (A.pixelW * A.pixelH) >= (B.pixelW * B.pixelH) ? A : B;
    const small = big === A ? B : A;
    const c = bestCrop(big, small);
    if (c.score >= 0.90) hits.push({ source: big, derived: small, thumbScore: +c.score.toFixed(4), box: c.box });
    n += 1;
    if (n % 2000 === 0) console.log(`  ${n}/${candidates.length}`);
  }
  console.log(`thumbnail stage: ${hits.length} candidate crop relationships`);

  // full-resolution verification
  const verified = [];
  for (const h of hits) {
    try {
      const v = await verify(h.source, h.derived, h.box);
      verified.push({
        source: h.source.path, derived: h.derived.path,
        sourceDims: `${h.source.pixelW}x${h.source.pixelH}`, derivedDims: `${h.derived.pixelW}x${h.derived.pixelH}`,
        thumbScore: h.thumbScore, fullResScore: v.score, region: v.region,
        confirmed: v.score >= 0.93,
      });
    } catch (e) { verified.push({ source: h.source.path, derived: h.derived.path, error: String(e.message).slice(0, 120) }); }
  }

  // Re-verify the class-D groups stage 2 already proposed.
  const dGroups = analysis.groups.filter((g) => g.type === 'D');
  const dVerified = [];
  for (const g of dGroups) {
    const [p1, p2] = g.members;
    const A = recs.find((r) => r.path === p1), B = recs.find((r) => r.path === p2);
    const big = (A.pixelW * A.pixelH) >= (B.pixelW * B.pixelH) ? A : B;
    const small = big === A ? B : A;
    const c = bestCrop(big, small);
    const v = await verify(big, small, c.box);
    dVerified.push({ group: g.id, source: big.path, derived: small.path, thumbScore: +c.score.toFixed(4), fullResScore: v.score, confirmed: v.score >= 0.93, region: v.region });
  }

  fs.writeFileSync(path.join(OUT, 'crops.json'), JSON.stringify({ verified, dVerified }, null, 1));
  console.log('\n=== full-resolution verification of sweep hits ===');
  verified.sort((a, b) => (b.fullResScore || 0) - (a.fullResScore || 0))
    .forEach((v) => console.log(`  ${v.confirmed ? 'CONFIRMED' : 'rejected '} thumb=${v.thumbScore} fullRes=${v.fullResScore}  ${v.derived.replace('public/images/', '')} <- crop of <- ${v.source.replace('public/images/', '')}`));
  console.log('\n=== class-D groups from stage 2, re-verified at full resolution ===');
  dVerified.forEach((v) => console.log(`  ${v.group} ${v.confirmed ? 'CONFIRMED' : 'REJECTED'} thumb=${v.thumbScore} fullRes=${v.fullResScore}  ${v.derived.replace('public/images/', '')} <- ${v.source.replace('public/images/', '')}`));
})();
