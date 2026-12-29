#!/usr/bin/env python3
"""
HTML Review Studio — Extract Structured Feedback from Returned Annotated HTML or JSON (v3.0)
============================================================================================
Safely parses `<script id="ron-review-payload" type="application/json">` inside
returned standalone Review Studio `.html` (or exported `.json`) without loading
embedded base64 media into agent context.

Usage:
  python -u scripts/extract-review-feedback.py path/to/Returned-Review.html
  python -u scripts/extract-review-feedback.py path/to/Returned-Review.html --status open --format md
  python -u scripts/extract-review-feedback.py path/to/Returned-Review.html --format json -o feedback.json
  python -u scripts/extract-review-feedback.py path/to/folder_of_reviews/ --status all -o merged.md
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

PAYLOAD_RE = re.compile(
    r"""<script\b[^>]*\bid\s*=\s*(?:["']ron-review-payload["']|ron-review-payload\b)[^>]*>([\s\S]*?)</script\s*>""",
    re.IGNORECASE,
)


def configure_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def read_text_auto(path: Path) -> str:
    raw = path.read_bytes()
    for enc in ("utf-8-sig", "utf-8", "gb18030"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def md_code(val: object) -> str:
    """Wrap value in safe Markdown inline code fence even if it contains backticks."""
    s = str(val or "").replace("\r", " ").replace("\n", " ")
    ticks = "`"
    while ticks in s:
        ticks += "`"
    if s.startswith("`") or s.endswith("`"):
        return f"{ticks} {s} {ticks}"
    return f"{ticks}{s}{ticks}"


def format_multiline_comment(comment: str) -> str:
    text = str(comment or "").strip()
    if "\n" not in text:
        return text
    lines = text.splitlines()
    return "\n" + "\n".join(f"  > {ln}" for ln in lines)


def load_payload(path: Path) -> dict:
    raw = read_text_auto(path)
    if path.suffix.lower() == ".json":
        data = json.loads(raw)
    else:
        m = PAYLOAD_RE.search(raw)
        if not m:
            raise ValueError(f"No <script id='ron-review-payload'> block found in {path}")
        text = m.group(1).strip().replace("<\\/", "</")
        if not text or text == "{}":
            return {"annotations": []}
        data = json.loads(text)

    if not isinstance(data, dict):
        raise ValueError(f"Expected JSON object in {path}, got {type(data).__name__}")
    return data


def normalize_status(ann: dict) -> str:
    st = str(ann.get("status") or "open").strip().lower()
    return st or "open"


def format_markdown(
    payload: dict,
    annotations: list[dict],
    source_name: str,
    screenshot_map: dict[str, str] | None = None,
) -> str:
    shot_map = screenshot_map or {}
    open_cnt = sum(1 for a in annotations if normalize_status(a) != "resolved")
    resolved_cnt = len(annotations) - open_cnt
    overall_note = str(payload.get("overallNote") or payload.get("overall_note") or "").strip()
    lines = [
        f"# {payload.get('projectTitle', 'Page Review')} — Extracted Feedback Brief",
        f"- **Source File**: {md_code(source_name)}",
        f"- **Reviewer**: {payload.get('reviewerName', 'Unspecified')}",
        f"- **Saved At**: {payload.get('savedAt') or payload.get('exportedAt') or 'Unknown'}",
        f"- **Saved UI Lang**: {payload.get('lang', 'en')} | **Last Active Version**: {payload.get('lastVersion', '-')}",
        f"- **Matched Annotations**: {len(annotations)} ({open_cnt} open, {resolved_cnt} resolved)",
        "",
    ]
    if overall_note:
        lines.append("## Overall Page Note (Global)")
        for ln in overall_note.splitlines():
            lines.append(f"> {ln}")
        lines.append("")
    if not annotations:
        if not overall_note:
            lines.append("_No annotations found matching the filter._")
        return "\n".join(lines) + "\n"

    for a in annotations:
        meta = a.get("meta") if isinstance(a.get("meta"), dict) else {}
        hover = a.get("hoverState") if isinstance(a.get("hoverState"), dict) else {}
        classes = meta.get("classes") if isinstance(meta.get("classes"), list) else []
        kind_raw = a.get("type")
        kind = "Box Area" if kind_raw == "box" else ("Arrow Pointer" if kind_raw == "arrow" else "Pin")
        status = normalize_status(a)

        lines.append(
            f"## #{a.get('num', '?')} [{str(a.get('priority') or 'medium').upper()} · "
            f"{str(a.get('category') or 'general').upper()}] {a.get('versionLabel') or a.get('version', '-')} ({kind})"
        )
        vp_extra = f" ({a['viewportWidth']}px)" if a.get("viewportWidth") else ""
        lines.append(
            f"- **Status**: {md_code(status)} | **Viewport**: {md_code(a.get('viewport') or '100%')}{vp_extra} | **Author**: {a.get('author') or '-'}"
        )
        lines.append(f"- **Feedback**: {format_multiline_comment(a.get('comment', ''))}")
        target_meta = a.get("targetMeta") if isinstance(a.get("targetMeta"), dict) else None
        if kind_raw == "arrow" and target_meta:
            src_sel = md_code(meta.get("cssSelector", ""))
            dst_sel = md_code(target_meta.get("cssSelector", ""))
            dst_sec = md_code(target_meta.get("section", "Document"))
            lines.append(
                f"- **Arrow Route**: {md_code('<' + str(meta.get('tag', 'unknown')) + '>')} ({src_sel}) → "
                f"{md_code('<' + str(target_meta.get('tag', 'unknown')) + '>')} ({dst_sel}, section: {dst_sec})"
            )
            if target_meta.get("textSnippet"):
                dst_txt = str(target_meta["textSnippet"]).replace("\r", " ").replace("\n", " ")
                lines.append(f'- **Arrow Target Text**: "{dst_txt}"')
        suggested_text = str(a.get("suggestedText") or "").strip()
        if suggested_text:
            lines.append("- **Suggested Rewrite (Before → After)**:")
            if meta.get("textSnippet"):
                orig_txt = str(meta["textSnippet"]).replace("\r", " ").replace("\n", " ")
                lines.append(f'  - **Before**: "{orig_txt}"')
            lines.append(f'  - **After**: "{suggested_text.replace(chr(13), " ").replace(chr(10), " ")}"')
        similar_els = meta.get("similarElements") if isinstance(meta.get("similarElements"), list) else []
        if a.get("applyToSimilar") and similar_els:
            sim_sels = ", ".join(md_code(s.get("selector") or s.get("tag", "")) for s in similar_els if isinstance(s, dict))
            if sim_sels:
                lines.append(f"- **Apply to Similar Elements ({len(similar_els)} more)**: {sim_sels}")
        vs = meta.get("visualStyle") if isinstance(meta.get("visualStyle"), dict) else None
        if vs and vs.get("contrastRatio") is not None:
            aa = "AA PASS" if vs.get("wcagPassAA") else "AA FAIL"
            lines.append(
                f"- **Visual Style & Contrast**: color {md_code(vs.get('color'))} on bg {md_code(vs.get('backgroundColor'))} "
                f"| font {md_code(vs.get('fontSize'))} | contrast **{vs.get('contrastRatio')}:1 ({aa})**"
            )
        atts = a.get("attachments") if isinstance(a.get("attachments"), list) else []
        if atts:
            att_labels = [md_code(att.get("rel_path") or att.get("file") or att.get("name") or "inline-image") for att in atts if isinstance(att, dict)]
            if att_labels:
                lines.append(f"- **Reference Attachments ({len(att_labels)})**: {', '.join(att_labels)}")
        ann_id = str(a.get("id") or "")
        if ann_id and ann_id in shot_map:
            lines.append(f"- **Screenshot**: {md_code(shot_map[ann_id])}")
        if hover.get("frozen"):
            h_parts = []
            if hover.get("triggerSelector"):
                h_parts.append(f"trigger: {md_code(hover['triggerSelector'])}")
            if hover.get("panelSelector"):
                h_parts.append(f"panel: {md_code(hover['panelSelector'])}")
            tabs = hover.get("activeTabs") or []
            if tabs:
                h_parts.append("tabs: " + ", ".join(md_code(t) for t in tabs))
            detail = f" ({', '.join(h_parts)})" if h_parts else ""
            lines.append(f"- **Frozen Hover State**: {hover.get('label', 'Frozen')}{detail}")

        lines.append(f"- **Section**: {md_code(meta.get('section', ''))}")
        cls_str = " ".join(f".{c}" for c in classes) if classes else "(no class)"
        id_str = f" | **ID**: {md_code(meta['id'])}" if meta.get("id") else ""
        lines.append(f"- **Element & Classes**: {md_code('<' + str(meta.get('tag', 'unknown')) + '>')} {md_code(cls_str)}{id_str}")
        lines.append(f"- **CSS Selector**: {md_code(meta.get('cssSelector', ''))}")
        if meta.get("xpath"):
            lines.append(f"- **XPath**: {md_code(meta['xpath'])}")
        if meta.get("textSnippet"):
            snippet = str(meta["textSnippet"]).replace("\r", " ").replace("\n", " ")
            lines.append(f'- **Text Snippet**: "{snippet}"')
        overlapped = meta.get("overlappedElements") if isinstance(meta.get("overlappedElements"), list) else []
        if overlapped:
            cov = ", ".join(md_code(o.get("selector") or o.get("tag", "")) for o in overlapped if isinstance(o, dict))
            if cov:
                lines.append(f"- **Box Covered Elements ({len(overlapped)})**: {cov}")
        if a.get("createdAt"):
            lines.append(f"- **Timestamp**: {md_code(a['createdAt'])}")
        lines.append("")
    return "\n".join(lines) + "\n"


def resolve_input_files(raw_inputs: list[str]) -> list[Path]:
    files: list[Path] = []
    for item in raw_inputs:
        p = Path(item).resolve()
        if not p.exists():
            raise FileNotFoundError(f"Input path not found: {p}")
        if p.is_dir():
            for child in sorted(p.iterdir()):
                if child.is_file() and child.suffix.lower() in (".html", ".htm", ".json"):
                    files.append(child)
        else:
            files.append(p)
    if not files:
        raise ValueError("No .html or .json review files found in the given path(s).")
    return files


def filter_annotations(anns: list[dict], status: str, version: str) -> list[dict]:
    out = [a for a in anns if isinstance(a, dict)]
    if status != "all":
        out = [a for a in out if normalize_status(a) == status]
    if version != "all":
        out = [a for a in out if str(a.get("version", "")).lower() == version.lower()]
    return out


def _parse_viewport_width(vp: object) -> int:
    s = str(vp or "").strip().lower()
    m = re.match(r"^(\d{3,4})\s*px$", s)
    if m:
        return max(360, min(1920, int(m.group(1))))
    if "mobile" in s or "390" in s:
        return 390
    return 1440


def capture_html_screenshots(
    html_path: Path,
    annotations: list[dict],
    out_dir: Path,
) -> dict[str, str]:
    """Export high-DPI annotated per-issue screenshots from a returned Review Studio HTML via Playwright."""
    if html_path.suffix.lower() not in (".html", ".htm") or not annotations:
        return {}
    try:
        from playwright.sync_api import sync_playwright
    except ImportError as exc:
        raise RuntimeError(
            "Playwright is required for --screenshots. Install playwright in your Python environment."
        ) from exc

    out_dir.mkdir(parents=True, exist_ok=True)
    shot_map: dict[str, str] = {}
    file_url = html_path.resolve().as_uri()

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            page = browser.new_page(viewport={"width": 1600, "height": 960}, device_scale_factor=1.5)
            page.goto(file_url, wait_until="load", timeout=30000)
            page.wait_for_function("() => Boolean(window.RON_REVIEW_KIT)", timeout=15000)
            page.evaluate("() => window.RON_REVIEW_KIT.setSidebarCollapsed(true, false)")
            page.wait_for_timeout(350)

            for ann in annotations:
                ann_id = str(ann.get("id") or "")
                num = ann.get("num", 0)
                ver = re.sub(r"[^A-Za-z0-9_-]+", "-", str(ann.get("version") or "MAIN"))
                vp_w = _parse_viewport_width(ann.get("viewport"))
                page.set_viewport_size({"width": max(vp_w + 64, 520), "height": 960})
                page.evaluate(
                    "([id, vp]) => { window.RON_REVIEW_KIT.locateAnnotation(id); }",
                    [ann_id, f"{vp_w}px"],
                )
                page.wait_for_timeout(550)
                fname = f"issue-{int(num):02d}-{ver}.png" if str(num).isdigit() else f"issue-{ver}.png"
                target = out_dir / fname
                frame_el = page.locator("#rrFrameWrap")
                if frame_el.count() > 0:
                    frame_el.screenshot(path=str(target))
                else:
                    page.screenshot(path=str(target))
                if ann_id:
                    shot_map[ann_id] = str(target)
        finally:
            browser.close()
    return shot_map


def main() -> None:
    configure_stdio()

    ap = argparse.ArgumentParser(description="Extract annotations from returned HTML Review Studio HTML/JSON")
    ap.add_argument("input_files", nargs="+", help="Path(s) to returned annotated .html/.json file(s) or a folder")
    ap.add_argument("--status", choices=["all", "open", "resolved"], default="all", help="Filter by status (default: all)")
    ap.add_argument("--version", default="all", help="Filter by version ID (e.g. A, B, C, MAIN)")
    ap.add_argument("--format", choices=["md", "json"], default="md", help="Output format (default: md)")
    ap.add_argument("--screenshots", help="Optional output folder to export high-DPI annotated PNGs via Playwright")
    ap.add_argument("-o", "--output", help="Optional path to write extracted output")
    args = ap.parse_args()

    files = resolve_input_files(args.input_files)
    shot_root = Path(args.screenshots).resolve() if args.screenshots else None

    if len(files) == 1:
        in_path = files[0]
        payload = load_payload(in_path)
        anns = filter_annotations(list(payload.get("annotations") or []), args.status, args.version)
        shot_map = capture_html_screenshots(in_path, anns, shot_root) if shot_root else {}
        if args.format == "json":
            out_obj = {**payload, "annotationCount": len(anns), "screenshots": shot_map, "annotations": anns}
            out_text = json.dumps(out_obj, ensure_ascii=False, indent=2) + "\n"
        else:
            out_text = format_markdown(payload, anns, in_path.name, screenshot_map=shot_map)
        total_matched = len(anns)
    else:
        sections: list[str] = []
        batch_items: list[dict] = []
        total_matched = 0
        for f in files:
            try:
                payload = load_payload(f)
            except Exception as exc:
                print(f"[warn] Skipping {f.name}: {exc}", file=sys.stderr)
                continue
            anns = filter_annotations(list(payload.get("annotations") or []), args.status, args.version)
            total_matched += len(anns)
            sub_shots = capture_html_screenshots(f, anns, shot_root / f.stem) if shot_root else {}
            if args.format == "json":
                batch_items.append({
                    "sourceFile": f.name,
                    **payload,
                    "annotationCount": len(anns),
                    "screenshots": sub_shots,
                    "annotations": anns,
                })
            else:
                sections.append(format_markdown(payload, anns, f.name, screenshot_map=sub_shots))

        if args.format == "json":
            out_text = json.dumps({"files": batch_items, "totalAnnotations": total_matched}, ensure_ascii=False, indent=2) + "\n"
        else:
            out_text = "\n---\n\n".join(sections)

    if args.output:
        out_path = Path(args.output).resolve()
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(out_text, encoding="utf-8")
        print(f"Extracted {total_matched} annotation(s) from {len(files)} file(s) -> {out_path}", flush=True)
    else:
        print(out_text, end="", flush=True)


if __name__ == "__main__":
    main()
