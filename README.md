# HTML Review Studio v3.2

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Runtime Dependencies](https://img.shields.io/badge/Runtime%20Dependencies-Zero-22c55e.svg)](#quick-start)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776ab.svg)](#requirements)
[![Fallow Health](https://img.shields.io/badge/Fallow%20Health-A%20(100)-16a34a.svg)](.fallowrc.json)

**Turn any local HTML page or multi-version A/B/C prototype into a 100% offline, single-file, bilingual (`EN / 中文`) visual review & annotation studio — and extract structured AI-agent-ready fix briefs (`FIX-BRIEF.md`) when reviewers send it back.**

[简体中文文档 (README.zh-CN.md)](README.zh-CN.md)

---

## Why HTML Review Studio?

Most web annotation tools either require a React dev server & source instrumentation, or force your team/clients onto a cloud SaaS account and browser extension. **HTML Review Studio** takes a radically simpler path:

- **100% Offline Single-File `.html`**: Zero server, zero login, zero browser extension, zero external CDN/runtime dependencies. Send one `.html` file over Slack, email, or chat — your reviewer double-clicks it on `file:///` and sends the saved `.html` straight back.
- **Built for AI Coding Agents & Dev Teams**: Every annotation automatically captures the unique `cssSelector`, `xpath`, semantic `section` landmark, computed `color` / `backgroundColor`, **WCAG 2.1 contrast ratio**, measured `viewportWidth`, and optional Playwright annotated screenshots.
- **Solves Real-World Review Pain Points**:
  - **In-Place Offline Save (`Ctrl+S` / File System Access API)**: First save picks the target `.html` once and caches the file handle in memory; subsequent `Ctrl+S` or Save clicks overwrite the exact same file in place (zero `(1)(2)(3)` download clutter). `Shift+Click` Save forces Save As, with seamless download fallback on browsers without File System Access API.
  - **4-Tier Anti-Drift DOM Anchor Locator (`anchorHints`)**: Automatically captures `nearestHeading`, `textPrefix`, and stable `attrSignature` (`id` / `data-testid` / `aria-label` / `name` / `href` / `src`) so pins, boxes, arrows, and Playwright screenshots survive DOM edits and `:nth-of-type` shifts across **L1 `cssSelector` → L2 `xpath` → L3 `attrSignature` → L4 semantic text+heading scoring**.
  - **Hover + Animation / `<video>` Dual Freeze (`F` / `3s Timer`)**: Locks CSS `:hover` dropdowns and JS mega-menus open while pausing CSS animations, transitions, and playing `<video>` elements (exempting studio locate/similar flashes) — or press `F` directly to freeze moving banners/videos before annotating.
  - **Privacy Mosaic Brush (`▦`) in Canvas Reference Markup**: Alongside red pen, circle, and arrow tools, drag rectangles to pixelate sensitive emails, prices, or PII with full multi-step `Undo`/`Clear`, permanently flattened into WebP on save.
  - **Alt-Key Element Dimension & Spacing Ruler**: Hold `Alt` in Browse (`V`) or Pin (`P`) mode to inspect exact `W × H px` and 4-way pixel distances (`↑/↓/←/→`) to parent/sibling bounds without opening DevTools; clears instantly on key release or window blur.
  - **Desktop + Mobile (390px) Split-Viewport Review (`Split`)**: Inspect desktop and exact `390px` mobile side-by-side with optional synchronized scrolling (`Sync Scroll`), annotating directly on either pane.
  - **Apply to Similar Elements + Scroll-Synced Flash & Interactive Minimap**: Automatically detects matching elements across the page (semantic classes, cards, table columns), anchors highlight overlays in document space (with automatic `position: fixed` live sync for sticky/overflow containers) so boxes never detach during scrolling, and opens a compact right-edge **Page Minimap** with live viewport band, primary/sibling ticks, anti-collision spacing, tooltips, click-to-jump, and keep-open pin.
  - **Collapsible & Auto-Shrinking Top Chrome (`H` / `Auto-Hide`)**: Smoothly collapses the top toolbar, scrollable version strip, and viewport sub-bar to `0px` with a flush top-center restore notch and `10px` hover-reveal strip. Auto-Hide (default ON, persisted in `localStorage`) only triggers in Browse (`V`) mode when scrolling down past `140px`.
  - **Horizontally Scrollable Multi-Version Strip**: Handles 5–20+ prototype versions cleanly with `1 / N` counter, `‹` / `›` navigation buttons, wheel-to-horizontal-scroll, edge fades, and active-tab auto-scroll.
  - **Inline `<script>` Local Asset Inlining**: `pack-review-html.py` automatically scans quoted local relative asset paths (e.g. `./assets/*.webp`) inside inline `<script>` / JSON data registries (skipping `application/ld+json`), deduplicating them via `AssetRegistry` for offline `srcdoc` hydration.
  - **One-Click Load Original (`Before → After`)**: Pull the clicked element's text directly into an inline rewrite box to deliver unambiguous copy replacements.
  - **Lightweight Arrow Annotations (`A`) + Native Canvas Reference Image Markup**: Drag arrows from source to target (`meta → targetMeta`), and draw red-pen strokes, circles, and arrows directly on pasted/uploaded reference screenshots (compressed to compact WebP).

---

## Visual Tour (v3.2)

### 1. Desktop + Mobile (390px) Split-Viewport Review & Dual-Pane Annotation
![Split Viewport Review](docs/screenshots/01-split-viewport.png)

### 2. Apply to Similar Elements (Flash Highlight) + One-Click Before → After Copy Rewrite
![Similar Elements & Before After Rewrite](docs/screenshots/02-similar-flash-rewrite.png)

### 3. Native Canvas Red-Pen / Circle / Arrow Markup on Reference Screenshots
![Reference Attachment Canvas Markup](docs/screenshots/03-attachment-markup.png)

### 4. Lightweight Arrow Pointer Overlay (`A`) & Structured Feedback Sidebar
![Arrow Annotation Overlay](docs/screenshots/04-arrow-annotation.png)

---

## Requirements

- **Python 3.9+** (standard library only — **zero required third-party packages**).
- Optional: `pip install pillow` — automatically compresses embedded raster images to compact WebP, preserves animated GIFs, and handles EXIF rotation.
- Optional: `pip install playwright` — only needed if you pass `--screenshots` to `extract-review-feedback.py` to export high-DPI annotated PNGs.

---

## Quick Start

### 1. Pack a Single HTML Page
```bash
# Default English UI (reviewer can toggle EN / 中文 live anytime)
python -u scripts/pack-review-html.py examples/sample-page.html -o Sample-Review.html --title "Landing Page Review" --title-zh "落地页评审"

# Default Simplified Chinese UI with SEO/content quick-phrase preset
python -u scripts/pack-review-html.py path/to/page.html -o Page-Review-ZH.html --title "Page Review" --title-zh "页面批注评审" --lang zh --preset seo
```

### 2. Pack Multi-Version Prototypes (A / B / C Comparison Studio)
Edit `examples/studio-config.example.json` (`baseDir` resolves relative to the config JSON):
```bash
python -u scripts/pack-review-html.py --studio examples/studio-config.example.json -o Multi-Version-Review.html
```

### 3. Extract AI-Ready Fix Brief from Returned HTML / JSON
Never load a multi-MB returned `.html` raw into an LLM context — use the zero-bloat CLI extractor:
```bash
# Extract open annotations as Markdown
python -u scripts/extract-review-feedback.py Returned-Review.html --status open --format md -o FIX-BRIEF.md

# Extract Markdown + high-DPI Playwright annotated issue PNGs
python -u scripts/extract-review-feedback.py Returned-Review.html --status open --screenshots ./issue-shots --format md -o FIX-BRIEF.md

# Batch-extract a whole folder of returned files to JSON
python -u scripts/extract-review-feedback.py ./returned_reviews/ --status all --format json -o merged.json
```

### Windows Drag-and-Drop Shortcuts
- Drag one or more `.html` files onto `打包单个网页.cmd` to instantly pack offline review editions.
- Drag returned `.html` / `.json` files (or a folder) onto `提取回传批注.cmd` to export Markdown fix briefs.

---

## Install as an AI Coding Agent Skill

Works out of the box with Antigravity, Claude Code, Codex, and Orca:
- **Windows**: Run `INSTALL-SKILL.cmd`
- **macOS / Linux**: Run `bash install-skill.sh`

Then simply ask your agent:
- *"Use `html-review-studio` to pack `landing.html` for visual review."*
- *"Use `html-review-studio` to extract `Landing-Review_Alex.html` and fix every open issue."*

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `V` | **Browse** mode (interact with links, scroll, test menus normally) |
| `P` | **Pin** mode (hover element inspector, click to drop a numbered pin) |
| `B` | **Draw Box** mode (drag rectangle, auto-captures all intersected elements & WCAG contrast) |
| `A` | **Arrow** mode (drag from source element to target element, records dual locators) |
| `F` | **Freeze / Unfreeze Hover & Motion** (lock open dropdowns + pause CSS animations & `<video>`, or click `3s Timer`) |
| `Alt` (hold) | **Dimension & Spacing Ruler** in Browse (`V`) / Pin (`P`) mode (`W × H px` + 4-way distances) |
| `Ctrl/Cmd + S` | **In-Place Save** annotated HTML (`Shift+Click` Save button to Save As) |
| `C` | Collapse / expand the right feedback sidebar |
| `H` | Collapse / expand the top studio toolbar (`Auto-Hide` toggleable in toolbar) |
| `Ctrl/Cmd + Enter` | Save current annotation inside the composer modal |
| `Esc` | Stepwise close markup modal → composer → cancel timer → unfreeze hover → Browse mode |

---

## Host Bridge & Programmatic API

HTML Review Studio runs 100% offline by default, and optionally supports live server sync via `window.RON_REVIEW_BRIDGE` (`onReady`, `onAnnotationsChange`, `exportScreenshots`, `uploadAttachment`). Public runtime helpers are exposed on `window.HTML_REVIEW_STUDIO` (alias of `window.RON_REVIEW_KIT`), including `setChromeCollapsed`, `setChromeAutoHide`, `flashSimilarElements`, `clearSimilarFlash`, and `resolveElement`.

---

## Development & Verification

```bash
node --check scripts/ron-review-kit.js
python -u -m py_compile scripts/pack-review-html.py scripts/extract-review-feedback.py
python -u -m unittest discover tests -v
```

---

## License

MIT License — see [LICENSE](LICENSE).
