"""Automated 5D Chess engine, themes, Fairy pieces, social/multiplayer, puzzles, lessons & AI tests."""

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


def test_4d_vectors_themes_and_all_eight_sprites() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import { DIRS_4D, KNIGHT_JUMPS_4D } from './js/constants.js';
        import { PIECE_TYPES, PIECE_PIXEL_ART, SPRITE_PALETTES } from './js/sprites.js';
        import { THEMES, THEME_ORDER, getTheme } from './js/themes.js';

        assert.equal(DIRS_4D.length, 80, '4D unit directions must be 3^4 - 1 = 80');
        assert.equal(KNIGHT_JUMPS_4D.length, 48, '4D knight leaps must be 4*3*2*2 = 48');
        assert.deepEqual(THEME_ORDER, ['8bit', 'realistic', 'sketch']);
        for (const id of THEME_ORDER) {
          assert.equal(getTheme(id).id, id);
          assert.ok(THEMES[id].lightPlayable && THEMES[id].darkPlayable);
        }

        assert.deepEqual(PIECE_TYPES, ['P', 'R', 'N', 'B', 'Q', 'K', 'U', 'D']);
        const validChars = new Set(['.', ...Object.keys(SPRITE_PALETTES.w)]);
        for (const piece of PIECE_TYPES) {
          const rows = PIECE_PIXEL_ART[piece];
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
          getPostSubmitViolations,
          formatMoveNotation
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

        const e4 = allWhiteMoves.find(m => m.from.x === 4 && m.from.y === 6 && m.to.x === 4 && m.to.y === 4);
        assert.ok(e4);
        assert.equal(formatMoveNotation(e4), '(L0 T1) e2→e4');
        assert.equal(applyMoveToMultiverse(mv, e4, false), true);
        assert.equal(mv.hasPresentShifted(), true);
        assert.equal(getPostSubmitViolations(mv).length, 0);
        assert.deepEqual(mv.getPresentInfo(), { col: 1, color: 'b', t: 1 });
        """
    )


def test_5d_fairy_unicorn_dragon_en_passant_and_serialization() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import {
          Board,
          Multiverse,
          emptyGrid,
          putPiece,
          generatePieceMovesFromBoard,
          applyMoveToMultiverse,
          formatMoveNotation,
          serializeMultiverse,
          deserializeMultiverse
        } from './js/engine.js';

        // 1. Fairy & Branched variants construct properly
        const fairyMv = Multiverse.createVariant('fairy');
        const fb = fairyMv.getBoard(0, 1, 'w');
        assert.equal(fb.grid[7][2].type, 'U');
        assert.equal(fb.grid[7][5].type, 'D');

        const branchedMv = Multiverse.createVariant('branched');
        assert.equal(branchedMv.getPlayableBoards('w').length, 2);

        // 2. Unicorn (3-axis) & Dragon (4-axis) move vectors
        const mv = new Multiverse('fairy');
        mv.minBlackL = -1;
        mv.addBoard(new Board(0, 1, 'w', emptyGrid(), false));
        mv.addBoard(new Board(-1, 1, 'w', emptyGrid(), false));
        const g2 = emptyGrid();
        putPiece(g2, 'd4', 'w', 'U');
        putPiece(g2, 'e4', 'w', 'D');
        putPiece(g2, 'a1', 'w', 'K');
        putPiece(g2, 'h8', 'b', 'K');
        const b2 = new Board(0, 2, 'w', g2, true);
        mv.addBoard(b2);

        const uMoves = generatePieceMovesFromBoard(mv, b2, 3, 4);
        assert.ok(uMoves.some(m => m.to.key === '0,1,w' && m.to.x === 4 && m.to.y === 3), 'Unicorn 3-axis (x,y,t)');
        assert.ok(uMoves.some(m => m.to.key === '-1,1,w' && m.to.x === 4 && m.to.y === 4), 'Unicorn 3-axis (x,t,l)');
        assert.equal(uMoves.some(m => m.isSpatial), false, 'Unicorn cannot make pure 1D or 2D spatial moves');

        const dMoves = generatePieceMovesFromBoard(mv, b2, 4, 4);
        assert.ok(dMoves.some(m => m.to.key === '-1,1,w' && m.to.x === 5 && m.to.y === 3), 'Dragon 4-axis (x,y,t,l)');
        assert.ok(formatMoveNotation(dMoves[0]).includes('>>'), 'Branch move uses >> 5D notation');

        // 3. Spatial En Passant
        const epMv = new Multiverse('standard');
        const eg = emptyGrid();
        putPiece(eg, 'e1', 'w', 'K');
        putPiece(eg, 'e8', 'b', 'K');
        putPiece(eg, 'e5', 'w', 'P', true);
        putPiece(eg, 'd7', 'b', 'P', false);
        epMv.addBoard(new Board(0, 1, 'b', eg, true));
        const bDouble = generatePieceMovesFromBoard(epMv, epMv.getBoard(0, 1, 'b'), 3, 1).find(m => m.to.y === 3);
        assert.ok(bDouble, 'Black double pawn push');
        applyMoveToMultiverse(epMv, bDouble, false);
        const wBoard = epMv.getBoard(0, 2, 'w');
        const epCap = generatePieceMovesFromBoard(epMv, wBoard, 4, 3).find(m => m.enPassant);
        assert.ok(epCap && epCap.to.x === 3 && epCap.to.y === 2, 'White en passant capture generated');
        applyMoveToMultiverse(epMv, epCap, false);
        const afterEp = epMv.getBoard(0, 2, 'b');
        assert.equal(afterEp.grid[3][3], null, 'Captured Black pawn removed from d5');
        assert.equal(afterEp.grid[2][3].type, 'P', 'White pawn landed on d6');

        // 4. Multiverse serialization round-trip
        const ser = serializeMultiverse(epMv);
        const restored = deserializeMultiverse(ser);
        assert.equal(restored.boards.size, epMv.boards.size);
        assert.equal(restored.getBoard(0, 2, 'b').grid[2][3].color, 'w');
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

        const bkBlocked = generatePieceMovesFromBoard(mv, nextB, 4, 0);
        assert.equal(bkBlocked.some(m => m.castling === 'K'), false, 'Rf1 attacking f8 must block Black O-O');
        assert.equal(bkBlocked.some(m => m.castling === 'Q'), true, 'Black O-O-O remains legal');

        putPiece(nextB.grid, 'f2', 'w', 'P', false);
        const bkMoves = generatePieceMovesFromBoard(mv, nextB, 4, 0);
        assert.ok(bkMoves.some(m => m.castling === 'K') && bkMoves.some(m => m.castling === 'Q'));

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

        const p4Start = PUZZLES[3].build();
        const startThreats = getCurrentThreats(p4Start);
        assert.ok(startThreats.length > 0);
        assert.ok(startThreats.every(th => p4Start.boards.has(th.fromKey) && p4Start.boards.has(th.toKey)));
        assert.equal(hasAnyLegalMoveset(p4Start), true);

        for (const sol of solutions) {
          const mv = PUZZLES[sol.idx].build();
          const board = mv.boards.get(sol.fromKey);
          const moves = generatePieceMovesFromBoard(mv, board, sol.fx, sol.fy);
          const m = moves.find(x => x.to.key === sol.toKey && x.to.x === sol.tx && x.to.y === sol.ty);
          assert.ok(m, `Puzzle #${sol.idx + 1}: expected solution move not generated`);

          assert.equal(applyMoveToMultiverse(mv, m, false), true);
          assert.equal(mv.hasPresentShifted(), true);
          assert.equal(getPostSubmitViolations(mv).length, 0);

          mv.activePlayer = 'b';
          const threats = getCurrentThreats(mv);
          assert.ok(threats.length > 0);
          assert.ok(threats.every(th => mv.boards.has(th.fromKey) && mv.boards.has(th.toKey)));
          assert.equal(hasAnyLegalMoveset(mv), false);
        }
        """
    )


def test_all_five_guided_lessons_complete_cleanly() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import { generatePieceMovesFromBoard, applyMoveToMultiverse } from './js/engine.js';
        import { GUIDED_LESSONS, TUTORIAL_PAGES } from './js/scenarios.js';

        assert.equal(GUIDED_LESSONS.length, 5);
        assert.equal(TUTORIAL_PAGES.length, 5);

        // Lesson 1: Spatial move on L0 T1-W
        const l1Prev = GUIDED_LESSONS[0].build();
        const l1Post = l1Prev.clone();
        const l1Move = generatePieceMovesFromBoard(l1Post, l1Post.getBoard(0, 1, 'w'), 4, 6)[0];
        applyMoveToMultiverse(l1Post, l1Move, false);
        l1Post.activePlayer = 'b';
        assert.equal(GUIDED_LESSONS[0].checkSuccess(l1Prev, l1Post), true);

        // Lesson 2: White Rook on d4 (3,4) branches back to 0,1,w
        const l2Prev = GUIDED_LESSONS[1].build();
        const l2Post = l2Prev.clone();
        const branchMove = generatePieceMovesFromBoard(l2Post, l2Post.getBoard(0, 2, 'w'), 3, 4)
          .find(m => m.isBranch && m.to.key === '0,1,w' && m.to.x === 3 && m.to.y === 4);
        assert.ok(branchMove);
        applyMoveToMultiverse(l2Post, branchMove, false);
        l2Post.activePlayer = 'b';
        assert.equal(GUIDED_LESSONS[1].checkSuccess(l2Prev, l2Post), true);

        // Lesson 3: Parallel jump Rd4 from 0,2,w to -1,2,w
        const l3Prev = GUIDED_LESSONS[2].build();
        const l3Post = l3Prev.clone();
        const parMove = generatePieceMovesFromBoard(l3Post, l3Post.getBoard(0, 2, 'w'), 3, 4)
          .find(m => m.isParallel && m.to.key === '-1,2,w' && m.to.x === 3 && m.to.y === 4);
        assert.ok(parMove);
        applyMoveToMultiverse(l3Post, parMove, false);
        l3Post.activePlayer = 'b';
        assert.equal(GUIDED_LESSONS[2].checkSuccess(l3Prev, l3Post), true);

        // Lesson 4: Chrono Snipe Ra8 -> e8 on 0,3,w
        const l4Prev = GUIDED_LESSONS[3].build();
        const l4Post = l4Prev.clone();
        const snipe = generatePieceMovesFromBoard(l4Post, l4Post.getBoard(0, 3, 'w'), 0, 0)
          .find(m => m.to.x === 4 && m.to.y === 0);
        assert.ok(snipe);
        applyMoveToMultiverse(l4Post, snipe, false);
        l4Post.activePlayer = 'b';
        assert.equal(GUIDED_LESSONS[3].checkSuccess(l4Prev, l4Post), true);

        // Lesson 5: 5D Fairy Unicorn 3-axis snipe d4 -> e5 on 0,1,w
        const l5Prev = GUIDED_LESSONS[4].build();
        const l5Post = l5Prev.clone();
        const uniMove = generatePieceMovesFromBoard(l5Post, l5Post.getBoard(0, 2, 'w'), 3, 4)
          .find(m => m.isBranch && m.to.key === '0,1,w' && m.to.x === 4 && m.to.y === 3);
        assert.ok(uniMove);
        applyMoveToMultiverse(l5Post, uniMove, false);
        l5Post.activePlayer = 'b';
        assert.equal(GUIDED_LESSONS[4].checkSuccess(l5Prev, l5Post), true);
        """
    )


def test_all_five_chrono_ai_tiers_standard_and_fairy() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import {
          Multiverse,
          applyMoveToMultiverse,
          getPostSubmitViolations
        } from './js/engine.js';
        import { computeAIMoveset } from './js/ai.js';

        for (const variant of ['standard', 'fairy']) {
          for (let level = 1; level <= 5; level++) {
            const mv = Multiverse.createVariant(variant);
            const whiteMoves = computeAIMoveset(mv, level);
            assert.ok(whiteMoves && whiteMoves.length > 0, `AI Lv.${level} (${variant}) White failed`);
            for (const m of whiteMoves) {
              assert.equal(applyMoveToMultiverse(mv, m, false), true);
            }
            assert.equal(mv.hasPresentShifted(), true);
            assert.equal(getPostSubmitViolations(mv).length, 0);

            mv.activePlayer = 'b';
            const blackMoves = computeAIMoveset(mv, level);
            assert.ok(blackMoves && blackMoves.length > 0, `AI Lv.${level} (${variant}) Black failed`);
            for (const m of blackMoves) {
              assert.equal(applyMoveToMultiverse(mv, m, false), true);
            }
            assert.equal(mv.hasPresentShifted(), true);
            assert.equal(getPostSubmitViolations(mv).length, 0);
          }
        }
        """
    )


def test_social_friends_challenges_and_multiplayer_turn_links() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import { Multiverse, serializeMultiverse, deserializeMultiverse } from './js/engine.js';
        import { SocialManager, buildChallengeShareUrl, parseChallengeFromHash } from './js/social.js';
        import { encodeTurnToken, decodeTurnToken, buildTurnShareUrl, parseTurnFromHash } from './js/multiplayer.js';

        const sm = new SocialManager();
        sm.updateProfile({ name: 'PlayerOne', avatarPiece: 'D' });
        assert.equal(sm.getProfile().avatarPiece, 'D');

        sm.addFriend({ name: 'Morgan', code: 'CHRONO-88AB', note: 'Weekend rivalry' });
        assert.equal(sm.getFriends('morgan').length, 1);
        sm.recordMatchOutcome('CHRONO-88AB', 'win');
        assert.equal(sm.getFriends('morgan')[0].wins, 1);

        const ch = sm.createChallenge({
          toName: 'Morgan',
          toCode: 'CHRONO-88AB',
          variant: 'fairy',
          challengerSide: 'b',
          note: 'Try defending against Dragons!',
          roomCode: '5DROOM'
        });
        const chUrl = buildChallengeShareUrl(ch, 'http://localhost:8000/');
        const parsedCh = parseChallengeFromHash(chUrl.slice(chUrl.indexOf('#')));
        assert.equal(parsedCh.fromName, 'PlayerOne');
        assert.equal(parsedCh.variant, 'fairy');
        assert.equal(parsedCh.challengerSide, 'b');
        assert.equal(parsedCh.roomCode, '5DROOM');

        const mv = Multiverse.createVariant('branched');
        const token = encodeTurnToken(serializeMultiverse(mv), { whiteName: 'PlayerOne', blackName: 'Morgan', variant: 'branched' });
        const decoded = decodeTurnToken(token);
        assert.equal(decoded.meta.variant, 'branched');
        const restored = deserializeMultiverse(decoded.state);
        assert.equal(restored.getPlayableBoards('w').length, 2);

        const turnUrl = buildTurnShareUrl(serializeMultiverse(mv), { whiteName: 'PlayerOne' }, 'http://localhost:8000/');
        assert.equal(parseTurnFromHash(turnUrl.slice(turnUrl.indexOf('#'))).meta.whiteName, 'PlayerOne');
        """
    )


def test_3d_timeline_stack_projection_and_ray_picking() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import { PUZZLES } from './js/scenarios.js';
        import {
          computeCameraBasis,
          computeStackLayout,
          projectPoint3D,
          squareCenter3D,
          pickSquareInStack3D
        } from './js/renderer3d.js';

        // 1. Single-timeline 3D stack layout (Puzzle #1 has 5 chronological boards on L0)
        const mv1 = PUZZLES[0].build();
        const single = computeStackLayout(mv1, 0, false, 80);
        assert.equal(single.length, 5);
        assert.deepEqual(single.map(e => e.z), [0, 80, 160, 240, 320]);

        // 2. Multi-timeline side-by-side 3D stack layout (Puzzle #4 has L-1, L0, L+1)
        const mv4 = PUZZLES[3].build();
        const allStacks = computeStackLayout(mv4, 0, true, 75);
        const uniqueTimelines = new Set(allStacks.map(e => e.l));
        assert.deepEqual([...uniqueTimelines].sort((a, b) => a - b), [-1, 0, 1]);

        // 3. Exact 3D projection -> ray-plane inverse square picking (normal & flipped)
        const W = 1280;
        const H = 720;
        const focal = Math.min(W, H) * 1.05;
        const cam = { yaw: -0.58, pitch: 0.56, distance: 780, targetX: 0, targetY: 0, targetZ: 160 };
        const basis = computeCameraBasis(cam);

        const topBoard = single[4];
        for (const flipped of [false, true]) {
          for (const [x, y] of [[0, 0], [4, 0], [3, 4], [7, 7]]) {
            const pt = squareCenter3D(topBoard, x, y, flipped);
            const screen = projectPoint3D(pt, basis, W, H, focal);
            assert.ok(screen, 'Projected square must be in front of camera');
            const hit = pickSquareInStack3D(screen.sx, screen.sy, W, H, cam, single, flipped);
            assert.ok(hit, 'Ray-plane pick must hit projected square');
            assert.equal(hit.board.key, topBoard.board.key);
            assert.equal(hit.x, x);
            assert.equal(hit.y, y);
          }
        }
        """
    )


def test_elo_ranking_tiers_and_local_account_vault() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import {
          RANK_TIERS,
          STARTING_RATING,
          calculateEloDelta,
          getRankTier,
          getRankProgress,
          buildRankedLeaderboard
        } from './js/ranking.js';
        import { AccountManager } from './js/accounts.js';

        assert.equal(RANK_TIERS.length, 8);
        assert.equal(getRankTier(STARTING_RATING).name, 'Chrono Knight');
        assert.equal(getRankTier(2050).name, '5D Grandmaster');

        const promo = calculateEloDelta(1285, 1400, 'win', 3);
        assert.equal(promo.tierChange, 'promoted');
        assert.equal(promo.newTier.name, 'Paradox Bishop');

        const prog = getRankProgress(1225);
        assert.equal(prog.current.name, 'Chrono Knight');
        assert.equal(prog.next.name, 'Paradox Bishop');
        assert.equal(prog.percent, 50);

        const am = new AccountManager();
        await am.register({ username: 'time_lord', password: 'pass999', displayName: 'Time Lord', avatarPiece: 'U' });
        await assert.rejects(() => am.register({ username: 'TIME_LORD', password: 'pass999' }), /already taken/);

        const res = await am.recordRatedMatch({
          opponentName: 'Chrono-AI Lv.5',
          opponentRating: 1980,
          mode: 'ai',
          variant: 'fairy',
          outcome: 'win'
        });
        assert.ok(res.ratingChange.delta >= 38);
        assert.equal(res.account.wins, 1);

        await am.logout();
        await assert.rejects(() => am.login({ username: 'time_lord', password: 'bad' }), /Invalid/);
        const back = await am.login({ username: 'time_lord', password: 'pass999' });
        assert.equal(back.rating, res.account.rating);

        const lb = await am.fetchLeaderboard(true);
        assert.ok(lb.some(r => r.username === 'time_lord'));
        assert.ok(lb.some(r => r.isAI));

        // Self-service account deletion requires matching password
        await assert.rejects(() => am.deleteOwnAccount('wrong_pw'), /Incorrect password/);
        const delRes = await am.deleteOwnAccount('pass999');
        assert.equal(delRes.ok, true);
        assert.equal(delRes.deleted, 'time_lord');
        assert.equal(am.isSignedIn(), false);
        await assert.rejects(() => am.login({ username: 'time_lord', password: 'pass999' }), /Invalid/);
        const lbAfter = await am.fetchLeaderboard(false);
        assert.equal(lbAfter.some(r => r.username === 'time_lord'), false);
        """
    )


def test_admin_game_sandbox_chaos_powers() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import { Multiverse } from './js/engine.js';
        import {
          paintSquareOnBoard,
          spawnChaosTimeline,
          promoteAllPawns,
          summonFairyArmy,
          thanosSnap,
          mirrorPlayableBoards,
          shufflePlayableBoards,
          forceFlipTurn
        } from './js/admin_tools.js';

        const countPieces = (mv) => {
          let total = 0;
          let kings = 0;
          for (const b of mv.boards.values()) {
            if (!b.isPlayable) continue;
            for (let y = 0; y < 8; y++) {
              for (let x = 0; x < 8; x++) {
                const c = b.grid[y][x];
                if (c) {
                  total += 1;
                  if (c.type === 'K') kings += 1;
                }
              }
            }
          }
          return { total, kings };
        };

        const mv = Multiverse.createStandard();

        // 1. Live Piece Painter & King Protection
        assert.equal(paintSquareOnBoard(mv, '0,1,w', 4, 4, { color: 'w', type: 'D' }), true);
        assert.equal(mv.getBoard(0, 1, 'w').grid[4][4].type, 'D');
        assert.equal(paintSquareOnBoard(mv, '0,1,w', 4, 7, { type: 'ERASE' }), false);
        assert.equal(paintSquareOnBoard(mv, '0,1,w', 4, 7, { color: 'w', type: 'Q' }), false);
        assert.equal(mv.getBoard(0, 1, 'w').grid[7][4].type, 'K');
        assert.equal(paintSquareOnBoard(mv, '0,1,w', 4, 4, { type: 'ERASE' }), true);
        assert.equal(mv.getBoard(0, 1, 'w').grid[4][4], null);
        assert.equal(paintSquareOnBoard(mv, '0,1,w', 9, 0, { color: 'w', type: 'Q' }), false);

        // 2. Spawn Parallel Chaos Timelines
        const wTimeline = spawnChaosTimeline(mv, 'w');
        const bTimeline = spawnChaosTimeline(mv, 'b');
        assert.equal(wTimeline.l, 1);
        assert.equal(bTimeline.l, -1);
        assert.equal(mv.timelines.size, 3);
        assert.equal(mv.branchLinks.length, 2);

        // 3. Promote All Pawns (side-filtered then remaining)
        assert.equal(promoteAllPawns(mv, 'w', 'Q'), 24);
        assert.equal(promoteAllPawns(mv, 'b', 'D'), 24);
        assert.equal(promoteAllPawns(mv, 'both', 'Q'), 0);

        // 4. Fairy Army transforms all non-King pieces into U/D
        const fairyCount = summonFairyArmy(mv);
        assert.equal(fairyCount, 90);
        assert.equal(mv.variant, 'fairy');
        assert.equal(countPieces(mv).kings, 6);

        // 5. Thanos Snap vaporizes exactly 50% of non-King pieces while preserving every King
        const snapped = thanosSnap(mv, () => 0.37);
        assert.equal(snapped, 45);
        assert.deepEqual(countPieces(mv), { total: 51, kings: 6 });

        // 6. Mirror Universe flips files a <-> h (e-file King moves to d-file index 3)
        assert.equal(mirrorPlayableBoards(mv), 3);
        assert.equal(mv.getBoard(0, 1, 'w').grid[7][3].type, 'K');

        // 7. Chaos Shuffle preserves total piece counts and leaves Kings stationary
        assert.equal(shufflePlayableBoards(mv, () => 0.23), 3);
        assert.deepEqual(countPieces(mv), { total: 51, kings: 6 });
        assert.equal(mv.getBoard(0, 1, 'w').grid[7][3].type, 'K');

        // 8. Force Flip Turn switches activePlayer and advances playable tip boards
        assert.equal(forceFlipTurn(mv), 'b');
        assert.equal(mv.activePlayer, 'b');
        assert.equal(mv.getPlayableBoards('b').length, 3);
        assert.equal(mv.getPlayableBoards('w').length, 0);
        """
    )


def test_present_bar_locks_future_boards_until_catch_up() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import {
          applyMoveToMultiverse,
          generatePieceMovesFromBoard,
          hasAnyLegalMoveset
        } from './js/engine.js';
        import { computeAIMoveset } from './js/ai.js';
        import { GUIDED_LESSONS } from './js/scenarios.js';

        // Lesson 2 starts on L0 T2-W (col=2); White Rook on d4 branches back to L0 T1-W (col=0)
        const mv = GUIDED_LESSONS[1].build();
        const origin = mv.getBoard(0, 2, 'w');
        const branchMove = generatePieceMovesFromBoard(mv, origin, 3, 4).find(
          (m) => m.isBranch && m.to.t === 1
        );
        assert.ok(branchMove, 'White Rook should branch back to Turn 1');
        assert.equal(applyMoveToMultiverse(mv, branchMove, false), true);
        mv.activePlayer = 'b';

        // Now L+1 is at T1-B (col=1, AT PRESENT) and L0 is at T2-B (col=3, IN THE FUTURE!)
        assert.equal(mv.getPresentInfo().col, 1);
        const presentBoard = mv.getBoard(1, 1, 'b');
        const futureBoard = mv.getBoard(0, 2, 'b');
        assert.equal(mv.isBoardInFuture(presentBoard), false);
        assert.equal(mv.isBoardInFuture(futureBoard), true);
        assert.equal(mv.isBoardMovableNow(presentBoard, 'b'), true);
        assert.equal(mv.isBoardMovableNow(futureBoard, 'b'), false);
        assert.equal(mv.getMovableBoards('b').length, 1);
        assert.equal(mv.getFutureLockedBoards('b').length, 1);

        // Moving any piece FROM the future board is strictly blocked (move gen + apply)
        assert.equal(generatePieceMovesFromBoard(mv, futureBoard, 6, 0).length, 0);
        const blockedFutureMove = {
          from: { l: 0, t: 2, color: 'b', x: 6, y: 0, key: futureBoard.key },
          to: { l: 0, t: 2, color: 'b', x: 7, y: 0, key: futureBoard.key },
          pieceType: 'K',
          color: 'b',
          isSpatial: true
        };
        assert.equal(applyMoveToMultiverse(mv, blockedFutureMove, false), false);
        assert.equal(mv.boards.has('0,3,w'), false);

        // Chrono-AI plays strictly at The Present (L+1 T1-B) and never touches future L0 T2-B
        const blackAiMoves = computeAIMoveset(mv, 3);
        assert.ok(blackAiMoves && blackAiMoves.length === 1);
        assert.equal(blackAiMoves[0].from.l, 1);

        // Advance L+1 deterministically with spatial moves so Present marches T1-B -> T2-W -> T2-B
        const blackSpatial = generatePieceMovesFromBoard(mv, presentBoard, 7, 1).find((m) => m.isSpatial);
        assert.ok(blackSpatial, 'Black h7 pawn has spatial move on L+1 T1-B');
        assert.equal(applyMoveToMultiverse(mv, blackSpatial, false), true);
        mv.activePlayer = 'w';

        // Present advances to T2-W (col=2); L0 T2-B (col=3) is STILL locked in the future
        assert.equal(mv.getPresentInfo().col, 2);
        assert.equal(mv.isBoardInFuture(mv.getBoard(0, 2, 'b')), true);
        assert.equal(hasAnyLegalMoveset(mv), true);

        // White advances L+1 T2-W -> T2-B (col=3)
        const whiteAiMoves = computeAIMoveset(mv, 3);
        assert.ok(whiteAiMoves && whiteAiMoves.length === 1);
        assert.equal(whiteAiMoves[0].from.l, 1);
        const whitePresentBoard = mv.getBoard(1, 2, 'w');
        const whiteSpatial = generatePieceMovesFromBoard(mv, whitePresentBoard, 5, 6).find((m) => m.isSpatial);
        assert.ok(whiteSpatial, 'White f2 pawn has spatial move on L+1 T2-W');
        assert.equal(applyMoveToMultiverse(mv, whiteSpatial, false), true);
        mv.activePlayer = 'b';

        // The Present bar has now caught up to T2-B (col=3): BOTH L+1 and L0 unlock!
        assert.equal(mv.getPresentInfo().col, 3);
        const unlockedL0 = mv.getBoard(0, 2, 'b');
        assert.equal(mv.isBoardInFuture(unlockedL0), false);
        assert.equal(mv.isBoardMovableNow(unlockedL0, 'b'), true);
        assert.equal(mv.getMovableBoards('b').length, 2);
        assert.equal(mv.getFutureLockedBoards('b').length, 0);
        assert.ok(generatePieceMovesFromBoard(mv, unlockedL0, 6, 0).length > 0);
        """
    )


def test_5d_movement_refinements_and_history_parallel_views() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import { PIECE_MOVEMENT_HINTS } from './js/constants.js';
        import {
          Board,
          Multiverse,
          emptyGrid,
          putPiece,
          generatePieceMovesFromBoard
        } from './js/engine.js';
        import { PUZZLES } from './js/scenarios.js';
        import { computeViewLayout, findSquareInViewLayout } from './js/view_layouts.js';

        // 1. All 8 piece types have 5D movement rule hints
        for (const p of ['P', 'R', 'N', 'B', 'Q', 'K', 'U', 'D']) {
          assert.ok(PIECE_MOVEMENT_HINTS[p] && PIECE_MOVEMENT_HINTS[p].length > 10);
        }

        // 2. Strict first-move Pawn double-step (moved pawn on start rank cannot double-step)
        const mvP = new Multiverse();
        const gp = emptyGrid();
        putPiece(gp, 'e1', 'w', 'K', true);
        putPiece(gp, 'e8', 'b', 'K', true);
        putPiece(gp, 'a2', 'w', 'P', false);
        putPiece(gp, 'b2', 'w', 'P', true);
        const bp = new Board(0, 1, 'w', gp, true);
        mvP.addBoard(bp);
        const unmovedP = generatePieceMovesFromBoard(mvP, bp, 0, 6);
        assert.ok(unmovedP.some(m => m.to.y === 4 && m.plane === 'spatial' && m.rayPath.length === 1));
        const movedP = generatePieceMovesFromBoard(mvP, bp, 1, 6);
        assert.equal(movedP.some(m => m.to.y === 4), false);

        // 3. 4D Castling check blocks castling through a cross-timeline Rook attack
        const mvC = new Multiverse();
        mvC.minBlackL = -1;
        const gc = emptyGrid();
        putPiece(gc, 'e1', 'w', 'K', false);
        putPiece(gc, 'h1', 'w', 'R', false);
        putPiece(gc, 'a1', 'w', 'R', false);
        putPiece(gc, 'e8', 'b', 'K', false);
        const bc0 = new Board(0, 2, 'w', gc, true);
        mvC.addBoard(bc0);
        const gm1 = emptyGrid();
        putPiece(gm1, 'e1', 'w', 'K', true);
        putPiece(gm1, 'e8', 'b', 'K', true);
        putPiece(gm1, 'f1', 'b', 'R', true);
        mvC.addBoard(new Board(-1, 2, 'b', gm1, true));
        const kMoves = generatePieceMovesFromBoard(mvC, bc0, 4, 7);
        assert.equal(kMoves.some(m => m.castling === 'K'), false, '4D Rook on L-1 f1 blocks White O-O');
        assert.equal(kMoves.some(m => m.castling === 'Q'), true, 'White O-O-O stays legal');

        // 4. History View hides opponent half-turns, preserves exact picking & rayPath metadata
        const mv1 = PUZZLES[0].build();
        const histW = computeViewLayout(mv1, 'history', { historyTimeline: 0, historyShowOpponent: false, sliceColor: 'w' });
        assert.equal(histW.entries.length, 3);
        assert.deepEqual(histW.entries.map(e => e.board.key), ['0,1,w', '0,2,w', '0,3,w']);
        const histAll = computeViewLayout(mv1, 'history', { historyTimeline: 0, historyShowOpponent: true, sliceColor: 'w' });
        assert.equal(histAll.entries.length, 5);

        const t1Pos = histW.posByKey.get('0,1,w');
        const hitNorm = findSquareInViewLayout(t1Pos.wx + 10, t1Pos.wy + 10, histW, false);
        assert.equal(hitNorm.board.key, '0,1,w');
        assert.equal(hitNorm.x, 0);
        assert.equal(hitNorm.y, 0);
        const hitFlip = findSquareInViewLayout(t1Pos.wx + 10, t1Pos.wy + 10, histW, true);
        assert.equal(hitFlip.x, 7);
        assert.equal(hitFlip.y, 7);

        // 5. Parallel View aligns same-turn parallel timelines vertically & counts off-slice moves
        const mv2 = PUZZLES[1].build();
        const parLayout = computeViewLayout(mv2, 'parallel', { parallelTurn: 2, parallelShowAdjacent: false, sliceColor: 'w' });
        assert.equal(parLayout.entries.length, 2);
        assert.equal(parLayout.posByKey.get('0,2,w').wx, parLayout.posByKey.get('-1,2,w').wx);
        assert.ok(parLayout.posByKey.get('0,2,w').wy < parLayout.posByKey.get('-1,2,w').wy);

        const parAdj = computeViewLayout(mv2, 'parallel', { parallelTurn: 2, parallelShowAdjacent: true, sliceColor: 'w' });
        assert.equal(parAdj.entries.length, 3);

        const rookBoard = mv2.getBoard(0, 2, 'w');
        const rookMoves = generatePieceMovesFromBoard(mv2, rookBoard, 7, 1);
        const parJump = rookMoves.find(m => m.to.key === '-1,2,w' && m.to.x === 7 && m.to.y === 1);
        assert.ok(parJump && parJump.plane === 'parallel' && parJump.axes === 1 && parJump.delta.dl === -1);
        const sel = { l: 0, t: 2, color: 'w', x: 7, y: 1, key: rookBoard.key, moves: rookMoves };
        const histWithSel = computeViewLayout(mv2, 'history', { selected: sel, historyTimeline: 0, historyShowOpponent: false });
        assert.ok(histWithSel.hiddenMoveCounts.inParallel >= 1);
        """
    )


def test_kingless_boards_optional_and_3d_history_parallel_neon_axes() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import { getMoveAxisStyle } from './js/constants.js';
        import {
          Board,
          Multiverse,
          emptyGrid,
          putPiece,
          boardHasKing,
          generatePieceMovesFromBoard,
          applyMoveToMultiverse
        } from './js/engine.js';
        import { PUZZLES } from './js/scenarios.js';
        import {
          computeCameraBasis,
          computeHistoryLayout3D,
          computeParallelLayout3D,
          projectPoint3D,
          squareCenter3D,
          pickSquareInStack3D
        } from './js/renderer3d.js';

        // 1. Bright neon 4-axis move palette (Normal = Green, Time = Purple, Multiverse = Blue)
        assert.equal(getMoveAxisStyle({ plane: 'spatial' }, '8bit').core, '#39ff14');
        assert.equal(getMoveAxisStyle({ plane: 'history' }, '8bit').core, '#d500ff');
        assert.equal(getMoveAxisStyle({ plane: 'parallel' }, '8bit').core, '#00d4ff');
        const dual4d = getMoveAxisStyle({ plane: 'multiverse' }, '8bit');
        assert.equal(dual4d.core, '#00d4ff');
        assert.equal(dual4d.dualColor, '#d500ff');

        // 2. Boards with NO King for the moving side are optional and do not hold back The Present
        const mv = new Multiverse();
        mv.minBlackL = -1;
        const g0 = emptyGrid();
        putPiece(g0, 'e1', 'w', 'K', true);
        putPiece(g0, 'e8', 'b', 'K', true);
        putPiece(g0, 'a2', 'w', 'P', false);
        const b0 = new Board(0, 2, 'w', g0, true);
        mv.addBoard(b0);

        const gm1 = emptyGrid();
        putPiece(gm1, 'd4', 'w', 'R', true); // No Kings on L-1 at all!
        const bm1 = new Board(-1, 2, 'w', gm1, true);
        mv.addBoard(bm1);

        assert.equal(boardHasKing(b0, 'w'), true);
        assert.equal(boardHasKing(bm1, 'w'), false);
        assert.equal(mv.isBoardOptionalNoKing(bm1, 'w'), true);
        assert.equal(mv.getRequiredMovableBoards('w').length, 1);
        assert.equal(mv.getKinglessMovableBoards('w').length, 1);
        // Optional board is still playable if chosen
        assert.ok(generatePieceMovesFromBoard(mv, bm1, 3, 4).length > 0);

        // Moving ONLY on King-bearing L0 shifts The Present without touching kingless L-1!
        const pMove = generatePieceMovesFromBoard(mv, b0, 0, 6).find((m) => m.isSpatial);
        assert.equal(applyMoveToMultiverse(mv, pMove, false), true);
        assert.equal(mv.hasPresentShifted(), true);
        assert.equal(mv.getRequiredMovableBoards('w').length, 0);

        // 3. 3D History View renders ALL multiverses & timelines along X with Time rising along Z
        const mv4 = PUZZLES[3].build();
        const hist3d = computeHistoryLayout3D(mv4, { sliceColor: 'w', showOpponentTurns: false, layerSpacing: 86 });
        assert.deepEqual([...new Set(hist3d.map((e) => e.l))].sort((a, b) => a - b), [-1, 0, 1]);
        const hL0T1 = hist3d.find((e) => e.board.key === '0,1,w');
        const hL0T2 = hist3d.find((e) => e.board.key === '0,2,w');
        assert.ok(hL0T1 && hL0T2 && hL0T2.z > hL0T1.z && hL0T1.centerX === hL0T2.centerX);

        // 4. 3D Parallel View renders ALL multiverses stacked vertically along Z across ALL turns along X
        const par3d = computeParallelLayout3D(mv4, { sliceColor: 'w', showOpponentTurns: false, layerSpacing: 88 });
        assert.deepEqual([...new Set(par3d.map((e) => e.l))].sort((a, b) => a - b), [-1, 0, 1]);
        const pL0 = par3d.find((e) => e.board.key === '0,2,w');
        const pLp1 = par3d.find((e) => e.board.key === '1,2,w');
        assert.ok(pL0 && pLp1 && pLp1.z > pL0.z && pL0.centerX === pLp1.centerX);

        // 5. Exact 3D ray-plane picking works on both 3D History & 3D Parallel layouts
        const W = 1280;
        const H = 720;
        const focal = Math.min(W, H) * 1.05;
        const cam = { yaw: -0.38, pitch: 0.48, distance: 1050, targetX: 0, targetY: 0, targetZ: 90 };
        const basis = computeCameraBasis(cam);
        for (const [layout, targetEntry] of [[hist3d, hL0T2], [par3d, pLp1]]) {
          const pt = squareCenter3D(targetEntry, 5, 1, false);
          const screen = projectPoint3D(pt, basis, W, H, focal);
          assert.ok(screen);
          const hit = pickSquareInStack3D(screen.sx, screen.sy, W, H, cam, layout, false);
          assert.ok(hit && hit.board.key === targetEntry.board.key && hit.x === 5 && hit.y === 1);
        }
        """
    )


def test_normal_classic_chess_mode_and_3d_parallel_fallback() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import { BOARD_PX, CLASSIC_MOVEMENT_HINTS, GAME_VARIANTS } from './js/constants.js';
        import {
          Board,
          Multiverse,
          emptyGrid,
          putPiece,
          generatePieceMovesFromBoard,
          applyMoveToMultiverse,
          getCurrentThreats,
          hasAnyLegalMoveset,
          formatMoveNotation,
          serializeMultiverse,
          deserializeMultiverse
        } from './js/engine.js';
        import { computeAIMoveset } from './js/ai.js';
        import { computeViewLayout } from './js/view_layouts.js';
        import { computeParallelLayout3D } from './js/renderer3d.js';

        // 1. Classic Normal Chess creation, variant metadata & 20 pure spatial opening moves
        const mv = Multiverse.createVariant('classic');
        assert.equal(mv.isClassicMode(), true);
        assert.equal(GAME_VARIANTS.classic.shortLabel, 'NORMAL CHESS');
        assert.ok(CLASSIC_MOVEMENT_HINTS.Q.includes('Classic 2D'));
        const startBoard = mv.getBoard(0, 1, 'w');
        let openingMoves = 0;
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            const p = startBoard.grid[y][x];
            if (p && p.color === 'w') {
              const ms = generatePieceMovesFromBoard(mv, startBoard, x, y, true, { filterChecks: true });
              for (const m of ms) {
                assert.equal(m.isSpatial, true);
                assert.equal(m.plane, 'spatial');
                assert.equal(m.delta.dt, 0);
                assert.equal(m.delta.dl, 0);
              }
              openingMoves += ms.length;
            }
          }
        }
        assert.equal(openingMoves, 20);

        // 2. Fool's Mate: 1. f3 e5 2. g4 Qh4# -> 2D Checkmate on single stationary centered board
        function playClassic(state, fx, fy, tx, ty) {
          const b = state.getMovableBoards(state.activePlayer)[0];
          const m = generatePieceMovesFromBoard(state, b, fx, fy, true, { filterChecks: true }).find(
            (x) => x.to.x === tx && x.to.y === ty
          );
          assert.ok(m, 'Classic move must be legal');
          applyMoveToMultiverse(state, m, false);
          state.activePlayer = state.activePlayer === 'w' ? 'b' : 'w';
          return m;
        }
        const m1 = playClassic(mv, 5, 6, 5, 5); // f2->f3
        assert.equal(formatMoveNotation(m1, true), 'f2→f3');
        playClassic(mv, 4, 1, 4, 3); // e7->e5
        playClassic(mv, 6, 6, 6, 4); // g2->g4
        playClassic(mv, 3, 0, 7, 4); // Qd8->h4#
        assert.equal(mv.boards.size, 1);
        assert.equal(mv.branchLinks.length, 0);
        assert.ok(getCurrentThreats(mv).length > 0);
        assert.equal(hasAnyLegalMoveset(mv), false);

        const classicLayout = computeViewLayout(mv, 'grid2d');
        assert.equal(classicLayout.isClassic, true);
        assert.equal(classicLayout.presentBeam, null);
        assert.equal(classicLayout.entries.length, 1);
        assert.equal(classicLayout.entries[0].wx, -BOARD_PX / 2);
        assert.equal(classicLayout.entries[0].wy, -BOARD_PX / 2);

        // 3. Pin filtering prevents moving a pinned piece off the pin ray
        const pinMv = new Multiverse('classic');
        const pg = emptyGrid();
        putPiece(pg, 'e1', 'w', 'K', true);
        putPiece(pg, 'e2', 'w', 'R', true);
        putPiece(pg, 'e8', 'b', 'R', true);
        putPiece(pg, 'a8', 'b', 'K', true);
        const pb = new Board(0, 1, 'w', pg, true);
        pinMv.addBoard(pb);
        const pinnedRookMoves = generatePieceMovesFromBoard(pinMv, pb, 4, 6, true, { filterChecks: true });
        assert.ok(pinnedRookMoves.length > 0 && pinnedRookMoves.every((m) => m.to.x === 4));

        // 4. Castling, En Passant, AI & serialization round-trip in Classic mode
        const castleMv = new Multiverse('classic');
        const cg = emptyGrid();
        putPiece(cg, 'e1', 'w', 'K', false);
        putPiece(cg, 'h1', 'w', 'R', false);
        putPiece(cg, 'a1', 'w', 'R', false);
        putPiece(cg, 'e8', 'b', 'K', false);
        const cb = new Board(0, 1, 'w', cg, true);
        castleMv.addBoard(cb);
        const kMoves = generatePieceMovesFromBoard(castleMv, cb, 4, 7, true, { filterChecks: true });
        assert.ok(kMoves.some((m) => m.castling === 'K'));
        assert.ok(kMoves.some((m) => m.castling === 'Q'));

        const aiMv = Multiverse.createVariant('classic');
        const aiMoves = computeAIMoveset(aiMv, 3);
        assert.ok(aiMoves && aiMoves.length === 1 && aiMoves[0].isSpatial);

        const roundTrip = deserializeMultiverse(serializeMultiverse(mv));
        assert.equal(roundTrip.isClassicMode(), true);
        assert.equal(roundTrip.boards.size, 1);

        // 5. 3D Parallel View per-timeline fallback keeps opponent-only timelines visible when OPP TURNS:OFF
        const oppOnlyMv = new Multiverse('standard');
        oppOnlyMv.maxWhiteL = 1;
        const g0 = emptyGrid();
        putPiece(g0, 'e1', 'w', 'K', true);
        putPiece(g0, 'e8', 'b', 'K', true);
        oppOnlyMv.addBoard(new Board(0, 1, 'w', g0, true));
        oppOnlyMv.addBoard(new Board(1, 1, 'b', g0, true)); // L+1 only has a Black board
        const par3dFallback = computeParallelLayout3D(oppOnlyMv, { sliceColor: 'w', showOpponentTurns: false });
        assert.deepEqual([...new Set(par3dFallback.map((e) => e.l))].sort((a, b) => a - b), [0, 1]);
        """
    )


def test_all_63_chess_openings_cheatsheet_and_live_book_detector() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import {
          CHESS_OPENINGS,
          OPENING_CATEGORIES,
          OPENING_CHEATSHEET_RULES,
          buildOpeningPositionAtPly,
          detectOpeningFromUciSequence,
          extractUciHistoryFromMoveLog,
          filterOpenings,
          formatOpeningLine
        } from './js/openings.js';

        assert.equal(CHESS_OPENINGS.length, 63);
        assert.equal(OPENING_CATEGORIES.length, 7);
        assert.equal(OPENING_CHEATSHEET_RULES.classicGoldenRules.length, 5);
        assert.ok(OPENING_CHEATSHEET_RULES.quickResponses.length >= 6);

        const seenIds = new Set();
        for (const op of CHESS_OPENINGS) {
          assert.ok(!seenIds.has(op.id), 'Duplicate opening id: ' + op.id);
          seenIds.add(op.id);
          assert.ok(op.eco && op.name && op.summary && op.whitePlan && op.blackPlan && op.trapOrTip);
          assert.ok(op.moves.length >= 5, 'Opening too short: ' + op.id);

          // Replay every move cleanly through the real Classic 2D engine AND 5D Standard engine
          const built2d = buildOpeningPositionAtPly(op, op.moves.length, 'classic');
          assert.equal(built2d.error, null, op.id + ' failed in 2D: ' + built2d.error);
          assert.equal(built2d.appliedMoves.length, op.moves.length);
          assert.equal(built2d.turnHistory.length, op.moves.length);

          const built5d = buildOpeningPositionAtPly(op, op.moves.length, 'standard');
          assert.equal(built5d.error, null, op.id + ' failed in 5D: ' + built5d.error);

          // Move log -> UCI extraction -> Live Opening Book detection round-trip
          const ucis = extractUciHistoryFromMoveLog(built2d.mv.moveLog);
          assert.deepEqual(ucis, op.moves.map((m) => m.uci));
          const detected = detectOpeningFromUciSequence(ucis);
          assert.ok(detected.matched, 'Live detector failed to match ' + op.id);
        }

        // Verify live book recommendations after 1. e4 and 1. e4 c5
        const afterE4 = detectOpeningFromUciSequence(['e2e4']);
        assert.ok(afterE4.continuations.length >= 4);
        const afterSicilian = detectOpeningFromUciSequence(['e2e4', 'c7c5']);
        assert.ok(afterSicilian.matched.name.includes('Sicilian'));
        assert.ok(afterSicilian.continuations.some((c) => c.san === 'Nf3'));
        assert.ok(afterSicilian.continuations.some((c) => c.san === 'c3'));

        // Verify filtering across ECO codes, categories, sides, and difficulties (Beginner/Intermediate/Advanced)
        assert.equal(filterOpenings({ query: 'B90' }).length, 1);
        assert.equal(filterOpenings({ category: '5d' }).length, 4);
        assert.ok(filterOpenings({ category: 'gambits' }).length >= 9);
        const whiteOps = filterOpenings({ side: 'w' });
        const blackOps = filterOpenings({ side: 'b' });
        assert.ok(whiteOps.length > 0 && whiteOps.every((o) => o.side === 'w' || o.side === 'both'));
        assert.ok(blackOps.length > 0 && blackOps.every((o) => o.side === 'b' || o.side === 'both'));
        for (const lvl of ['Beginner', 'Intermediate', 'Advanced']) {
          const byLvl = filterOpenings({ difficulty: lvl });
          assert.ok(byLvl.length > 0 && byLvl.every((o) => o.difficulty === lvl), 'Difficulty filter failed for ' + lvl);
        }
        const blackAdv = filterOpenings({ side: 'b', difficulty: 'Advanced' });
        assert.ok(blackAdv.length > 0 && blackAdv.every((o) => (o.side === 'b' || o.side === 'both') && o.difficulty === 'Advanced'));
        const whiteBegSecrets = filterOpenings({ side: 'w', difficulty: 'Beginner', includeSecrets: true });
        assert.ok(whiteBegSecrets.some((o) => o.isSecret));
        assert.ok(formatOpeningLine(CHESS_OPENINGS[0].moves).startsWith('1. e4 e5 2. Nf3'));
        """
    )


def test_16_secret_deadly_traps_and_79_opening_counter_vault() -> None:
    _run_node(
        """
        import assert from 'node:assert/strict';
        import {
          ALL_OPENINGS,
          CHESS_OPENINGS,
          SECRET_OPENINGS,
          SECRET_UNLOCK_CODE,
          buildMovesPositionAtPly,
          buildOpeningPositionAtPly,
          detectOpeningFromUciSequence,
          extractUciHistoryFromMoveLog,
          filterOpenings,
          getCounterForOpening,
          getVisibleOpenings
        } from './js/openings.js';
        import { getCurrentThreats, hasAnyLegalMoveset } from './js/engine.js';

        assert.equal(SECRET_UNLOCK_CODE, 'wwssaadd');
        assert.equal(CHESS_OPENINGS.length, 63);
        assert.equal(SECRET_OPENINGS.length, 16);
        assert.equal(ALL_OPENINGS.length, 79);

        // Locked vs unlocked visibility
        assert.equal(getVisibleOpenings(false).length, 63);
        assert.equal(getVisibleOpenings(true).length, 79);
        assert.equal(filterOpenings({ category: 'secret', includeSecrets: false }).length, 0);
        assert.equal(filterOpenings({ category: 'secret', includeSecrets: true }).length, 16);

        // Replay all 16 Secret Openings through BOTH 2D Classic and 5D Standard engines
        for (const op of SECRET_OPENINGS) {
          assert.equal(op.isSecret, true);
          assert.equal(op.category, 'secret');
          const built2d = buildOpeningPositionAtPly(op, op.moves.length, 'classic');
          assert.equal(built2d.error, null, op.id + ' 2D error: ' + built2d.error);
          const built5d = buildOpeningPositionAtPly(op, op.moves.length, 'standard');
          assert.equal(built5d.error, null, op.id + ' 5D error: ' + built5d.error);

          const ucis = extractUciHistoryFromMoveLog(built2d.mv.moveLog);
          assert.deepEqual(ucis, op.moves.map((m) => m.uci));
          const det = detectOpeningFromUciSequence(ucis, true);
          assert.ok(det.matched, 'Live book failed to detect unlocked secret opening ' + op.id);
        }

        // Verify true checkmates in all 6 checkmate trap lines
        for (const mateId of [
          'secret-legals-mate',
          'secret-englund-mate-trap',
          'secret-budapest-kieninger',
          'secret-blackburne-shilling',
          'secret-dutch-hopton-trap',
          'secret-caro-kann-smothered'
        ]) {
          const op = SECRET_OPENINGS.find((o) => o.id === mateId);
          const built = buildOpeningPositionAtPly(op, op.moves.length, 'classic');
          assert.ok(getCurrentThreats(built.mv).length > 0, mateId + ' should deliver check');
          assert.equal(hasAnyLegalMoveset(built.mv), false, mateId + ' should be checkmate');
        }

        // Verify Albin Countergambit Lasker Trap Knight underpromotion (fxg1=N+)
        const lasker = SECRET_OPENINGS.find((o) => o.id === 'secret-albin-lasker-trap');
        const laskerBuilt = buildOpeningPositionAtPly(lasker, lasker.moves.length, 'classic');
        const g1 = laskerBuilt.board.grid[7][6];
        assert.deepEqual({ color: g1.color, type: g1.type }, { color: 'b', type: 'N' });
        assert.ok(getCurrentThreats(laskerBuilt.mv).length > 0);

        // Verify EVERY SINGLE ONE of all 79 openings has a legal, engine-verified Counter line
        for (const op of ALL_OPENINGS) {
          const counter = getCounterForOpening(op);
          assert.ok(counter, 'Missing counter for ' + op.id);
          assert.ok(counter.counterName && counter.whyItCrushes && counter.blunderToAvoid);
          const c2d = buildMovesPositionAtPly(counter.moves, counter.moves.length, 'classic');
          assert.equal(c2d.error, null, 'Counter 2D error for ' + op.id + ': ' + c2d.error);
          const c5d = buildMovesPositionAtPly(counter.moves, counter.moves.length, 'standard');
          assert.equal(c5d.error, null, 'Counter 5D error for ' + op.id + ': ' + c5d.error);
        }
        """
    )
