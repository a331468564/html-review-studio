---
name: html-review-studio
description: Use when packaging any local HTML page or multi-version A/B/C prototype into a standalone offline bilingual (EN/ZH) visual annotation HTML with Pin (P), Box Draw (B), Arrow Pointer (A), Desktop+Mobile Split Viewport with Sync Scroll, Similar-Element Batch Apply + Scroll-Synced Flash & Page Minimap, Collapsible Auto-Hide Chrome (H), Load Original Before->After Copy Rewrite, Reference Image Canvas Red-Pen & Privacy Mosaic Markup, Hover + Animation/Video Dual Freeze (F / 3s Timer), Alt-Key Dimension & Spacing Ruler, File System Access In-Place Save (Ctrl+S), 4-Tier Fallback Anchor Locator, Quick Phrases, One-Click Annotated Screenshot PNG Export, exact CSS selector capture, and One-Click Save, or when extracting feedback and Playwright issue screenshots from a returned annotated HTML/JSON file. Triggers on "可标注 HTML", "批注版", "评审版", "打包审稿", "提取回传批注", "html-review-studio", "pack-review-html", "extract-review-feedback".
---

# HTML Review Studio (v3.2)

Turn **any local HTML page** (single page or multi-version A/B/C prototype) into a **100% offline, single-file, bilingual (`EN / 中文`) interactive review HTML** — and extract exact DOM/CSS fix briefs plus annotated issue screenshots when reviewers send the annotated HTML back.

All scripts live in the `scripts/` folder right alongside this `SKILL.md` (zero hardcoded absolute paths). On macOS/Linux use `python3` if `python` is unavailable.

## What's New in v3.2
- **File System Access API In-Place Save (`Ctrl+S` / `Cmd+S` / `Shift+Click` Save As)**:
  - On supported Chromium browsers (outside live host bridges), clicking Save or pressing `Ctrl+S` picks a file once via `window.showSaveFilePicker`, keeps the handle in memory only (never serialized), and overwrites the same `.html` file in place on subsequent saves — eliminating `Page-Review (1)(2)(3).html` download clutter.
  - `Shift+Click` Save (or `Ctrl+Shift+S`) forces Save As; cancelling preserves dirty state without fallback spam; unsupported browsers seamlessly fall back to classic download.
- **4-Tier Anti-Drift DOM Anchor Locator (`anchorHints` + `resolveElementWithFallback`)**:
  - `extractDomMeta` records lightweight `anchorHints` (`nearestHeading`, `textPrefix`, `attrSignature` from `id`/`data-testid`/`aria-label`/`name`/normalized `href`/`src`).
  - Markers, Locate replay, Arrow endpoints, offline canvas export, and Playwright screenshots resolve targets through **L1 `cssSelector` → L2 `xpath` → L3 `attrSignature`/`id` → L4 `tag + textPrefix + nearestHeading` semantic scoring**, with a drift guard that catches `:nth-of-type` shifts onto neighboring siblings.
- **Hover + Animation / `<video>` Dual Freeze (`F` / `3s Timer`)**:
  - Locking hover menus simultaneously adds `html.rr-freeze-anim` to pause CSS animations/transitions and pauses playing `<video>` elements (`data-rr-paused-video="1"`), while exempting `.rr-locate-flash` and `.rr-similar-flash`. Pressing `F` with no menu open directly pauses active page animations/videos; unfreezing resumes only studio-paused videos.
- **Reference Image Canvas Privacy Mosaic Brush (`▦ 隐私打码` / `Privacy Mosaic`)**:
  - Adds a 4th `mosaic` tool to `#rrMarkupModal` using fast offscreen pixel-block downscale/upscale with dashed drag preview, full multi-step `Undo`/`Clear` support, and irreversible WebP flattening on save.
- **Alt-Key Lightweight Element Dimension & Spacing Ruler**:
  - Holding `Alt` while hovering in **Browse (`V`)** or **Pin (`P`)** mode displays exact `W × H px` dimensions and 4-way dashed distance pills (`↑/↓/←/→ Npx`) to parent/adjacent siblings with anti-overlap badge placement, clearing immediately on `keyup` / `blur` / `visibilitychange`.

## What's New in v3.1
- **Scroll-Synced Similar-Element Flash & Interactive Page Minimap**:
  - `.rr-similar-flash` anchors normal-flow matches in document space (`position: absolute` on `#rr-similar-layer`) with automatic `position: fixed` live-sync fallback for sticky/fixed/overflow containers, keeping highlights locked to DOM elements while scrolling (`<= 0.05px` measured drift).
  - Triggering similar-element preview or locating an annotation with `applyToSimilar` opens a translucent right-edge **Page Minimap** showing match count (`同类 N 处` / `N similar`), live viewport band, distinct primary (rose/gold) vs sibling (cyan) ticks with anti-collision spacing, hover tooltips, click-to-jump with pulse, pin keep-open (`📌`), and close (`×`).
- **Collapsible & Auto-Shrinking Top Studio Chrome (`H` / `自动收起`)**:
  - Wraps `.rr-topbar` + `.rr-vbar` + `.rr-subbar` inside `.rr-chrome-wrap` with manual collapse (`▲ 收起` / `Hide Bar` button or `H` shortcut) expanding the preview stage to 100% height (`+130px` at 1440×900 / 1280×800, `+197px` at 1000×800) with a slim flush top-center restore notch and `10px` hover-reveal strip.
  - Toggleable **Auto-Hide** (default ON, persisted in `localStorage`) collapses only in **Browse (`V`)** mode when scrolling down past `140px` (never during `Pin`/`Box`/`Arrow`, frozen hover, or open modals), and restores on scroll-to-top (`< 48px`), pointer hover at top edge, `H`, or switching to an annotation tool.
- **Inline `<script>` Local Asset Inlining (`pack-review-html.py`)**:
  - Automatically scans quoted local relative asset paths (e.g. `./assets/*.webp`) inside inline `<script>` / JSON data registries (skipping `type="application/ld+json"`, remote URLs, and missing files), deduplicates them via `AssetRegistry`, and hydrates them cleanly inside offline `srcdoc` previews.
- **Extended Host/QA API (`window.RON_REVIEW_KIT`)**: Adds `setChromeCollapsed`, `setChromeAutoHide`, `flashSimilarElements`, and `clearSimilarFlash`.

## What's New in v3.0
- **Desktop + Mobile (390px) Split-Viewport Review (`Split` / `双屏`)**: Inspect desktop and exact 390px mobile side-by-side with optional synchronized vertical scrolling (`Sync Scroll`). Annotate directly on either pane with automatic `viewport` (`desktop` / `390px`) and measured `viewportWidth` / `viewportHeight` capture.
- **Apply to Similar Elements + Visual Flash (`☑ 同步应用到全页同类元素`)**: Smart semantic-class & table/card structure matching detects matching elements across the page (filtering overly broad plain tags), lets reviewers opt in with one checkbox, and flashes matching elements (`.rr-similar-flash`) for instant visual confirmation on check and on locate replay.
- **One-Click Load Original Text (`✏️ 带入原文` — Before → After Rewrite)**: Load the clicked element's `textSnippet` directly into an inline Before → After rewrite box so reviewers can tweak wording directly and export unambiguous copy replacement pairs to Agents.
- **Lightweight Arrow Annotations (`A`) + Native Canvas Reference Image Markup (`✏️ 圈画`)**:
  - Drag from a source element to a target element in Arrow mode (`A`) to capture dual-ended `meta → targetMeta` locators, SVG pointer overlays, and `#num` badges.
  - Click any attached reference screenshot thumbnail to draw red-pen strokes, red circles, and red arrows with undo/clear on a zero-dependency native Canvas, automatically re-compressed to compact WebP.

## Core Capabilities (v2.3 – v2.5 Retained)
- **Overall Page Note (`📝 整页总览备注`)**: Always-visible sidebar note box with quick cross-block chips, surfaced at the top of `extract-review-feedback.py` and Markdown fix briefs.
- **Freeze Hover (`F` / `3s Timer`)**: Locks CSS `:hover` and JS mega-menus/dropdowns open for annotation and automatically replays the frozen chain on locate.
- **True Bounding-Box Intersection + WCAG 2.1 Contrast Diagnostics**: `Box Draw (B)` captures all intersected content elements (`overlappedElements`), computed `color` / `backgroundColor`, font metrics, and WCAG AA contrast ratio.
- **Defense-in-Depth Anti-Nesting & Self-Healing Overlay**: Prevents `srcdoc` anchor navigation nesting and auto-heals detached overlays across desktop & mobile panes.
- **Universal Host Bridge Hook (`window.RON_REVIEW_BRIDGE`)**: Optional live server sync hook (`onReady`, `onAnnotationsChange`, `exportScreenshots`, `uploadAttachment`) while remaining 100% zero-dependency offline on `file:///`.

## 1. Pack a Single HTML Page (Outbound)

```bash
# Default English UI (reviewer can click EN/中文 anytime)
python -u scripts/pack-review-html.py path/to/page.html -o Page-Review.html --title "Page Review" --title-zh "页面批注评审"

# Default Simplified Chinese UI with SEO/Content quick-phrase presets
python -u scripts/pack-review-html.py path/to/page.html -o Page-Review-ZH.html --title "Page Review" --title-zh "页面批注评审" --lang zh --preset seo
```

Optional flags:
- `--preset <default|seo>` — Category & quick-phrase preset (`default` or `seo`)
- `--max-dim <px>` — Max image dimension when Pillow compresses raster images (default: `960`, or `1520` for `*hero*` images)
- `--quality <1-100>` — WebP quality when Pillow is installed (default: `76`, or `80` for `*hero*`)
- `--keep-external-fonts` — Preserve external Google Fonts `<link>` tags instead of stripping them for offline speed

## 2. Pack Multi-Version Prototypes (A / B / C Comparison Studio)

Create a JSON config following `examples/studio-config.example.json` (`baseDir` resolves relative to the JSON config file's directory), then run:

```bash
python -u scripts/pack-review-html.py --studio path/to/studio-config.json -o Multi-Version-Review.html --lang zh
```

## 3. Extract Feedback & Issue Screenshots from Returned HTML / JSON (Inbound)

**Rule:** Never raw-read a multi-MB returned `.html` directly (embedded base64 assets will bloat context). Always extract via CLI:

```bash
# Extract open feedback as Markdown
python -u scripts/extract-review-feedback.py path/to/Returned-Review.html --status open --format md

# Extract open feedback AND export high-DPI Playwright annotated issue PNGs
python -u scripts/extract-review-feedback.py path/to/Returned-Review.html --status open --screenshots ./issue-shots --format md -o FIX-BRIEF.md

# Extract all statuses (open + resolved) for a specific version to JSON
python -u scripts/extract-review-feedback.py path/to/Returned-Review.html --status all --version A --format json -o feedback.json

# Batch-extract all returned HTML/JSON files from a folder
python -u scripts/extract-review-feedback.py path/to/returned_folder/ --status all --format md -o merged-feedback.md
```

Each extracted brief includes any global `overallNote`, and each comment includes priority, category, version, viewport + exact `viewportWidth`, semantic `section`, `tag` & `classes`, unique `cssSelector`, `xpath`, `textSnippet`, optional `Arrow Route` (`meta → targetMeta`), optional `Suggested Rewrite (Before → After)` (`suggestedText`), optional `Apply to Similar Elements` (`similarElements`), computed `visualStyle` (color, background, fontSize, WCAG 2.1 `contrastRatio`), box `overlappedElements`, optional `attachments` (including red-pen marked WebP references), optional `Screenshot` path (when `--screenshots` is set), and `hoverState`.
