"""Static site, DOM wiring, sprite integrity, and local dev server tests."""

from __future__ import annotations

import html.parser
import pathlib
import re
import subprocess
import sys
import threading
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from serve import create_server  # noqa: E402


class HtmlInspector(html.parser.HTMLParser):
    """Collects element IDs, stylesheet links, and module script sources."""

    def __init__(self) -> None:
        super().__init__()
        self.ids: set[str] = set()
        self.stylesheets: list[str] = []
        self.scripts: list[tuple[str, str | None]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = dict(attrs)
        if "id" in attr_map and attr_map["id"]:
            self.ids.add(attr_map["id"])
        if tag == "link" and attr_map.get("rel") == "stylesheet" and attr_map.get("href"):
            self.stylesheets.append(attr_map["href"])
        if tag == "script" and attr_map.get("src"):
            self.scripts.append((attr_map["src"], attr_map.get("type")))


def _parse_index_html() -> HtmlInspector:
    inspector = HtmlInspector()
    inspector.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    return inspector


def test_required_project_files_exist() -> None:
    expected = [
        "index.html",
        "css/styles.css",
        "js/constants.js",
        "js/engine.js",
        "js/ai.js",
        "js/scenarios.js",
        "js/sprites.js",
        "js/audio.js",
        "js/renderer.js",
        "js/app.js",
        "scripts/serve.py",
        "requirements.txt",
        "pyproject.toml",
        "package.json",
    ]
    for rel_path in expected:
        assert (ROOT / rel_path).is_file(), f"Missing required project file: {rel_path}"


def test_index_html_local_assets_resolve_with_relative_paths() -> None:
    inspector = _parse_index_html()

    local_css = [href for href in inspector.stylesheets if not href.startswith(("http://", "https://"))]
    assert local_css, "index.html should load a local stylesheet"
    for href in local_css:
        assert not href.startswith("/"), f"Use relative path for GitHub Pages compatibility: {href}"
        assert (ROOT / href).is_file(), f"Referenced stylesheet does not exist: {href}"

    local_js = [(src, kind) for src, kind in inspector.scripts if not src.startswith(("http://", "https://"))]
    assert local_js, "index.html should load local ES module entrypoint"
    for src, kind in local_js:
        assert not src.startswith("/"), f"Use relative path for GitHub Pages compatibility: {src}"
        assert kind == "module", f"Local script {src} must use type='module'"
        assert (ROOT / src).is_file(), f"Referenced script does not exist: {src}"


def test_all_dom_ids_referenced_in_js_exist_in_index_html() -> None:
    inspector = _parse_index_html()
    id_pattern = re.compile(r"document\.getElementById\(\s*['\"]([^'\"]+)['\"]\s*\)")

    referenced_ids: set[str] = set()
    for js_file in (ROOT / "js").glob("*.js"):
        source = js_file.read_text(encoding="utf-8")
        referenced_ids.update(id_pattern.findall(source))

    # Default logo canvas ID used by buildSprites()
    referenced_ids.add("logoSprite")

    missing = sorted(referenced_ids - inspector.ids)
    assert not missing, f"DOM element IDs referenced in JS but missing from index.html: {missing}"


def test_no_tailwind_v4_only_utility_classes_with_v3_cdn() -> None:
    forbidden_tokens = ("rounded-xs", "backdrop-blur-xs")
    files_to_check = [ROOT / "index.html", ROOT / "js" / "app.js"]

    for file_path in files_to_check:
        content = file_path.read_text(encoding="utf-8")
        for token in forbidden_tokens:
            assert token not in content, f"Tailwind v4-only class '{token}' found in {file_path.name}"


def test_all_js_modules_pass_node_syntax_check() -> None:
    for js_file in sorted((ROOT / "js").glob("*.js")):
        result = subprocess.run(
            ["node", "--check", str(js_file)],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        assert result.returncode == 0, f"Syntax check failed for {js_file.name}: {result.stderr}"


def test_local_dev_server_serves_pages_assets_with_expected_headers() -> None:
    server = create_server(host="127.0.0.1", port=0, directory=ROOT)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base_url = f"http://127.0.0.1:{server.server_port}"

    try:
        checks = [
            ("/", "text/html", "8-Bit 5D Chess With Multiverse Time Travel"),
            ("/css/styles.css", "text/css", ".retro-btn"),
            ("/js/app.js", "application/javascript", "MultiverseRenderer"),
        ]
        for path, expected_mime, expected_snippet in checks:
            with urllib.request.urlopen(f"{base_url}{path}", timeout=5) as resp:
                assert resp.status == 200
                assert expected_mime in resp.headers.get("Content-Type", "")
                assert "no-store" in resp.headers.get("Cache-Control", "")
                body = resp.read().decode("utf-8")
                assert expected_snippet in body
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2)
