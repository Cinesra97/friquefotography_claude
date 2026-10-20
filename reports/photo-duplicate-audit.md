# Photograph duplicate audit

**Repository:** `friquefotography_claude` (branch `faithful-site-rebuild`)
**First run:** 2026-08-18 · **Re-verified and corrected:** 2026-10-20
**Status:** audit only — **no photograph has been deleted, renamed, moved, re-encoded or modified.**

> Every figure below is generated from the fingerprint and analysis data. The
> earlier revision of this report printed `undefined` and `NaN` in several
> places because the report generator read field names the analyser never
> wrote; that contract is now fixed and the counts are independently
> cross-checked (§2).

---

## 1. Scope

| | |
|---|---|
| Image files fingerprinted | **445** |
| Of those, under `public/images/` | **443** |
| Decode failures | **0** |
| Total image payload | **214.8 MB** |
| Albums | **12** |
| Photographs rendered by the site | **420** |
| Image files on disk never referenced | **0** |

Every file was hashed four ways: SHA-256 of the raw bytes, SHA-256 of the
EXIF-orientation-normalised decoded pixels, and three perceptual hashes
(pHash / dHash / aHash). Crop relationships were then searched for with a
sliding-window normalised cross-correlation and **re-verified at full resolution**
by decoding the proposed region out of the larger file.

## 2. Result summary

| Class | Meaning | Groups |
|---|---|---|
| **A** | Exact file duplicates (identical SHA-256) | **18** |
| **B** | Pixel-identical, different file bytes | **2** |
| **C** | Same photograph, resized or recompressed | **7** |
| **D** | Cropped / derived from another image | **2** |
| **E** | Visually near-identical, uncertain | **0** |
| **F** | Similar but **not** duplicates (false positives) | **37** |
| | **Total groups** | **66** |

Cross-check: A 18 + B 2 + C 7 + D 2 + E 0 + F 37 = **66**, which equals the 66 groups emitted by the analyser.

### What the duplicates are *for*

The class tells you how alike two files are; it does not tell you whether the
repetition is a problem. That depends on where the site renders them:

| Why the copy exists | Groups | Visitor sees the same photograph twice? |
|---|---|---|
| **In-album repeat** — one album renders it at two positions | **3** | **Yes — the only case that is actually visible** |
| **Cover / featured-image reuse** — `cover.jpg`, home, donate | **15** | No — different pages, load-bearing |
| **Cross-album reuse** — one picture in two albums | **11** | No — a photograph belonging to two subjects |
| **Not a duplicate** — class F | **37** | No — different photographs |

## 3. Decisions — the 3 in-album repeats

These are the findings worth your attention: in each one, a single album shows
the same photograph at two positions.

| Group | Class | Album | Positions | Files | Verdict | Remove | Saves |
|---|---|---|---|---|---|---|---|
| G13 | A — exact duplicate (identical bytes) | Landscapes | 3 & 49 | `03-0fc333d807d4ef7f46a15b98f7d25596.jpg`<br>`49-dfrx2556.jpg` | **REMOVE ONE (recommended)** | `galleries/landscapes/49-dfrx2556.jpg` | 82 KB |
| G39 | C — same photograph, resized/recompressed | Cityscapes | 9 & 21 | `09-20250811-204731.jpg`<br>`21-17847678699555122.jpg` | **REMOVE ONE (recommended)** | `galleries/cityscapes/21-17847678699555122.jpg` | 198 KB |
| G42 | D — cropped derivative | Cityscapes | 13 & 23 | `13-20250901-192537.jpg`<br>`23-18527239072050516.jpg` | **YOUR CALL — no removal recommended** | — | — |


**Verified independently at full resolution:**

- **G13 — Landscapes 3 & 49.** Byte-for-byte identical (same SHA-256), 649×649, 82 KB each.
  The live Squarespace album also carries this photograph twice, under two
  names (`…0fc333d807d4ef7f46a15b98f7d25596_wm.jpg` and `…DFRX2556_wm.jpg`),
  at these same positions. The migration was faithful; removing it is an
  **editorial choice**, not a repair.
- **G39 — Cityscapes 9 & 21.** Not identical bytes and not pixel-identical.
  Downscaling position 9 (2500×1875) into position 21's box (1440×1080) gives
  **NCC 0.9862, RMSE 6.99** — the same frame at two resolutions.
- **G42 — Cityscapes 13 & 23.** Position 23 (1440×1080) is a crop of the middle
  band of position 13 (2500×3333, portrait): region `left 0, top 729, 2500×1875`,
  **NCC 0.9921** at full resolution. The two neighbouring offsets score −0.16 and
  0.07, so the region is unambiguous. **This is a different composition of the
  same frame, so no removal is recommended** — it is yours to judge.

## 4. Intentional reuse — leave alone

### Cover and featured-image copies (15 groups)

An album's `cover.jpg` is a byte-copy of one photograph inside that album, and
the home page's featured images are copies of gallery photographs. The donate
page background is a copy of an Italy 2026 photograph. All are load-bearing:
deleting one breaks the page that points at it.

| Group | Class | Album | Positions | Files | Verdict | Remove | Saves |
|---|---|---|---|---|---|---|---|
| G3 | A — exact duplicate (identical bytes) | ambiance | ambiance#50 | `50-ijsp0391.jpg`<br>`cover.jpg` | **KEEP BOTH** | — | — |
| G4 | A — exact duplicate (identical bytes) | animals | animals#3 | `03-18003730760033229.jpg`<br>`cover.jpg` | **KEEP BOTH** | — | — |
| G6 | A — exact duplicate (identical bytes) | catalina-island-2025 | catalina-island-2025#1 | `01-1763348644715-7737221.jpg`<br>`cover.jpg` | **KEEP BOTH** | — | — |
| G7 | A — exact duplicate (identical bytes) | catalina-island-2025 + home feature | catalina-island-2025#2 | `02-1763348645613-960985441.jpg`<br>`featured-catalina-island-2025.jpg` | **KEEP BOTH** | — | — |
| G8 | A — exact duplicate (identical bytes) | cityscapes | cityscapes#1 | `01-fngt7824.jpg`<br>`cover.jpg` | **KEEP BOTH** | — | — |
| G10 | A — exact duplicate (identical bytes) | concerts | concerts#7 | `07-17904445529676974.jpg`<br>`cover.jpg` | **KEEP BOTH** | — | — |
| G11 | A — exact duplicate (identical bytes) | honolulu-scuba-2025 | honolulu-scuba-2025#1 | `01-1742766152792-1857621379.jpg`<br>`cover.jpg` | **KEEP BOTH** | — | — |
| G12 | A — exact duplicate (identical bytes) | italy-2026 + home feature | italy-2026#90 | `90-picture91.jpg`<br>`cover.jpg`<br>`featured-italy-2026.jpg` | **KEEP BOTH** | — | — |
| G14 | A — exact duplicate (identical bytes) | landscapes | landscapes#30 | `30-17973796435424288.jpg`<br>`cover.jpg` | **KEEP BOTH** | — | — |
| G15 | A — exact duplicate (identical bytes) | macrophotography | macrophotography#1 | `01-shine.png`<br>`cover.png` | **KEEP BOTH** | — | — |
| G16 | A — exact duplicate (identical bytes) | microscopy | microscopy#2 | `02-n057-20251120-082425.jpg`<br>`cover.jpg` | **KEEP BOTH** | — | — |
| G17 | A — exact duplicate (identical bytes) | people | people#1 | `01-36f9cd6a8f20f93f9e22fe8fc18ca50d.jpg`<br>`cover.jpg` | **KEEP BOTH** | — | — |
| G18 | A — exact duplicate (identical bytes) | plants | plants#9 | `09-779cc1fb916de32922100b3995945f7a.jpg`<br>`cover.jpg` | **KEEP BOTH** | — | — |
| G21 | C — same photograph, resized/recompressed | donate background + italy-2026 | italy-2026#63 | `donate-background.jpg`<br>`63-picture64.jpg` | **KEEP BOTH** | — | — |
| G65 | C — same photograph, resized/recompressed | microscopy + home feature | microscopy#1 | `01-n025-20251119-184744.jpg`<br>`featured-microscopy.jpg` | **KEEP BOTH** | — | — |


### Cross-album reuse (11 groups)

The same photograph deliberately placed in two albums — a picture that belongs
to two subjects. This matches the live site.

| Group | Class | Album | Positions | Files | Verdict | Remove | Saves |
|---|---|---|---|---|---|---|---|
| G1 | A — exact duplicate (identical bytes) | ambiance + landscapes | ambiance#31, landscapes#36 | `31-a1fd2051b86c290ed80b95e8db08a579.jpg`<br>`36-a1fd2051b86c290ed80b95e8db08a579.jpg` | **KEEP BOTH** | — | — |
| G2 | A — exact duplicate (identical bytes) | ambiance + landscapes | ambiance#39, landscapes#43 | `39-c1dc75bac6b678b66df7659f72c10ed9.jpg`<br>`43-c1dc75bac6b678b66df7659f72c10ed9.jpg` | **KEEP BOTH** | — | — |
| G5 | A — exact duplicate (identical bytes) | animals + landscapes | animals#32, landscapes#59 | `32-img-6802.jpg`<br>`59-img-6802.jpg` | **KEEP BOTH** | — | — |
| G9 | A — exact duplicate (identical bytes) | cityscapes + landscapes | cityscapes#23, landscapes#34 | `23-18527239072050516.jpg`<br>`34-18527239072050516.jpg` | **KEEP BOTH** | — | — |
| G19 | B — pixel-identical (re-encoded) | animals + macrophotography | animals#5, macrophotography#6 | `05-70ce0b7cb449643314eb4a8dacbb3139.jpg`<br>`06-17883160-278097899302909-6401049636814979072.jpg` | **KEEP BOTH** | — | — |
| G20 | B — pixel-identical (re-encoded) | macrophotography + plants | macrophotography#7, plants#12 | `07-12819161-1003596739707380-2089761148-n-17853.jpg`<br>`12-013365cc4c278fa11be8809ace4cd89d.jpg` | **KEEP BOTH** | — | — |
| G33 | C — same photograph, resized/recompressed | animals + macrophotography | animals#6, macrophotography#2 | `06-274b3fdf6c56dc15d5c107fb60051d67.jpg`<br>`02-60012118-1787867221316438-707880930416660474.jpg` | **KEEP BOTH** | — | — |
| G43 | D — cropped derivative | cityscapes + landscapes | cityscapes#13, landscapes#34 | `13-20250901-192537.jpg`<br>`34-18527239072050516.jpg` | **KEEP BOTH** | — | — |
| G44 | C — same photograph, resized/recompressed | cityscapes + landscapes | cityscapes#16, landscapes#33 | `16-20250901-193051.jpg`<br>`33-18073264343025606.jpg` | **KEEP BOTH** | — | — |
| G46 | C — same photograph, resized/recompressed | cityscapes + landscapes | cityscapes#20, landscapes#32 | `20-20250901-194512.jpg`<br>`32-18049673813282876.jpg` | **KEEP BOTH** | — | — |
| G63 | C — same photograph, resized/recompressed | macrophotography + plants | macrophotography#5, plants#11 | `05-60264704-1065547810310193-871237123083720484.jpg`<br>`11-5543e979c40ba625ccbee418782a1867.jpg` | **KEEP BOTH** | — | — |


## 5. Class A — exact file duplicates (18 groups)

Byte-for-byte identical files.

| Group | Files | Dimensions | Size | Albums | Note |
|---|---|---|---|---|---|
| G1 | `galleries/ambiance/31-a1fd2051b86c290ed80b95e8db08a579.jpg`<br>`galleries/landscapes/36-a1fd2051b86c290ed80b95e8db08a579.jpg` | 1080×810<br>1080×810 | 95 KB<br>95 KB | ambiance, landscapes | identical SHA-256 (byte-for-byte) |
| G2 | `galleries/ambiance/39-c1dc75bac6b678b66df7659f72c10ed9.jpg`<br>`galleries/landscapes/43-c1dc75bac6b678b66df7659f72c10ed9.jpg` | 480×359<br>480×359 | 21 KB<br>21 KB | ambiance, landscapes | identical SHA-256 (byte-for-byte) |
| G3 | `galleries/ambiance/50-ijsp0391.jpg`<br>`galleries/ambiance/cover.jpg` | 2500×3333<br>2500×3333 | 917 KB<br>917 KB | ambiance | identical SHA-256 (byte-for-byte) |
| G4 | `galleries/animals/03-18003730760033229.jpg`<br>`galleries/animals/cover.jpg` | 1440×1440<br>1440×1440 | 174 KB<br>174 KB | animals | identical SHA-256 (byte-for-byte) |
| G5 | `galleries/animals/32-img-6802.jpg`<br>`galleries/landscapes/59-img-6802.jpg` | 2500×1875<br>2500×1875 | 327 KB<br>327 KB | animals, landscapes | identical SHA-256 (byte-for-byte) |
| G6 | `galleries/catalina-island-2025/01-1763348644715-7737221.jpg`<br>`galleries/catalina-island-2025/cover.jpg` | 2500×1875<br>2500×1875 | 693 KB<br>693 KB | catalina-island-2025 | identical SHA-256 (byte-for-byte) |
| G7 | `galleries/catalina-island-2025/02-1763348645613-960985441.jpg`<br>`home/featured-catalina-island-2025.jpg` | 2500×1875<br>2500×1875 | 716 KB<br>716 KB | catalina-island-2025, home feature | identical SHA-256 (byte-for-byte) |
| G8 | `galleries/cityscapes/01-fngt7824.jpg`<br>`galleries/cityscapes/cover.jpg` | 2500×1875<br>2500×1875 | 780 KB<br>780 KB | cityscapes | identical SHA-256 (byte-for-byte) |
| G9 | `galleries/cityscapes/23-18527239072050516.jpg`<br>`galleries/landscapes/34-18527239072050516.jpg` | 1440×1080<br>1440×1080 | 165 KB<br>165 KB | cityscapes, landscapes | identical SHA-256 (byte-for-byte) |
| G10 | `galleries/concerts/07-17904445529676974.jpg`<br>`galleries/concerts/cover.jpg` | 1440×1800<br>1440×1800 | 254 KB<br>254 KB | concerts | identical SHA-256 (byte-for-byte) |
| G11 | `galleries/honolulu-scuba-2025/01-1742766152792-1857621379.jpg`<br>`galleries/honolulu-scuba-2025/cover.jpg` | 2500×1875<br>2500×1875 | 607 KB<br>607 KB | honolulu-scuba-2025 | identical SHA-256 (byte-for-byte) |
| G12 | `galleries/italy-2026/90-picture91.jpg`<br>`galleries/italy-2026/cover.jpg`<br>`home/featured-italy-2026.jpg` | 2500×1669<br>2500×1669<br>2500×1669 | 275 KB<br>275 KB<br>275 KB | italy-2026, home feature | identical SHA-256 (byte-for-byte) |
| G13 | `galleries/landscapes/03-0fc333d807d4ef7f46a15b98f7d25596.jpg`<br>`galleries/landscapes/49-dfrx2556.jpg` | 649×649<br>649×649 | 82 KB<br>82 KB | landscapes | identical SHA-256 (byte-for-byte) |
| G14 | `galleries/landscapes/30-17973796435424288.jpg`<br>`galleries/landscapes/cover.jpg` | 1440×1080<br>1440×1080 | 130 KB<br>130 KB | landscapes | identical SHA-256 (byte-for-byte) |
| G15 | `galleries/macrophotography/01-shine.png`<br>`galleries/macrophotography/cover.png` | 800×533<br>800×533 | 1098 KB<br>1098 KB | macrophotography | identical SHA-256 (byte-for-byte) |
| G16 | `galleries/microscopy/02-n057-20251120-082425.jpg`<br>`galleries/microscopy/cover.jpg` | 2500×3342<br>2500×3342 | 1293 KB<br>1293 KB | microscopy | identical SHA-256 (byte-for-byte) |
| G17 | `galleries/people/01-36f9cd6a8f20f93f9e22fe8fc18ca50d.jpg`<br>`galleries/people/cover.jpg` | 1080×1350<br>1080×1350 | 90 KB<br>90 KB | people | identical SHA-256 (byte-for-byte) |
| G18 | `galleries/plants/09-779cc1fb916de32922100b3995945f7a.jpg`<br>`galleries/plants/cover.jpg` | 1080×1080<br>1080×1080 | 124 KB<br>124 KB | plants | identical SHA-256 (byte-for-byte) |


## 6. Class B — pixel-identical, different bytes (2 groups)

Decoded pixels match exactly; the files differ only in JPEG encoding or metadata.

| Group | Files | Dimensions | Size | Albums | Note |
|---|---|---|---|---|---|
| G19 | `galleries/animals/05-70ce0b7cb449643314eb4a8dacbb3139.jpg`<br>`galleries/macrophotography/06-17883160-278097899302909-6401049636814979072.jpg` | 720×720<br>720×720 | 67 KB<br>66 KB | animals, macrophotography | decoded pixels identical after EXIF-orientation normalisation; file bytes differ (metadata/encoder) |
| G20 | `galleries/macrophotography/07-12819161-1003596739707380-2089761148-n-17853.jpg`<br>`galleries/plants/12-013365cc4c278fa11be8809ace4cd89d.jpg` | 1080×1080<br>1080×1080 | 83 KB<br>83 KB | macrophotography, plants | decoded pixels identical after EXIF-orientation normalisation; file bytes differ (metadata/encoder) |


## 7. Class C — resized or recompressed (7 groups)

The same photograph stored at two different resolutions.

| Group | Files | Dimensions | Size | Albums | Score |
|---|---|---|---|---|---|
| G21 | `donate/donate-background.jpg`<br>`galleries/italy-2026/63-picture64.jpg` | 2500×1738<br>2500×1738 | 716 KB<br>762 KB | donate background, italy-2026 | pHash 2, dHash 0 |
| G33 | `galleries/animals/06-274b3fdf6c56dc15d5c107fb60051d67.jpg`<br>`galleries/macrophotography/02-60012118-1787867221316438-707880930416660474.jpg` | 640×360<br>1080×608 | 88 KB<br>160 KB | animals, macrophotography | pHash 0, dHash 3 |
| G39 | `galleries/cityscapes/09-20250811-204731.jpg`<br>`galleries/cityscapes/21-17847678699555122.jpg` | 2500×1875<br>1440×1080 | 603 KB<br>198 KB | cityscapes | pHash 0, dHash 5 |
| G44 | `galleries/cityscapes/16-20250901-193051.jpg`<br>`galleries/landscapes/33-18073264343025606.jpg` | 2500×1875<br>1440×1080 | 612 KB<br>191 KB | cityscapes, landscapes | pHash 0, dHash 3 |
| G46 | `galleries/cityscapes/20-20250901-194512.jpg`<br>`galleries/landscapes/32-18049673813282876.jpg` | 2500×1875<br>1440×1080 | 772 KB<br>222 KB | cityscapes, landscapes | pHash 0, dHash 0 |
| G63 | `galleries/macrophotography/05-60264704-1065547810310193-871237123083720484.jpg`<br>`galleries/plants/11-5543e979c40ba625ccbee418782a1867.jpg` | 1080×608<br>640×360 | 88 KB<br>52 KB | macrophotography, plants | pHash 0, dHash 4 |
| G65 | `galleries/microscopy/01-n025-20251119-184744.jpg`<br>`home/featured-microscopy.jpg` | 2500×3342<br>2500×3342 | 646 KB<br>601 KB | microscopy, home feature | pHash 2, dHash 1 |


## 8. Class D — cropped / derived (2 groups)

| Group | Files | Dimensions | Size | Albums | Note |
|---|---|---|---|---|---|
| G42 | `galleries/cityscapes/13-20250901-192537.jpg`<br>`galleries/cityscapes/23-18527239072050516.jpg` | 2500×3333<br>1440×1080 | 1003 KB<br>165 KB | cityscapes | different aspect (0.7501 vs 1.3333); best crop correlation 0.9922 |
| G43 | `galleries/cityscapes/13-20250901-192537.jpg`<br>`galleries/landscapes/34-18527239072050516.jpg` | 2500×3333<br>1440×1080 | 1003 KB<br>165 KB | cityscapes, landscapes | different aspect (0.7501 vs 1.3333); best crop correlation 0.9922 |


Both rows describe the same source frame: `cityscapes/13-20250901-192537.jpg`
(2500×3333, portrait) is the original, and the 1440×1080 landscape version is a
crop of its middle band — region `left 0, top 729, 2500×1875`, verified at full
resolution with a correlation of **0.9957**. That crop exists twice on
disk, once in *cityscapes* (G42, an in-album repeat) and once in *landscapes*
(G43, cross-album reuse); the two files are byte-identical to each other (G9).

## 9. Class F — similar but NOT duplicates (37 groups)

Flagged by one hash and cleared by the others plus a visual check. These are
**different photographs and all should be kept.** Two were close enough to
warrant contact sheets:

- **G27** — `ambiance/20` vs `cityscapes/07`: a white stairwell vs the Washington
  Monument. The hashes agreed only because both are letterboxed squares with
  matching dark bands.
- **G58** — `italy-2026/85-picture86` vs `92-picture93`: two genuinely different
  exposures/angles of Michelangelo's *David*.

**63** crop candidates passed the cheap thumbnail gate and were then
rejected by the full-resolution check. The best rejected candidate scored
**0.8902** against **0.9957** for the one true crop — a clean
separation with no grey zone. The five closest rejections have contact sheets
(`N1`–`N5`) so the margin can be inspected by eye.

## 10. Per-album duplication

`Repeats` counts positions where an album renders a photograph it already
showed — across every class, so a resized or cropped second copy counts even
though its pixel hash differs.

| Album | Photographs rendered | Distinct photographs | Repeats | Which |
|---|---|---|---|---|
| Italy 2026 | 106 | 106 | 0 | — |
| Microscopy | 18 | 18 | 0 | — |
| Catalina Island 2025 | 20 | 20 | 0 | — |
| Cityscapes | 25 | 23 | 2 | G39 (9 & 21), G42 (13 & 23) |
| Honolulu Scuba 2025 | 21 | 21 | 0 | — |
| Macrophotography | 7 | 7 | 0 | — |
| Ambiance | 59 | 59 | 0 | — |
| Concerts | 31 | 31 | 0 | — |
| Landscapes | 61 | 60 | 1 | G13 (3 & 49) |
| People | 24 | 24 | 0 | — |
| Animals | 34 | 34 | 0 | — |
| Plants | 14 | 14 | 0 | — |
| **Total** | **420** | **417** | **3** | |

Two albums repeat a photograph: **Landscapes** once (an exact duplicate) and
**Cityscapes** twice (one resized copy, one crop). An earlier revision of this
report said only Landscapes did, because the per-album check compared pixel
hashes alone and a resize or crop changes the pixel hash.

## 11. Unused files

**0.** Every image file in the repository is referenced by
`data/albums.ts` or by a component. There are no migration leftovers to clean up.

## 12. Storage

| | Bytes | Share of payload |
|---|---|---|
| Total image payload | 214.8 MB | 100% |
| Freed by the 2 recommended removals | **280 KB** | 0.13% |
| Additionally freed by collapsing the 11 cross-album copies | 1311 KB | 0.60% |
| Maximum, if both were done | 1.6 MB | 0.72% |

Savings are summed over **distinct files**, so the overlap between groups (the
same file appearing in several findings) is not double-counted. De-duplication
here is housekeeping, not a performance measure: the recommended removals are
0.13% of the payload.

## 13. Recommendations

### Recommended removals (2)

1. **`galleries/landscapes/49-dfrx2556.jpg`** — Landscapes position 49. Landscapes shows a byte-for-byte identical file at positions 3 and 49. `49-dfrx2556.jpg` adds nothing over `03-0fc333d807d4ef7f46a15b98f7d25596.jpg`. Saves 82 KB.
   _Remove the entry from `data/albums.ts`; the file itself can stay on disk until you are sure._
2. **`galleries/cityscapes/21-17847678699555122.jpg`** — Cityscapes position 21. Cityscapes shows the same photograph at positions 9 and 21. `21-17847678699555122.jpg` (1440×1080) is a lower-resolution copy of `09-20250811-204731.jpg` (2500×1875) — same framing, strictly less detail. Saves 198 KB.
   _Remove the entry from `data/albums.ts`; the file itself can stay on disk until you are sure._

### Your call (1)

- **G42** — Cityscapes positions 13 & 23: Cityscapes shows positions 13 and 23; the second is a crop of the first, i.e. a different composition of the same frame, not a redundant copy. Keep both unless you consider the pairing repetitive.

### Leave alone

- All **15** cover/featured-image groups — load-bearing (§4).
- All **11** cross-album repeats, unless you want a photograph to live in
  only one album.
- All **37** class-F groups — different photographs.

Nothing in this audit requires action to keep the site working. Every item above
is an editorial choice.

## 14. Visual review

- **`reports/duplicate-review/index.html`** — the full inventory, organised by
  album, with thumbnails, positions, filenames, dimensions and a keep/remove
  line per finding. Open it in a browser; it is self-contained.
- **`reports/photo-duplicate-audit.csv`** — the same findings as one row per
  pair, with an empty **`your_decision`** column to mark up.
- 18 contact sheets, listed below.

- `reports/duplicate-review/G42-D-crop.jpg`
- `reports/duplicate-review/G43-D-crop.jpg`
- `reports/duplicate-review/G21-C-resized.jpg`
- `reports/duplicate-review/G33-C-resized.jpg`
- `reports/duplicate-review/G39-C-resized.jpg`
- `reports/duplicate-review/G44-C-resized.jpg`
- `reports/duplicate-review/G46-C-resized.jpg`
- `reports/duplicate-review/G63-C-resized.jpg`
- `reports/duplicate-review/G65-C-resized.jpg`
- `reports/duplicate-review/G19-B-pixel-identical.jpg`
- `reports/duplicate-review/G20-B-pixel-identical.jpg`
- `reports/duplicate-review/G27-F-review.jpg`
- `reports/duplicate-review/G58-F-review.jpg`
- `reports/duplicate-review/N1-crop-near-miss.jpg`
- `reports/duplicate-review/N2-crop-near-miss.jpg`
- `reports/duplicate-review/N3-crop-near-miss.jpg`
- `reports/duplicate-review/N4-crop-near-miss.jpg`
- `reports/duplicate-review/N5-crop-near-miss.jpg`

The 18 byte-identical groups have no contact sheet — an identical SHA-256
needs no visual confirmation.

## 15. Reproducing this audit

```bash
npm install --no-save sharp                   # see the note below
node scripts/photo-audit/1-fingerprint.js     # hash every image
node scripts/photo-audit/2-analyse.js         # group into classes A–F, resolve render positions
node scripts/photo-audit/3-crops.js           # crop sweep + full-res verify
node scripts/photo-audit/4-contact-sheets.js  # contact sheets
node scripts/photo-audit/5-report.js          # this report + the CSV
node scripts/photo-audit/6-review.js          # the visual HTML review
```

Intermediates land in `.audit-cache/` (git-ignored), or in `$AUDIT_OUT` if set.
None of the scripts writes to `public/` or `data/`.

**Reproducibility note:** these scripts require `sharp`, which is *not* declared
in `package.json`. It is installed above with `--no-save` so that auditing the
photographs never alters the site's dependency set or `package-lock.json`. If
you would rather the audit be self-contained, add `sharp` as a `devDependency`
and regenerate the lockfile — a deliberate change to the build, so it is left
to you rather than made here.
