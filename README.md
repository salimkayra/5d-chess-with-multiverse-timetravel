# 5D Chess With Multiverse Time Travel (8-Bit, Realistic & Sketch)

An authentic browser implementation of **5D Chess With Multiverse Time Travel** featuring **3 live-switchable graphic styles** (**8-Bit**, **Realistic**, and **Sketch**), **2-Player Pass & Play**, a **Friends & Challenge-a-Friend system**, a **Multiplayer lobby** (LAN/localhost live rooms, multi-tab sync, serverless WebRTC P2P, and shareable turn links), **5-difficulty Chrono-AI**, an **interactive 5-lesson tutorial**, and **4 curated 5D tactical puzzles**.

---

## Quick Start on `http://localhost:8000`

### 1. Create and activate the Python virtual environment (`venv`)

**Linux / macOS:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 2. Start the server on `localhost:8000`

```bash
python scripts/serve.py --port 8000 --open
```

Then open **[http://localhost:8000/](http://localhost:8000/)** in your browser.

> **Playing with friends on the same Wi-Fi / LAN?**  
> Bind to all network interfaces so friends can join your live rooms at `http://<your-local-ip>:8000/`:
> ```bash
> python scripts/serve.py --host 0.0.0.0 --port 8000
> ```

---

## Graphic Styles, History/Parallel Views & 3D Stack View

### 3D History View (`H`), 3D Parallel View (`P`) & Neon 4-Axis Move Rays
Switch live between **2D Grid** and full interactive **3D** views showing **ALL multiverses and timelines simultaneously**:
- **3D History View (`3D HISTORY` / Press `H`):** Renders every timeline side-by-side in 3D with **Time rising upward** (hiding opponent half-turn clutter by default via `OPP TURNS:OFF`) and Neon Purple time pillars + Neon Blue multiverse branch bridges.
- **3D Parallel View (`3D PARALLEL` / Press `P`):** Stacks **all parallel timelines vertically** in 3D across **all turns left-to-right** with Neon Blue dimension pillars and Neon Purple time rails.
- **High-Visibility Neon 4-Axis Move Colors:** Selecting any piece highlights all legal moves across all 4 axes—**Neon Green (`#39ff14`)** for Normal (Length/Width), **Neon Purple (`#d500ff`)** for Time, and **Neon Blue (`#00d4ff`)** for Multiverse (with a dual Neon Purple halo when crossing both Multiverse + Time).
- **Kingless Boards Optional (`NO KING OPT`):** Any board without your King does **not** hold back The Present bar—you can skip it (or optionally move pieces on it if you want).

### 3D Timeline Stack View (`VIEW: 3D STACK` / Press `V`)
Toggle between the classic **2D Multiverse Grid** and an interactive **3D Timeline Stack Render** anytime:
- Stacks all chronological boards in a timeline (`T1-W → T1-B → T2-W ...`) vertically into a 3D perspective tower with extruded board slabs, volumetric lighting, cast shadows, glowing Present halo rings, and vertical time-corridor beams.
- **Direct 3D Play:** Click any square on any stacked board to select pieces and play spatial or time-travel moves directly in 3D.
- **3D Controls:** Drag to **orbit** (yaw/pitch), `Shift+Drag` (or `W`/`S`) to **lift/pan** up and down the stack, scroll/pinch to **zoom**, pick any timeline tab (`L+1`, `L0`, `L-1`), toggle **`ALL STACKS:ON`** to view every timeline side-by-side in 3D, or adjust the **`GAP`** slider.

### Graphic Styles (Switch Live Anytime)

Click **`STYLE: 8-BIT`** in the top bar (or pick a card inside **MODES**) to transform the entire multiverse canvas, pieces, boards, move markers, and HUD instantly:

| Style | Visual Look |
| --- | --- |
| **8-Bit Arcade** | 16×16 nearest-neighbor pixel-art sprites, deep cosmic starfield, neon timeline tracks, and subtle CRT scanlines |
| **Realistic Wood & Marble** | High-resolution shaded Staunton ivory & obsidian pieces on mahogany-and-marble boards with studio lighting |
| **Hand-Drawn Sketch** | Cross-hatched pen-and-ink illustrations on warm architectural graph-paper parchment with fountain-pen arrows |

---

## Authentic 5D Chess Mechanics & Normal Chess Mode

Switch in **1 click** between **5D Chess** and **Normal Chess (Classic 2D)** using the **`[ 5D CHESS | 2D CHESS ]`** segmented toggle in the top bar (or press **`M`**), or pick from **4 variants** inside **MODES** (clicking any variant switches the active board live—and all 4 variants work in 2P, AI, Friends Challenges, and Multiplayer rooms):
- **Normal Chess (Classic 2D):** Single centered 8×8 chessboard with classic chess rules—strictly 2D movement, legal check/pin filtering, castling (`O-O` / `O-O-O`), En Passant, pawn promotion, checkmate/stalemate, match clocks, undo, and all 3 graphic styles—with no time travel or multiverse clutter.
- **Standard 5D (8×8):** Classic chess pieces generalized across 4D coordinates `(X, Y, T, L)`.
- **5D Fairy (Unicorns & Dragons):** Replaces c/f Bishops with authentic 5D fairy pieces:
  - **Unicorn (`U`):** Slides equally along **exactly 3 axes** simultaneously (triagonal).
  - **Dragon (`D`):** Slides equally along **all 4 axes** simultaneously (quadragonal).
- **Timeline Duel (Pre-Branched):** Starts across two active parallel timelines (`L0` and `L-1`) for immediate cross-timeline tactics.

Additional authentic 5D features:
- **The Present Beam & +1 Active Timeline Rule** (`[-min(B, W + 1), +min(W, B + 1)]`)
- **Ghost Time-Branch Preview:** Hover any backward time-travel destination to preview where the new `L+n` or `L-n` board will spawn
- **Past & Present King Check Validator:** Pulsing crimson lasers highlight every spatial and across-time check, with click-to-focus links in the **LOG** drawer
- **5D Algebraic Notation Log:** Tracks every turn using `→` (spatial), `>` (parallel cross-timeline jump), and `>>` (timeline-branching time travel)
- **Symmetric Castling, En Passant, & Pawn Promotion Picker** (including Unicorn/Dragon promotion in 5D Fairy mode)

---

## Game Modes

### 1. 2-Player Pass & Play (Hotseat)
- Custom P1 & P2 player names (or launch directly against anyone in your Friends list)
- **Smart Auto-Submit** (`AUTO:ON`), **180° Flip-for-Black** (`FLIP B:ON`), optional **Pass-Device Privacy Curtain**, optional **Match Clocks** (Unlimited / 5m / 10m / 15m), and **Dual Undo** (`UNDO STAGED` + `UNDO TURN`).

### 2. Account System & 8-Tier Elo Rank Ladder (`♞ 1200 • GUEST`)
- **Dual-Mode Accounts:**
  - On **`localhost:8000` (`scripts/serve.py`)**, accounts, salted PBKDF2 passwords, session tokens, match history, and the global LAN leaderboard persist in a local SQLite database (`data/accounts.db`, gitignored).
  - On **GitHub Pages** (static hosting), accounts automatically use a salted multi-account **Browser Account Vault** (`localStorage`) so Sign Up, Sign In, Switch Account, Rank Progression, and Leaderboard work with zero backend required.
- **8 Multiverse Rank Tiers & Elo Math:** Start at **`1200 Elo (Chrono Knight)`** and climb through *Novice Pawn* (`<1000`), *Time Apprentice* (`1000+`), *Chrono Knight* (`1150+`), *Paradox Bishop* (`1300+`), *Timeline Rook* (`1450+`), *Multiverse Unicorn* (`1600+`), *Quantum Dragon* (`1800+`), and *5D Grandmaster* (`2000+`).
- **Rated Matches & Leaderboard:** Play rated games against all 5 Chrono-AI tiers (`850`–`1980` Elo), Live Multiplayer opponents, or optional **Rated 2P** matches, with post-match Elo delta/promotion banners, win streaks, and full Match History.
- **Admin Game Sandbox (`★ GOD PANEL` / Press `G`):** When signed in as an `admin`, a floating **Admin God Panel** unlocks directly over both 2D Grid and 3D Stack views with **Live Piece Painter & Eraser** (with King protection), **God Mode** (control both sides), **AI-vs-AI Spectator Battle** (Lv.1–Lv.5), and 1-click **Multiverse Chaos Powers** (*Spawn Parallel Timeline*, *Promote All Pawns → Queens/Dragons*, *Fairy Army*, *Thanos Snap 50%*, *Mirror Board*, *Shuffle Chaos*, *Force Flip Turn*, *+5 Min Clock Boost*, and *Instant Admin Decree Win*). Every chaos action is undo-safe via **UNDO TURN** and marks the match unrated to protect competitive Elo.

### 3. Friends & Challenge-a-Friend System (`FRIENDS`)
- Customize your display name, piece avatar, and auto-generated **Friend Code** (e.g., `CHRONO-7K2P`)
- Add, search, and manage friends with persistent head-to-head **W / L / D** records
- **Challenge a Friend:** Choose opponent, variant, side, and custom taunt/message to generate a shareable **`#challenge=...` invite link** (and automatically open a live LAN room when running on `localhost:8000`!). Friends opening your link see an incoming **Accept / Decline** challenge popup.

### 4. Multiplayer System (`MULTIPLAYER`)
Supports **4 live & async transports** depending on your setup:
1. **Localhost / LAN Live Rooms (`localhost:8000`):** Powered by `scripts/serve.py` (`/api/rooms`). Click **HOST LIVE ROOM** to get a 6-character room code and invite URL (`http://localhost:8000/?room=XXXXXX`), with real-time turn sync, room chat, and 1-click rematch.
2. **Multi-Tab Sync (`TAB-SYNC`):** Uses `BroadcastChannel` to play live across two browser tabs with zero server required (works on GitHub Pages too).
3. **Direct P2P WebRTC (Serverless):** Copy/paste Offer & Answer handshake codes for real-time peer-to-peer 5D chess directly on static GitHub Pages.
4. **Async Play-by-Link / Turn Codes:** Click **SHARE TURN** in the log drawer or Multiplayer modal to copy a compact `#turn=...` link containing the entire multiverse state.

### 5. Singleplayer vs Chrono-AI (5 Rated Difficulty Tiers)
Play as White or Black in any variant against 5 rated AI tiers:
1. **Lv.1 Novice (850 Elo)** — Gentle spatial moves & light captures
2. **Lv.2 Apprentice (1150 Elo)** — Opportunistic parallel jumps & trades
3. **Lv.3 Tactician (1400 Elo)** — Guards Kings & respects the +1 active timeline rule
4. **Lv.4 Chronomancer (1680 Elo)** — Hunts historical Kings & 4D timeline forks
5. **Lv.5 Overlord (1980 Elo)** — Multi-board beam search & lethal chrono-snipes

### 6. Interactive Chess Openings Guide & Live Cheatsheet (`OPENINGS` / Press `O`)
- **63 Verified Openings Across Every Major ECO Family:** Covers `1. e4` Open Games (Italian, Fried Liver, Ruy Lopez, Scotch, Vienna, King's Gambit, Petroff, Evans Gambit...), `1. e4` Semi-Open (Sicilian Najdorf/Dragon/Alapin/Closed/Rossolimo, French, Caro-Kann, Scandinavian, Pirc, Alekhine...), `1. d4` & Indian Defenses (QGD, QGA, Slav, Semi-Slav, London, King's Indian, Nimzo-Indian, QID, Bogo-Indian, Grünfeld, Benoni, Catalan, Dutch, Colle, Trompowsky...), Flank Openings (English, Réti, KIA, Bird, Larsen, Polish), Famous Gambits & Traps (Scholar's Mate + Refutation, Smith-Morra, Stafford, Englund, Budapest, Benko, Danish, Halloween, Blackmar-Diemer), plus **5D Chess Opening Setups** (Anti-Snipe Castling, Time-Corridor Shield, Quantum Knight Outposts, Fairy Fianchetto).
- **Interactive Mini-Board & Move Stepper:** Step move-by-move (`|<`, `<`, `>`, `>|`, Arrow keys, or click any move chip) with theme-aware pieces (`8-Bit`, `Realistic`, `Sketch`), move explanations, White/Black plans, and key trap warnings.
- **At-a-Glance Master Cheatsheet Tab:** Includes the 5 Golden Opening Rules, an *"If Opponent Plays X → Play Y"* instant response matrix, and a clickable 63-row master reference table.
- **1-Click Practice & Live In-Game Opening Detector:** Click **`PLAY IN 2D`** or **`PLAY IN 5D`** to load any opening directly onto the live board (with full `UNDO TURN` history), while the top-left **BOOK** bar automatically identifies your opening live as you play and suggests book replies!
- **Secret Counter Vault & 16 Unlockable Deadly Traps (`wwssaadd`):** While inside the **Openings Dictionary**, type **`wwssaadd`** to unlock **16 Secret Deadly Trap Openings** (*Legal's Mate, ICBM Tennison Gambit, Fried Liver Full King Hunt, Englund Back-Rank Mate, Danish Blitz, Fishing Pole Trap, Budapest Kieninger Smothered Mate, The Alien Gambit, Blackburne Shilling Gambit, Fritz Variation, Traxler Counterattack, Jobava London c7 Fork, Busch-Gass Gambit, Albin Countergambit Lasker Trap `fxg1=N+`, Dutch Hopton Bishop Trap, and Caro-Kann `Nd6#`*) and open the **Secret Counter-Every-Opening Vault** containing exact playable refutations for all **79 openings**!

### 7. Interactive Tutorial & 5D Tactical Puzzles (`TUTORIAL`)
- **5-Tab Rulebook:** Multiverse Grid, 4D Pieces, The Present & +1 Rule, Past Checks, and 5D Fairy Pieces & Modes
- **5 Hands-On Guided Lessons:** Spatial Moves, Time-Travel Branching, Parallel Cross-Timeline Jumps, Past-King Chrono Snipes, and 5D Fairy Unicorn 3-Axis Snipes
- **4 Curated 5D Puzzles:** *#1 Chrono Snipe*, *#2 Parallel Assault*, *#3 Quantum Knight*, and *#4 Reversal of Fate (Softmate Escape)*

---

## Controls & Keyboard Shortcuts

| Action | Control |
| --- | --- |
| Select piece / play move | Left-click or tap square in 2D Grid or 3D Stack (or click 4D jump chips in inspector) |
| Switch Normal 2D Chess &harr; 5D Chess | **`M`** or **`[ 5D CHESS \| 2D CHESS ]`** top-bar toggle |
| Open Chess Openings Guide &amp; Cheatsheet | **`O`** or **`OPENINGS`** button |
| Toggle 2D Grid / 3D Timeline Stack | **`V`** or **`VIEW:2D GRID / 3D STACK`** button |
| Toggle 3D History View (all timelines) | **`H`** or **`3D HISTORY`** button |
| Toggle 3D Parallel View (all multiverses) | **`P`** or **`3D PARALLEL`** button |
| Toggle Admin God Panel *(admins only)* | **`G`** or **`★ GOD PANEL`** button |
| Pan (2D) / Orbit & Lift (3D) | Click-drag (`Shift+Drag` to lift in 3D), touch-drag, `WASD`, or Arrow keys |
| Zoom camera | Mouse wheel, pinch-to-zoom, or `+` / `-` HUD buttons |
| Submit staged turn | `Space` or **SUBMIT TURN** button |
| Undo last staged move | `Z` or **UNDO STAGED** button |
| Close modal / deselect | `Esc` |

---

## Running Automated Tests (`pytest`)

With your Python `.venv` created and `requirements.txt` installed:

```bash
.venv/bin/pytest
```

The test suite validates:
- All 4D movement vectors, Unicorn/Dragon fairy moves, En Passant, castling, and +1 active timeline bounds
- All 4 curated 5D puzzles, all 5 guided lessons, and all 5 Chrono-AI tiers (Standard & 5D Fairy)
- All 3 graphic styles (`8bit`, `realistic`, `sketch`) and all 8 procedural piece sprites
- Friend list, `#challenge=` URLs, `#turn=` serialization round-trips, and every DOM ID in `index.html`
- Live HTTP static serving and the `/api/rooms` & `/api/challenges` multiplayer API in `scripts/serve.py`

---

## GitHub Repository & GitHub Pages Deployment

- **Repository:** `https://github.com/salimkayra/5d-chess-with-multiverse-timetravel.git`
- **Live GitHub Pages URL (once enabled):** `https://salimkayra.github.io/5d-chess-with-multiverse-timetravel/`

1. **Push `main` to GitHub:**
   ```bash
   git remote add origin https://github.com/salimkayra/5d-chess-with-multiverse-timetravel.git
   git push -u origin main
   ```
2. **Activate GitHub Pages:**
   - Open your GitHub repository → **Settings** → **Pages**
   - Under **Build and deployment → Source**, select **GitHub Actions**
   - Push to `main` (or trigger **Test and Deploy to GitHub Pages** under **Actions**) to run `pytest` and deploy automatically!
