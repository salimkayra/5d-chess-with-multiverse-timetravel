#!/usr/bin/env python3
"""Localhost:8000 dev, LAN multiplayer, SQLite accounts & ranked leaderboard server."""

from __future__ import annotations

import argparse
import functools
import hashlib
import hmac
import http.server
import json
import pathlib
import random
import re
import secrets
import sqlite3
import string
import sys
import threading
import time
import urllib.parse
import webbrowser
from typing import Any

ROOT_DIR = pathlib.Path(__file__).resolve().parent.parent
ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
USERNAME_RE = re.compile(r"^[A-Za-z0-9_-]{3,20}$")
VALID_AVATARS = {"K", "Q", "R", "B", "N", "P", "U", "D"}
STARTING_RATING = 1200
MIN_RATING = 400


def compute_elo_delta(player_rating: int, opponent_rating: int, outcome: str, games_played: int) -> dict[str, int]:
    """Calculate provisional chess Elo update matching js/ranking.js."""
    score = 1.0 if outcome == "win" else (0.5 if outcome == "draw" else 0.0)
    expected = 1.0 / (1.0 + 10.0 ** ((opponent_rating - player_rating) / 400.0))
    k_factor = 40 if games_played < 10 else (24 if games_played < 30 else 16)
    raw_delta = int(round(k_factor * (score - expected)))
    new_rating = max(MIN_RATING, player_rating + raw_delta)
    return {
        "oldRating": player_rating,
        "newRating": new_rating,
        "delta": new_rating - player_rating,
    }


def _hash_password(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000).hex()


class AccountStore:
    """Thread-safe SQLite store for user accounts, sessions, Elo ranks & match history."""

    def __init__(self, db_path: str | pathlib.Path = ":memory:") -> None:
        self._lock = threading.Lock()
        if str(db_path) != ":memory:":
            path = pathlib.Path(db_path)
            path.parent.mkdir(parents=True, exist_ok=True)
            conn_target = str(path)
        else:
            conn_target = ":memory:"

        self._conn = sqlite3.connect(conn_target, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._init_schema()

    def _init_schema(self) -> None:
        with self._lock:
            self._conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS accounts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT NOT NULL,
                    username_lower TEXT NOT NULL UNIQUE,
                    display_name TEXT NOT NULL,
                    friend_code TEXT NOT NULL,
                    avatar_piece TEXT NOT NULL DEFAULT 'N',
                    role TEXT NOT NULL DEFAULT 'user',
                    salt TEXT NOT NULL,
                    pw_hash TEXT NOT NULL,
                    rating INTEGER NOT NULL DEFAULT 1200,
                    peak_rating INTEGER NOT NULL DEFAULT 1200,
                    wins INTEGER NOT NULL DEFAULT 0,
                    losses INTEGER NOT NULL DEFAULT 0,
                    draws INTEGER NOT NULL DEFAULT 0,
                    streak INTEGER NOT NULL DEFAULT 0,
                    best_streak INTEGER NOT NULL DEFAULT 0,
                    created_at REAL NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    token TEXT PRIMARY KEY,
                    account_id INTEGER NOT NULL,
                    created_at REAL NOT NULL,
                    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
                );
                CREATE TABLE IF NOT EXISTS match_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    account_id INTEGER NOT NULL,
                    opponent_name TEXT NOT NULL,
                    opponent_rating INTEGER NOT NULL,
                    mode TEXT NOT NULL,
                    variant TEXT NOT NULL,
                    outcome TEXT NOT NULL,
                    rating_before INTEGER NOT NULL,
                    rating_after INTEGER NOT NULL,
                    rating_delta INTEGER NOT NULL,
                    created_at REAL NOT NULL,
                    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
                );
                """
            )
            # Safe migration for existing SQLite databases created before `role` existed
            cols = {r["name"] for r in self._conn.execute("PRAGMA table_info(accounts)").fetchall()}
            if "role" not in cols:
                self._conn.execute("ALTER TABLE accounts ADD COLUMN role TEXT NOT NULL DEFAULT 'user'")
            self._conn.commit()

    def close(self) -> None:
        with self._lock:
            self._conn.close()

    def _serialize_account(self, row: sqlite3.Row, include_history: bool = True) -> dict[str, Any]:
        acc: dict[str, Any] = {
            "id": row["id"],
            "username": row["username"],
            "displayName": row["display_name"],
            "friendCode": row["friend_code"],
            "avatarPiece": row["avatar_piece"],
            "role": row["role"] if "role" in row.keys() else "user",
            "rating": row["rating"],
            "peakRating": row["peak_rating"],
            "wins": row["wins"],
            "losses": row["losses"],
            "draws": row["draws"],
            "streak": row["streak"],
            "bestStreak": row["best_streak"],
            "createdAt": row["created_at"],
        }
        if include_history:
            cur = self._conn.execute(
                """
                SELECT opponent_name, opponent_rating, mode, variant, outcome,
                       rating_before, rating_after, rating_delta, created_at
                FROM match_history
                WHERE account_id = ?
                ORDER BY id DESC
                LIMIT 30
                """,
                (row["id"],),
            )
            acc["matchHistory"] = [
                {
                    "opponentName": r["opponent_name"],
                    "opponentRating": r["opponent_rating"],
                    "mode": r["mode"],
                    "variant": r["variant"],
                    "outcome": r["outcome"],
                    "ratingBefore": r["rating_before"],
                    "ratingAfter": r["rating_after"],
                    "ratingDelta": r["rating_delta"],
                    "ts": r["created_at"],
                }
                for r in cur.fetchall()
            ]
        return acc

    def _issue_session(self, account_id: int) -> str:
        token = secrets.token_urlsafe(32)
        self._conn.execute(
            "INSERT INTO sessions(token, account_id, created_at) VALUES (?, ?, ?)",
            (token, account_id, time.time()),
        )
        return token

    def register(self, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        username = str(payload.get("username") or "").strip()
        password = str(payload.get("password") or "")
        display_name = str(payload.get("displayName") or username).strip()[:24] or username
        avatar = str(payload.get("avatarPiece") or "N").upper()
        if avatar not in VALID_AVATARS:
            avatar = "N"
        friend_code = str(payload.get("friendCode") or "").strip().upper()[:24]
        if not friend_code:
            friend_code = "CHRONO-" + "".join(random.choice(ROOM_ALPHABET) for _ in range(4))

        if not USERNAME_RE.match(username):
            return 400, {"error": "Username must be 3-20 characters (letters, numbers, _ or -)."}
        if len(password) < 4:
            return 400, {"error": "Password must be at least 4 characters long."}

        salt = secrets.token_hex(16)
        pw_hash = _hash_password(password, salt)
        now = time.time()

        with self._lock:
            try:
                cur = self._conn.execute(
                    """
                    INSERT INTO accounts(
                        username, username_lower, display_name, friend_code, avatar_piece,
                        salt, pw_hash, rating, peak_rating, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        username,
                        username.lower(),
                        display_name,
                        friend_code,
                        avatar,
                        salt,
                        pw_hash,
                        STARTING_RATING,
                        STARTING_RATING,
                        now,
                    ),
                )
            except sqlite3.IntegrityError:
                return 409, {"error": f"Username '{username}' is already taken."}

            account_id = int(cur.lastrowid)
            token = self._issue_session(account_id)
            self._conn.commit()
            row = self._conn.execute("SELECT * FROM accounts WHERE id = ?", (account_id,)).fetchone()
            return 201, {"token": token, "account": self._serialize_account(row)}

    def login(self, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        username = str(payload.get("username") or "").strip()
        password = str(payload.get("password") or "")
        if not username or not password:
            return 400, {"error": "Username and password are required."}

        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM accounts WHERE username_lower = ?",
                (username.lower(),),
            ).fetchone()
            if not row:
                return 401, {"error": "Invalid username or password."}
            expected = _hash_password(password, row["salt"])
            if not hmac.compare_digest(expected, row["pw_hash"]):
                return 401, {"error": "Invalid username or password."}
            token = self._issue_session(int(row["id"]))
            self._conn.commit()
            return 200, {"token": token, "account": self._serialize_account(row)}

    def logout(self, token: str) -> tuple[int, dict[str, Any]]:
        with self._lock:
            if token:
                self._conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
                self._conn.commit()
            return 200, {"ok": True}

    def delete_own_account(self, token: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        if not token:
            return 401, {"error": "Authentication required."}
        password = str(payload.get("password") or "")
        if not password:
            return 400, {"error": "Please enter your password to confirm account deletion."}

        with self._lock:
            row = self._conn.execute(
                """
                SELECT a.* FROM accounts a
                JOIN sessions s ON s.account_id = a.id
                WHERE s.token = ?
                """,
                (token,),
            ).fetchone()
            if not row:
                return 401, {"error": "Invalid or expired session."}

            expected = _hash_password(password, row["salt"])
            if not hmac.compare_digest(expected, row["pw_hash"]):
                return 403, {"error": "Incorrect password. Account was not deleted."}

            username = row["username"]
            self._conn.execute("DELETE FROM sessions WHERE account_id = ?", (row["id"],))
            self._conn.execute("DELETE FROM match_history WHERE account_id = ?", (row["id"],))
            self._conn.execute("DELETE FROM accounts WHERE id = ?", (row["id"],))
            self._conn.commit()
            return 200, {"ok": True, "deleted": username}

    def get_by_token(self, token: str) -> dict[str, Any] | None:
        if not token:
            return None
        with self._lock:
            row = self._conn.execute(
                """
                SELECT a.* FROM accounts a
                JOIN sessions s ON s.account_id = a.id
                WHERE s.token = ?
                """,
                (token,),
            ).fetchone()
            return self._serialize_account(row) if row else None

    def update_profile(self, token: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        if not token:
            return 401, {"error": "Authentication required."}
        with self._lock:
            row = self._conn.execute(
                """
                SELECT a.* FROM accounts a
                JOIN sessions s ON s.account_id = a.id
                WHERE s.token = ?
                """,
                (token,),
            ).fetchone()
            if not row:
                return 401, {"error": "Invalid or expired session."}

            display_name = str(payload.get("displayName") or row["display_name"]).strip()[:24] or row["display_name"]
            avatar = str(payload.get("avatarPiece") or row["avatar_piece"]).upper()
            if avatar not in VALID_AVATARS:
                avatar = row["avatar_piece"]
            friend_code = str(payload.get("friendCode") or row["friend_code"]).strip().upper()[:24] or row["friend_code"]

            self._conn.execute(
                "UPDATE accounts SET display_name = ?, avatar_piece = ?, friend_code = ? WHERE id = ?",
                (display_name, avatar, friend_code, row["id"]),
            )
            self._conn.commit()
            updated = self._conn.execute("SELECT * FROM accounts WHERE id = ?", (row["id"],)).fetchone()
            return 200, {"account": self._serialize_account(updated)}

    def report_match(self, token: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        if not token:
            return 401, {"error": "Authentication required."}
        outcome = str(payload.get("outcome") or "").lower()
        if outcome not in ("win", "loss", "draw"):
            return 400, {"error": "Outcome must be 'win', 'loss', or 'draw'."}

        opponent_name = str(payload.get("opponentName") or "Opponent").strip()[:28] or "Opponent"
        opponent_rating = int(payload.get("opponentRating") or STARTING_RATING)
        mode = str(payload.get("mode") or "ai")[:16]
        variant = str(payload.get("variant") or "standard")[:16]

        with self._lock:
            row = self._conn.execute(
                """
                SELECT a.* FROM accounts a
                JOIN sessions s ON s.account_id = a.id
                WHERE s.token = ?
                """,
                (token,),
            ).fetchone()
            if not row:
                return 401, {"error": "Invalid or expired session."}

            games_played = int(row["wins"]) + int(row["losses"]) + int(row["draws"])
            elo = compute_elo_delta(int(row["rating"]), opponent_rating, outcome, games_played)
            new_rating = elo["newRating"]
            peak_rating = max(int(row["peak_rating"]), new_rating)
            wins = int(row["wins"]) + (1 if outcome == "win" else 0)
            losses = int(row["losses"]) + (1 if outcome == "loss" else 0)
            draws = int(row["draws"]) + (1 if outcome == "draw" else 0)
            streak = (int(row["streak"]) + 1) if outcome == "win" else 0
            best_streak = max(int(row["best_streak"]), streak)
            now = time.time()

            self._conn.execute(
                """
                UPDATE accounts
                SET rating = ?, peak_rating = ?, wins = ?, losses = ?, draws = ?,
                    streak = ?, best_streak = ?
                WHERE id = ?
                """,
                (new_rating, peak_rating, wins, losses, draws, streak, best_streak, row["id"]),
            )
            self._conn.execute(
                """
                INSERT INTO match_history(
                    account_id, opponent_name, opponent_rating, mode, variant, outcome,
                    rating_before, rating_after, rating_delta, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    row["id"],
                    opponent_name,
                    opponent_rating,
                    mode,
                    variant,
                    outcome,
                    elo["oldRating"],
                    new_rating,
                    elo["delta"],
                    now,
                ),
            )
            self._conn.commit()
            updated = self._conn.execute("SELECT * FROM accounts WHERE id = ?", (row["id"],)).fetchone()
            return 200, {"account": self._serialize_account(updated), "ratingChange": elo}

    def leaderboard(self, limit: int = 50) -> list[dict[str, Any]]:
        with self._lock:
            cur = self._conn.execute(
                """
                SELECT * FROM accounts
                ORDER BY rating DESC, wins DESC, username_lower ASC
                LIMIT ?
                """,
                (limit,),
            )
            return [self._serialize_account(row, include_history=False) for row in cur.fetchall()]

    def create_or_update_admin(
        self,
        username: str,
        password: str,
        display_name: str = "",
        avatar_piece: str = "K",
    ) -> dict[str, Any]:
        """Provision or update an admin account directly in SQLite (used by CLI)."""
        clean_user = str(username or "").strip()
        clean_pass = str(password or "")
        clean_display = str(display_name or clean_user).strip()[:24] or clean_user
        avatar = str(avatar_piece or "K").upper()
        if avatar not in VALID_AVATARS:
            avatar = "K"
        if not USERNAME_RE.match(clean_user):
            raise ValueError("Username must be 3-20 characters (letters, numbers, _ or -).")
        if len(clean_pass) < 4:
            raise ValueError("Password must be at least 4 characters long.")

        salt = secrets.token_hex(16)
        pw_hash = _hash_password(clean_pass, salt)
        now = time.time()

        with self._lock:
            existing = self._conn.execute(
                "SELECT * FROM accounts WHERE username_lower = ?",
                (clean_user.lower(),),
            ).fetchone()
            if existing:
                self._conn.execute(
                    """
                    UPDATE accounts
                    SET display_name = ?, avatar_piece = ?, role = 'admin', salt = ?, pw_hash = ?
                    WHERE id = ?
                    """,
                    (clean_display, avatar, salt, pw_hash, existing["id"]),
                )
                account_id = int(existing["id"])
            else:
                friend_code = "ADMIN-" + "".join(random.choice(ROOM_ALPHABET) for _ in range(4))
                cur = self._conn.execute(
                    """
                    INSERT INTO accounts(
                        username, username_lower, display_name, friend_code, avatar_piece,
                        role, salt, pw_hash, rating, peak_rating, created_at
                    ) VALUES (?, ?, ?, ?, ?, 'admin', ?, ?, ?, ?, ?)
                    """,
                    (
                        clean_user,
                        clean_user.lower(),
                        clean_display,
                        friend_code,
                        avatar,
                        salt,
                        pw_hash,
                        STARTING_RATING,
                        STARTING_RATING,
                        now,
                    ),
                )
                account_id = int(cur.lastrowid)
            self._conn.commit()
            row = self._conn.execute("SELECT * FROM accounts WHERE id = ?", (account_id,)).fetchone()
            return self._serialize_account(row, include_history=False)

    def _require_admin(self, token: str) -> tuple[int, dict[str, Any] | sqlite3.Row]:
        if not token:
            return 401, {"error": "Authentication required."}
        row = self._conn.execute(
            """
            SELECT a.* FROM accounts a
            JOIN sessions s ON s.account_id = a.id
            WHERE s.token = ?
            """,
            (token,),
        ).fetchone()
        if not row:
            return 401, {"error": "Invalid or expired session."}
        if row["role"] != "admin":
            return 403, {"error": "Admin privileges required."}
        return 200, row

    def admin_list_accounts(self, token: str) -> tuple[int, dict[str, Any]]:
        with self._lock:
            status, actor = self._require_admin(token)
            if status != 200:
                return status, actor  # type: ignore[return-value]
            cur = self._conn.execute(
                "SELECT * FROM accounts ORDER BY role DESC, rating DESC, username_lower ASC"
            )
            return 200, {"accounts": [self._serialize_account(r, include_history=False) for r in cur.fetchall()]}

    def admin_update_account(self, token: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        target_username = str(payload.get("username") or "").strip()
        if not target_username:
            return 400, {"error": "Target username is required."}

        with self._lock:
            status, actor = self._require_admin(token)
            if status != 200:
                return status, actor  # type: ignore[return-value]

            target = self._conn.execute(
                "SELECT * FROM accounts WHERE username_lower = ?",
                (target_username.lower(),),
            ).fetchone()
            if not target:
                return 404, {"error": f"Account '{target_username}' not found."}

            new_rating = int(payload.get("rating", target["rating"]))
            new_rating = max(MIN_RATING, min(4000, new_rating))
            new_peak = max(int(target["peak_rating"]), new_rating)
            new_role = str(payload.get("role") or target["role"]).lower()
            if new_role not in ("user", "admin"):
                return 400, {"error": "Role must be 'user' or 'admin'."}
            if int(target["id"]) == int(actor["id"]) and new_role != "admin":  # type: ignore[index]
                return 400, {"error": "You cannot demote your own active admin account."}

            if payload.get("resetStats"):
                self._conn.execute(
                    """
                    UPDATE accounts
                    SET rating = ?, peak_rating = ?, role = ?, wins = 0, losses = 0, draws = 0, streak = 0, best_streak = 0
                    WHERE id = ?
                    """,
                    (new_rating, new_rating, new_role, target["id"]),
                )
                self._conn.execute("DELETE FROM match_history WHERE account_id = ?", (target["id"],))
            else:
                self._conn.execute(
                    "UPDATE accounts SET rating = ?, peak_rating = ?, role = ? WHERE id = ?",
                    (new_rating, new_peak, new_role, target["id"]),
                )

            self._conn.commit()
            updated = self._conn.execute("SELECT * FROM accounts WHERE id = ?", (target["id"],)).fetchone()
            return 200, {"account": self._serialize_account(updated, include_history=False)}

    def admin_delete_account(self, token: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        target_username = str(payload.get("username") or "").strip()
        if not target_username:
            return 400, {"error": "Target username is required."}

        with self._lock:
            status, actor = self._require_admin(token)
            if status != 200:
                return status, actor  # type: ignore[return-value]

            target = self._conn.execute(
                "SELECT * FROM accounts WHERE username_lower = ?",
                (target_username.lower(),),
            ).fetchone()
            if not target:
                return 404, {"error": f"Account '{target_username}' not found."}
            if int(target["id"]) == int(actor["id"]):  # type: ignore[index]
                return 400, {"error": "You cannot delete your own active admin account."}

            self._conn.execute("DELETE FROM sessions WHERE account_id = ?", (target["id"],))
            self._conn.execute("DELETE FROM match_history WHERE account_id = ?", (target["id"],))
            self._conn.execute("DELETE FROM accounts WHERE id = ?", (target["id"],))
            self._conn.commit()
            return 200, {"ok": True, "deleted": target["username"]}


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
            host_rating = int(payload.get("hostRating") or STARTING_RATING)
            variant = str(payload.get("variant") or "standard")
            host_side_pref = str(payload.get("hostSide") or "w")
            if host_side_pref == "random":
                host_side = random.choice(["w", "b"])
            else:
                host_side = "b" if host_side_pref == "b" else "w"

            now = time.time()
            players: dict[str, Any] = {"w": None, "b": None}
            players[host_side] = {
                "name": host_name,
                "code": host_code,
                "rating": host_rating,
                "joinedAt": now,
            }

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
            guest_rating = int(payload.get("guestRating") or STARTING_RATING)

            for side in ("w", "b"):
                seat = room["players"][side]
                if seat and guest_code and seat.get("code") == guest_code:
                    return 200, {"room": self._snapshot(room), "assignedSide": side}

            open_side = "w" if room["players"]["w"] is None else ("b" if room["players"]["b"] is None else None)
            if open_side is None:
                return 200, {"room": self._snapshot(room), "assignedSide": "spectator"}

            now = time.time()
            room["players"][open_side] = {
                "name": guest_name,
                "code": guest_code,
                "rating": guest_rating,
                "joinedAt": now,
            }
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

    def clear_rooms(self) -> int:
        with self._lock:
            count = len(self.rooms)
            self.rooms.clear()
            return count

    @staticmethod
    def _snapshot(room: dict[str, Any]) -> dict[str, Any]:
        return json.loads(json.dumps(room))


class MultiverseHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    """Serves static GitHub Pages files plus /api/ multiplayer, auth & leaderboard routes."""

    lobby_store: LobbyStore = LobbyStore()
    account_store: AccountStore = AccountStore(":memory:")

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

    def _bearer_token(self) -> str:
        auth = self.headers.get("Authorization", "")
        if auth.lower().startswith("bearer "):
            return auth[7:].strip()
        return ""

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
                    "accounts": True,
                    "rooms": len(self.lobby_store.rooms),
                },
            )
            return

        if parts == ["api", "auth", "me"]:
            acc = self.account_store.get_by_token(self._bearer_token())
            if not acc:
                self._send_json(401, {"error": "Not signed in."})
                return
            self._send_json(200, {"account": acc})
            return

        if parts == ["api", "leaderboard"]:
            self._send_json(200, {"accounts": self.account_store.leaderboard()})
            return

        if parts == ["api", "admin", "accounts"]:
            status, res = self.account_store.admin_list_accounts(self._bearer_token())
            self._send_json(status, res)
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

        if parts == ["api", "auth", "register"]:
            status, res = self.account_store.register(payload)
            self._send_json(status, res)
            return

        if parts == ["api", "auth", "login"]:
            status, res = self.account_store.login(payload)
            self._send_json(status, res)
            return

        if parts == ["api", "auth", "logout"]:
            status, res = self.account_store.logout(self._bearer_token())
            self._send_json(status, res)
            return

        if parts == ["api", "auth", "delete"]:
            status, res = self.account_store.delete_own_account(self._bearer_token(), payload)
            self._send_json(status, res)
            return

        if parts == ["api", "auth", "profile"]:
            status, res = self.account_store.update_profile(self._bearer_token(), payload)
            self._send_json(status, res)
            return

        if parts == ["api", "matches", "report"]:
            status, res = self.account_store.report_match(self._bearer_token(), payload)
            self._send_json(status, res)
            return

        if parts == ["api", "admin", "accounts", "update"]:
            status, res = self.account_store.admin_update_account(self._bearer_token(), payload)
            self._send_json(status, res)
            return

        if parts == ["api", "admin", "accounts", "delete"]:
            status, res = self.account_store.admin_delete_account(self._bearer_token(), payload)
            self._send_json(status, res)
            return

        if parts == ["api", "admin", "rooms", "clear"]:
            status, res = self.account_store.admin_list_accounts(self._bearer_token())
            if status != 200:
                self._send_json(status, res)
                return
            cleared = self.lobby_store.clear_rooms()
            self._send_json(200, {"ok": True, "cleared": cleared})
            return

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
    account_store: AccountStore | None = None,
    db_path: str | pathlib.Path = ":memory:",
) -> http.server.ThreadingHTTPServer:
    """Create a configured ThreadingHTTPServer serving static assets + multiplayer/auth API."""
    l_store = lobby_store if lobby_store is not None else LobbyStore()
    a_store = account_store if account_store is not None else AccountStore(db_path)

    class BoundHandler(MultiverseHTTPRequestHandler):
        lobby_store = l_store
        account_store = a_store

    handler = functools.partial(BoundHandler, directory=str(directory))
    return http.server.ThreadingHTTPServer((host, port), handler)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Serve 5D Chess on localhost:8000 with accounts, Elo rankings, and LAN multiplayer."
    )
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (use 0.0.0.0 for LAN friends)")
    parser.add_argument("--port", type=int, default=8000, help="Port number (default: 8000)")
    parser.add_argument(
        "--db",
        default=str(ROOT_DIR / "data" / "accounts.db"),
        help="SQLite database path for accounts and Elo rankings",
    )
    parser.add_argument(
        "--open",
        action="store_true",
        dest="open_browser",
        help="Automatically open http://localhost:<port>/ in the default browser",
    )
    args = parser.parse_args(argv)

    account_store = AccountStore(args.db)
    server = create_server(
        host=args.host,
        port=args.port,
        directory=ROOT_DIR,
        account_store=account_store,
    )
    display_host = "localhost" if args.host in ("127.0.0.1", "0.0.0.0") else args.host
    url = f"http://{display_host}:{server.server_port}/"
    print(f"5D Chess Multiverse server running at {url}")
    print(f"Serving static files from: {ROOT_DIR}")
    print(f"Accounts & Elo SQLite DB: {args.db}")
    print(f"LAN Multiplayer & Auth API active at: {url}api/health")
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
        account_store.close()

    return 0


if __name__ == "__main__":
    sys.exit(main())
