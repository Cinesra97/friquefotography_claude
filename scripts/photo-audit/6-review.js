/**
 * Stage 6 — build the self-contained visual review.
 *
 * Writes reports/duplicate-review/index.html: every finding as a card with
 * embedded thumbnails, album, rendered position, original filename, dimensions,
 * the evidence, and an explicit keep/remove recommendation. Organised by album,
 * with the in-album repeats (the only ones a visitor sees twice) called out
 * first. Decisions can be ticked in the browser and copied back out as text.
 *
 * Reads nothing but the audit cache and public/images. Writes only into
 * reports/duplicate-review/.
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = process.env.AUDIT_OUT || path.join(REPO, '.audit-cache');
const DEST = path.join(REPO, 'reports', 'duplicate-review');

const analysis = JSON.parse(fs.readFileSync(path.join(OUT, 'analysis.json'), 'utf8'));
const crops = JSON.parse(fs.readFileSync(path.join(OUT, 'crops.json'), 'utf8'));
const findings = analysis.findings;

const cropByPair = new Map();
for (const v of [...(crops.dVerified || []), ...(crops.verified || []).filter((x) => x.confirmed)]) {
  cropByPair.set([v.source, v.derived].sort().join('|'), v);
}

const TYPE_PLAIN = {
  A: 'Exact duplicate — identical bytes',
  B: 'Pixel-identical — re-encoded, same pixels',
  C: 'Same photograph, resized / recompressed',
  D: 'Cropped derivative — different composition',
  E: 'Near-identical, uncertain',
  F: 'Different photographs — false positive',
};
const SCOPE_PLAIN = {
  'in-album repeat': 'One album shows this photograph twice',
  'cover-or-feature reuse': 'Cover / featured-image copy',
  'cross-album reuse': 'Same photograph in two albums',
  'not-a-duplicate': 'Not a duplicate',
  other: 'Other',
};

const fmtKB = (n) => (n / 1024).toFixed(0) + ' KB';
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/* ---------- thumbnails ---------- */
const thumbCache = new Map();
async function thumb(relPath, width) {
  const key = relPath + '@' + width;
  if (thumbCache.has(key)) return thumbCache.get(key);
  const abs = path.join(REPO, relPath);
  const buf = await sharp(abs).rotate()
    .resize({ width, withoutEnlargement: true })
    .jpeg({ quality: 72, mozjpeg: true })
    .toBuffer();
  const uri = 'data:image/jpeg;base64,' + buf.toString('base64');
  thumbCache.set(key, uri);
  return uri;
}

/* ---------- the same decision rules as stage 5 ---------- */
function decide(f) {
  const area = (m) => (m.width || 0) * (m.height || 0);
  const isProtected = (m) => m.role !== 'gallery photograph';
  if (f.type === 'F' || f.type === 'E') {
    return { verdict: 'KEEP BOTH', cls: 'keep', removeCandidate: null, savings: 0,
      rationale: 'Different photographs — the hashes agreed on framing or tonal range only.' };
  }
  if (f.scope === 'cover-or-feature reuse') {
    const roles = [...new Set(f.members.map((m) => m.role))].join(' + ');
    return { verdict: 'KEEP BOTH', cls: 'keep', removeCandidate: null, savings: 0,
      rationale: `Intentional: ${roles}. The second copy serves a different page; deleting it breaks that page unless the reference is repointed first.` };
  }
  if (f.scope === 'cross-album reuse') {
    return { verdict: 'KEEP BOTH', cls: 'keep', removeCandidate: null, savings: 0,
      rationale: `Deliberately placed in ${f.galleryAlbums.join(' and ')} — one photograph belonging to two subjects. Matches the live site.` };
  }
  const album = f.inAlbum[0];
  const positions = album.positions.map((p) => p.position).join(' and ');
  if (f.type === 'D') {
    return { verdict: 'YOUR CALL — no removal recommended', cls: 'decide', removeCandidate: null, savings: 0,
      rationale: `${album.albumTitle} shows positions ${positions}. The second is a crop of the first — a different composition of the same frame, not a redundant copy. Keep both unless you find the pairing repetitive.` };
  }
  if (f.type === 'C') {
    const sorted = [...f.members].sort((a, b) => area(b) - area(a));
    const keep = sorted[0], drop = sorted[sorted.length - 1];
    if (isProtected(drop)) {
      return { verdict: 'KEEP BOTH', cls: 'keep', removeCandidate: null, savings: 0,
        rationale: 'The smaller copy is a cover/feature asset.' };
    }
    return { verdict: 'REMOVE ONE (recommended)', cls: 'remove', removeCandidate: drop.path, savings: drop.bytes || 0,
      rationale: `${album.albumTitle} shows the same photograph at positions ${positions}. ${drop.file} (${drop.width}×${drop.height}) is a lower-resolution copy of ${keep.file} (${keep.width}×${keep.height}) — same framing, strictly less detail.` };
  }
  const gallery = f.members.filter((m) => !isProtected(m));
  const pos = (m) => m.galleryPositions[0]?.position ?? 0;
  const latest = [...gallery].sort((a, b) => pos(b) - pos(a))[0];
  const first = [...gallery].sort((a, b) => pos(a) - pos(b))[0];
  return { verdict: 'REMOVE ONE (recommended)', cls: 'remove', removeCandidate: latest?.path || null, savings: latest?.bytes || 0,
    rationale: `${album.albumTitle} shows ${f.type === 'A' ? 'a byte-for-byte identical file' : 'pixel-identical images'} at positions ${positions}. ${latest?.file} adds nothing over ${first?.file}.` };
}

/* ---------- evidence line ---------- */
function evidence(f) {
  const bits = [];
  if (f.type === 'A') bits.push('identical SHA-256');
  else if (f.type === 'B') bits.push('identical decoded pixels, different file bytes');
  if (f.phashDist !== null && f.phashDist !== undefined) bits.push(`pHash distance ${f.phashDist}`);
  if (f.dhashDist !== null && f.dhashDist !== undefined) bits.push(`dHash distance ${f.dhashDist}`);
  const pair = cropByPair.get(f.members.map((m) => m.path).sort().join('|'));
  if (pair) {
    bits.push(`crop region left ${pair.region.left}, top ${pair.region.top}, ${pair.region.width}×${pair.region.height}`);
    bits.push(`full-resolution correlation ${pair.fullResScore}`);
  }
  return bits.join(' · ');
}

async function card(f, thumbWidth) {
  const d = decide(f);
  const members = [];
  for (const m of f.members) {
    const uri = await thumb(m.path, thumbWidth);
    const where = m.galleryPositions.length
      ? m.galleryPositions.map((g) => `${g.albumTitle} — position ${g.position}`).join('; ')
      : m.appearances.map((a) => a.kind).join(', ') || 'not rendered';
    const flagged = d.removeCandidate === m.path;
    members.push(`
      <figure class="shot${flagged ? ' flagged' : ''}">
        <img src="${uri}" alt="${esc(m.file)}" loading="lazy">
        <figcaption>
          <span class="where">${esc(where)}</span>
          <code>${esc(m.file)}</code>
          <span class="meta">${m.width}×${m.height} · ${fmtKB(m.bytes || 0)} · ${esc(m.role)}</span>
          ${flagged ? '<span class="tag tag-remove">suggested removal</span>' : '<span class="tag tag-keep">keep</span>'}
        </figcaption>
      </figure>`);
  }
  return `
  <article class="card ${d.cls}" id="${f.id}">
    <header>
      <span class="gid">${f.id}</span>
      <span class="cls cls-${f.type}">${f.type}</span>
      <span class="type">${esc(TYPE_PLAIN[f.type])}</span>
      <span class="scope">${esc(SCOPE_PLAIN[f.scope] || f.scope)}</span>
      <span class="conf">confidence: ${esc(f.confidence)}</span>
    </header>
    <div class="shots">${members.join('')}</div>
    <div class="evidence"><strong>Evidence</strong> ${esc(evidence(f))}</div>
    <div class="verdict v-${d.cls}">
      <div class="vline"><strong>${esc(d.verdict)}</strong>${d.savings ? ` · frees ${fmtKB(d.savings)}` : ''}</div>
      <p>${esc(d.rationale)}</p>
      ${d.removeCandidate ? `<p class="howto">To apply: delete the <code>${esc(path.basename(d.removeCandidate))}</code> entry from <code>data/albums.ts</code>. The file can stay on disk until you are certain.</p>` : ''}
    </div>
    <div class="approve" data-gid="${f.id}">
      <span>Your decision:</span>
      <label><input type="radio" name="d-${f.id}" value="keep"> Keep both</label>
      <label><input type="radio" name="d-${f.id}" value="remove"> Remove the suggested file</label>
      <label><input type="radio" name="d-${f.id}" value="later"> Decide later</label>
    </div>
  </article>`;
}

(async () => {
  fs.mkdirSync(DEST, { recursive: true });

  const inAlbum = findings.filter((f) => f.scope === 'in-album repeat');
  const coverFeature = findings.filter((f) => f.scope === 'cover-or-feature reuse');
  const crossAlbum = findings.filter((f) => f.scope === 'cross-album reuse');
  const falsePos = findings.filter((f) => f.scope === 'not-a-duplicate');

  /* ---- action section ---- */
  let actionHtml = '';
  for (const f of inAlbum) actionHtml += await card(f, 460);

  /* ---- per-album sections ---- */
  let albumHtml = '';
  for (const a of analysis.rendered) {
    const touching = findings.filter((f) => f.type !== 'F' && f.type !== 'E'
      && (f.inAlbum.some((ia) => ia.album === a.slug)
        || f.members.some((m) => m.album === a.slug)));
    const mineInAlbum = touching.filter((f) => f.inAlbum.some((ia) => ia.album === a.slug));
    albumHtml += `
    <section class="album" id="album-${a.slug}">
      <h3>${esc(a.title)}</h3>
      <p class="albumstats">
        ${a.total} photographs rendered ·
        ${mineInAlbum.length ? `<strong class="warn">${mineInAlbum.length} in-album repeat${mineInAlbum.length > 1 ? 's' : ''}</strong>` : '<span class="ok">no in-album repeats</span>'} ·
        ${touching.length} finding${touching.length === 1 ? '' : 's'} involve this album
      </p>`;
    if (!touching.length) {
      albumHtml += '<p class="none">Nothing flagged in this album.</p>';
    } else {
      for (const f of touching) albumHtml += await card(f, 240);
    }
    albumHtml += '</section>';
  }

  /* ---- false positives, compact ---- */
  let fpHtml = '';
  for (const f of falsePos) {
    const thumbs = [];
    for (const m of f.members) {
      thumbs.push(`<figure class="mini"><img src="${await thumb(m.path, 150)}" alt="${esc(m.file)}" loading="lazy">
        <figcaption><code>${esc(m.file)}</code><span class="meta">${esc(m.album || m.role)} · ${m.width}×${m.height}</span></figcaption></figure>`);
    }
    fpHtml += `<div class="fp"><span class="gid">${f.id}</span><div class="minis">${thumbs.join('')}</div>
      <span class="fpnote">pHash ${f.phashDist}, dHash ${f.dhashDist} — different photographs, keep both</span></div>`;
  }

  const totalRecommended = inAlbum.map(decide).filter((d) => d.cls === 'remove')
    .reduce((a, d) => a + d.savings, 0);
  const nRemove = inAlbum.map(decide).filter((d) => d.cls === 'remove').length;
  const nDecide = inAlbum.map(decide).filter((d) => d.cls === 'decide').length;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Frique Fotography — Duplicate Photograph Review</title>
<style>
  :root {
    --bg:#0e1116; --panel:#161b22; --panel2:#1c2230; --line:#2a3240;
    --ink:#e7edf3; --dim:#9aa7b4; --accent:#c9b88a;
    --remove:#e5696b; --keep:#5dbb8a; --decide:#e0a94a;
  }
  @media (prefers-color-scheme: light) {
    :root:not([data-theme="dark"]) {
      --bg:#f7f8fa; --panel:#fff; --panel2:#f0f2f6; --line:#dde2ea;
      --ink:#16202b; --dim:#5c6a79; --accent:#8a763c;
      --remove:#c0392b; --keep:#1e7a4d; --decide:#9a6b10;
    }
  }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--bg); color:var(--ink);
    font:15px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }
  .wrap { max-width:1180px; margin:0 auto; padding:0 16px 80px; }
  header.top { padding:36px 0 18px; border-bottom:1px solid var(--line); margin-bottom:24px; }
  h1 { font-size:clamp(1.5rem,3.4vw,2.1rem); margin:0 0 6px; letter-spacing:-.01em; }
  .sub { color:var(--dim); margin:0; }
  .note { background:var(--panel); border:1px solid var(--line); border-left:3px solid var(--accent);
    padding:14px 16px; border-radius:6px; margin:22px 0; }
  .note p { margin:.4em 0; }
  h2 { font-size:1.22rem; margin:38px 0 6px; padding-bottom:6px; border-bottom:1px solid var(--line); }
  h3 { font-size:1.05rem; margin:26px 0 4px; }
  .lead { color:var(--dim); margin:.2em 0 14px; }
  .stats { display:flex; flex-wrap:wrap; gap:10px; margin:18px 0 6px; }
  .stat { background:var(--panel); border:1px solid var(--line); border-radius:6px;
    padding:10px 14px; min-width:132px; }
  .stat b { display:block; font-size:1.5rem; line-height:1.1; }
  .stat span { color:var(--dim); font-size:.82rem; }
  .stat.hot b { color:var(--remove); }
  nav.toc { background:var(--panel); border:1px solid var(--line); border-radius:6px;
    padding:12px 16px; margin:20px 0; }
  nav.toc a { color:var(--ink); text-decoration:none; border-bottom:1px solid transparent; }
  nav.toc a:hover { border-bottom-color:var(--accent); }
  nav.toc ul { margin:.4em 0 0; padding-left:1.1em; columns:2; }
  @media (max-width:640px) { nav.toc ul { columns:1; } }
  .card { background:var(--panel); border:1px solid var(--line); border-radius:8px;
    padding:14px; margin:16px 0; }
  .card.remove { border-left:3px solid var(--remove); }
  .card.decide { border-left:3px solid var(--decide); }
  .card.keep   { border-left:3px solid var(--keep); }
  .card > header { display:flex; flex-wrap:wrap; gap:8px; align-items:center;
    margin-bottom:12px; font-size:.84rem; }
  .gid { font-weight:700; font-family:ui-monospace,monospace; }
  .cls { font-family:ui-monospace,monospace; font-weight:700; background:var(--panel2);
    border:1px solid var(--line); border-radius:4px; padding:1px 7px; }
  .type { color:var(--ink); }
  .scope { color:var(--dim); }
  .conf { color:var(--dim); margin-left:auto; }
  .shots { display:flex; flex-wrap:wrap; gap:14px; }
  .shot { margin:0; max-width:min(100%,480px); }
  .shot img { display:block; width:100%; height:auto; border-radius:5px;
    border:1px solid var(--line); background:var(--panel2); }
  .shot.flagged img { border:2px solid var(--remove); }
  figcaption { font-size:.78rem; color:var(--dim); margin-top:6px;
    display:flex; flex-direction:column; gap:2px; }
  figcaption code { color:var(--ink); font-size:.78rem; word-break:break-all; }
  .where { color:var(--accent); font-weight:600; }
  .tag { align-self:flex-start; border-radius:3px; padding:0 6px; font-size:.72rem;
    font-weight:700; margin-top:2px; }
  .tag-remove { background:var(--remove); color:#fff; }
  .tag-keep { background:var(--panel2); color:var(--dim); border:1px solid var(--line); }
  .evidence { margin-top:12px; font-size:.82rem; color:var(--dim);
    background:var(--panel2); border-radius:5px; padding:8px 10px; }
  .verdict { margin-top:10px; padding:10px 12px; border-radius:5px; background:var(--panel2); }
  .verdict .vline { font-size:.95rem; }
  .v-remove .vline strong { color:var(--remove); }
  .v-decide .vline strong { color:var(--decide); }
  .v-keep   .vline strong { color:var(--keep); }
  .verdict p { margin:.45em 0 0; font-size:.86rem; color:var(--dim); }
  .howto { font-size:.82rem; }
  .howto code { color:var(--ink); }
  .approve { margin-top:10px; display:flex; flex-wrap:wrap; gap:12px; align-items:center;
    font-size:.84rem; border-top:1px dashed var(--line); padding-top:10px; }
  .approve > span { color:var(--dim); }
  .approve label { cursor:pointer; }
  .album { border-top:1px solid var(--line); padding-top:4px; margin-top:26px; }
  .albumstats { color:var(--dim); font-size:.86rem; margin:.2em 0 10px; }
  .warn { color:var(--remove); } .ok { color:var(--keep); }
  .none { color:var(--dim); font-size:.86rem; font-style:italic; }
  .fp { display:flex; flex-wrap:wrap; gap:12px; align-items:center; padding:10px 0;
    border-bottom:1px solid var(--line); }
  .minis { display:flex; gap:8px; }
  .mini { margin:0; width:150px; }
  .mini img { width:100%; height:auto; border-radius:4px; border:1px solid var(--line); }
  .fpnote { color:var(--dim); font-size:.8rem; }
  .bar { position:sticky; bottom:0; background:var(--panel); border-top:1px solid var(--line);
    padding:10px 16px; display:flex; gap:12px; align-items:center; flex-wrap:wrap; font-size:.86rem; }
  button { font:inherit; background:var(--accent); color:#1b1b16; border:0; border-radius:5px;
    padding:7px 14px; cursor:pointer; font-weight:600; }
  button.ghost { background:var(--panel2); color:var(--ink); border:1px solid var(--line); }
  #out { width:100%; min-height:120px; margin-top:10px; display:none; background:var(--panel2);
    color:var(--ink); border:1px solid var(--line); border-radius:5px; padding:10px;
    font-family:ui-monospace,monospace; font-size:.8rem; }
  table { border-collapse:collapse; width:100%; font-size:.86rem; margin:10px 0; }
  th,td { text-align:left; padding:6px 9px; border-bottom:1px solid var(--line); }
  th { color:var(--dim); font-weight:600; }
</style>
</head>
<body>
<div class="wrap">
<header class="top">
  <h1>Duplicate photograph review</h1>
  <p class="sub">Frique Fotography · branch <code>faithful-site-rebuild</code> · generated ${new Date().toISOString().slice(0, 10)}</p>
</header>

<div class="note">
  <p><strong>Nothing has been changed.</strong> No photograph has been deleted, renamed,
  moved, recompressed or modified. This page is a proposal for you to approve
  item by item.</p>
  <p>Of ${findings.length} groups the detector raised, only <strong>${inAlbum.length}</strong> put the same
  photograph in front of a visitor twice. The other ${findings.length - inAlbum.length} are either
  intentional (an album cover or a home-page feature is a copy of a gallery
  photograph), a photograph deliberately filed under two subjects, or simply
  different photographs that fooled one hash.</p>
</div>

<div class="stats">
  <div class="stat"><b>${analysis.totals.renderedPhotographs}</b><span>photographs rendered</span></div>
  <div class="stat"><b>${analysis.albums.length}</b><span>albums</span></div>
  <div class="stat hot"><b>${inAlbum.length}</b><span>in-album repeats</span></div>
  <div class="stat"><b>${nRemove}</b><span>removals recommended</span></div>
  <div class="stat"><b>${nDecide}</b><span>your call</span></div>
  <div class="stat"><b>${fmtKB(totalRecommended)}</b><span>freed if accepted</span></div>
</div>

<nav class="toc">
  <strong>Jump to</strong>
  <ul>
    <li><a href="#action">Needs a decision (${inAlbum.length})</a></li>
    <li><a href="#albums">Album by album</a></li>
    ${analysis.rendered.map((a) => `<li><a href="#album-${a.slug}">${esc(a.title)}</a></li>`).join('\n    ')}
    <li><a href="#intentional">Intentional reuse (${coverFeature.length + crossAlbum.length})</a></li>
    <li><a href="#falsepos">False positives (${falsePos.length})</a></li>
  </ul>
</nav>

<h2 id="action">Needs a decision — ${inAlbum.length} in-album repeats</h2>
<p class="lead">In each of these, one album renders the same photograph at two
positions. These are the only findings a visitor actually sees twice.</p>
${actionHtml}

<h2 id="albums">Album by album</h2>
<p class="lead">Every finding that involves each album, including the intentional
cover and cross-album copies, so each album can be reviewed on its own.</p>
${albumHtml}

<h2 id="intentional">Intentional reuse — leave alone</h2>
<p class="lead">${coverFeature.length} cover/featured-image copies and ${crossAlbum.length} cross-album
placements. Both are load-bearing or deliberate; they are listed in the album
sections above and summarised here.</p>
<table>
  <tr><th>Group</th><th>Class</th><th>Why it exists</th><th>Files</th></tr>
  ${[...coverFeature, ...crossAlbum].map((f) => `<tr><td><a href="#${f.id}">${f.id}</a></td><td>${f.type}</td><td>${esc(SCOPE_PLAIN[f.scope])}</td><td><code>${f.members.map((m) => esc(m.file)).join('<br>')}</code></td></tr>`).join('\n  ')}
</table>

<h2 id="falsepos">False positives — ${falsePos.length} groups, all keep</h2>
<p class="lead">Raised by one hash and cleared by the others plus a look. Shown
so you can confirm the detector was wrong, not right.</p>
${fpHtml}

<textarea id="out" readonly></textarea>
</div>

<div class="bar">
  <button id="copy">Copy my decisions</button>
  <button id="reset" class="ghost">Clear</button>
  <span id="count">0 of ${findings.length} marked</span>
</div>

<script>
(function () {
  var KEY = 'frique-dup-review-v1';
  var store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { store = {}; }

  function count() {
    var n = Object.keys(store).length;
    document.getElementById('count').textContent = n + ' of ${findings.length} marked';
  }
  document.querySelectorAll('.approve').forEach(function (box) {
    var gid = box.getAttribute('data-gid');
    if (store[gid]) {
      var pre = box.querySelector('input[value="' + store[gid] + '"]');
      if (pre) pre.checked = true;
    }
    box.addEventListener('change', function (ev) {
      if (ev.target.type !== 'radio') return;
      store[gid] = ev.target.value;
      try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
      count();
    });
  });
  count();

  document.getElementById('copy').addEventListener('click', function () {
    var lines = ['Duplicate review decisions:'];
    Object.keys(store).sort().forEach(function (g) { lines.push('  ' + g + ': ' + store[g]); });
    if (lines.length === 1) lines.push('  (nothing marked yet)');
    var out = document.getElementById('out');
    out.style.display = 'block';
    out.value = lines.join('\\n');
    out.select();
    try { document.execCommand('copy'); } catch (e) {}
  });
  document.getElementById('reset').addEventListener('click', function () {
    store = {};
    try { localStorage.removeItem(KEY); } catch (e) {}
    document.querySelectorAll('.approve input').forEach(function (i) { i.checked = false; });
    document.getElementById('out').style.display = 'none';
    count();
  });
})();
</script>
</body>
</html>`;

  fs.writeFileSync(path.join(DEST, 'index.html'), html);
  const kb = (fs.statSync(path.join(DEST, 'index.html')).size / 1024).toFixed(0);
  console.log(`wrote reports/duplicate-review/index.html (${kb} KB)`);
  console.log(`  in-album ${inAlbum.length} · cover/feature ${coverFeature.length} · cross-album ${crossAlbum.length} · false positives ${falsePos.length}`);
  console.log(`  thumbnails embedded: ${thumbCache.size}`);
})();
