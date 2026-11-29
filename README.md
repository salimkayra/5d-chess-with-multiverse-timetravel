# 8-Bit 5D Chess With Multiverse Time Travel

A retro 8-bit browser implementation of **5D Chess With Multiverse Time Travel**, built with modular ES JavaScript, HTML5 Canvas pixel-art rendering, Web Audio API chiptune SFX, Tailwind CSS, and a Python `venv` development and testing toolkit ready for **GitHub Pages**.

## Features

- **2-Player Pass & Play (Default Mode):** Full symmetric White (P1) & Black (P2) hotseat play with smart **Auto-Submit**, optional **180° Flip-for-Black** board rotation, turn handoff toasts, and **Dual Undo** (`Undo Staged` + `Undo Turn`).
- **5-Tier Chrono-AI:** Play as White or Black against 5 AI tiers (`Lv.1 Novice` through `Lv.5 Overlord`) with beam search, +1 timeline awareness, softmate escapes, and past-King snipes.
- **4D Movement & Multiverse Rules:**
  - Full 4D piece vectors across `(X, Y, T, L)` for Kings, Queens, Rooks, Bishops, Knights, and symmetric White/Black Pawns (including castling, pawn promotion picker, and multiverse diagonal captures).
  - **The Present Beam** & **+1 Active Timeline Rule** (`[-min(B, W + 1), +min(W, B + 1)]`).
  - **Past & Present King Check Validator** with pulsing crimson 4D threat lasers and softmate escape solver.
- **Interactive Guided Tutorial & 4 Tactical Puzzles:** 3 hands-on live-board lessons plus 4 Mate-in-1 / Softmate Escape 5D chess puzzles.
- **8-Bit Aesthetic:** Custom 16×16 nearest-neighbor pixel-art piece sprites, CRT scanlines, retro pixel fonts (`Press Start 2P`, `VT323`), and synthesized Web Audio chiptune effects.

## Controls & Shortcuts

| Action | Control |
| --- | --- |
| Select piece / play move | Left-click or tap square (or click 4D jump chips in inspector) |
| Pan multiverse camera | Click-drag, touch-drag, `WASD`, or Arrow keys |
| Zoom camera | Mouse wheel, pinch-to-zoom, or `+` / `-` HUD buttons |
| Submit staged turn | `Space` or **SUBMIT TURN** button |
| Undo last staged move | `Z` or **UNDO STAGED** button |
| Deselect / close modal | `Esc` |

## Project Structure

```text
5d-chess/
├── .github/workflows/pages.yml   # CI test gate + GitHub Pages deployment
├── .nojekyll                     # Disables Jekyll on GitHub Pages
├── index.html                    # Static entry point (relative paths for Pages)
├── css/
│   └── styles.css                # 8-bit arcade buttons, panels, CRT scanlines
├── js/
│   ├── constants.js              # Piece metadata, layout metrics, 4D vectors
│   ├── engine.js                 # Multiverse state, +1 rule, 4D move gen, solver
│   ├── ai.js                     # 5-tier Chrono-AI beam search
│   ├── scenarios.js              # 4 curated 5D puzzles, 3 lessons, rulebook tabs
│   ├── sprites.js                # 16×16 pixel-art sprite engine & cache
│   ├── audio.js                  # Web Audio API 8-bit chiptune synthesizer
│   ├── renderer.js               # HTML5 Canvas multiverse renderer & camera
│   └── app.js                    # UI wiring, input controls, dual undo, HUD
├── scripts/
│   └── serve.py                  # Python local dev server (ES module MIME + no-cache)
├── tests/
│   ├── test_project_structure.py # Asset links, DOM IDs, Tailwind v3, dev server tests
│   └── test_engine_rules.py      # 4D rules, puzzles, lessons, and AI tests via Node
├── requirements.txt              # Python venv dependencies (pytest)
├── pyproject.toml                # Python project & pytest configuration
└── package.json                  # ES module declaration for Node test execution
```

## Local Development (Python `venv`)

1. **Create and activate the virtual environment:**

   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

2. **Run the automated test suite:**

   ```bash
   .venv/bin/pytest
   ```

3. **Start the local preview server:**

   ```bash
   .venv/bin/python scripts/serve.py --port 8000 --open
   ```

   Then open [http://127.0.0.1:8000/](http://127.0.0.1:8000/).

## Push to GitHub & Activate GitHub Pages

1. **Set your Git identity (if not already configured globally):**

   ```bash
   git config user.name "Your Name"
   git config user.email "you@example.com"
   ```

2. **Add your GitHub remote and push `main`:**

   ```bash
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

3. **Activate GitHub Pages:**
   - Open your repository on GitHub → **Settings** → **Pages**.
   - Under **Build and deployment → Source**, select **GitHub Actions**.
   - On the next push to `main` (or via **Actions → Test and Deploy to GitHub Pages → Run workflow**), GitHub Actions will run the `pytest` suite inside a Python `venv` and publish the live game automatically.
