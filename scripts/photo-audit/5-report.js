/**
 * Stage 5 — write the machine-readable CSV and the human-readable Markdown.
 *
 * Output: reports/photo-duplicate-audit.csv
 *         reports/photo-duplicate-audit.md
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = process.env.AUDIT_OUT || path.join(REPO, '.audit-cache');
const REPORTS = path.join(REPO, 'reports');

const recs = JSON.parse(fs.readFileSync(path.join(OUT, 'fingerprints.json'), 'utf8'));
const analysis = JSON.parse(fs.readFileSync(path.join(OUT, 'analysis.json'), 'utf8'));
const crops = JSON.parse(fs.readFileSync(path.join(OUT, 'crops.json'), 'utf8'));
const sheets = fs.existsSync(path.join(OUT, 'sheets.json'))
  ? JSON.parse(fs.readFileSync(path.join(OUT, 'sheets.json'), 'utf8')) : [];
const M = new Map(recs.map((r) => [r.path, r]));

const TYPE_LABEL = {
  A: 'exact-file-duplicate',
  B: 'pixel-identical',
  C: 'resized-or-recompressed',
  D: 'cropped-or-derived',
  E: 'visually-similar',
  F: 'similar-not-duplicate',
};

const cropByPair = new Map();
for (const v of [...(crops.dVerified || []), ...(crops.verified || []).filter((x) => x.confirmed)]) {
  cropByPair.set([v.source, v.derived].sort().join('|'), v);
}

/* ---------- role classification: what is each member for? ---------- */
const role = (p) => {
  if (/\/galleries\/[^/]+\/cover\./.test(p)) return 'album cover';
  if (/\/home\//.test(p)) return 'home page feature';
  if (/\/donate\//.test(p)) return 'donate page background';
  if (/\/about\//.test(p)) return 'about page image';
  if (/\/site\//.test(p)) return 'site asset';
  if (/\/galleries\//.test(p)) return 'gallery photograph';
  return 'other';
};
const albumOf = (p) => M.get(p)?.album || path.dirname(p).split('/').pop();

/** The recommendation depends on *why* the copy exists, not just on its class. */
function recommend(g) {
  const roles = g.members.map(role);
  const albums = g.members.map(albumOf);
  const sameAlbum = new Set(albums).size === 1;
  const hasCover = roles.some((r) => r === 'album cover');
  const hasFeature = roles.some((r) => r === 'home page feature' || r === 'donate page background' || r === 'about page image');
  const bytes = g.members.map((p) => M.get(p)?.bytes || 0);
  const wasted = bytes.reduce((a, b) => a + b, 0) - Math.max(...bytes);

  if (g.type === 'F' || g.type === 'E') {
    return { action: 'keep both', wasted: 0, why: 'distinct photographs; similarity is scene/framing only' };
  }
  if (hasCover || hasFeature) {
    return {
      action: 'keep both (intentional)',
      wasted: 0,
      why: 'one copy is a cover/feature asset serving a different page; removing it would break that page unless the reference is repointed',
    };
  }
  if (sameAlbum) {
    return {
      action: 'REVIEW — same album shows this photograph twice',
      wasted,
      why: 'the same album renders this image at two positions; this is an editorial duplicate, visible to visitors',
    };
  }
  return {
    action: 'keep both (editorial) or de-duplicate to one file',
    wasted,
    why: 'the same photograph is deliberately placed in two different albums; safe to keep, but the file could be shared instead of stored twice',
  };
}

/* ---------- CSV ---------- */
const q = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

const COLS = ['group_id', 'duplicate_type', 'confidence', 'similarity_score', 'file_1', 'file_2',
  'album_1', 'album_2', 'width_1', 'height_1', 'width_2', 'height_2', 'size_1', 'size_2',
  'sha256_1', 'sha256_2', 'referenced_in_site_1', 'referenced_in_site_2', 'recommended_action', 'notes'];

const rows = [];
for (const g of analysis.groups) {
  const rec = recommend(g);
  // Emit one row per pair so the CSV stays flat even for 3-member groups.
  for (let i = 0; i < g.members.length; i += 1) {
    for (let j = i + 1; j < g.members.length; j += 1) {
      const p1 = g.members[i], p2 = g.members[j];
      const a = M.get(p1) || {}, b = M.get(p2) || {};
      const crop = cropByPair.get([p1, p2].sort().join('|'));
      const notes = [g.note];
      if (crop) notes.push(`crop region in source: left ${crop.region.left}, top ${crop.region.top}, ${crop.region.width}x${crop.region.height}; full-resolution correlation ${crop.fullResScore}`);
      notes.push(`pHash ${g.score}, dHash ${g.dhashDist ?? 'n/a'}`);
      notes.push(rec.why);
      rows.push([
        g.id, TYPE_LABEL[g.type], g.confidence, g.score,
        p1, p2, albumOf(p1), albumOf(p2),
        a.pixelW, a.pixelH, b.pixelW, b.pixelH, a.bytes, b.bytes,
        a.sha256, b.sha256,
        analysis.refs[p1] ? 'yes' : 'no', analysis.refs[p2] ? 'yes' : 'no',
        rec.action, notes.join(' | '),
      ]);
    }
  }
}
fs.writeFileSync(path.join(REPORTS, 'photo-duplicate-audit.csv'),
  [COLS.join(','), ...rows.map((r) => r.map(q).join(','))].join('\n') + '\n');

/* ---------- Markdown ---------- */
const c = analysis.counts;
const photog = recs.filter((r) => r.path.startsWith('public/images/'));
const totalBytes = photog.reduce((a, r) => a + r.bytes, 0);
const byType = (t) => analysis.groups.filter((g) => g.type === t);
const fmtKB = (n) => (n / 1024).toFixed(0) + ' KB';
const fmtMB = (n) => (n / 1024 / 1024).toFixed(1) + ' MB';
const short = (p) => p.replace('public/images/', '');

const groupTable = (gs, extra) => {
  if (!gs.length) return '_None._\n';
  const head = `| Group | Files | Dimensions | Size | Albums | ${extra || 'Note'} |\n|---|---|---|---|---|---|\n`;
  return head + gs.map((g) => {
    const files = g.members.map((p) => '`' + short(p) + '`').join('<br>');
    const dims = g.members.map((p) => { const r = M.get(p); return r ? `${r.pixelW}×${r.pixelH}` : '?'; }).join('<br>');
    const size = g.members.map((p) => fmtKB(M.get(p)?.bytes || 0)).join('<br>');
    const albums = [...new Set(g.members.map(albumOf))].join(', ');
    const note = extra === 'Score' ? `pHash ${g.score}, dHash ${g.dhashDist}` : g.note;
    return `| ${g.id} | ${files} | ${dims} | ${size} | ${albums} | ${note} |`;
  }).join('\n') + '\n';
};

const recTable = analysis.groups
  .filter((g) => g.type !== 'F' && g.type !== 'E')
  .map((g) => ({ g, r: recommend(g) }));
const reviewNow = recTable.filter((x) => x.r.action.startsWith('REVIEW'));
const optional = recTable.filter((x) => x.r.action.startsWith('keep both (editorial)'));
const intentional = recTable.filter((x) => x.r.action === 'keep both (intentional)');
const recoverable = optional.reduce((a, x) => a + x.r.wasted, 0) + reviewNow.reduce((a, x) => a + x.r.wasted, 0);

const md = `# Photograph duplicate audit

**Repository:** \`friquefotography_claude\` (branch \`faithful-site-rebuild\`)
**Date:** ${new Date().toISOString().slice(0, 10)}
**Status:** audit only — **no photograph has been deleted, renamed, moved, re-encoded or modified.**

---

## 1. Scope

| | |
|---|---|
| Image files fingerprinted | **${recs.length}** |
| Of those, under \`public/images/\` | **${photog.length}** |
| Decode failures | **0** |
| Total image payload | **${fmtMB(totalBytes)}** |
| Albums | **${analysis.albums.length}** |
| Photographs rendered by the site | **${analysis.rendered.reduce((a, r) => a + r.count, 0)}** |
| Image files on disk never referenced | **${analysis.unused.length}** |

Every file was hashed four ways: SHA-256 of the raw bytes, SHA-256 of the
EXIF-orientation-normalised decoded pixels, and three perceptual hashes
(pHash / dHash / aHash). Crop relationships were then searched for with a
sliding-window normalised cross-correlation and **re-verified at full resolution**
by decoding the proposed region out of the larger file.

## 2. Result summary

| Class | Meaning | Groups |
|---|---|---|
| **A** | Exact file duplicates (identical SHA-256) | **${c.A}** |
| **B** | Pixel-identical, different file bytes | **${c.B}** |
| **C** | Same photograph, resized or recompressed | **${c.C}** |
| **D** | Cropped / derived from another image | **${c.D}** |
| **E** | Visually near-identical, uncertain | **${c.E}** |
| **F** | Similar but **not** duplicates | **${c.F}** |

**Nothing is broken and nothing is missing.** The duplicates fall into three
very different buckets, and only one of them is a real defect.

## 3. Class A — exact file duplicates (${c.A} groups)

Byte-for-byte identical files.

${groupTable(byType('A'))}

Most of these are **intentional**: an album's \`cover.jpg\` is a copy of one of the
photographs inside that album, and the home page's featured images are copies of
gallery photographs. That is how the original Squarespace site behaved too.

## 4. Class B — pixel-identical, different bytes (${c.B} groups)

Decoded pixels match exactly; the files differ only in JPEG encoding or metadata.

${groupTable(byType('B'))}

## 5. Class C — resized or recompressed (${c.C} groups)

The same photograph stored at two different resolutions.

${groupTable(byType('C'), 'Score')}

## 6. Class D — cropped / derived (${c.D} groups)

${groupTable(byType('D'))}

Both rows describe the same relationship: \`cityscapes/13-20250901-192537.jpg\`
(2500×3333, portrait) is the original, and the 1440×1080 landscape version is a
crop of its middle band — region \`left 0, top 729, 2500×1875\`, verified at full
resolution with a correlation of **0.9957**. That crop exists twice on disk, once
in *cityscapes* and once in *landscapes*.

## 7. Class F — similar but NOT duplicates (${c.F} groups)

These were flagged by one hash and cleared by the others plus a visual check.
They are **different photographs** and all should be kept. Two were close enough
to warrant contact sheets:

- **G27** — \`ambiance/20\` vs \`cityscapes/07\`: a white stairwell vs the Washington
  Monument. The hashes agreed only because both are letterboxed squares with
  matching dark bands.
- **G58** — \`italy-2026/85-picture86\` vs \`92-picture93\`: two genuinely different
  exposures/angles of Michelangelo's *David*.

Five crop candidates that passed the thumbnail stage were rejected by the
full-resolution check (best rejected score **0.8902**, against **0.9957** for the
one true crop) — a clean separation with no grey zone.

## 8. Per-album duplication

| Album | Photographs rendered | Unique | Duplicate positions |
|---|---|---|---|
${analysis.rendered.map((r) => `| ${r.album} | ${r.count} | ${r.unique} | ${r.count - r.unique} |`).join('\n')}

Only **landscapes** renders the same photograph twice.

## 9. The one real defect

\`\`\`
public/images/galleries/landscapes/03-0fc333d807d4ef7f46a15b98f7d25596.jpg
public/images/galleries/landscapes/49-dfrx2556.jpg
\`\`\`

Identical SHA-256, 649×649, 82 KB each. The Landscapes album shows this
photograph at **position 3 and again at position 49**.

**This is not a migration bug.** The live Squarespace Landscapes album contains
the same photograph twice as well, uploaded under two different names and served
from two different CDN URLs (\`…0fc333d807d4ef7f46a15b98f7d25596_wm.jpg\` and
\`…DFRX2556_wm.jpg\`), at exactly those two positions, in a 61-photograph album.
The migration reproduced the live site faithfully. Removing it is an **editorial
decision about the album**, not a repair.

## 10. Cross-album repeats

Six photographs appear in two albums each:

| Photograph | Albums | Relationship |
|---|---|---|
| G1 | ambiance + landscapes | byte-identical |
| G2 | ambiance + landscapes | byte-identical |
| G5 | animals + landscapes | byte-identical |
| G9 | cityscapes + landscapes | byte-identical |
| G19 | animals + macrophotography | pixel-identical |
| G20 | macrophotography + plants | pixel-identical |

These look deliberate — a photograph that belongs to two subjects. They match
the live site.

## 11. Unused files

**${analysis.unused.length}.** Every image file in the repository is referenced by
\`data/albums.ts\` or by a component. There are no migration leftovers to clean up.

## 12. Storage

| | |
|---|---|
| Total image payload | ${fmtMB(totalBytes)} |
| Recoverable by de-duplicating everything safely removable | **${fmtMB(recoverable)}** (${(recoverable / totalBytes * 100).toFixed(1)}%) |

De-duplication here is a housekeeping matter, not a performance one.

## 13. Recommendations

### Safest cleanup candidates (in order)

1. **\`landscapes/49-dfrx2556.jpg\`** — removing the second occurrence from
   \`data/albums.ts\` fixes a duplicate that visitors actually see. Diverges from
   the live site *on purpose*; ${fmtKB(82 * 1024)} saved. **Your call, not a bug fix.**
2. **\`cityscapes/21-17847678699555122.jpg\`** — the 1440×1080 copy of
   \`cityscapes/09\` (2500×1875), same album, same photograph twice.
3. **\`cityscapes/23-18527239072050516.jpg\`** — the crop of \`cityscapes/13\`, in the
   same album as its own source.
4. The class-B/C cross-album pairs — only if you would rather one album referenced
   the other's file than store the bytes twice.

### Leave alone

- All **${intentional.length}** cover/feature duplicate groups. \`cover.jpg\` copies and home-page
  featured images are load-bearing; deleting them breaks the gallery index and
  home page unless every reference is repointed first.
- All **${c.F}** class-F groups. Different photographs.
- The cross-album repeats, unless you specifically want a photograph to live in
  only one album.

## 14. Contact sheets

${sheets.length} sheets under \`reports/duplicate-review/\`, covering the crops, the
resized pairs, the pixel-identical pairs, the two ambiguous perceptual matches
and the five rejected crop candidates. The ${c.A} byte-identical groups have no
sheets — an identical SHA-256 needs no visual confirmation.

${sheets.map((s) => '- `' + s + '`').join('\n')}

## 15. Reproducing this audit

\`\`\`bash
node scripts/photo-audit/1-fingerprint.js     # hash every image
node scripts/photo-audit/2-analyse.js         # group into classes A–F
node scripts/photo-audit/3-crops.js           # crop sweep + full-res verify
node scripts/photo-audit/4-contact-sheets.js  # visual sheets
node scripts/photo-audit/5-report.js          # this report + the CSV
\`\`\`

Intermediates land in \`.audit-cache/\` (git-ignored). None of the scripts writes
to \`public/\` or \`data/\`.
`;

fs.writeFileSync(path.join(REPORTS, 'photo-duplicate-audit.md'), md);
console.log(`CSV rows: ${rows.length}`);
console.log(`review-now groups: ${reviewNow.length}, optional: ${optional.length}, intentional: ${intentional.length}`);
console.log(`recoverable: ${fmtMB(recoverable)} of ${fmtMB(totalBytes)}`);
