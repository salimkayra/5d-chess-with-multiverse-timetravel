"""Automated 5D Chess engine, Chrono-AI, puzzle, and lesson verification via Node.js."""

from __future__ import annotations

import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent


def _run_node(script: str) -> None:
    result = subprocess.run(
        ["node", "--input-type=module", "-e", script],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, (
        f"Node assertion script failed (code {result.returncode}).\n"
        f"STDOUT:\n{result.stdout}\nSTDERR:\n{result.stderr}"
    )


def test_4d_vectors_and_pixel_sprites_integrity() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import { DIRS_4D, KNIGHT_JUMPS_4D } from './js/constants.js';
        import { PIECE_PIXEL_ART, SPRITE_PALETTES } from './js/sprites.js';

        assert.equal(DIRS_4D.length, 80, '4D unit directions must be 3^4 - 1 = 80');
        assert.equal(KNIGHT_JUMPS_4D.length, 48, '4D knight leaps must be 4*3*2*2 = 48');

        const validChars = new Set(['.', ...Object.keys(SPRITE_PALETTES.w)]);
        for (const [piece, rows] of Object.entries(PIECE_PIXEL_ART)) {
          assert.equal(rows.length, 16, `Sprite ${piece} must have 16 rows`);
          for (const row of rows) {
            assert.equal(row.length, 16, `Sprite ${piece} row must have 16 columns`);
            for (const ch of row) {
              assert.ok(validChars.has(ch), `Invalid palette pixel '${ch}' in sprite ${piece}`);
            }
          }
        }
        """
    )


def test_standard_opening_and_present_shift() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import {
          Multiverse,
          generatePieceMovesFromBoard,
          applyMoveToMultiverse,
          getPostSubmitViolations
        } from './js/engine.js';

        const mv = Multiverse.createStandard();
        const startBoard = mv.getBoard(0, 1, 'w');
        assert.ok(startBoard && startBoard.isPlayable);
        assert.deepEqual(mv.getPresentInfo(), { col: 0, color: 'w', t: 1 });

        const allWhiteMoves = [];
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            const p = startBoard.grid[y][x];
            if (p && p.color === 'w') {
              allWhiteMoves.push(...generatePieceMovesFromBoard(mv, startBoard, x, y));
            }
          }
        }
        assert.equal(allWhiteMoves.length, 20, 'Standard White opening has 20 spatial moves');

        // Play e2 -> e4 (x=4, y=6 -> x=4, y=4)
        const e4 = allWhiteMoves.find(m => m.from.x === 4 && m.from.y === 6 && m.to.x === 4 && m.to.y === 4);
        assert.ok(e4);
        assert.equal(applyMoveToMultiverse(mv, e4, false), true);
        assert.equal(mv.hasPresentShifted(), true);
        assert.equal(getPostSubmitViolations(mv).length, 0);
        assert.deepEqual(mv.getPresentInfo(), { col: 1, color: 'b', t: 1 });
        """
    )


def test_plus_one_active_timeline_rule() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import { Multiverse } from './js/engine.js';

        const mv = Multiverse.createStandard();
        assert.deepEqual(mv.getActiveBounds(), { minActiveL: 0, maxActiveL: 0 });

        mv.maxWhiteL = 2;
        mv.minBlackL = 0;
        assert.deepEqual(mv.getActiveBounds(), { minActiveL: 0, maxActiveL: 1 });
        assert.equal(mv.isTimelineActive(1), true);
        assert.equal(mv.isTimelineActive(2), false);

        mv.minBlackL = -1;
        assert.deepEqual(mv.getActiveBounds(), { minActiveL: -1, maxActiveL: 2 });
        assert.equal(mv.isTimelineActive(2), true);

        mv.maxWhiteL = 1;
        mv.minBlackL = -3;
        assert.deepEqual(mv.getActiveBounds(), { minActiveL: -2, maxActiveL: 1 });
        assert.equal(mv.isTimelineActive(-3), false);
        """
    )


def test_symmetric_castling_and_pawn_multiverse_captures() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import {
          Board,
          Multiverse,
          emptyGrid,
          putPiece,
          generatePieceMovesFromBoard,
          applyMoveToMultiverse
        } from './js/engine.js';

        // Test White & Black castling
        const mv = new Multiverse();
        const g = emptyGrid();
        putPiece(g, 'e1', 'w', 'K', false);
        putPiece(g, 'h1', 'w', 'R', false);
        putPiece(g, 'a1', 'w', 'R', false);
        putPiece(g, 'e8', 'b', 'K', false);
        putPiece(g, 'h8', 'b', 'R', false);
        putPiece(g, 'a8', 'b', 'R', false);
        const b = new Board(0, 1, 'w', g, true);
        mv.addBoard(b);

        const kMoves = generatePieceMovesFromBoard(mv, b, 4, 7);
        const castleK = kMoves.find(m => m.castling === 'K');
        const castleQ = kMoves.find(m => m.castling === 'Q');
        assert.ok(castleK && castleQ, 'White should have both kingside and queenside castling');

        applyMoveToMultiverse(mv, castleK, false);
        const nextB = mv.getBoard(0, 1, 'b');
        assert.equal(nextB.grid[7][6].type, 'K');
        assert.equal(nextB.grid[7][5].type, 'R');

        // White's castled Rf1 attacks f8, blocking Black kingside castling while queenside remains legal
        const bkBlocked = generatePieceMovesFromBoard(mv, nextB, 4, 0);
        assert.equal(bkBlocked.some(m => m.castling === 'K'), false, 'Rf1 attacking f8 must block Black O-O');
        assert.equal(bkBlocked.some(m => m.castling === 'Q'), true, 'Black O-O-O remains legal');

        // Blocking the f-file restores Black kingside castling too
        putPiece(nextB.grid, 'f2', 'w', 'P', false);
        const bkMoves = generatePieceMovesFromBoard(mv, nextB, 4, 0);
        assert.ok(bkMoves.some(m => m.castling === 'K') && bkMoves.some(m => m.castling === 'Q'));

        // Test pawn multiverse diagonal captures in BOTH dt=-1 and dt=+1
        const mvP = new Multiverse();
        mvP.minBlackL = -1;
        const g0 = emptyGrid();
        putPiece(g0, 'd4', 'w', 'P', true);
        putPiece(g0, 'e1', 'w', 'K', true);
        putPiece(g0, 'e8', 'b', 'K', true);
        const b0 = new Board(0, 2, 'w', g0, true);
        mvP.addBoard(b0);

        const gm1Past = emptyGrid();
        putPiece(gm1Past, 'd4', 'b', 'R', true);
        putPiece(gm1Past, 'e1', 'w', 'K', true);
        putPiece(gm1Past, 'e8', 'b', 'K', true);
        mvP.addBoard(new Board(-1, 1, 'w', gm1Past, false));

        const gm1Future = emptyGrid();
        putPiece(gm1Future, 'd4', 'b', 'N', true);
        putPiece(gm1Future, 'e1', 'w', 'K', true);
        putPiece(gm1Future, 'e8', 'b', 'K', true);
        mvP.addBoard(new Board(-1, 3, 'w', gm1Future, true));

        const pMoves = generatePieceMovesFromBoard(mvP, b0, 3, 4);
        assert.ok(pMoves.some(m => m.to.key === '-1,1,w' && m.captured === 'R'), 'Pawn captures at dt=-1, dl=-1');
        assert.ok(pMoves.some(m => m.to.key === '-1,3,w' && m.captured === 'N'), 'Pawn captures at dt=+1, dl=-1');
        """
    )


def test_all_four_curated_puzzles_and_check_laser_mapping() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import {
          generatePieceMovesFromBoard,
          applyMoveToMultiverse,
          hasAnyLegalMoveset,
          getPostSubmitViolations,
          getCurrentThreats
        } from './js/engine.js';
        import { PUZZLES } from './js/scenarios.js';

        const solutions = [
          { idx: 0, fromKey: '0,3,w', fx: 0, fy: 0, toKey: '0,3,w', tx: 4, ty: 0 },
          { idx: 1, fromKey: '0,2,w', fx: 7, fy: 1, toKey: '-1,2,w', tx: 7, ty: 1 },
          { idx: 2, fromKey: '0,3,w', fx: 4, fy: 1, toKey: '0,1,w', tx: 5, ty: 1 },
          { idx: 3, fromKey: '1,2,w', fx: 5, fy: 1, toKey: '0,1,w', tx: 5, ty: 1 }
        ];

        // Puzzle #4 starting position: White is spatially checkmated on L0, must have legal softmate escape
        const p4Start = PUZZLES[3].build();
        const startThreats = getCurrentThreats(p4Start);
        assert.ok(startThreats.length > 0, 'Puzzle #4 White must be detected in check initially');
        assert.ok(
          startThreats.every(th => p4Start.boards.has(th.fromKey) && p4Start.boards.has(th.toKey)),
          'Current threat check-laser keys must map to real boards in mv.boards'
        );
        assert.equal(hasAnyLegalMoveset(p4Start), true, 'Puzzle #4 softmate escape must be detected as legal');

        for (const sol of solutions) {
          const mv = PUZZLES[sol.idx].build();
          const board = mv.boards.get(sol.fromKey);
          assert.ok(board, `Puzzle #${sol.idx + 1}: missing origin board`);
          const moves = generatePieceMovesFromBoard(mv, board, sol.fx, sol.fy);
          const m = moves.find(x => x.to.key === sol.toKey && x.to.x === sol.tx && x.to.y === sol.ty);
          assert.ok(m, `Puzzle #${sol.idx + 1}: expected solution move not generated`);

          assert.equal(applyMoveToMultiverse(mv, m, false), true);
          assert.equal(mv.hasPresentShifted(), true, `Puzzle #${sol.idx + 1}: present must shift`);
          assert.equal(getPostSubmitViolations(mv).length, 0, `Puzzle #${sol.idx + 1}: solution must be legal`);

          mv.activePlayer = 'b';
          const threats = getCurrentThreats(mv);
          assert.ok(threats.length > 0, `Puzzle #${sol.idx + 1}: Black must be in check`);
          assert.ok(
            threats.every(th => mv.boards.has(th.fromKey) && mv.boards.has(th.toKey)),
            `Puzzle #${sol.idx + 1}: all check-laser board keys must exist in mv.boards`
          );
          assert.equal(hasAnyLegalMoveset(mv), false, `Puzzle #${sol.idx + 1}: must be checkmate`);
        }
        """
    )


def test_all_guided_lessons_complete_cleanly() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import { generatePieceMovesFromBoard, applyMoveToMultiverse } from './js/engine.js';
        import { GUIDED_LESSONS } from './js/scenarios.js';

        // Lesson 1: Spatial move on L0 T1-W
        const l1Prev = GUIDED_LESSONS[0].build();
        const l1Post = l1Prev.clone();
        const l1Board = l1Post.getBoard(0, 1, 'w');
        const l1Move = generatePieceMovesFromBoard(l1Post, l1Board, 4, 6)[0];
        applyMoveToMultiverse(l1Post, l1Move, false);
        l1Post.activePlayer = 'b';
        assert.equal(GUIDED_LESSONS[0].checkSuccess(l1Prev, l1Post), true);

        // Lesson 2: White Rook on d4 (3,4) jumps back from 0,2,w to 0,1,w
        const l2Prev = GUIDED_LESSONS[1].build();
        const l2Post = l2Prev.clone();
        const l2Board = l2Post.getBoard(0, 2, 'w');
        const l2Moves = generatePieceMovesFromBoard(l2Post, l2Board, 3, 4);
        const branchMove = l2Moves.find(m => m.isBranch && m.to.key === '0,1,w' && m.to.x === 3 && m.to.y === 4);
        assert.ok(branchMove, 'Lesson 2 branch move must be generated');
        applyMoveToMultiverse(l2Post, branchMove, false);
        l2Post.activePlayer = 'b';
        assert.equal(GUIDED_LESSONS[1].checkSuccess(l2Prev, l2Post), true);

        // Lesson 3: Chrono Snipe Ra8 -> e8 on 0,3,w
        const l3Prev = GUIDED_LESSONS[2].build();
        const l3Post = l3Prev.clone();
        const l3Board = l3Post.getBoard(0, 3, 'w');
        const snipe = generatePieceMovesFromBoard(l3Post, l3Board, 0, 0).find(m => m.to.x === 4 && m.to.y === 0);
        assert.ok(snipe);
        applyMoveToMultiverse(l3Post, snipe, false);
        l3Post.activePlayer = 'b';
        assert.equal(GUIDED_LESSONS[2].checkSuccess(l3Prev, l3Post), true);
        """
    )


def test_all_five_chrono_ai_tiers_produce_valid_movesets() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import {
          Multiverse,
          applyMoveToMultiverse,
          getPostSubmitViolations
        } from './js/engine.js';
        import { computeAIMoveset } from './js/ai.js';

        for (let level = 1; level <= 5; level++) {
          const mv = Multiverse.createStandard();
          const whiteMoves = computeAIMoveset(mv, level);
          assert.ok(whiteMoves && whiteMoves.length > 0, `AI Lv.${level} failed to compute White opening`);
          for (const m of whiteMoves) {
            assert.equal(applyMoveToMultiverse(mv, m, false), true);
          }
          assert.equal(mv.hasPresentShifted(), true, `AI Lv.${level} White must shift Present`);
          assert.equal(getPostSubmitViolations(mv).length, 0, `AI Lv.${level} White produced illegal check`);

          mv.activePlayer = 'b';
          const blackMoves = computeAIMoveset(mv, level);
          assert.ok(blackMoves && blackMoves.length > 0, `AI Lv.${level} failed to compute Black reply`);
          for (const m of blackMoves) {
            assert.equal(applyMoveToMultiverse(mv, m, false), true);
          }
          assert.equal(mv.hasPresentShifted(), true, `AI Lv.${level} Black must shift Present`);
          assert.equal(getPostSubmitViolations(mv).length, 0, `AI Lv.${level} Black produced illegal check`);
        }
        """
    )
