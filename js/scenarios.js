/* ============================================================================
 * 8-Bit 5D Chess — Curated 5D Puzzles, Guided Interactive Lessons & Rulebook
 * ============================================================================ */

import {
  Board,
  Multiverse,
  cloneGrid,
  emptyGrid,
  hasAnyLegalMoveset,
  putPiece
} from './engine.js';

export const PUZZLES = [
  {
    title: 'PUZZLE #1: CHRONO SNIPE (MATE IN 1)',
    goal: "Black's King fled e8 two turns ago, but its Turn-1 past self is frozen on e8! Deliver 5D Checkmate in 1 move.",
    hint: "Move your Rook on L0 • T3-W spatially from a8 to e8! On Black's turn, your Rook aims straight back through empty T2-W e8 onto Black's Turn-1 King at e8!",
    build() {
      const mv = new Multiverse();
      const g1w = emptyGrid();
      putPiece(g1w, 'e8', 'b', 'K');
      putPiece(g1w, 'f7', 'b', 'P');
      putPiece(g1w, 'g7', 'b', 'P');
      putPiece(g1w, 'h7', 'b', 'P');
      putPiece(g1w, 'a1', 'w', 'R');
      putPiece(g1w, 'g1', 'w', 'K');
      putPiece(g1w, 'f2', 'w', 'P');
      putPiece(g1w, 'g2', 'w', 'P');
      mv.addBoard(new Board(0, 1, 'w', g1w, false));

      const g1b = cloneGrid(g1w);
      g1b[7][0] = null;
      putPiece(g1b, 'a8', 'w', 'R');
      mv.addBoard(new Board(0, 1, 'b', g1b, false));

      const g2w = cloneGrid(g1b);
      g2w[0][4] = null;
      putPiece(g2w, 'f8', 'b', 'K');
      mv.addBoard(new Board(0, 2, 'w', g2w, false));

      const g2b = cloneGrid(g2w);
      g2b[7][6] = null;
      putPiece(g2b, 'h1', 'w', 'K');
      mv.addBoard(new Board(0, 2, 'b', g2b, false));

      const g3w = cloneGrid(g2b);
      g3w[0][5] = null;
      putPiece(g3w, 'g8', 'b', 'K');
      mv.addBoard(new Board(0, 3, 'w', g3w, true));

      mv.activePlayer = 'w';
      return mv;
    }
  },
  {
    title: 'PUZZLE #2: PARALLEL ASSAULT (MATE IN 1)',
    goal: 'Timelines L0 and L-1 are both active at Turn 2. Advance BOTH universes and checkmate Black in a single 4D Rook leap!',
    hint: 'Select your White Rook at h7 on L0 (T2-W) and jump 1 timeline DOWN (dl = -1) to h7 on L-1 (T2-W), protected by your f5 Bishop!',
    build() {
      const mv = new Multiverse();
      mv.minBlackL = -1;

      // L0: T1-W -> T1-B -> T2-W (Playable)
      // Seal (g8, h8, g7) with Black pieces (Knight on h8 cannot capture (dl=-1, dy=+1))
      // and guard h7 with White Bf5 so Kh8 on L-1 cannot escape across timelines
      const l0_1w = emptyGrid();
      putPiece(l0_1w, 'b8', 'b', 'K');
      putPiece(l0_1w, 'a7', 'b', 'P');
      putPiece(l0_1w, 'b7', 'b', 'P');
      putPiece(l0_1w, 'g8', 'b', 'R');
      putPiece(l0_1w, 'h8', 'b', 'N');
      putPiece(l0_1w, 'g7', 'b', 'P');
      putPiece(l0_1w, 'h1', 'w', 'R');
      putPiece(l0_1w, 'f5', 'w', 'B');
      putPiece(l0_1w, 'g1', 'w', 'K');
      mv.addBoard(new Board(0, 1, 'w', l0_1w, false));

      const l0_1b = cloneGrid(l0_1w);
      l0_1b[7][7] = null;
      putPiece(l0_1b, 'h7', 'w', 'R');
      mv.addBoard(new Board(0, 1, 'b', l0_1b, false));

      const l0_2w = cloneGrid(l0_1b);
      mv.addBoard(new Board(0, 2, 'w', l0_2w, true));

      // L-1 (below L0): T2-W (Playable) with Black King boxed at h8 by Rg8 & Pg7, White Bf5 eyeing h7
      const lm1_2w = emptyGrid();
      putPiece(lm1_2w, 'h8', 'b', 'K');
      putPiece(lm1_2w, 'g8', 'b', 'R');
      putPiece(lm1_2w, 'g7', 'b', 'P');
      putPiece(lm1_2w, 'f5', 'w', 'B');
      putPiece(lm1_2w, 'g1', 'w', 'K');
      putPiece(lm1_2w, 'f2', 'w', 'P');
      putPiece(lm1_2w, 'g2', 'w', 'P');
      mv.addBoard(new Board(-1, 2, 'w', lm1_2w, true));

      mv.branchLinks.push({
        parentKey: '0,1,b',
        childKey: '-1,2,w',
        parentL: 0,
        childL: -1,
        createdBy: 'b'
      });
      mv.activePlayer = 'w';
      return mv;
    }
  },
  {
    title: 'PUZZLE #3: QUANTUM KNIGHT (4D SMOTHERED MATE)',
    goal: "Black's King escaped its corner trap on Turn 2—but on Turn 1 it was smothered at h8! Deliver a 4D Knight checkmate!",
    hint: 'Select your Knight on e7 at L0 • T3-W and leap 2 turns into the past + 1 file right to f7 on L0 • T1-W!',
    build() {
      const mv = new Multiverse();
      const g1w = emptyGrid();
      putPiece(g1w, 'h8', 'b', 'K');
      putPiece(g1w, 'g8', 'b', 'R');
      putPiece(g1w, 'g7', 'b', 'P');
      putPiece(g1w, 'h7', 'b', 'P');
      putPiece(g1w, 'd5', 'w', 'N');
      putPiece(g1w, 'b1', 'w', 'K');
      mv.addBoard(new Board(0, 1, 'w', g1w, false));

      const g1b = cloneGrid(g1w);
      mv.addBoard(new Board(0, 1, 'b', g1b, false));

      const g2w = cloneGrid(g1b);
      g2w[0][6] = null;
      putPiece(g2w, 'c8', 'b', 'R');
      mv.addBoard(new Board(0, 2, 'w', g2w, false));

      const g2b = cloneGrid(g2w);
      g2b[3][3] = null;
      putPiece(g2b, 'e7', 'w', 'N');
      mv.addBoard(new Board(0, 2, 'b', g2b, false));

      const g3w = cloneGrid(g2b);
      g3w[0][7] = null;
      putPiece(g3w, 'g8', 'b', 'K');
      mv.addBoard(new Board(0, 3, 'w', g3w, true));

      mv.activePlayer = 'w';
      return mv;
    }
  },
  {
    title: 'PUZZLE #4: REVERSAL OF FATE (SOFTMATE ESCAPE)',
    goal: 'Your King on L0 (T2-W) is in unstoppable spatial checkmate! Rewind The Present by branching the past & checkmating Black!',
    hint: 'Ignore doomed L0! Select your White Queen on f7 in L+1 (above L0 at T2-W) and jump diagonally in (T, L) back to f7 on L0 • T1-W!',
    build() {
      const mv = new Multiverse();
      mv.maxWhiteL = 1;
      mv.minBlackL = -1;

      // L-1 at T2-B (Playable for Black later, so B=1 makes White's new L+2 active!)
      const lm1_2w = emptyGrid();
      putPiece(lm1_2w, 'g8', 'b', 'K');
      putPiece(lm1_2w, 'f7', 'b', 'P');
      putPiece(lm1_2w, 'g7', 'b', 'P');
      putPiece(lm1_2w, 'h7', 'b', 'P');
      putPiece(lm1_2w, 'g1', 'w', 'K');
      putPiece(lm1_2w, 'f2', 'w', 'P');
      putPiece(lm1_2w, 'g2', 'w', 'P');
      putPiece(lm1_2w, 'h2', 'w', 'P');
      mv.addBoard(new Board(-1, 2, 'w', lm1_2w, false));
      mv.addBoard(new Board(-1, 2, 'b', cloneGrid(lm1_2w), true));

      // L0 T1-W: Black Ke8 boxed by Rd8, Nf8, Pd7, Pe7, Pf7; White Bc4 aims at f7
      const l0_1w = emptyGrid();
      putPiece(l0_1w, 'd8', 'b', 'R');
      putPiece(l0_1w, 'e8', 'b', 'K');
      putPiece(l0_1w, 'f8', 'b', 'N');
      putPiece(l0_1w, 'd7', 'b', 'P');
      putPiece(l0_1w, 'e7', 'b', 'P');
      putPiece(l0_1w, 'f7', 'b', 'P');
      putPiece(l0_1w, 'c4', 'w', 'B');
      putPiece(l0_1w, 'g1', 'w', 'K');
      putPiece(l0_1w, 'f2', 'w', 'P');
      putPiece(l0_1w, 'g2', 'w', 'P');
      putPiece(l0_1w, 'h2', 'w', 'P');
      mv.addBoard(new Board(0, 1, 'w', l0_1w, false));
      mv.addBoard(new Board(0, 1, 'b', cloneGrid(l0_1w), false));

      // L0 T2-W (Playable, DOOMED spatially!)
      const l0_2w = emptyGrid();
      putPiece(l0_2w, 'e8', 'b', 'K');
      putPiece(l0_2w, 'a1', 'b', 'R');
      putPiece(l0_2w, 'b2', 'b', 'R');
      putPiece(l0_2w, 'h1', 'w', 'K');
      putPiece(l0_2w, 'f2', 'w', 'P');
      putPiece(l0_2w, 'g2', 'w', 'P');
      putPiece(l0_2w, 'h2', 'w', 'P');
      mv.addBoard(new Board(0, 2, 'w', l0_2w, true));

      // L+1 T2-W (Playable above L0): White Qf7 poised to jump (dt=-1, dl=-1) to L0 T1-W f7
      // Seal d8..f8 & d7..e7 with Black pieces and guard f7 with White Kg6 so branched Ke8 cannot flee into L+1 T2-B
      const lp1_2w = emptyGrid();
      putPiece(lp1_2w, 'a8', 'b', 'K');
      putPiece(lp1_2w, 'a7', 'b', 'P');
      putPiece(lp1_2w, 'b7', 'b', 'P');
      putPiece(lp1_2w, 'd8', 'b', 'R');
      putPiece(lp1_2w, 'e8', 'b', 'R');
      putPiece(lp1_2w, 'f8', 'b', 'B');
      putPiece(lp1_2w, 'd7', 'b', 'P');
      putPiece(lp1_2w, 'e7', 'b', 'P');
      putPiece(lp1_2w, 'f7', 'w', 'Q');
      putPiece(lp1_2w, 'g6', 'w', 'K');
      mv.addBoard(new Board(1, 2, 'w', lp1_2w, true));

      mv.branchLinks.push({
        parentKey: '0,1,b',
        childKey: '-1,2,w',
        parentL: 0,
        childL: -1,
        createdBy: 'b'
      });
      mv.branchLinks.push({
        parentKey: '0,1,b',
        childKey: '1,2,w',
        parentL: 0,
        childL: 1,
        createdBy: 'w'
      });
      mv.activePlayer = 'w';
      return mv;
    }
  }
];

export const GUIDED_LESSONS = [
  {
    title: 'LESSON 1/3: SPATIAL MOVES & THE PRESENT',
    goal: 'Welcome! Play ANY spatial move with White on L0 • T1-W (green dots) and commit your turn to shift THE PRESENT to Black!',
    hint: 'Click any White pawn or Knight on L0 • T1-W, click a green highlighted square, and watch The Present advance to T1-B!',
    build() {
      return Multiverse.createStandard();
    },
    checkSuccess(_prevMv, postMv) {
      return postMv.boards.has('0,1,b');
    }
  },
  {
    title: 'LESSON 2/3: TIME TRAVEL & TIMELINE BRANCHING',
    goal: 'Jump your White Rook on L0 • T2-W backward in time to L0 • T1-W (magenta highlight or inspector chip) to spawn Timeline L+1!',
    hint: 'Click the White Rook on d4 (L0 • T2-W), then click d4 on L0 • T1-W (or click the magenta [BRANCH] chip in the bottom-left inspector)!',
    build() {
      const mv = new Multiverse();
      const g1w = emptyGrid();
      putPiece(g1w, 'g8', 'b', 'K');
      putPiece(g1w, 'f7', 'b', 'P');
      putPiece(g1w, 'g7', 'b', 'P');
      putPiece(g1w, 'h7', 'b', 'P');
      putPiece(g1w, 'd1', 'w', 'R');
      putPiece(g1w, 'g1', 'w', 'K');
      putPiece(g1w, 'f2', 'w', 'P');
      putPiece(g1w, 'g2', 'w', 'P');
      mv.addBoard(new Board(0, 1, 'w', g1w, false));

      const g1b = cloneGrid(g1w);
      g1b[7][3] = null;
      putPiece(g1b, 'd4', 'w', 'R');
      mv.addBoard(new Board(0, 1, 'b', g1b, false));

      const g2w = cloneGrid(g1b);
      mv.addBoard(new Board(0, 2, 'w', g2w, true));
      mv.activePlayer = 'w';
      return mv;
    },
    checkSuccess(_prevMv, postMv) {
      return postMv.maxWhiteL >= 1;
    }
  },
  {
    title: 'LESSON 3/3: PAST-KING CHRONO SNIPE!',
    goal: "Because historical Kings cannot move, attacking a past King is lethal! Move Ra8 to e8 on T3-W to snipe Black's Turn-1 King!",
    hint: 'Click your White Rook on a8 (L0 • T3-W) and move it spatially to e8!',
    build() {
      return PUZZLES[0].build();
    },
    checkSuccess(_prevMv, postMv) {
      return !hasAnyLegalMoveset(postMv);
    }
  }
];

export const TUTORIAL_PAGES = [
  `
    <div class="space-y-3">
      <h3 class="font-pixel text-xs text-cyan-300">THE 4D MULTIVERSE GRID</h3>
      <p>Pieces move across <strong>4 discrete coordinates</strong>: File (<strong>X</strong>) &amp; Rank (<strong>Y</strong>) on each 8&times;8 board, plus Turn (<strong>T</strong>, left-to-right) and Timeline (<strong>L</strong>, vertical).</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm bg-slate-900/90 p-3 rounded border border-slate-700">
        <div><strong class="text-amber-300">WHITE TIMELINES (+L):</strong> Branch ABOVE L0 (<code>L+1, L+2...</code>). Playable White boards glow warm ivory/gold.</div>
        <div><strong class="text-cyan-300">BLACK TIMELINES (-L):</strong> Branch BELOW L0 (<code>L-1, L-2...</code>). Playable Black boards glow neon cyan/purple.</div>
      </div>
      <p><strong class="text-emerald-300">PASS &amp; PLAY ERGONOMICS:</strong> Toggle <strong>AUTO:ON</strong> to hand off turns automatically when no extra playable boards remain, and toggle <strong>FLIP B:ON</strong> to rotate 8&times;8 boards 180&deg; for Black!</p>
    </div>
  `,
  `
    <div class="space-y-3">
      <h3 class="font-pixel text-xs text-amber-300">SYMMETRIC 4D PIECE MOVEMENT</h3>
      <p>Every piece generalizes its 2D movement across <strong>(X, Y, T, L)</strong> onto boards of your own turn color:</p>
      <ul class="space-y-1.5 text-sm sm:text-base bg-slate-900/90 p-3 rounded border border-slate-700">
        <li><strong class="text-emerald-300">ROOK:</strong> Slides along <strong>1 axis</strong> (file, rank, pure backward in time, or straight across parallel timelines).</li>
        <li><strong class="text-cyan-300">BISHOP:</strong> Slides equally along <strong>any 2 axes</strong> (e.g., 2 ranks + 2 turns back).</li>
        <li><strong class="text-fuchsia-300">QUEEN &amp; KING:</strong> Move along <strong>1, 2, 3, or all 4 axes</strong>! Kings can even step 1 board across time/timelines or castle spatially.</li>
        <li><strong class="text-amber-300">KNIGHT:</strong> Leaps <strong>2 units on one axis + 1 on another</strong>, jumping over pieces and missing void slots!</li>
        <li><strong class="text-slate-200">PAWNS:</strong> White advances <code>dy = -1</code> or <code>dl = -1</code>; Black advances <code>dy = +1</code> or <code>dl = +1</code>, promoting with a full piece picker!</li>
      </ul>
    </div>
  `,
  `
    <div class="space-y-3">
      <h3 class="font-pixel text-xs text-fuchsia-300">THE PRESENT &amp; +1 ACTIVE RULE</h3>
      <div class="bg-slate-900/90 p-3 rounded border border-slate-700 space-y-2 text-sm sm:text-base">
        <p><strong class="text-emerald-300">THE PRESENT BEAM:</strong> Highlights the earliest half-turn among all <strong>ACTIVE</strong> timelines. You must make moves until The Present shifts to your opponent's color.</p>
        <p><strong class="text-fuchsia-300">BRANCHING HISTORY:</strong> Landing on a historical board spawns a new parallel timeline without overwriting the past.</p>
        <p><strong class="text-amber-300">+1 ACTIVE RULE:</strong> Active timelines are bounded by <code>[-min(B, W+1), +min(W, B+1)]</code>. Extra timelines beyond +1 become <strong>INACTIVE</strong> (optional to move on) so neither player can stall forever!</p>
      </div>
    </div>
  `,
  `
    <div class="space-y-3">
      <h3 class="font-pixel text-xs text-rose-400">PAST-KING CHECKS &amp; DUAL UNDO</h3>
      <div class="bg-slate-900/90 p-3 rounded border border-slate-700 space-y-2 text-sm sm:text-base">
        <p><strong class="text-rose-300">NO PARADOXES:</strong> You cannot submit a turn if ANY playable opponent board can capture ANY of your Kings—including historical Kings frozen in past turns! Pulsing crimson lasers show every check.</p>
        <p><strong class="text-cyan-300">DUAL UNDO:</strong> Use <strong>UNDO STAGED [Z]</strong> while building a multi-board turn, or <strong>UNDO TURN</strong> anytime to revert a committed turn in Pass &amp; Play or vs AI!</p>
      </div>
    </div>
  `
];
