#!/usr/bin/env python3
"""Automated regression tests for HTML Review Studio v3.1 standalone OSS kit."""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"
EXAMPLES = ROOT / "examples"


class HtmlReviewStudioOssTests(unittest.TestCase):
    def test_pack_single_page_and_refuse_repack(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_html = Path(tmp) / "Sample-Review.html"
            proc = subprocess.run(
                [
                    sys.executable,
                    "-u",
                    str(SCRIPTS / "pack-review-html.py"),
                    str(EXAMPLES / "sample-page.html"),
                    "-o",
                    str(out_html),
                    "--title",
                    "Sample Page Review",
                    "--lang",
                    "en",
                ],
                capture_output=True,
                text=True,
                check=True,
            )
            self.assertIn("Packed successfully", proc.stdout)
            content = out_html.read_text(encoding="utf-8")
            self.assertIn('id="ron-studio-config"', content)
            self.assertIn('id="rrStageFrame"', content)
            self.assertIn('id="rrStageFrameMobile"', content)
            self.assertIn('data-rr-vp="split"', content)
            self.assertIn('data-rr-mode="arrow"', content)
            self.assertIn('id="rrMarkupModal"', content)

            # Re-packing an already-packed review HTML must be refused
            repack = subprocess.run(
                [
                    sys.executable,
                    "-u",
                    str(SCRIPTS / "pack-review-html.py"),
                    str(out_html),
                    "-o",
                    str(Path(tmp) / "Double-Packed.html"),
                ],
                capture_output=True,
                text=True,
            )
            self.assertNotEqual(repack.returncode, 0)
            self.assertIn("already-packed", repack.stderr + repack.stdout)

    def test_pack_multi_version_studio_and_seo_preset(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_html = Path(tmp) / "Studio-Review.html"
            subprocess.run(
                [
                    sys.executable,
                    "-u",
                    str(SCRIPTS / "pack-review-html.py"),
                    "--studio",
                    str(EXAMPLES / "studio-config.example.json"),
                    "-o",
                    str(out_html),
                    "--preset",
                    "seo",
                ],
                capture_output=True,
                text=True,
                check=True,
            )
            content = out_html.read_text(encoding="utf-8")
            self.assertIn('id="ron-version-src-A"', content)
            self.assertIn("Verify claims", content)

    def test_extract_v3_annotations_markdown_and_json(self) -> None:
        payload = {
            "schema": "ron-review-kit/v1",
            "projectTitle": "Landing Page v3",
            "reviewerName": "Alex",
            "lang": "en",
            "overallNote": "Audit contrast across all secondary cards.",
            "annotations": [
                {
                    "id": "ann_arrow_1",
                    "num": 1,
                    "type": "arrow",
                    "version": "MAIN",
                    "versionLabel": "Main",
                    "viewport": "desktop",
                    "viewportWidth": 1280,
                    "category": "layout",
                    "priority": "high",
                    "comment": "Align CTA directly beneath hero subtitle.",
                    "status": "open",
                    "meta": {
                        "tag": "a",
                        "classes": ["cta-btn"],
                        "section": "section.hero-section",
                        "cssSelector": "section.hero-section > a.cta-btn",
                        "textSnippet": "Request a Quote",
                    },
                    "targetMeta": {
                        "tag": "h1",
                        "classes": [],
                        "section": "section.hero-section",
                        "cssSelector": "section.hero-section > h1",
                        "textSnippet": "Try Pinning",
                    },
                    "anchor": {"relX": 0.5, "relY": 0.5, "pageX": 100, "pageY": 200},
                    "startAnchor": {"relX": 0.5, "relY": 0.5, "pageX": 100, "pageY": 200},
                    "endAnchor": {"relX": 0.5, "relY": 0.5, "pageX": 100, "pageY": 120},
                },
                {
                    "id": "ann_sim_rw_2",
                    "num": 2,
                    "type": "pin",
                    "version": "MAIN",
                    "versionLabel": "Main",
                    "viewport": "390px",
                    "viewportWidth": 390,
                    "category": "copy",
                    "priority": "medium",
                    "comment": "Tighten card heading copy across all feature cards.",
                    "suggestedText": "01 · Pin Elements",
                    "applyToSimilar": True,
                    "status": "open",
                    "meta": {
                        "tag": "h3",
                        "classes": [],
                        "section": "section.cards-section",
                        "cssSelector": "#pricing > h3",
                        "textSnippet": "01 · Pin Any Element",
                        "similarElements": [
                            {"selector": "#about > h3", "tag": "h3", "text": "02 · Draw Highlight Boxes"},
                            {"selector": "#contact > h3", "tag": "h3", "text": "03 · One-Click Offline Save"},
                        ],
                    },
                    "anchor": {"relX": 0.5, "relY": 0.5, "pageX": 80, "pageY": 420},
                },
            ],
        }
        with tempfile.TemporaryDirectory() as tmp:
            in_json = Path(tmp) / "returned.json"
            in_json.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
            md_proc = subprocess.run(
                [
                    sys.executable,
                    "-u",
                    str(SCRIPTS / "extract-review-feedback.py"),
                    str(in_json),
                    "--status",
                    "open",
                    "--format",
                    "md",
                ],
                capture_output=True,
                text=True,
                encoding="utf-8",
                check=True,
            )
            md = md_proc.stdout
            self.assertIn("## Overall Page Note (Global)", md)
            self.assertIn("Arrow Pointer", md)
            self.assertIn("Arrow Route", md)
            self.assertIn("Suggested Rewrite (Before → After)", md)
            self.assertIn("01 · Pin Elements", md)
            self.assertIn("Apply to Similar Elements (2 more)", md)

    def test_v31_script_asset_inlining_and_chrome_hooks(self) -> None:
        import base64
        import re

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            assets = root / "assets"
            assets.mkdir()
            # Minimal valid 1x1 PNG (zero Pillow dependency required in CI)
            tiny_png = base64.b64decode(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
            )
            (assets / "shared.png").write_bytes(tiny_png)
            (assets / "only-js.png").write_bytes(tiny_png)

            src = root / "page.html"
            src.write_text(
                """<!doctype html><html><head><title>v3.1 Test</title>
<script>window.__REGISTRY__ = {"shared": "./assets/shared.png", "jsOnly": "./assets/only-js.png", "escaped": ".\\/assets\\/only-js.png", "remote": "https://example.com/a.png", "missing": "./assets/nope.png"};</script>
<script type="application/ld+json">{"@type":"Article","image":["./assets/shared.png"]}</script>
</head><body><img src="./assets/shared.png" alt="shared"></body></html>""",
                encoding="utf-8",
            )
            out_html = root / "Packed.html"
            subprocess.run(
                [sys.executable, "-u", str(SCRIPTS / "pack-review-html.py"), str(src), "-o", str(out_html)],
                capture_output=True,
                text=True,
                check=True,
            )
            packed = out_html.read_text(encoding="utf-8")
            # v3.1 chrome collapse, auto-hide, minimap & scrollable version bar hooks
            for hook in (
                'id="rrChromeWrap"',
                'id="rrBtnAutoHideChrome"',
                'id="rrBtnCollapseChrome"',
                'id="rrChromeRestorePill"',
                'id="rrTopRevealStrip"',
                'id="rrVersionBar"',
                'id="rrVtabPrev"',
                'id="rrVtabNext"',
                'id="rrMinimap"',
                'id="rrMinimapTicks"',
                "window.HTML_REVIEW_STUDIO = window.RON_REVIEW_KIT",
            ):
                self.assertIn(hook, packed)

            am = json.loads(re.search(r'id="ron-asset-map"[^>]*>(\{.*?\})</script>', packed).group(1))
            self.assertEqual(len(am), 2)
            decoded = base64.b64decode(
                re.search(r'id="ron-version-src-MAIN"[^>]*>([^<]+)</script>', packed).group(1).strip()
            ).decode("utf-8")
            ld_json = re.search(r'<script type="application/ld\+json">([\s\S]*?)</script>', decoded).group(1)
            self.assertIn('"./assets/shared.png"', ld_json)
            reg = json.loads(re.search(r"window\.__REGISTRY__ = (\{.*?\});", decoded).group(1))
            self.assertTrue(reg["shared"].startswith("__RR_ASSET_"))
            self.assertTrue(reg["jsOnly"].startswith("__RR_ASSET_"))
            self.assertEqual(reg["jsOnly"], reg["escaped"])
            self.assertEqual(reg["remote"], "https://example.com/a.png")
            self.assertEqual(reg["missing"], "./assets/nope.png")

    def test_v32_capabilities_present_in_packed_html(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_html = Path(tmp) / "v32-Sample.html"
            subprocess.run(
                [
                    sys.executable,
                    "-u",
                    str(SCRIPTS / "pack-review-html.py"),
                    str(EXAMPLES / "sample-page.html"),
                    "-o",
                    str(out_html),
                ],
                capture_output=True,
                text=True,
                check=True,
            )
            packed = out_html.read_text(encoding="utf-8")
            for token in (
                'data-rr-mtool="mosaic"',
                "showSaveFilePicker",
                "resolveElementWithFallback",
                "rr-freeze-anim",
                "rr-ruler-layer",
                "drawMarkupMosaic",
                "window.HTML_REVIEW_STUDIO = window.RON_REVIEW_KIT",
            ):
                self.assertIn(token, packed)


if __name__ == "__main__":
    unittest.main()
