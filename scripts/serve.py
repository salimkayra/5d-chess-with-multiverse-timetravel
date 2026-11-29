#!/usr/bin/env python3
"""Localhost:8000 dev & LAN multiplayer server for 8-Bit 5D Chess."""

from __future__ import annotations

import argparse
import functools
import http.server
import json
import pathlib
import random
import string
import sys
import threading
import time
import urllib.parse
import webbrowser
from typing import Any

ROOT_DIR = pathlib.Path(__file__).resolve().parent.parent
ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


class LobbyStore:
    """Thread-safe in-memory store for LAN/localhost multiplayer rooms and challenges."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self.rooms: dict[str, dict[str, Any]] = {}
        self.challenges: dict[str, dict[str, Any]] = {}

    def _new_code(self, length: int = 6) -> str:
        for _ in range(32):
            code = "".join(random.choice(ROOM_ALPHABET) for _ in range(length))
            if code not in self.rooms:
                return code
        return f"R{int(time.time() * 1000) % 100000}"

    def list_rooms(self) -> list[dict[str, Any]]:
        with self._lock:
            items = []
            for room in self.rooms.values():
                items.append(
                    {
                        "code": room["code"],
                        "variant": room["variant"],
                        "status": room["status"],
                        "players": room["players"],
                        "version": room["version"],
                        "updatedAt": room["updatedAt"],
                    }
                )
            items.sort(key=lambda r: r["updatedAt"], reverse=True)
            return items[:25]

    def create_room(self, payload: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            requested = str(payload.get("code", "")).strip().upper()
            code = requested if (4 <= len(requested) <= 10 and requested not in self.rooms) else self._new_code()
            host_name = str(payload.get("hostName") or "Player 1")[:24]
            host_code = str(payload.get("hostCode") or "")[:24]
            variant = str(payload.get("variant") or "standard")
            host_side_pref = str(payload.get("hostSide") or "w")
            if host_side_pref == "random":
                host_side = random.choice(["w", "b"])
            else:
                host_side = "b" if host_side_pref == "b" else "w"

            now = time.time()
            players: dict[str, Any] = {"w": None, "b": None}
            players[host_side] = {"name": host_name, "code": host_code, "joinedAt": now}

            room: dict[str, Any] = {
                "code": code,
                "variant": variant,
                "status": "waiting",
                "players": players,
                "version": 1,
                "state": payload.get("initialState"),
                "chat": [
                    {
                        "sender": "SYSTEM",
                        "text": f"{host_name} opened room {code} ({variant.upper()}).",
                        "ts": now,
                    }
                ],
                "createdAt": now,
                "updatedAt": now,
            }
            self.rooms[code] = room
            return {"room": self._snapshot(room), "assignedSide": host_side}

    def get_room(self, code: str) -> dict[str, Any] | None:
        with self._lock:
            room = self.rooms.get(code.upper())
            return self._snapshot(room) if room else None

    def join_room(self, code: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        with self._lock:
            room = self.rooms.get(code.upper())
            if not room:
                return 404, {"error": f"Room '{code.upper()}' not found."}

            guest_name = str(payload.get("guestName") or "Player 2")[:24]
            guest_code = str(payload.get("guestCode") or "")[:24]

            # Rejoin existing seat if same friend code reconnects
            for side in ("w", "b"):
                seat = room["players"][side]
                if seat and guest_code and seat.get("code") == guest_code:
                    return 200, {"room": self._snapshot(room), "assignedSide": side}

            open_side = "w" if room["players"]["w"] is None else ("b" if room["players"]["b"] is None else None)
            if open_side is None:
                return 200, {"room": self._snapshot(room), "assignedSide": "spectator"}

            now = time.time()
            room["players"][open_side] = {"name": guest_name, "code": guest_code, "joinedAt": now}
            room["status"] = "active"
            room["updatedAt"] = now
            room["chat"].append(
                {
                    "sender": "SYSTEM",
                    "text": f"{guest_name} joined as {'White' if open_side == 'w' else 'Black'}!",
                    "ts": now,
                }
            )
            return 200, {"room": self._snapshot(room), "assignedSide": open_side}

    def submit_move(self, code: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        with self._lock:
            room = self.rooms.get(code.upper())
            if not room:
                return 404, {"error": f"Room '{code.upper()}' not found."}

            expected_version = payload.get("expectedVersion")
            if expected_version is not None and int(expected_version) != room["version"]:
                return 409, {
                    "error": "Room state updated by another move. Syncing latest state.",
                    "room": self._snapshot(room),
                }

            state = payload.get("state")
            if not isinstance(state, dict):
                return 400, {"error": "Missing serialized multiverse state."}

            now = time.time()
            room["state"] = state
            room["version"] += 1
            room["updatedAt"] = now

            moves_summary = payload.get("summary")
            sender = str(payload.get("senderName") or "Player")[:24]
            if moves_summary:
                room["chat"].append({"sender": sender, "text": f"Played {moves_summary}", "ts": now})
                room["chat"] = room["chat"][-40:]

            return 200, {"room": self._snapshot(room)}

    def add_chat(self, code: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        with self._lock:
            room = self.rooms.get(code.upper())
            if not room:
                return 404, {"error": f"Room '{code.upper()}' not found."}
            text = str(payload.get("text") or "").strip()[:180]
            if not text:
                return 400, {"error": "Chat message cannot be empty."}
            sender = str(payload.get("sender") or "Player")[:24]
            now = time.time()
            room["chat"].append({"sender": sender, "text": text, "ts": now})
            room["chat"] = room["chat"][-40:]
            room["updatedAt"] = now
            return 200, {"room": self._snapshot(room)}

    def rematch(self, code: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        with self._lock:
            room = self.rooms.get(code.upper())
            if not room:
                return 404, {"error": f"Room '{code.upper()}' not found."}
            state = payload.get("initialState")
            if not isinstance(state, dict):
                return 400, {"error": "Missing initialState for rematch."}
            now = time.time()
            room["players"]["w"], room["players"]["b"] = room["players"]["b"], room["players"]["w"]
            room["state"] = state
            room["version"] += 1
            room["status"] = "active" if (room["players"]["w"] and room["players"]["b"]) else "waiting"
            room["updatedAt"] = now
            room["chat"].append({"sender": "SYSTEM", "text": "Rematch started! Sides swapped.", "ts": now})
            return 200, {"room": self._snapshot(room)}

    def list_challenges(self, friend_code: str = "") -> list[dict[str, Any]]:
        with self._lock:
            target = friend_code.strip().upper()
            items = []
            for ch in self.challenges.values():
                if target and ch["toCode"].upper() != target and ch["fromCode"].upper() != target:
                    continue
                items.append(dict(ch))
            items.sort(key=lambda c: c["createdAt"], reverse=True)
            return items[:40]

    def create_challenge(self, payload: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            cid = "CH-" + "".join(random.choice(string.ascii_uppercase + string.digits) for _ in range(6))
            now = time.time()
            challenge = {
                "id": cid,
                "fromName": str(payload.get("fromName") or "Challenger")[:24],
                "fromCode": str(payload.get("fromCode") or "")[:24],
                "toName": str(payload.get("toName") or "Friend")[:24],
                "toCode": str(payload.get("toCode") or "")[:24],
                "variant": str(payload.get("variant") or "standard"),
                "challengerSide": str(payload.get("challengerSide") or "w"),
                "clockMinutes": int(payload.get("clockMinutes") or 0),
                "note": str(payload.get("note") or "")[:120],
                "roomCode": str(payload.get("roomCode") or "")[:12],
                "status": "pending",
                "createdAt": now,
            }
            self.challenges[cid] = challenge
            return dict(challenge)

    def respond_challenge(self, cid: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        with self._lock:
            challenge = self.challenges.get(cid)
            if not challenge:
                return 404, {"error": f"Challenge '{cid}' not found."}
            status = str(payload.get("status") or "").lower()
            if status not in ("accepted", "declined"):
                return 400, {"error": "Status must be 'accepted' or 'declined'."}
            challenge["status"] = status
            if payload.get("roomCode"):
                challenge["roomCode"] = str(payload["roomCode"])[:12]
            return 200, dict(challenge)

    @staticmethod
    def _snapshot(room: dict[str, Any]) -> dict[str, Any]:
        return json.loads(json.dumps(room))


class MultiverseHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    """Serves static GitHub Pages files plus localhost/LAN /api/ multiplayer routes."""

    lobby_store: LobbyStore = LobbyStore()

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".svg": "image/svg+xml",
        ".json": "application/json; charset=utf-8",
    }

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def _send_json(self, status: int, body: dict[str, Any]) -> None:
        raw = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _read_json_body(self) -> dict[str, Any] | None:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length > 2_000_000:
            self._send_json(413, {"error": "Payload too large."})
            return None
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            data = json.loads(raw.decode("utf-8"))
            return data if isinstance(data, dict) else {}
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Invalid JSON body."})
            return None

    def do_GET(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        if not parsed.path.startswith("/api/"):
            super().do_GET()
            return

        parts = [p for p in parsed.path.split("/") if p]
        query = urllib.parse.parse_qs(parsed.query)

        if parts == ["api", "health"]:
            self._send_json(
                200,
                {
                    "ok": True,
                    "mode": "lan-server",
                    "rooms": len(self.lobby_store.rooms),
                },
            )
            return

        if parts == ["api", "rooms"]:
            self._send_json(200, {"rooms": self.lobby_store.list_rooms()})
            return

        if len(parts) == 3 and parts[0] == "api" and parts[1] == "rooms":
            room = self.lobby_store.get_room(parts[2])
            if not room:
                self._send_json(404, {"error": "Room not found."})
                return
            self._send_json(200, {"room": room})
            return

        if parts == ["api", "challenges"]:
            friend_code = query.get("for", [""])[0]
            self._send_json(200, {"challenges": self.lobby_store.list_challenges(friend_code)})
            return

        self._send_json(404, {"error": "Unknown API endpoint."})

    def do_POST(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        if not parsed.path.startswith("/api/"):
            self._send_json(405, {"error": "POST only supported under /api/."})
            return

        payload = self._read_json_body()
        if payload is None:
            return

        parts = [p for p in parsed.path.split("/") if p]

        if parts == ["api", "rooms"]:
            res = self.lobby_store.create_room(payload)
            self._send_json(201, res)
            return

        if len(parts) == 4 and parts[0] == "api" and parts[1] == "rooms":
            room_code, action = parts[2], parts[3]
            if action == "join":
                status, res = self.lobby_store.join_room(room_code, payload)
                self._send_json(status, res)
                return
            if action == "move":
                status, res = self.lobby_store.submit_move(room_code, payload)
                self._send_json(status, res)
                return
            if action == "chat":
                status, res = self.lobby_store.add_chat(room_code, payload)
                self._send_json(status, res)
                return
            if action == "rematch":
                status, res = self.lobby_store.rematch(room_code, payload)
                self._send_json(status, res)
                return

        if parts == ["api", "challenges"]:
            challenge = self.lobby_store.create_challenge(payload)
            self._send_json(201, {"challenge": challenge})
            return

        if len(parts) == 4 and parts[0] == "api" and parts[1] == "challenges" and parts[3] == "respond":
            status, res = self.lobby_store.respond_challenge(parts[2], payload)
            self._send_json(status, res)
            return

        self._send_json(404, {"error": "Unknown API endpoint."})


# Backwards-compatible alias for existing imports
NoCacheStaticHandler = MultiverseHTTPRequestHandler


def create_server(
    host: str = "127.0.0.1",
    port: int = 8000,
    directory: pathlib.Path = ROOT_DIR,
    lobby_store: LobbyStore | None = None,
) -> http.server.ThreadingHTTPServer:
    """Create a configured ThreadingHTTPServer serving static assets + multiplayer API."""
    store = lobby_store if lobby_store is not None else LobbyStore()

    class BoundHandler(MultiverseHTTPRequestHandler):
        lobby_store = store

    handler = functools.partial(BoundHandler, directory=str(directory))
    return http.server.ThreadingHTTPServer((host, port), handler)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Serve 8-Bit 5D Chess on localhost:8000 with LAN multiplayer rooms & challenge sync."
    )
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (use 0.0.0.0 for LAN friends)")
    parser.add_argument("--port", type=int, default=8000, help="Port number (default: 8000)")
    parser.add_argument(
        "--open",
        action="store_true",
        dest="open_browser",
        help="Automatically open http://localhost:<port>/ in the default browser",
    )
    args = parser.parse_args(argv)

    server = create_server(host=args.host, port=args.port, directory=ROOT_DIR)
    display_host = "localhost" if args.host in ("127.0.0.1", "0.0.0.0") else args.host
    url = f"http://{display_host}:{server.server_port}/"
    print(f"5D Chess Multiverse server running at {url}")
    print(f"Serving static files from: {ROOT_DIR}")
    print(f"LAN Multiplayer & Challenges API active at: {url}api/health")
    if args.host == "0.0.0.0":
        print("LAN mode enabled: friends on your Wi-Fi can connect via http://<your-local-ip>:8000/")
    print("Press Ctrl+C to stop.")

    if args.open_browser:
        webbrowser.open(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down 5D Chess server.")
    finally:
        server.server_close()

    return 0


if __name__ == "__main__":
    sys.exit(main())
