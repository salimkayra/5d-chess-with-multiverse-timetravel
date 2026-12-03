"""Static site, DOM wiring, LAN multiplayer API, and local dev server tests."""

from __future__ import annotations

import html.parser
import json
import pathlib
import re
import subprocess
import sys
import threading
import urllib.error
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


def _json_request(
    base_url: str,
    path: str,
    payload: dict | None = None,
    token: str | None = None,
) -> tuple[int, dict]:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers: dict[str, str] = {}
    if payload is not None:
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(f"{base_url}{path}", data=data, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        return err.code, json.loads(err.read().decode("utf-8"))


def test_required_project_files_exist() -> None:
    expected = [
        "index.html",
        ".nojekyll",
        ".github/workflows/pages.yml",
        "css/styles.css",
        "js/constants.js",
        "js/engine.js",
        "js/ai.js",
        "js/scenarios.js",
        "js/openings.js",
        "js/secret_openings.js",
        "js/themes.js",
        "js/sprites.js",
        "js/audio.js",
        "js/renderer.js",
        "js/renderer3d.js",
        "js/view_layouts.js",
        "js/ranking.js",
        "js/accounts.js",
        "js/admin_tools.js",
        "js/social.js",
        "js/multiplayer.js",
        "js/app.js",
        "scripts/serve.py",
        "scripts/create_admin.py",
        "requirements.txt",
        "pyproject.toml",
        "package.json",
        "README.md",
    ]
    for rel_path in expected:
        assert (ROOT / rel_path).is_file(), f"Missing required project file: {rel_path}"


def test_index_html_local_assets_resolve_with_relative_paths() -> None:
    inspector = _parse_index_html()

    local_css = [href for href in inspector.stylesheets if not href.startswith(("http://", "https://"))]
    assert local_css, "index.html should load a local stylesheet"
    for href in local_css:
        assert not href.startswith("/"), f"Use relative path for GitHub Pages compatibility: {href}"
        clean_href = href.split("?", 1)[0]
        assert (ROOT / clean_href).is_file(), f"Referenced stylesheet does not exist: {href}"

    local_js = [(src, kind) for src, kind in inspector.scripts if not src.startswith(("http://", "https://"))]
    assert local_js, "index.html should load local ES module entrypoint"
    for src, kind in local_js:
        assert not src.startswith("/"), f"Use relative path for GitHub Pages compatibility: {src}"
        assert kind == "module", f"Local script {src} must use type='module'"
        clean_src = src.split("?", 1)[0]
        assert (ROOT / clean_src).is_file(), f"Referenced script does not exist: {src}"


def test_index_html_importmap_versions_all_js_modules() -> None:
    html_text = (ROOT / "index.html").read_text(encoding="utf-8")
    match = re.search(
        r'<script\s+type="importmap">\s*(\{.*?\})\s*</script>',
        html_text,
        re.DOTALL,
    )
    assert match, "index.html must include an importmap so sub-module imports stay cache-busted together"
    data = json.loads(match.group(1))
    imports = data.get("imports")
    assert isinstance(imports, dict) and imports, "importmap must define a non-empty imports dictionary"

    app_script = re.search(r'<script\s+type="module"\s+src="(\./js/app\.js\?v=[^"]+)"', html_text)
    assert app_script, "index.html must load ./js/app.js with a ?v= cache-busting query string"
    expected_version = app_script.group(1).split("?v=", 1)[1]

    for js_file in sorted((ROOT / "js").glob("*.js")):
        rel_key = f"./js/{js_file.name}"
        assert rel_key in imports, f"Missing importmap entry for {rel_key}"
        target = imports[rel_key]
        assert target == f"{rel_key}?v={expected_version}", (
            f"Importmap version mismatch for {rel_key}: expected {rel_key}?v={expected_version}, got {target}"
        )


def test_all_dom_ids_referenced_in_js_exist_in_index_html() -> None:
    inspector = _parse_index_html()
    id_pattern = re.compile(r"document\.getElementById\(\s*['\"]([^'\"]+)['\"]\s*\)")

    referenced_ids: set[str] = set()
    for js_file in (ROOT / "js").glob("*.js"):
        source = js_file.read_text(encoding="utf-8")
        referenced_ids.update(id_pattern.findall(source))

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
            ("/", "text/html", "5D Chess With Multiverse Time Travel"),
            ("/css/styles.css", "text/css", "data-theme='sketch'"),
            ("/js/app.js", "application/javascript", "MultiverseRenderer"),
            ("/js/renderer3d.js", "application/javascript", "StackRenderer3D"),
            ("/js/view_layouts.js", "application/javascript", "computeViewLayout"),
            ("/js/ranking.js", "application/javascript", "RANK_TIERS"),
            ("/js/accounts.js", "application/javascript", "AccountManager"),
            ("/js/admin_tools.js", "application/javascript", "thanosSnap"),
            ("/js/themes.js", "application/javascript", "THEME_ORDER"),
            ("/js/social.js", "application/javascript", "SocialManager"),
            ("/js/multiplayer.js", "application/javascript", "MultiplayerClient"),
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


def test_lan_multiplayer_rooms_and_challenges_api() -> None:
    server = create_server(host="127.0.0.1", port=0, directory=ROOT)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base_url = f"http://127.0.0.1:{server.server_port}"

    try:
        status, health = _json_request(base_url, "/api/health")
        assert status == 200 and health["ok"] is True

        # Host creates room
        status, created = _json_request(
            base_url,
            "/api/rooms",
            {
                "hostName": "Alice",
                "hostCode": "CHRONO-1111",
                "hostSide": "w",
                "variant": "fairy",
                "initialState": {"v": 1, "activePlayer": "w", "timelines": []},
            },
        )
        assert status == 201
        assert created["assignedSide"] == "w"
        code = created["room"]["code"]

        # List rooms includes hosted room
        status, listed = _json_request(base_url, "/api/rooms")
        assert status == 200
        assert any(r["code"] == code for r in listed["rooms"])

        # Guest joins room
        status, joined = _json_request(
            base_url,
            f"/api/rooms/{code}/join",
            {"guestName": "Bob", "guestCode": "CHRONO-2222"},
        )
        assert status == 200
        assert joined["assignedSide"] == "b"
        assert joined["room"]["status"] == "active"

        # Submit move with valid expectedVersion
        status, moved = _json_request(
            base_url,
            f"/api/rooms/{code}/move",
            {
                "expectedVersion": 1,
                "senderName": "Alice",
                "summary": "(L0 T1) e2→e4",
                "state": {"v": 1, "activePlayer": "b", "timelines": []},
            },
        )
        assert status == 200 and moved["room"]["version"] == 2

        # Stale version triggers 409 conflict guard
        status, conflict = _json_request(
            base_url,
            f"/api/rooms/{code}/move",
            {"expectedVersion": 1, "state": {"v": 1}},
        )
        assert status == 409 and "room" in conflict

        # In-room chat & rematch
        status, chatted = _json_request(
            base_url,
            f"/api/rooms/{code}/chat",
            {"sender": "Bob", "text": "Nice 4D move!"},
        )
        assert status == 200
        assert any(m["text"] == "Nice 4D move!" for m in chatted["room"]["chat"])

        status, rematched = _json_request(
            base_url,
            f"/api/rooms/{code}/rematch",
            {"initialState": {"v": 1, "activePlayer": "w", "timelines": []}},
        )
        assert status == 200
        assert rematched["room"]["players"]["w"]["name"] == "Bob"
        assert rematched["room"]["players"]["b"]["name"] == "Alice"

        # Challenge API
        status, ch_res = _json_request(
            base_url,
            "/api/challenges",
            {
                "fromName": "Alice",
                "fromCode": "CHRONO-1111",
                "toName": "Bob",
                "toCode": "CHRONO-2222",
                "variant": "fairy",
                "roomCode": code,
                "note": "Unicorns at dawn!",
            },
        )
        assert status == 201
        cid = ch_res["challenge"]["id"]

        status, inbox = _json_request(base_url, "/api/challenges?for=CHRONO-2222")
        assert status == 200 and any(c["id"] == cid for c in inbox["challenges"])

        status, accepted = _json_request(
            base_url,
            f"/api/challenges/{cid}/respond",
            {"status": "accepted"},
        )
        assert status == 200 and accepted["status"] == "accepted"
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2)


def test_sqlite_accounts_auth_and_ranked_leaderboard_api() -> None:
    server = create_server(host="127.0.0.1", port=0, directory=ROOT, db_path=":memory:")
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base_url = f"http://127.0.0.1:{server.server_port}"

    try:
        # Reject invalid username / short password
        st, _ = _json_request(base_url, "/api/auth/register", {"username": "a", "password": "pw"})
        assert st == 400

        # Register two players
        st, reg1 = _json_request(
            base_url,
            "/api/auth/register",
            {"username": "kayra", "password": "secret123", "displayName": "Kayra", "avatarPiece": "D"},
        )
        assert st == 201 and reg1["account"]["rating"] == 1200
        tok1 = reg1["token"]

        # Duplicate username rejected case-insensitively
        st, _ = _json_request(base_url, "/api/auth/register", {"username": "KAYRA", "password": "secret123"})
        assert st == 409

        st, reg2 = _json_request(
            base_url,
            "/api/auth/register",
            {"username": "rival_1", "password": "password9", "displayName": "Rival"},
        )
        assert st == 201

        # Authenticated profile check & update
        st, unauth = _json_request(base_url, "/api/auth/me")
        assert st == 401 and "error" in unauth

        st, me = _json_request(base_url, "/api/auth/me", token=tok1)
        assert st == 200 and me["account"]["username"] == "kayra"

        st, upd = _json_request(
            base_url,
            "/api/auth/profile",
            {"displayName": "Grandmaster Kayra", "avatarPiece": "U"},
            token=tok1,
        )
        assert st == 200 and upd["account"]["displayName"] == "Grandmaster Kayra"

        # Report a rated win -> Elo rises and streak becomes 1
        st, rep = _json_request(
            base_url,
            "/api/matches/report",
            {
                "opponentName": "Chrono-AI Lv.4",
                "opponentRating": 1680,
                "mode": "ai",
                "variant": "fairy",
                "outcome": "win",
            },
            token=tok1,
        )
        assert st == 200
        assert rep["ratingChange"]["delta"] >= 35
        assert rep["account"]["wins"] == 1 and rep["account"]["streak"] == 1
        assert len(rep["account"]["matchHistory"]) == 1

        # Leaderboard ranks higher-rated account #1
        st, lb = _json_request(base_url, "/api/leaderboard")
        assert st == 200
        assert lb["accounts"][0]["username"] == "kayra"
        assert lb["accounts"][1]["username"] == "rival_1"

        # Logout invalidates token; login verifies password
        st, _ = _json_request(base_url, "/api/auth/logout", {}, token=tok1)
        assert st == 200
        st, _ = _json_request(base_url, "/api/auth/me", token=tok1)
        assert st == 401

        st, _ = _json_request(base_url, "/api/auth/login", {"username": "kayra", "password": "wrong"})
        assert st == 401
        st, relog = _json_request(base_url, "/api/auth/login", {"username": "kayra", "password": "secret123"})
        assert st == 200 and relog["account"]["rating"] == rep["account"]["rating"]
        relog_tok = relog["token"]

        # Self-service account deletion requires auth & correct password
        st, _ = _json_request(base_url, "/api/auth/delete", {"password": "secret123"})
        assert st == 401
        st, _ = _json_request(base_url, "/api/auth/delete", {"password": "wrong"}, token=relog_tok)
        assert st == 403
        st, deleted = _json_request(base_url, "/api/auth/delete", {"password": "secret123"}, token=relog_tok)
        assert st == 200 and deleted["ok"] is True and deleted["deleted"] == "kayra"

        # Session invalidated & account removed from login and leaderboard
        st, _ = _json_request(base_url, "/api/auth/me", token=relog_tok)
        assert st == 401
        st, _ = _json_request(base_url, "/api/auth/login", {"username": "kayra", "password": "secret123"})
        assert st == 401
        st, lb_after = _json_request(base_url, "/api/leaderboard")
        assert st == 200 and not any(a["username"] == "kayra" for a in lb_after["accounts"])
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2)


def test_admin_authorization_and_management_api() -> None:
    from serve import AccountStore  # noqa: E402

    store = AccountStore(":memory:")
    store.create_or_update_admin("root_admin", "adminpass99", "Root Admin", "K")

    server = create_server(host="127.0.0.1", port=0, directory=ROOT, account_store=store)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base_url = f"http://127.0.0.1:{server.server_port}"

    try:
        # Regular user gets 403 Forbidden on admin routes
        st, reg = _json_request(
            base_url,
            "/api/auth/register",
            {"username": "normal_user", "password": "userpass", "displayName": "Normal"},
        )
        assert st == 201 and reg["account"]["role"] == "user"
        user_tok = reg["token"]

        st, _ = _json_request(base_url, "/api/admin/accounts", token=user_tok)
        assert st == 403

        # Admin logs in and manages accounts & rooms
        st, adm_login = _json_request(
            base_url,
            "/api/auth/login",
            {"username": "root_admin", "password": "adminpass99"},
        )
        assert st == 200 and adm_login["account"]["role"] == "admin"
        adm_tok = adm_login["token"]

        st, listed = _json_request(base_url, "/api/admin/accounts", token=adm_tok)
        assert st == 200 and len(listed["accounts"]) == 2

        st, updated = _json_request(
            base_url,
            "/api/admin/accounts/update",
            {"username": "normal_user", "rating": 1850, "role": "admin"},
            token=adm_tok,
        )
        assert st == 200 and updated["account"]["rating"] == 1850 and updated["account"]["role"] == "admin"

        # Admin cannot demote or delete own active account
        st, _ = _json_request(
            base_url,
            "/api/admin/accounts/update",
            {"username": "root_admin", "rating": 1500, "role": "user"},
            token=adm_tok,
        )
        assert st == 400
        st, _ = _json_request(
            base_url,
            "/api/admin/accounts/delete",
            {"username": "root_admin"},
            token=adm_tok,
        )
        assert st == 400

        # Admin can delete another account & clear LAN rooms
        st, deleted = _json_request(
            base_url,
            "/api/admin/accounts/delete",
            {"username": "normal_user"},
            token=adm_tok,
        )
        assert st == 200 and deleted["deleted"] == "normal_user"

        st, cleared = _json_request(base_url, "/api/admin/rooms/clear", {}, token=adm_tok)
        assert st == 200 and cleared["ok"] is True
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2)
        store.close()
