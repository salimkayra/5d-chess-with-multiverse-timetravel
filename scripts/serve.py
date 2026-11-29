#!/usr/bin/env python3
"""Local development HTTP server for 8-Bit 5D Chess With Multiverse Time Travel."""

from __future__ import annotations

import argparse
import functools
import http.server
import pathlib
import sys
import webbrowser

ROOT_DIR = pathlib.Path(__file__).resolve().parent.parent


class NoCacheStaticHandler(http.server.SimpleHTTPRequestHandler):
    """Serves static assets with strict MIME types for ES modules and no-cache headers."""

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


def create_server(
    host: str = "127.0.0.1",
    port: int = 8000,
    directory: pathlib.Path = ROOT_DIR,
) -> http.server.ThreadingHTTPServer:
    """Create a configured ThreadingHTTPServer rooted at `directory`."""
    handler = functools.partial(NoCacheStaticHandler, directory=str(directory))
    return http.server.ThreadingHTTPServer((host, port), handler)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Serve 8-Bit 5D Chess locally for development and GitHub Pages preview."
    )
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8000, help="Port number (default: 8000)")
    parser.add_argument(
        "--open",
        action="store_true",
        dest="open_browser",
        help="Automatically open the game in the default web browser",
    )
    args = parser.parse_args(argv)

    server = create_server(host=args.host, port=args.port, directory=ROOT_DIR)
    url = f"http://{args.host}:{server.server_port}/"
    print(f"8-Bit 5D Chess dev server running at {url} (serving {ROOT_DIR})")
    print("Press Ctrl+C to stop.")

    if args.open_browser:
        webbrowser.open(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down dev server.")
    finally:
        server.server_close()

    return 0


if __name__ == "__main__":
    sys.exit(main())
