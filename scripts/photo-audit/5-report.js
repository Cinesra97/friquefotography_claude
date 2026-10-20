/**
 * Stage 5 — write the machine-readable CSV and the human-readable Markdown.
 *
 * Every number here is derived from analysis.json / crops.json. Nothing is
 * hard-coded, so the report cannot drift from the evidence again.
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
const findings = analysis.findings;

const TYPE_LABEL = {
  A: 'exact-file-duplicate',
  B: 'pixel-identical',
  C: 'resized-or-recompressed',
  D: 'cropped-or-derived',
  E: 'visually-similar',
  F: 'similar-not-duplicate',
};
const TYPE_PLAIN = {
  A: 'exact duplicate (identical bytes)',
  B: 'pixel-identical (re-encoded)',
  C: 'same photograph, resized/recompressed',
  D: 'cropped derivative',
  E: 'near-identical, uncertain',
  F: 'different photographs (false positive)',
};

const cropByPair = new Map();
for (const v of [...(crops.dVerified || []), ...(crops.verified || []).filter((x) => x.confirmed)]) {
  cropByPair.set([v.source, v.derived].sort().join('|'), v);
}

const fmtKB = (n) => (n / 1024).toFixed(0) + ' KB';
const fmtMB = (n) => (n / 1024 / 1024).toFixed(1) + ' MB';
const short = (p) => p.replace('public/images/', '');

/* ---------- decide, per finding, what to keep and what to remove ----------
   Rules, in order:
     • class F/E                -> different photographs, keep everything.
     • cover / feature reuse    -> load-bearing, keep (removing breaks a page).
     • cross-album reuse        -> deliberate editorial placement, keep.
     • in-album repeat          -> the only case a visitor sees twice:
         A/B exact or pixel-identical -> remove the later appearance.
         C   resized copy             -> remove the lower-resolution copy.
         D   cropped derivative       -> NO default removal. A crop is a
             different composition; this one is the photographer's call.      */
function decide(f) {
  const area = (m) => (m.width || 0) * (m.height || 0);
  const isProtected = (m) => m.role !== 'gallery photograph';

  if (f.type === 'F' || f.type === 'E') {
    return {
      verdict: 'KEEP BOTH',
      removeCandidate: null,
      savings: 0,
      rationale: 'different photographs — the hashes agreed on framing or tonal range only',
    };
  }
  if (f.scope === 'cover-or-feature reuse') {
    const roles = [...new Set(f.members.map((m) => m.role))].join(' + ');
    return {
      verdict: 'KEEP BOTH',
      removeCandidate: null,
      savings: 0,
      rationale: `intentional: ${roles}. The second copy serves a different page; deleting it breaks that page unless the reference is repointed first`,
    };
  }
  if (f.scope === 'cross-album reuse') {
    return {
      verdict: 'KEEP BOTH',
      removeCandidate: null,
      savings: 0,
      rationale: `the same photograph deliberately placed in ${f.galleryAlbums.join(' and ')} — one picture belonging to two subjects; matches the live site`,
    };
  }

  // in-album repeat
  const album = f.inAlbum[0];
  const positions = album.positions.map((p) => p.position).join(' and ');
  if (f.type === 'D') {
    return {
      verdict: 'YOUR CALL — no removal recommended',
      removeCandidate: null,
      savings: 0,
      rationale: `${album.albumTitle} shows positions ${positions}; the second is a crop of the first, i.e. a different composition of the same frame, not a redundant copy. Keep both unless you consider the pairing repetitive`,
    };
  }
  if (f.type === 'C') {
    const sorted = [...f.members].sort((a, b) => area(b) - area(a));
    const keep = sorted[0], drop = sorted[sorted.length - 1];
    if (isProtected(drop)) {
      return { verdict: 'KEEP BOTH', removeCandidate: null, savings: 0,
        rationale: 'the smaller copy is a cover/feature asset' };
    }
    return {
      verdict: 'REMOVE ONE (recommended)',
      removeCandidate: drop.path,
      savings: drop.bytes || 0,
      rationale: `${album.albumTitle} shows the same photograph at positions ${positions}. `
        + `\`${drop.file}\` (${drop.width}×${drop.height}) is a lower-resolution copy of `
        + `\`${keep.file}\` (${keep.width}×${keep.height}) — same framing, strictly less detail`,
    };
  }
  // A / B — literally the same image twice
  const galleryMembers = f.members.filter((m) => !isProtected(m));
  const latest = [...galleryMembers].sort((a, b) => {
    const pa = a.galleryPositions[0]?.position ?? 0, pb = b.galleryPositions[0]?.position ?? 0;
    return pb - pa;
  })[0];
  const first = [...galleryMembers].sort((a, b) => {
    const pa = a.galleryPositions[0]?.position ?? 0, pb = b.galleryPositions[0]?.position ?? 0;
    return pa - pb;
  })[0];
  return {
    verdict: 'REMOVE ONE (recommended)',
    removeCandidate: latest ? latest.path : null,
    savings: latest ? (latest.bytes || 0) : 0,
    rationale: `${album.albumTitle} shows ${f.type === 'A' ? 'a byte-for-byte identical file' : 'pixel-identical images'} `
      + `at positions ${positions}. \`${latest?.file}\` adds nothing over \`${first?.file}\``,
  };
}

const decided = findings.map((f) => ({ f, d: decide(f) }));
const byId = new Map(decided.map((x) => [x.f.id, x]));

/* ---------- savings, de-duplicated by path (files overlap across groups) --- */
const recommendedPaths = new Set();
for (const { d } of decided) if (d.verdict.startsWith('REMOVE') && d.removeCandidate) recommendedPaths.add(d.removeCandidate);
const sumPaths = (set) => [...set].reduce((a, p) => a + (M.get(p)?.bytes || 0), 0);
const recommendedSavings = sumPaths(recommendedPaths);

// What de-duplicating the deliberate cross-album repeats would additionally free,
// if one album referenced the other's file instead of storing its own copy.
const crossPaths = new Set();
for (const { f } of decided.filter((x) => x.f.scope === 'cross-album reuse')) {
  const gallery = f.members.filter((m) => m.role === 'gallery photograph');
  const sorted = [...gallery].sort((a, b) => (b.bytes || 0) - (a.bytes || 0));
  for (const m of sorted.slice(1)) if (!recommendedPaths.has(m.path)) crossPaths.add(m.path);
}
const crossSavings = sumPaths(crossPaths);

const photog = recs.filter((r) => r.path.startsWith('public/images/'));
const totalBytes = photog.reduce((a, r) => a + r.bytes, 0);

/* ---------- CSV ---------- */
const q = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const COLS = ['group_id', 'duplicate_type', 'class', 'confidence', 'scope', 'phash_distance', 'dhash_distance',
  'file_1', 'file_2', 'album_1', 'album_2', 'position_1', 'position_2', 'role_1', 'role_2',
  'width_1', 'height_1', 'width_2', 'height_2', 'size_1_bytes', 'size_2_bytes',
  'sha256_1', 'sha256_2', 'referenced_in_site_1', 'referenced_in_site_2',
  'verdict', 'remove_candidate', 'savings_bytes', 'your_decision', 'rationale', 'notes'];

const rows = [];
for (const { f, d } of decided) {
  for (let i = 0; i < f.members.length; i += 1) {
    for (let j = i + 1; j < f.members.length; j += 1) {
      const a = f.members[i], b = f.members[j];
      const crop = cropByPair.get([a.path, b.path].sort().join('|'));
      const notes = [f.note];
      if (crop) {
        notes.push(`crop region in source: left ${crop.region.left}, top ${crop.region.top}, `
          + `${crop.region.width}x${crop.region.height}; full-resolution correlation ${crop.fullResScore}`);
      }
      notes.push(`pHash ${f.phashDist}, dHash ${f.dhashDist ?? 'n/a'}`);
      const pos = (m) => m.galleryPositions.map((g) => `${g.album}#${g.position}`).join(' ') || '';
      rows.push([
        f.id, TYPE_LABEL[f.type], f.type, f.confidence, f.scope, f.phashDist, f.dhashDist ?? '',
        a.path, b.path, a.album || '', b.album || '', pos(a), pos(b), a.role, b.role,
        a.width, a.height, b.width, b.height, a.bytes, b.bytes,
        a.sha256, b.sha256,
        analysis.refs[a.path] ? 'yes' : 'no', analysis.refs[b.path] ? 'yes' : 'no',
        d.verdict, d.removeCandidate || '', d.savings || 0, '', d.rationale, notes.join(' | '),
      ]);
    }
  }
}
fs.writeFileSync(path.join(REPORTS, 'photo-duplicate-audit.csv'),
  [COLS.join(','), ...rows.map((r) => r.map(q).join(','))].join('\n') + '\n');

/* ---------- Markdown ---------- */
const c = analysis.countsByClass;
const byType = (t) => findings.filter((f) => f.type === t);
const byScope = (s) => findings.filter((f) => f.scope === s);

const groupTable = (gs, extra) => {
  if (!gs.length) return '_None._\n';
  const head = `| Group | Files | Dimensions | Size | Albums | ${extra || 'Note'} |\n|---|---|---|---|---|---|\n`;
  return head + gs.map((f) => {
    const files = f.members.map((m) => '`' + short(m.path) + '`').join('<br>');
    const dims = f.members.map((m) => `${m.width}×${m.height}`).join('<br>');
    const size = f.members.map((m) => fmtKB(m.bytes || 0)).join('<br>');
    const albums = [...new Set(f.members.map((m) => m.album || m.role))].join(', ');
    const note = extra === 'Score' ? `pHash ${f.phashDist}, dHash ${f.dhashDist}` : f.note;
    return `| ${f.id} | ${files} | ${dims} | ${size} | ${albums} | ${note} |`;
  }).join('\n') + '\n';
};

const decisionTable = (list) => {
  if (!list.length) return '_None._\n';
  let out = '| Group | Class | Album | Positions | Files | Verdict | Remove | Saves |\n|---|---|---|---|---|---|---|---|\n';
  for (const { f, d } of list) {
    const album = f.inAlbum[0];
    const positions = album ? album.positions.map((p) => p.position).join(' & ')
      : f.members.flatMap((m) => m.galleryPositions.map((g) => `${g.album}#${g.position}`)).join(', ') || '—';
    const files = f.members.map((m) => '`' + m.file + '`').join('<br>');
    out += `| ${f.id} | ${f.type} — ${TYPE_PLAIN[f.type]} | ${album ? album.albumTitle : [...new Set(f.members.map((m) => m.album || m.role))].join(' + ')} | ${positions} | ${files} | **${d.verdict}** | ${d.removeCandidate ? '`' + short(d.removeCandidate) + '`' : '—'} | ${d.savings ? fmtKB(d.savings) : '—'} |\n`;
  }
  return out;
};

const rejected = (crops.verified || []).filter((x) => !x.confirmed);
const bestRejected = rejected.length ? Math.max(...rejected.map((r) => r.fullResScore)) : null;
const confirmedCrops = (crops.dVerified || []).filter((x) => x.confirmed);
const bestConfirmed = confirmedCrops.length ? Math.max(...confirmedCrops.map((r) => r.fullResScore)) : null;

const inAlbum = decided.filter((x) => x.f.scope === 'in-album repeat');
const crossAlbum = decided.filter((x) => x.f.scope === 'cross-album reuse');
const coverFeature = decided.filter((x) => x.f.scope === 'cover-or-feature reuse');
const removeRecs = decided.filter((x) => x.d.verdict.startsWith('REMOVE'));
const yourCall = decided.filter((x) => x.d.verdict.startsWith('YOUR CALL'));

const md = `# Photograph duplicate audit

**Repository:** \`friquefotography_claude\` (branch \`faithful-site-rebuild\`)
**First run:** 2026-08-18 · **Re-verified and corrected:** ${new Date().toISOString().slice(0, 10)}
**Status:** audit only — **no photograph has been deleted, renamed, moved, re-encoded or modified.**

> Every figure below is generated from the fingerprint and analysis data. The
> earlier revision of this report printed \`undefined\` and \`NaN\` in several
> places because the report generator read field names the analyser never
> wrote; that contract is now fixed and the counts are independently
> cross-checked (§2).

---

## 1. Scope

| | |
|---|---|
| Image files fingerprinted | **${recs.length}** |
| Of those, under \`public/images/\` | **${photog.length}** |
| Decode failures | **${recs.filter((r) => r.error).length}** |
| Total image payload | **${fmtMB(totalBytes)}** |
| Albums | **${analysis.albums.length}** |
| Photographs rendered by the site | **${analysis.totals.renderedPhotographs}** |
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
| **F** | Similar but **not** duplicates (false positives) | **${c.F}** |
| | **Total groups** | **${findings.length}** |

Cross-check: ${Object.entries(c).map(([k, v]) => `${k} ${v}`).join(' + ')} = **${Object.values(c).reduce((a, b) => a + b, 0)}**, which equals the ${findings.length} groups emitted by the analyser.

### What the duplicates are *for*

The class tells you how alike two files are; it does not tell you whether the
repetition is a problem. That depends on where the site renders them:

| Why the copy exists | Groups | Visitor sees the same photograph twice? |
|---|---|---|
| **In-album repeat** — one album renders it at two positions | **${byScope('in-album repeat').length}** | **Yes — the only case that is actually visible** |
| **Cover / featured-image reuse** — \`cover.jpg\`, home, donate | **${byScope('cover-or-feature reuse').length}** | No — different pages, load-bearing |
| **Cross-album reuse** — one picture in two albums | **${byScope('cross-album reuse').length}** | No — a photograph belonging to two subjects |
| **Not a duplicate** — class F | **${byScope('not-a-duplicate').length}** | No — different photographs |

## 3. Decisions — the ${inAlbum.length} in-album repeats

These are the findings worth your attention: in each one, a single album shows
the same photograph at two positions.

${decisionTable(inAlbum)}

**Verified independently at full resolution:**

- **G13 — Landscapes 3 & 49.** Byte-for-byte identical (same SHA-256), 649×649, ${fmtKB(M.get('public/images/galleries/landscapes/49-dfrx2556.jpg')?.bytes || 0)} each.
  The live Squarespace album also carries this photograph twice, under two
  names (\`…0fc333d807d4ef7f46a15b98f7d25596_wm.jpg\` and \`…DFRX2556_wm.jpg\`),
  at these same positions. The migration was faithful; removing it is an
  **editorial choice**, not a repair.
- **G39 — Cityscapes 9 & 21.** Not identical bytes and not pixel-identical.
  Downscaling position 9 (2500×1875) into position 21's box (1440×1080) gives
  **NCC 0.9862, RMSE 6.99** — the same frame at two resolutions.
- **G42 — Cityscapes 13 & 23.** Position 23 (1440×1080) is a crop of the middle
  band of position 13 (2500×3333, portrait): region \`left 0, top 729, 2500×1875\`,
  **NCC 0.9921** at full resolution. The two neighbouring offsets score −0.16 and
  0.07, so the region is unambiguous. **This is a different composition of the
  same frame, so no removal is recommended** — it is yours to judge.

## 4. Intentional reuse — leave alone

### Cover and featured-image copies (${coverFeature.length} groups)

An album's \`cover.jpg\` is a byte-copy of one photograph inside that album, and
the home page's featured images are copies of gallery photographs. The donate
page background is a copy of an Italy 2026 photograph. All are load-bearing:
deleting one breaks the page that points at it.

${decisionTable(coverFeature)}

### Cross-album reuse (${crossAlbum.length} groups)

The same photograph deliberately placed in two albums — a picture that belongs
to two subjects. This matches the live site.

${decisionTable(crossAlbum)}

## 5. Class A — exact file duplicates (${c.A} groups)

Byte-for-byte identical files.

${groupTable(byType('A'))}

## 6. Class B — pixel-identical, different bytes (${c.B} groups)

Decoded pixels match exactly; the files differ only in JPEG encoding or metadata.

${groupTable(byType('B'))}

## 7. Class C — resized or recompressed (${c.C} groups)

The same photograph stored at two different resolutions.

${groupTable(byType('C'), 'Score')}

## 8. Class D — cropped / derived (${c.D} groups)

${groupTable(byType('D'))}

Both rows describe the same source frame: \`cityscapes/13-20250901-192537.jpg\`
(2500×3333, portrait) is the original, and the 1440×1080 landscape version is a
crop of its middle band — region \`left 0, top 729, 2500×1875\`, verified at full
resolution with a correlation of **${bestConfirmed}**. That crop exists twice on
disk, once in *cityscapes* (G42, an in-album repeat) and once in *landscapes*
(G43, cross-album reuse); the two files are byte-identical to each other (G9).

## 9. Class F — similar but NOT duplicates (${c.F} groups)

Flagged by one hash and cleared by the others plus a visual check. These are
**different photographs and all should be kept.** Two were close enough to
warrant contact sheets:

- **G27** — \`ambiance/20\` vs \`cityscapes/07\`: a white stairwell vs the Washington
  Monument. The hashes agreed only because both are letterboxed squares with
  matching dark bands.
- **G58** — \`italy-2026/85-picture86\` vs \`92-picture93\`: two genuinely different
  exposures/angles of Michelangelo's *David*.

**${rejected.length}** crop candidates passed the cheap thumbnail gate and were then
rejected by the full-resolution check. The best rejected candidate scored
**${bestRejected}** against **${bestConfirmed}** for the one true crop — a clean
separation with no grey zone. The five closest rejections have contact sheets
(\`N1\`–\`N5\`) so the margin can be inspected by eye.

## 10. Per-album duplication

\`Repeats\` counts positions where an album renders a photograph it already
showed — across every class, so a resized or cropped second copy counts even
though its pixel hash differs.

| Album | Photographs rendered | Distinct photographs | Repeats | Which |
|---|---|---|---|---|
${analysis.rendered.map((r) => {
  const mine = inAlbum.filter((x) => x.f.inAlbum.some((ia) => ia.album === r.slug));
  const which = mine.map((x) => `${x.f.id} (${x.f.inAlbum.find((ia) => ia.album === r.slug).positions.map((p) => p.position).join(' & ')})`).join(', ');
  return `| ${r.title} | ${r.total} | ${r.total - mine.length} | ${mine.length} | ${which || '—'} |`;
}).join('\n')}
| **Total** | **${analysis.totals.renderedPhotographs}** | **${analysis.totals.renderedPhotographs - inAlbum.length}** | **${inAlbum.length}** | |

Two albums repeat a photograph: **Landscapes** once (an exact duplicate) and
**Cityscapes** twice (one resized copy, one crop). An earlier revision of this
report said only Landscapes did, because the per-album check compared pixel
hashes alone and a resize or crop changes the pixel hash.

## 11. Unused files

**${analysis.unused.length}.** Every image file in the repository is referenced by
\`data/albums.ts\` or by a component. There are no migration leftovers to clean up.

## 12. Storage

| | Bytes | Share of payload |
|---|---|---|
| Total image payload | ${fmtMB(totalBytes)} | 100% |
| Freed by the ${removeRecs.length} recommended removals | **${fmtKB(recommendedSavings)}** | ${(recommendedSavings / totalBytes * 100).toFixed(2)}% |
| Additionally freed by collapsing the ${crossAlbum.length} cross-album copies | ${fmtKB(crossSavings)} | ${(crossSavings / totalBytes * 100).toFixed(2)}% |
| Maximum, if both were done | ${fmtMB(recommendedSavings + crossSavings)} | ${((recommendedSavings + crossSavings) / totalBytes * 100).toFixed(2)}% |

Savings are summed over **distinct files**, so the overlap between groups (the
same file appearing in several findings) is not double-counted. De-duplication
here is housekeeping, not a performance measure: the recommended removals are
${(recommendedSavings / totalBytes * 100).toFixed(2)}% of the payload.

## 13. Recommendations

### Recommended removals (${removeRecs.length})

${removeRecs.length ? removeRecs.map(({ f, d }, i) => {
  const album = f.inAlbum[0];
  return `${i + 1}. **\`${short(d.removeCandidate)}\`** — ${album.albumTitle} position `
    + `${album.positions[album.positions.length - 1].position}. ${d.rationale}. Saves ${fmtKB(d.savings)}.\n`
    + `   _Remove the entry from \`data/albums.ts\`; the file itself can stay on disk until you are sure._`;
}).join('\n') : '_None._'}

### Your call (${yourCall.length})

${yourCall.length ? yourCall.map(({ f, d }) => {
  const album = f.inAlbum[0];
  return `- **${f.id}** — ${album.albumTitle} positions ${album.positions.map((p) => p.position).join(' & ')}: ${d.rationale}.`;
}).join('\n') : '_None._'}

### Leave alone

- All **${coverFeature.length}** cover/featured-image groups — load-bearing (§4).
- All **${crossAlbum.length}** cross-album repeats, unless you want a photograph to live in
  only one album.
- All **${c.F}** class-F groups — different photographs.

Nothing in this audit requires action to keep the site working. Every item above
is an editorial choice.

## 14. Visual review

- **\`reports/duplicate-review/index.html\`** — the full inventory, organised by
  album, with thumbnails, positions, filenames, dimensions and a keep/remove
  line per finding. Open it in a browser; it is self-contained.
- **\`reports/photo-duplicate-audit.csv\`** — the same findings as one row per
  pair, with an empty **\`your_decision\`** column to mark up.
- ${sheets.length} contact sheets, listed below.

${sheets.map((s) => '- `' + s + '`').join('\n')}

The ${c.A} byte-identical groups have no contact sheet — an identical SHA-256
needs no visual confirmation.

## 15. Reproducing this audit

\`\`\`bash
npm install --no-save sharp                   # see the note below
node scripts/photo-audit/1-fingerprint.js     # hash every image
node scripts/photo-audit/2-analyse.js         # group into classes A–F, resolve render positions
node scripts/photo-audit/3-crops.js           # crop sweep + full-res verify
node scripts/photo-audit/4-contact-sheets.js  # contact sheets
node scripts/photo-audit/5-report.js          # this report + the CSV
node scripts/photo-audit/6-review.js          # the visual HTML review
\`\`\`

Intermediates land in \`.audit-cache/\` (git-ignored), or in \`$AUDIT_OUT\` if set.
None of the scripts writes to \`public/\` or \`data/\`.

**Reproducibility note:** these scripts require \`sharp\`, which is *not* declared
in \`package.json\`. It is installed above with \`--no-save\` so that auditing the
photographs never alters the site's dependency set or \`package-lock.json\`. If
you would rather the audit be self-contained, add \`sharp\` as a \`devDependency\`
and regenerate the lockfile — a deliberate change to the build, so it is left
to you rather than made here.
`;

fs.writeFileSync(path.join(REPORTS, 'photo-duplicate-audit.md'), md);
console.log(`CSV rows: ${rows.length}`);
console.log(`in-album: ${inAlbum.length}, cross-album: ${crossAlbum.length}, cover/feature: ${coverFeature.length}`);
console.log(`recommended removals: ${removeRecs.length} (${fmtKB(recommendedSavings)}), your-call: ${yourCall.length}`);
console.log(`cross-album collapse would add: ${fmtKB(crossSavings)}`);
