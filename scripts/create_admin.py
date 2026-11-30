#!/usr/bin/env python3
"""CLI utility to create or promote an Admin account in the local SQLite database."""

from __future__ import annotations

import argparse
import getpass
import pathlib
import sys

SCRIPT_DIR = pathlib.Path(__file__).resolve().parent
ROOT_DIR = SCRIPT_DIR.parent
sys.path.insert(0, str(SCRIPT_DIR))

from serve import AccountStore  # noqa: E402


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Create or promote an Admin account in 5D Chess SQLite storage."
    )
    parser.add_argument("--username", required=True, help="Admin username (3-20 chars)")
    parser.add_argument("--display-name", default="", help="Public display name")
    parser.add_argument(
        "--password",
        default=None,
        help="Password (omit to enter interactively via hidden prompt)",
    )
    parser.add_argument("--avatar", default="K", help="Avatar piece (K, Q, R, B, N, P, U, D)")
    parser.add_argument(
        "--db",
        default=str(ROOT_DIR / "data" / "accounts.db"),
        help="SQLite database path (default: data/accounts.db)",
    )
    args = parser.parse_args(argv)

    password = args.password if args.password is not None else getpass.getpass("Admin password: ")
    store = AccountStore(args.db)
    try:
        account = store.create_or_update_admin(
            username=args.username,
            password=password,
            display_name=args.display_name or args.username,
            avatar_piece=args.avatar,
        )
        print(
            f"Admin account ready: @{account['username']} "
            f"(display='{account['displayName']}', role={account['role']}, "
            f"rating={account['rating']}, friendCode={account['friendCode']})"
        )
    finally:
        store.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
