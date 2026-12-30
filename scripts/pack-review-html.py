#!/usr/bin/env python3
"""
HTML Review Studio — Universal Single-File Offline HTML Review Packer (v3.1)
============================================================================
Turn ANY local HTML page OR multi-version A/B/C prototype set into a
100% self-contained, offline, bilingual (EN / 中文) visual review & annotation HTML file.

Usage:
  1) Single-page mode:
       python -u scripts/pack-review-html.py path/to/page.html -o Page-Review.html --title "Landing Page Review" --lang zh

  2) Multi-version Studio mode:
       python -u scripts/pack-review-html.py --studio examples/studio-config.example.json -o Multi-Version-Review.html
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import html as html_lib
import io
import json
import mimetypes
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

try:
    from PIL import Image, ImageOps
except ImportError:
    Image = None
    ImageOps = None

KIT_DIR = Path(__file__).resolve().parent
SHELL_PATH = KIT_DIR / "studio-shell.html"
ENGINE_PATH = KIT_DIR / "ron-review-kit.js"

ASSET_EXTS = {
    ".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif", ".bmp", ".ico", ".avif",
    ".woff2", ".woff", ".ttf", ".otf", ".eot",
}
SKIP_SCHEMES = ("http://", "https://", "//", "data:", "blob:", "mailto:", "tel:", "javascript:", "#")
COMMENT_RE = re.compile(r"<!--[\s\S]*?-->")
ALREADY_PACKED_MARKERS = (
    'id="ron-studio-config"',
    "id='ron-studio-config'",
    'id="rrStageFrame"',
    "id='rrStageFrame'",
    'data-rr-self-guard="1"',
)


def configure_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def read_text_auto(path: Path) -> str:
    """Read text file cleanly handling UTF-8 BOM and common Windows encodings (GB18030)."""
    raw = path.read_bytes()
    for enc in ("utf-8-sig", "utf-8", "gb18030"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def is_external_or_special_url(url: str) -> bool:
    u = url.strip().lower()
    return (not u) or u.startswith(SKIP_SCHEMES)


def resolve_local_url(raw_url: str, base_dir: Path) -> Path | None:
    """Resolve a local relative URL (stripping ?query/#hash and unquoting %20) to an existing file."""
    if is_external_or_special_url(raw_url):
        return None
    clean_path = unquote(urlsplit(raw_url.strip()).path)
    if not clean_path:
        return None
    candidate = (base_dir / clean_path).resolve()
    try:
        if candidate.is_file():
            return candidate
    except OSError:
        return None
    return None


def safe_inline_script_text(js: str) -> str:
    return re.sub(r"</script", r"<\/script", js, flags=re.IGNORECASE)


def safe_inline_style_text(css: str) -> str:
    return re.sub(r"</style", r"<\/style", css, flags=re.IGNORECASE)


def safe_json_for_script(obj: object, indent: int | None = None) -> str:
    """Serialize JSON safe to embed inside <script> (escapes < to neutralize </script> and <!--)."""
    return json.dumps(obj, ensure_ascii=False, indent=indent).replace("<", "\\u003c")


def compress_image_to_data_uri(
    img_path: Path,
    max_dim: int | None = None,
    quality: int | None = None,
) -> str:
    """Convert raster images to compact WebP/PNG data URIs (gracefully falls back without Pillow)."""
    ext = img_path.suffix.lower()
    raw = img_path.read_bytes()

    if ext == ".svg":
        b64 = base64.b64encode(raw).decode("ascii")
        return f"data:image/svg+xml;base64,{b64}"

    if ext == ".ico":
        b64 = base64.b64encode(raw).decode("ascii")
        return f"data:image/x-icon;base64,{b64}"

    if ext == ".png" and ("logo" in img_path.stem.lower() or len(raw) < 40_000):
        b64 = base64.b64encode(raw).decode("ascii")
        return f"data:image/png;base64,{b64}"

    if Image is not None and ext in (".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"):
        eff_max = max_dim if max_dim is not None else (1520 if "hero" in img_path.stem.lower() else 960)
        eff_q = quality if quality is not None else (80 if "hero" in img_path.stem.lower() else 76)
        try:
            with Image.open(img_path) as im:
                # Preserve animated GIFs intact instead of flattening to frame 0
                if getattr(im, "is_animated", False):
                    b64 = base64.b64encode(raw).decode("ascii")
                    return f"data:image/gif;base64,{b64}"
                if ImageOps is not None:
                    im = ImageOps.exif_transpose(im)
                has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
                if max(im.size) > eff_max:
                    im.thumbnail((eff_max, eff_max), Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                im.convert("RGBA" if has_alpha else "RGB").save(buf, format="WEBP", quality=eff_q, method=5)
                data = buf.getvalue()
                if len(data) < len(raw):
                    b64 = base64.b64encode(data).decode("ascii")
                    return f"data:image/webp;base64,{b64}"
        except Exception:
            pass

    mime_map = {
        ".webp": "image/webp",
        ".avif": "image/avif",
        ".gif": "image/gif",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".bmp": "image/bmp",
    }
    mime = mime_map.get(ext) or mimetypes.guess_type(str(img_path))[0] or "application/octet-stream"
    return f"data:{mime};base64,{base64.b64encode(raw).decode('ascii')}"


def encode_file_to_data_uri(
    asset_path: Path,
    max_dim: int | None = None,
    quality: int | None = None,
) -> str:
    ext = asset_path.suffix.lower()
    if ext in (".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".svg", ".ico"):
        return compress_image_to_data_uri(asset_path, max_dim=max_dim, quality=quality)
    raw = asset_path.read_bytes()
    mime_map = {
        ".woff2": "font/woff2",
        ".woff": "font/woff",
        ".ttf": "font/ttf",
        ".otf": "font/otf",
        ".eot": "application/vnd.ms-fontobject",
        ".avif": "image/avif",
        ".svg": "image/svg+xml",
    }
    mime = mime_map.get(ext) or mimetypes.guess_type(str(asset_path))[0] or "application/octet-stream"
    return f"data:{mime};base64,{base64.b64encode(raw).decode('ascii')}"


class AssetRegistry:
    """Deduplicates local binary/font/image assets across versions by canonical resolved Path."""

    def __init__(self, max_dim: int | None = None, quality: int | None = None) -> None:
        self.max_dim = max_dim
        self.quality = quality
        self._path_to_token: dict[Path, str] = {}
        self.asset_map: dict[str, str] = {}

    def register(self, file_path: Path) -> str:
        resolved = file_path.resolve()
        token = self._path_to_token.get(resolved)
        if token is not None:
            return token
        digest = hashlib.sha256(str(resolved).encode("utf-8")).hexdigest()[:12]
        token = f"__RR_ASSET_{digest}__"
        self._path_to_token[resolved] = token
        self.asset_map[token] = encode_file_to_data_uri(
            resolved, max_dim=self.max_dim, quality=self.quality
        )
        return token


def _mask_html_comments(html_text: str) -> tuple[str, list[str]]:
    comments: list[str] = []

    def repl(m: re.Match) -> str:
        idx = len(comments)
        comments.append(m.group(0))
        return f"__RR_HTML_COMMENT_{idx}__"

    return COMMENT_RE.sub(repl, html_text), comments


def _unmask_html_comments(html_text: str, comments: list[str]) -> str:
    if not comments:
        return html_text
    return re.sub(r"__RR_HTML_COMMENT_(\d+)__", lambda m: comments[int(m.group(1))], html_text)


CSS_IMPORT_RE = re.compile(
    r"""@import\s+(?:url\(\s*(?:["']([^"']+)["']|([^)'"\s]+))\s*\)|["']([^"']+)["'])([^;]*);""",
    re.IGNORECASE,
)
CSS_URL_RE = re.compile(
    r"""url\(\s*(?:(["'])([^"']+)\1|([^)'"\s]+))\s*\)""",
    re.IGNORECASE,
)
SCRIPT_ASSET_STR_RE = re.compile(
    r"""(["'])((?:\\/|[^"'\\\r\n]){1,512})\1"""
)
SCRIPT_ASSET_EXT_RE = re.compile(
    r"""\.(?:png|jpe?g|webp|svg|gif|bmp|ico|avif|woff2?|ttf|otf|eot)(?:[?#][^\s"']*)?$""",
    re.IGNORECASE,
)
SKIP_SCRIPT_TYPES = {"application/ld+json", "importmap", "speculationrules"}


def rewrite_inline_script_assets(
    js_text: str,
    html_dir: Path,
    registry: AssetRegistry,
    project_root: Path | None = None,
) -> str:
    """Rewrite quoted local relative asset paths inside inline <script> blocks to AssetRegistry tokens."""
    root_resolved = project_root.resolve() if project_root is not None else None

    def repl_str(m: re.Match) -> str:
        quote, raw_val = m.group(1), m.group(2)
        candidate_val = raw_val.replace("\\/", "/").strip()
        if (
            not candidate_val
            or is_external_or_special_url(candidate_val)
            or candidate_val.startswith(("/", "\\"))
            or re.match(r"^[a-zA-Z]:", candidate_val)
            or not SCRIPT_ASSET_EXT_RE.search(candidate_val)
        ):
            return m.group(0)
        target = resolve_local_url(candidate_val, html_dir)
        if not target or target.suffix.lower() not in ASSET_EXTS:
            return m.group(0)
        if root_resolved is not None:
            try:
                if not target.is_relative_to(root_resolved):
                    return m.group(0)
            except (ValueError, OSError):
                return m.group(0)
        token = registry.register(target)
        return f"{quote}{token}{quote}"

    return SCRIPT_ASSET_STR_RE.sub(repl_str, js_text)


def rewrite_css_assets(
    css_text: str,
    css_dir: Path,
    registry: AssetRegistry,
    visited: set[Path] | None = None,
) -> str:
    """Inline local @import stylesheets and rewrite local url(...) relative to css_dir."""
    if visited is None:
        visited = set()

    def repl_import(m: re.Match) -> str:
        raw_url = (m.group(1) or m.group(2) or m.group(3) or "").strip()
        media_tail = (m.group(4) or "").strip()
        target = resolve_local_url(raw_url, css_dir)
        if not target or target in visited:
            return m.group(0)
        visited.add(target)
        imported = rewrite_css_assets(read_text_auto(target), target.parent, registry, visited)
        if media_tail:
            return f"@media {media_tail} {{\n{imported}\n}}"
        return imported

    css_text = CSS_IMPORT_RE.sub(repl_import, css_text)

    def repl_url(m: re.Match) -> str:
        raw_url = (m.group(2) or m.group(3) or "").strip()
        target = resolve_local_url(raw_url, css_dir)
        if not target or target.suffix.lower() not in ASSET_EXTS:
            return m.group(0)
        token = registry.register(target)
        return f'url("{token}")'

    return CSS_URL_RE.sub(repl_url, css_text)


TAG_ATTR_RE = re.compile(
    r"""([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?"""
)


def parse_tag_attrs(tag_html: str) -> dict[str, str]:
    inner = re.sub(r"^<\s*[a-zA-Z0-9_-]+", "", tag_html)
    inner = re.sub(r"/?>\s*$", "", inner)
    attrs: dict[str, str] = {}
    for m in TAG_ATTR_RE.finditer(inner):
        name = m.group(1).lower()
        val = m.group(2) if m.group(2) is not None else (
            m.group(3) if m.group(3) is not None else (m.group(4) or "")
        )
        attrs[name] = val
    return attrs


def rewrite_srcset_value(srcset: str, html_dir: Path, registry: AssetRegistry) -> str:
    parts: list[str] = []
    for item in srcset.split(","):
        stripped = item.strip()
        if not stripped:
            continue
        tokens = stripped.split()
        raw_url = tokens[0]
        desc = " ".join(tokens[1:])
        target = resolve_local_url(raw_url, html_dir)
        if target and target.suffix.lower() in ASSET_EXTS:
            tok = registry.register(target)
            parts.append(f"{tok} {desc}".strip())
        else:
            parts.append(stripped)
    return ", ".join(parts)


def inline_local_resources(
    html_text: str,
    html_dir: Path,
    registry: AssetRegistry,
    strip_external_fonts: bool = True,
    project_root: Path | None = None,
) -> str:
    """Inline local CSS/JS and rewrite local HTML/CSS asset references context-aware."""
    masked, comments = _mask_html_comments(html_text)

    # 0. Neutralize meta refresh redirects & unsafe <base target="_top|_parent"> that could escape iframe
    masked = re.sub(
        r"""<meta\b[^>]*\bhttp-equiv\s*=\s*(?:"refresh"|'refresh'|refresh(?=\s|/|>))[^>]*>""",
        "<!-- rr-blocked-meta-refresh -->",
        masked,
        flags=re.IGNORECASE,
    )

    def repl_base_tag(m: re.Match) -> str:
        tag = m.group(0)
        tag = re.sub(
            r"""\s+\btarget\s*=\s*(?:"_(?:top|parent)"|'_(?:top|parent)'|_(?:top|parent))""",
            "",
            tag,
            flags=re.IGNORECASE,
        )
        if not re.search(r"\b(?:href|target)\s*=", tag, flags=re.IGNORECASE):
            return ""
        return tag

    masked = re.sub(r"<base\b[^>]*>", repl_base_tag, masked, flags=re.IGNORECASE)

    # 1. Process <link ...> tags (local stylesheets, icons, external font stripping)
    def repl_link(m: re.Match) -> str:
        full_tag = m.group(0)
        attrs = parse_tag_attrs(full_tag)
        rel_tokens = set(attrs.get("rel", "").lower().split())
        href = attrs.get("href", "").strip()

        if "stylesheet" in rel_tokens and href:
            if is_external_or_special_url(href):
                if strip_external_fonts and "fonts.googleapis.com" in href.lower():
                    return ""
                return full_tag
            css_file = resolve_local_url(href, html_dir)
            if not css_file:
                return full_tag
            css = rewrite_css_assets(read_text_auto(css_file), css_file.parent, registry, {css_file})
            css = safe_inline_style_text(css)
            media_attr = f' media="{html_lib.escape(attrs["media"], quote=True)}"' if attrs.get("media") else ""
            return f'<style data-inlined="{html_lib.escape(href, quote=True)}"{media_attr}>\n{css}\n</style>'

        if strip_external_fonts and ({"preload", "preconnect"} & rel_tokens):
            if (
                "fonts.googleapis.com" in href.lower()
                or "fonts.gstatic.com" in href.lower()
                or attrs.get("as", "").lower() == "font"
            ):
                return ""

        if ({"icon", "shortcut", "apple-touch-icon"} & rel_tokens) and href:
            target = resolve_local_url(href, html_dir)
            if target and target.suffix.lower() in ASSET_EXTS:
                token = registry.register(target)
                return re.sub(
                    r"""(\bhref\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+)""",
                    lambda hm: f'{hm.group(1)}"{token}"',
                    full_tag,
                    count=1,
                    flags=re.IGNORECASE,
                )

        return full_tag

    masked = re.sub(r"<link\b[^>]*>", repl_link, masked, flags=re.IGNORECASE)

    # 2. Rewrite inline <style>...</style> url(...) and @import
    def repl_inline_style(m: re.Match) -> str:
        open_tag, body, close_tag = m.group(1), m.group(2), m.group(3)
        if 'data-inlined=' in open_tag.lower():
            return m.group(0)
        rewritten = safe_inline_style_text(rewrite_css_assets(body, html_dir, registry))
        return f"{open_tag}{rewritten}{close_tag}"

    masked = re.sub(
        r"(<style\b[^>]*>)([\s\S]*?)(</style\s*>)",
        repl_inline_style,
        masked,
        flags=re.IGNORECASE,
    )

    # 3. Inline local <script src=...></script> preserving type/defer/async/nomodule
    def repl_script(m: re.Match) -> str:
        open_tag = m.group(1)
        attrs = parse_tag_attrs(open_tag)
        src = attrs.get("src", "").strip()
        if not src or is_external_or_special_url(src):
            return m.group(0)
        js_file = resolve_local_url(src, html_dir)
        if not js_file:
            return m.group(0)
        js = safe_inline_script_text(read_text_auto(js_file))
        preserved: list[str] = [f'data-inlined="{html_lib.escape(src, quote=True)}"']
        if attrs.get("type"):
            preserved.append(f'type="{html_lib.escape(attrs["type"], quote=True)}"')
        for bool_attr in ("defer", "async", "nomodule"):
            if bool_attr in attrs:
                preserved.append(bool_attr)
        return f"<script {' '.join(preserved)}>\n{js}\n</script>"

    masked = re.sub(
        r"(<script\b[^>]*\bsrc\s*=\s*(?:\"[^\"]*\"|'[^']*'|[^\s\"'=<>`]+)[^>]*>)\s*</script\s*>",
        repl_script,
        masked,
        flags=re.IGNORECASE,
    )

    # 3b. Rewrite local relative asset paths inside inline <script> blocks (e.g. JSON registries)
    def repl_inline_script_assets(m: re.Match) -> str:
        open_tag, body, close_tag = m.group(1), m.group(2), m.group(3)
        attrs = parse_tag_attrs(open_tag)
        if attrs.get("src", "").strip():
            return m.group(0)
        stype = attrs.get("type", "").strip().lower().split(";")[0].strip()
        if stype in SKIP_SCRIPT_TYPES:
            return m.group(0)
        if "." not in body:
            return m.group(0)
        rewritten = rewrite_inline_script_assets(body, html_dir, registry, project_root=project_root)
        return f"{open_tag}{rewritten}{close_tag}"

    masked = re.sub(
        r"(<script\b[^>]*>)([\s\S]*?)(</script\s*>)",
        repl_inline_script_assets,
        masked,
        flags=re.IGNORECASE,
    )

    # 4. Rewrite local src / poster / srcset / inline style url(...) on HTML tags
    def repl_media_attr(m: re.Match) -> str:
        prefix, quote, val = m.group(1), m.group(2) or '"', m.group(3)
        target = resolve_local_url(val, html_dir)
        if not target or target.suffix.lower() not in ASSET_EXTS:
            return m.group(0)
        token = registry.register(target)
        return f"{prefix}{quote}{token}{quote}"

    masked = re.sub(
        r"""(\b(?:src|poster)\s*=\s*)(["'])([^"']+)\2""",
        repl_media_attr,
        masked,
        flags=re.IGNORECASE,
    )

    def repl_srcset_attr(m: re.Match) -> str:
        prefix, quote, val = m.group(1), m.group(2), m.group(3)
        rewritten = rewrite_srcset_value(val, html_dir, registry)
        return f"{prefix}{quote}{rewritten}{quote}"

    masked = re.sub(
        r"""(\bsrcset\s*=\s*)(["'])([^"']+)\2""",
        repl_srcset_attr,
        masked,
        flags=re.IGNORECASE,
    )

    def repl_inline_style_attr(m: re.Match) -> str:
        prefix, quote, val = m.group(1), m.group(2), m.group(3)
        if "url(" not in val.lower():
            return m.group(0)
        rewritten = rewrite_css_assets(val, html_dir, registry)
        if quote == '"':
            rewritten = rewritten.replace('"', "'")
        return f"{prefix}{quote}{rewritten}{quote}"

    masked = re.sub(
        r"""(\bstyle\s*=\s*)(["'])([^"']+)\2""",
        repl_inline_style_attr,
        masked,
        flags=re.IGNORECASE,
    )

    return _unmask_html_comments(masked, comments)


def check_not_already_packed(raw_html: str, src_path: Path) -> None:
    if any(marker in raw_html for marker in ALREADY_PACKED_MARKERS):
        raise ValueError(
            f"Refusing to re-pack an already-packed HTML Review Studio file: {src_path}\n"
            f"请勿将已经打包好的评审版 HTML 再次打包，请直接打包原始页面 HTML。"
        )


def sanitize_version_id(vid: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", str(vid).strip()).strip("_")
    return cleaned or "V1"


def make_project_id(stem: str) -> str:
    ascii_part = re.sub(r"[^a-zA-Z0-9_-]+", "_", stem).strip("_")[:32]
    digest = hashlib.sha256(stem.encode("utf-8")).hexdigest()[:8]
    return f"{ascii_part}_{digest}" if ascii_part else f"page_{digest}"


SEO_REVIEW_PRESET = {
    "categories": [
        {"id": "compliance", "label": "Facts / Accuracy", "labelZh": "事实 / 合规口径", "color": "#dc2626"},
        {"id": "visual", "label": "Images / Visual", "labelZh": "配图 / 视觉", "color": "#c58b46"},
        {"id": "links_cta", "label": "Links / CTA", "labelZh": "内链 / CTA", "color": "#0d9488"},
        {"id": "layout", "label": "Layout / Mobile", "labelZh": "排版 / 移动端", "color": "#7c3aed"},
        {"id": "copy", "label": "Copy / Tone", "labelZh": "文案 / 语气", "color": "#2563eb"},
    ],
    "quickPhrases": [
        {"category": "compliance", "label": "Verify claims", "labelZh": "核实事实与数据来源", "text": "Verify or remove unsubstantiated claims and statistics.", "textZh": "此处存在未核实数字或表述风险，请核对事实来源并修正口径。"},
        {"category": "visual", "label": "Swap image", "labelZh": "配图不符/换图", "text": "Replace image (off-topic, cropped, or contains baked text).", "textZh": "此处配图与主题不符、裁切异常或含多余文字，请更换清晰配图。"},
        {"category": "links_cta", "label": "Fix link / CTA", "labelZh": "补内链或 CTA", "text": "Add or correct canonical internal link / primary CTA here.", "textZh": "此处缺少规范站内内链或转化 CTA，请补充并确保链接有效。"},
        {"category": "layout", "label": "Fix layout/mobile", "labelZh": "排版/手机端异常", "text": "Fix spacing, contrast, table overflow, or mobile alignment.", "textZh": "此处排版拥挤、对比度不足或移动端存在错位/溢出，请修复。"},
        {"category": "copy", "label": "Tighten copy", "labelZh": "精简文案/去 AI 腔", "text": "Tighten wording for concise, natural reader tone.", "textZh": "此处文案偏冗长或不够自然，请改写为更简洁地道的表达。"},
    ],
}


def build_studio_html(
    studio_cfg: dict,
    version_htmls: dict[str, str],
    asset_map: dict[str, str],
    output_path: Path,
) -> None:
    shell = SHELL_PATH.read_text(encoding="utf-8")
    engine_js = ENGINE_PATH.read_text(encoding="utf-8")

    # Build embedded data blocks
    data_blocks = []
    cfg_json = safe_json_for_script(studio_cfg, indent=2)
    data_blocks.append(f'<script id="ron-studio-config" type="application/json">{cfg_json}</script>')

    asset_json = safe_json_for_script(asset_map)
    data_blocks.append(f'<script id="ron-asset-map" type="application/json">{asset_json}</script>')

    for vid, vhtml in version_htmls.items():
        b64 = base64.b64encode(vhtml.encode("utf-8")).decode("ascii")
        data_blocks.append(f'<script id="ron-version-src-{html_lib.escape(vid, quote=True)}" type="text/plain">{b64}</script>')

    ver_opts = "\n".join(
        f'<option value="{html_lib.escape(str(v["id"]), quote=True)}">{html_lib.escape(str(v.get("short", v["id"])))}</option>'
        for v in studio_cfg.get("versions", [])
    )

    matrix_html = studio_cfg.get("matrixHtml", "")
    matrix_html_zh = studio_cfg.get("matrixHtmlZh", "")
    has_matrix = bool(matrix_html or matrix_html_zh)
    matrix_btn = (
        '<button type="button" class="rr-btn" id="rrBtnMatrix" data-i18n="btnMatrix" style="border:1px solid rgba(255,255,255,.18);">Compare Matrix</button>'
        if has_matrix
        else ""
    )

    title_escaped = html_lib.escape(str(studio_cfg.get("projectTitle", "Interactive Page Review Studio")))
    subtitle_escaped = html_lib.escape(str(studio_cfg.get("subtitle", "")))

    replacements = {
        "<!-- __STUDIO_TITLE__ -->": title_escaped,
        "<!-- __HEADER_TITLE__ -->": title_escaped,
        "<!-- __HEADER_SUBTITLE__ -->": subtitle_escaped,
        "<!-- __MATRIX_BUTTON__ -->": matrix_btn,
        "<!-- __MATRIX_HTML__ -->": matrix_html or matrix_html_zh or "<p>Single-page review mode.</p>",
        "<!-- __FILTER_VERSION_OPTIONS__ -->": ver_opts,
        "<!-- __EMBEDDED_DATA_SCRIPTS__ -->": "\n  ".join(data_blocks),
        "/* __INLINE_REVIEW_KIT_JS__ */": safe_inline_script_text(engine_js),
        "<!-- __EXTRA_BRIDGE_SCRIPTS__ -->": "",
    }

    placeholder_re = re.compile("|".join(re.escape(k) for k in replacements))
    out = placeholder_re.sub(lambda m: replacements[m.group(0)], shell)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(out, encoding="utf-8")
    size_mb = output_path.stat().st_size / (1024 * 1024)
    print(
        f"Packed successfully -> {output_path} ({size_mb:.2f} MB, {len(asset_map)} deduplicated assets, {len(version_htmls)} version(s))",
        flush=True,
    )


def main() -> None:
    configure_stdio()
    ap = argparse.ArgumentParser(description="HTML Review Studio — Single-File Offline HTML Review Packer")
    ap.add_argument("html_file", nargs="?", help="Single local HTML file to wrap for review")
    ap.add_argument("--studio", help="Path to multi-version studio JSON config")
    ap.add_argument("-o", "--output", required=True, help="Output standalone HTML path")
    ap.add_argument("--title", default="Page Review Studio", help="Title for single-page mode")
    ap.add_argument("--title-zh", default="网页可视化批注评审台", help="Chinese title for single-page mode")
    ap.add_argument("--lang", choices=["en", "zh"], default=None, help="Default initial UI language (en or zh; user can always switch live)")
    ap.add_argument("--max-dim", type=int, default=None, help="Max image dimension for thumbnails (default: 960px, 1520px for hero)")
    ap.add_argument("--quality", type=int, default=None, help="WebP quality 1-100 (default: 76, 80 for hero)")
    ap.add_argument("--keep-external-fonts", action="store_true", help="Keep Google Fonts external <link> tags instead of stripping for offline speed")
    ap.add_argument("--preset", choices=["default", "seo"], default="default", help="Category & quick-phrase preset (default or seo)")
    args = ap.parse_args()

    strip_fonts = not args.keep_external_fonts
    registry = AssetRegistry(max_dim=args.max_dim, quality=args.quality)

    if args.studio:
        cfg_path = Path(args.studio).resolve()
        raw_cfg = json.loads(read_text_auto(cfg_path))
        if not isinstance(raw_cfg, dict) or not raw_cfg.get("versions"):
            raise ValueError(f"Invalid studio config (must be JSON object with non-empty 'versions'): {cfg_path}")

        raw_base = Path(raw_cfg.get("baseDir", "."))
        base_dir = raw_base.resolve() if raw_base.is_absolute() else (cfg_path.parent / raw_base).resolve()

        version_htmls: dict[str, str] = {}
        clean_versions: list[dict] = []
        id_map: dict[str, str] = {}

        for v in raw_cfg["versions"]:
            orig_id = str(v["id"])
            vid = sanitize_version_id(orig_id)
            id_map[orig_id] = vid
            src_path = (base_dir / v["file"]).resolve()
            if not src_path.is_file():
                raise FileNotFoundError(f"Version '{vid}' source HTML not found: {src_path}")
            raw_html = read_text_auto(src_path)
            check_not_already_packed(raw_html, src_path)
            proj_root = base_dir if src_path.is_relative_to(base_dir) else src_path.parent
            version_htmls[vid] = inline_local_resources(
                raw_html, src_path.parent, registry, strip_external_fonts=strip_fonts, project_root=proj_root
            )
            cleaned_v = {k: vv for k, vv in v.items() if k != "file"}
            cleaned_v["id"] = vid
            clean_versions.append(cleaned_v)

        clean_cfg = {k: v for k, v in raw_cfg.items() if k != "baseDir"}
        if args.lang:
            clean_cfg["defaultLang"] = args.lang
        if "defaultVersion" in clean_cfg:
            clean_cfg["defaultVersion"] = id_map.get(str(clean_cfg["defaultVersion"]), clean_versions[0]["id"])
        else:
            clean_cfg["defaultVersion"] = clean_versions[0]["id"]
        if not clean_cfg.get("projectId"):
            clean_cfg["projectId"] = make_project_id(cfg_path.stem)
        if args.preset == "seo":
            clean_cfg.setdefault("categories", SEO_REVIEW_PRESET["categories"])
            clean_cfg.setdefault("quickPhrases", SEO_REVIEW_PRESET["quickPhrases"])
        clean_cfg["versions"] = clean_versions
        build_studio_html(clean_cfg, version_htmls, registry.asset_map, Path(args.output).resolve())

    elif args.html_file:
        src_path = Path(args.html_file).resolve()
        if not src_path.is_file():
            raise FileNotFoundError(f"Source HTML not found: {src_path}")
        raw_html = read_text_auto(src_path)
        check_not_already_packed(raw_html, src_path)
        inlined = inline_local_resources(raw_html, src_path.parent, registry, strip_external_fonts=strip_fonts, project_root=None)
        studio_cfg = {
            "projectId": make_project_id(src_path.stem),
            "filePrefix": src_path.stem + "-Review",
            "defaultLang": args.lang or "en",
            "projectTitle": args.title,
            "projectTitleZh": args.title_zh,
            "subtitle": "Pin (P), Box (B), Arrow (A), Split Viewport, Freeze Hover (F) & Save Annotated HTML",
            "defaultVersion": "MAIN",
            "versions": [
                {
                    "id": "MAIN",
                    "short": src_path.name,
                    "shortZh": src_path.name,
                    "label": args.title,
                    "labelZh": args.title_zh,
                    "desc": "Standalone offline visual review edition with automatic DOM & CSS locator capture.",
                    "descZh": "单文件离线可视化评审版，自动抓取精确 DOM 与 CSS 选择器。",
                    "chips": ["Pin (P)", "Draw Box (B)", "Arrow (A)", "Split View", "Freeze Hover (F)", "One-Click Save HTML"],
                    "chipsZh": ["打点 (P)", "画框 (B)", "箭头 (A)", "双屏", "定格悬浮 (F)", "一键保存 HTML"],
                }
            ],
        }
        if args.preset == "seo":
            studio_cfg["categories"] = SEO_REVIEW_PRESET["categories"]
            studio_cfg["quickPhrases"] = SEO_REVIEW_PRESET["quickPhrases"]
        build_studio_html(studio_cfg, {"MAIN": inlined}, registry.asset_map, Path(args.output).resolve())
    else:
        ap.error("Provide either a single html_file or --studio config.json")


if __name__ == "__main__":
    main()
