/* ============================================================================
 * Chess Openings Guide, Interactive Cheatsheet & Live Book Detector
 * Covers 63 major openings across 1.e4, 1.d4, Flank, Gambits/Traps & 5D Chess
 * ============================================================================ */

import {
  Multiverse,
  applyMoveToMultiverse,
  formatMoveNotation,
  generatePieceMovesFromBoard
} from './engine.js';
import {
  OPENING_COUNTERS,
  SECRET_OPENINGS,
  SECRET_UNLOCK_CODE,
  SECRET_UNLOCK_STORAGE_KEY,
  getCounterForOpening
} from './secret_openings.js';

export {
  OPENING_COUNTERS,
  SECRET_OPENINGS,
  SECRET_UNLOCK_CODE,
  SECRET_UNLOCK_STORAGE_KEY,
  getCounterForOpening
};

export const SECRET_CATEGORY = { id: 'secret', label: '★ SECRET TRAPS' };

export const OPENING_CATEGORIES = [
  { id: 'all', label: 'ALL OPENINGS' },
  { id: 'e4-open', label: '1. e4 OPEN' },
  { id: 'e4-semi', label: '1. e4 SEMI-OPEN' },
  { id: 'd4', label: '1. d4 & INDIAN' },
  { id: 'flank', label: 'FLANK' },
  { id: 'gambits', label: 'GAMBITS & TRAPS' },
  { id: '5d', label: '5D OPENINGS' }
];

export const OPENING_CHEATSHEET_RULES = {
  classicGoldenRules: [
    'Control the 4 center squares (e4, d4, e5, d5) with pawns and pieces on moves 1–3.',
    'Develop Knights before Bishops (Knights have clear natural homes on c3/f3/c6/f6).',
    'Castle early (usually within moves 4–8) to tuck your King safely behind pawns and connect Rooks.',
    'Do not move the same piece twice in the opening unless forced or winning material.',
    'Avoid bringing your Queen out too early—she becomes a target for developing minor pieces.'
  ],
  quickResponses: [
    {
      opponent: '1. e4 (King’s Pawn)',
      solid: '1...e5 (Open Game) or 1...c6 (Caro-Kann) or 1...e6 (French)',
      sharp: '1...c5 (Sicilian Defense) or 1...d5 (Scandinavian)',
      goal: 'Fight for d4/e5 immediately before White builds a free two-pawn center.'
    },
    {
      opponent: '1. d4 (Queen’s Pawn)',
      solid: '1...d5 (QGD / Slav) or 1...Nf6 2...e6 (Nimzo/QID)',
      sharp: '1...Nf6 2. c4 g6 (King’s Indian / Grünfeld) or 1...f5 (Dutch)',
      goal: 'Stop White from playing an uncontested e4 push and prepare a c5 or e5 pawn break.'
    },
    {
      opponent: '1. c4 (English) or 1. Nf3 (Réti)',
      solid: '1...e5 (Reversed Sicilian) or 1...Nf6 + 2...e6 + 3...d5',
      sharp: '1...c5 (Symmetrical English) or 1...g6 + Bg7',
      goal: 'Stay flexible—claim the center while watching whether White transposes into 1. d4.'
    },
    {
      opponent: '2. Qh5 / Bc4 (Scholar’s Mate)',
      solid: '1. e4 e5 2. Qh5 Nc6! 3. Bc4 g6! 4. Qf3 Nf6',
      sharp: 'Develop with tempo against the Queen (Nd4 / Bg7) to gain a huge lead in development.',
      goal: 'NEVER play 2...g6?? before defending e5 (Qxe5+ forks King & Rook!). Defend e5 first with 2...Nc6!'
    },
    {
      opponent: '4. Ng5 (Fried Liver Threat)',
      solid: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5! (Polerio Defense)',
      sharp: '5...b5 (Ulvestad) or 4...Bc5! (Traxler Counterattack)',
      goal: 'Avoid 5...Nxd5?? which walks straight into 6. Nxf7! Kxf7 7. Qf3+.'
    },
    {
      opponent: '5D Chess Turn-1 Past-King Snipes',
      solid: 'Castle off e1/e8 early (moves 4–6) and keep pawns/knights shielding the e-file.',
      sharp: 'Activate Rooks/Queens down open time corridors and plant Knights 1 file beside enemy Kings.',
      goal: 'In 5D Chess, an unmoved King on e1/e8 is vulnerable across Time (T) AND Parallel Timelines (L)!'
    }
  ]
};

function mvStep(uci, san, note) {
  return { uci, san, note };
}

export const CHESS_OPENINGS = [
  /* ===================== 1. e4 OPEN GAMES (1. e4 e5) ===================== */
  {
    id: 'italian-giuoco-piano',
    eco: 'C50',
    name: 'Italian Game — Giuoco Piano',
    category: 'e4-open',
    side: 'w',
    style: 'Classical',
    difficulty: 'Beginner',
    summary: 'The quintessential classical opening: fast development targeting Black’s vulnerable f7 square.',
    whitePlan: 'Build a strong d4 center supported by c3, castle kingside, and launch a central or kingside attack.',
    blackPlan: 'Develop smoothly with Bc5, Nf6, d6, and O-O, keeping firm control over the d4 and e5 squares.',
    trapOrTip: 'Watch for d3/c3 + Bb3 to preserve White’s light-squared Bishop from ...Na5 trades.',
    moves: [
      mvStep('e2e4', 'e4', 'Claims center space and opens diagonals for the Queen and light-squared Bishop.'),
      mvStep('e7e5', 'e5', 'Black mirrors White’s central claim directly.'),
      mvStep('g1f3', 'Nf3', 'Develops a Knight with tempo, attacking e5.'),
      mvStep('b8c6', 'Nc6', 'Defends e5 while developing toward the center.'),
      mvStep('f1c4', 'Bc4', 'Aims straight at Black’s weakest starting pawn on f7.'),
      mvStep('f8c5', 'Bc5', 'Black mirrors on the active a7–g1 diagonal.'),
      mvStep('c2c3', 'c3', 'Prepares a strong d4 push and creates an escape square on b3/c2.'),
      mvStep('g8f6', 'Nf6', 'Develops the kingside Knight and pressures e4.'),
      mvStep('d2d3', 'd3', 'Solidly defends e4 (Giuoco Pianissimo) before castling and expanding.')
    ]
  },
  {
    id: 'italian-fried-liver',
    eco: 'C57',
    name: 'Two Knights — Fried Liver Attack',
    category: 'e4-open',
    side: 'w',
    style: 'Sharp & Tactical',
    difficulty: 'Beginner',
    summary: 'White sacrifices a Knight on f7 to drag Black’s King into the open center.',
    whitePlan: 'Follow 6. Nxf7 Kxf7 with 7. Qf3+ Ke6 8. Nc3, piling pieces onto the pinned d5 Knight.',
    blackPlan: 'Best defense is to sidestep with 5...Na5! instead of 5...Nxd5??, winning the Bishop pair or initiative.',
    trapOrTip: 'If Black plays 5...Nxd5??, 6. Nxf7! is devastating—Black MUST know 5...Na5! to neutralize Ng5.',
    moves: [
      mvStep('e2e4', 'e4', 'Opens the center.'),
      mvStep('e7e5', 'e5', 'Symmetrical central reply.'),
      mvStep('g1f3', 'Nf3', 'Attacks e5.'),
      mvStep('b8c6', 'Nc6', 'Defends e5.'),
      mvStep('f1c4', 'Bc4', 'Eyes the f7 pawn.'),
      mvStep('g8f6', 'Nf6', 'Two Knights Defense—counterattacks e4 immediately.'),
      mvStep('f3g5', 'Ng5', 'Double-attacks f7 with Knight and Bishop.'),
      mvStep('d7d5', 'd5', 'Only solid way to block the Bishop’s diagonal to f7.'),
      mvStep('e4d5', 'exd5', 'Opens the e-file and attacks the c6 Knight.'),
      mvStep('f6d5', 'Nxd5?', 'Walks directly into the Fried Liver Knight sacrifice (5...Na5! is stronger).'),
      mvStep('g5f7', 'Nxf7!', 'Fried Liver sacrifice! Forks Queen & Rook and drags Black’s King out.')
    ]
  },
  {
    id: 'ruy-lopez',
    eco: 'C65',
    name: 'Ruy Lopez (Spanish Opening)',
    category: 'e4-open',
    side: 'w',
    style: 'Classical & Strategic',
    difficulty: 'Intermediate',
    summary: 'Grandmaster favorite for 500 years: puts long-term pressure on e5 via the c6 defender.',
    whitePlan: 'Castle quickly, play Re1, c3, and d4 to dominate the center while maneuvering Nb1-d2-f1-g3.',
    blackPlan: 'Gain queenside space with ...a6 and ...b5, develop ...Be7/...O-O, and counterattack White’s e4 pawn.',
    trapOrTip: 'Notice 4. Bxc6 dxc6 5. Nxe5? does NOT win a pawn because of 5...Qd4! forking Knight and e4.',
    moves: [
      mvStep('e2e4', 'e4', 'Controls d5 and f5.'),
      mvStep('e7e5', 'e5', 'Claims equal space.'),
      mvStep('g1f3', 'Nf3', 'Develops and hits e5.'),
      mvStep('b8c6', 'Nc6', 'Defends e5.'),
      mvStep('f1b5', 'Bb5', 'Pressures the Knight defending e5—signature move of the Spanish.'),
      mvStep('a7a6', 'a6', 'Morphy Defense: asks the Bishop its intentions immediately.'),
      mvStep('b5a4', 'Ba4', 'Keeps tension along the a4–e8 diagonal.'),
      mvStep('g8f6', 'Nf6', 'Develops and counterattacks e4.'),
      mvStep('e1g1', 'O-O', 'Tucks White’s King safely away and prepares Re1.')
    ]
  },
  {
    id: 'scotch-game',
    eco: 'C45',
    name: 'Scotch Game',
    category: 'e4-open',
    side: 'w',
    style: 'Open & Tactical',
    difficulty: 'Beginner',
    summary: 'White immediately blasts open the center on move 3 to seize space and active piece play.',
    whitePlan: 'Trade central pawns early, keep a space advantage with e4, and attack quickly with Bc4/Be3/Qd2.',
    blackPlan: 'Respond actively with 4...Bc5 or 4...Nf6 (attacking e4) so White cannot consolidate freely.',
    trapOrTip: 'Great anti-Ruy Lopez weapon for players who love open tactical positions from move 3.',
    moves: [
      mvStep('e2e4', 'e4', 'Central pawn advance.'),
      mvStep('e7e5', 'e5', 'Classical reply.'),
      mvStep('g1f3', 'Nf3', 'Develops and attacks e5.'),
      mvStep('b8c6', 'Nc6', 'Defends e5.'),
      mvStep('d2d4', 'd4', 'Immediate central strike—forces the position open.'),
      mvStep('e5d4', 'exd4', 'Virtually forced to avoid losing the center.'),
      mvStep('f3d4', 'Nxd4', 'Centralizes the Knight with open lines for both Bishops.'),
      mvStep('f8c5', 'Bc5', 'Attacks the d4 Knight right away.')
    ]
  },
  {
    id: 'vienna-game',
    eco: 'C25',
    name: 'Vienna Game',
    category: 'e4-open',
    side: 'w',
    style: 'Aggressive & Flexible',
    difficulty: 'Beginner',
    summary: 'White develops Nc3 first to keep the f-pawn free for a supercharged King’s Gambit style f4 push.',
    whitePlan: 'Launch f4 at the right moment (Vienna Gambit), or play Bc4 + d3 for a smooth kingside attack.',
    blackPlan: 'Meet 3. f4 with the principled central counterstrike 3...d5! instead of taking passively on f4.',
    trapOrTip: 'Against 2...Nf6 3. f4, NEVER play 3...exf4? (4. e5 kicks the Knight back!). Play 3...d5! instead.',
    moves: [
      mvStep('e2e4', 'e4', 'Claims center.'),
      mvStep('e7e5', 'e5', 'Classical reply.'),
      mvStep('b1c3', 'Nc3', 'Defends e4 and leaves the f-pawn unobstructed.'),
      mvStep('g8f6', 'Nf6', 'Black’s most principled response, contesting d5 and e4.'),
      mvStep('f2f4', 'f4', 'The Vienna Gambit: fights fiercely for the center and open f-file.'),
      mvStep('d7d5', 'd5!', 'Textbook counter-in-the-center against a wing pawn push.'),
      mvStep('f4e5', 'fxe5', 'Captures e5 and attacks the f6 Knight.'),
      mvStep('f6e4', 'Nxe4', 'Black plants a strong central Knight.')
    ]
  },
  {
    id: 'kings-gambit',
    eco: 'C30',
    name: 'King’s Gambit',
    category: 'e4-open',
    side: 'w',
    style: 'Romantic Gambit',
    difficulty: 'Intermediate',
    summary: 'White sacrifices the f-pawn on move 2 for rapid development, an open f-file, and a crushing center.',
    whitePlan: 'Play Nf3 (stopping ...Qh4+), d4, Bc4, O-O, and use the open f-file to storm Black’s King.',
    blackPlan: 'Either accept with 2...exf4 3. Nf3 g5/d5, or decline cleanly with 2...Bc5 or 2...d5 (Falkbeer).',
    trapOrTip: 'Remember 3. Nf3 is essential to prevent 3...Qh4+ which disrupts White’s King!',
    moves: [
      mvStep('e2e4', 'e4', 'Central stake.'),
      mvStep('e7e5', 'e5', 'Classical reply.'),
      mvStep('f2f4', 'f4', 'Offers the f-pawn to deflect Black’s e5 pawn from the center.'),
      mvStep('e5f4', 'exf4', 'King’s Gambit Accepted.'),
      mvStep('g1f3', 'Nf3', 'Stops ...Qh4+ and prepares d4 + Bc4.'),
      mvStep('d7d5', 'd5', 'Modern counterstrike fighting back in the center.')
    ]
  },
  {
    id: 'bishops-opening',
    eco: 'C23',
    name: 'Bishop’s Opening',
    category: 'e4-open',
    side: 'w',
    style: 'Flexible & Tricky',
    difficulty: 'Beginner',
    summary: 'Develops the Bishop on move 2 without blocking the f-pawn, sidestepping Petroff theory.',
    whitePlan: 'Keep f4 and Qe2/Nc3 options open while pressuring f7, often transposing favorably into the Vienna or Italian.',
    blackPlan: 'Play 2...Nf6 (Berlin Defense) to hit e4 immediately and prepare ...c6 + ...d5.',
    trapOrTip: 'Great practical surprise weapon: avoids Black’s Petroff and Philidor setups while staying super sound.',
    moves: [
      mvStep('e2e4', 'e4', 'Opens the center.'),
      mvStep('e7e5', 'e5', 'Symmetrical reply.'),
      mvStep('f1c4', 'Bc4', 'Immediately targets f7 while leaving the f-pawn free.'),
      mvStep('g8f6', 'Nf6', 'Best response—develops with an attack on e4.'),
      mvStep('d2d3', 'd3', 'Solidly defends e4 and keeps f4 in reserve.'),
      mvStep('c7c6', 'c6', 'Prepares ...d5 to seize the center.')
    ]
  },
  {
    id: 'four-knights-game',
    eco: 'C47',
    name: 'Four Knights Game',
    category: 'e4-open',
    side: 'both',
    style: 'Solid & Classical',
    difficulty: 'Beginner',
    summary: 'Both sides bring out all four Knights immediately for harmonious, principled classical play.',
    whitePlan: 'Choose between 4. Bb5 (Spanish Four Knights) or 4. d4 (Scotch Four Knights) to fight for initiative.',
    blackPlan: 'Keep symmetry with 4...Bb4 or strike with 4...Nd4 (Rubinstein) for sharp counterplay.',
    trapOrTip: 'Beware the Halloween Gambit (4. Nxe5?!)—after 4...Nxe5 5. d4 Ng6, Black stays cool and keeps the extra piece.',
    moves: [
      mvStep('e2e4', 'e4', 'Center control.'),
      mvStep('e7e5', 'e5', 'Classical reply.'),
      mvStep('g1f3', 'Nf3', 'First Knight out.'),
      mvStep('b8c6', 'Nc6', 'Second Knight out.'),
      mvStep('b1c3', 'Nc3', 'Third Knight out.'),
      mvStep('g8f6', 'Nf6', 'All four Knights deployed to their natural central posts.'),
      mvStep('f1b5', 'Bb5', 'Spanish Four Knights—applies pressure to c6/e5.'),
      mvStep('f8b4', 'Bb4', 'Black mirrors cleanly before both sides castle.')
    ]
  },
  {
    id: 'petroff-defense',
    eco: 'C42',
    name: 'Petroff Defense (Russian Game)',
    category: 'e4-open',
    side: 'b',
    style: 'Ultra-Solid',
    difficulty: 'Intermediate',
    summary: 'Black counterattacks White’s e4 pawn right on move 2 instead of passively defending e5.',
    whitePlan: 'Win central space with 3. Nxe5 d6 4. Nf3 Nxe4 5. d4 d5 6. Bd3 and aim for kingside pressure.',
    blackPlan: 'Kick the e5 Knight with 3...d6! FIRST, then recapture on e4 and solidify with ...d5 and ...Be7.',
    trapOrTip: 'CRITICAL TRAP: After 3. Nxe5, NEVER mirror with 3...Nxe4??—4. Qe2! wins the Knight or Queen!',
    moves: [
      mvStep('e2e4', 'e4', 'King’s pawn opening.'),
      mvStep('e7e5', 'e5', 'Central reply.'),
      mvStep('g1f3', 'Nf3', 'Attacks e5.'),
      mvStep('g8f6', 'Nf6', 'Petroff counterattack on e4!'),
      mvStep('f3e5', 'Nxe5', 'White captures e5.'),
      mvStep('d7d6', 'd6!', 'Mandatory intermediate move—kicks the Knight before taking e4.'),
      mvStep('e5f3', 'Nf3', 'Retreats safely.'),
      mvStep('f6e4', 'Nxe4', 'Material is equal with a rock-solid position for Black.')
    ]
  },
  {
    id: 'philidor-defense',
    eco: 'C41',
    name: 'Philidor Defense',
    category: 'e4-open',
    side: 'b',
    style: 'Solid & Counterattacking',
    difficulty: 'Beginner',
    summary: 'Black reinforces e5 with ...d6 to build a resilient fortress and strike later with ...f5 or ...c6.',
    whitePlan: 'Seize central space immediately with 3. d4, develop Bc4 + Nc3, and exploit Black’s slightly cramped Bishops.',
    blackPlan: 'Hold the e5 anchor via ...Nd7, ...Be7, ...Nf6, and ...O-O (Hanham setup) before counterattacking.',
    trapOrTip: 'Avoid 3. d4 Bg4? 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4! which leaves Black weak on f7.',
    moves: [
      mvStep('e2e4', 'e4', 'Center control.'),
      mvStep('e7e5', 'e5', 'Central reply.'),
      mvStep('g1f3', 'Nf3', 'Attacks e5.'),
      mvStep('d7d6', 'd6', 'Solidly defends e5 without committing the b8 Knight yet.'),
      mvStep('d2d4', 'd4', 'White immediately claims maximum central space.'),
      mvStep('g8f6', 'Nf6', 'Pressures e4 while preparing ...Nbd7 and ...Be7.')
    ]
  },
  {
    id: 'evans-gambit',
    eco: 'C51',
    name: 'Evans Gambit',
    category: 'e4-open',
    side: 'w',
    style: 'Romantic Gambit',
    difficulty: 'Intermediate',
    summary: 'A dazzling Italian sideline: White sacrifices the b4 pawn to build a massive center with tempo.',
    whitePlan: 'Play c3 + d4 with rapid tempo against Black’s Bishop, castle fast, and unleash Qb3 + Ba3 on the diagonals.',
    blackPlan: 'Accept with 4...Bxb4, retreat ...Ba5 or ...Be7, and return the extra pawn later to finish development.',
    trapOrTip: 'If Black gets greedy and forgets to castle, White’s Qb3 + Ba3 + d5 battery becomes unstoppable.',
    moves: [
      mvStep('e2e4', 'e4', 'Central opening.'),
      mvStep('e7e5', 'e5', 'Symmetrical reply.'),
      mvStep('g1f3', 'Nf3', 'Attacks e5.'),
      mvStep('b8c6', 'Nc6', 'Defends e5.'),
      mvStep('f1c4', 'Bc4', 'Italian Bishop.'),
      mvStep('f8c5', 'Bc5', 'Giuoco Piano.'),
      mvStep('b2b4', 'b4!', 'Evans Gambit—deflects the Bishop to gain huge central tempi.'),
      mvStep('c5b4', 'Bxb4', 'Black accepts the gambit pawn.'),
      mvStep('c2c3', 'c3', 'Gains a tempo on the Bishop while preparing d4!'),
      mvStep('b4a5', 'Ba5', 'Pins c3 briefly; White follows up with d4 and O-O.')
    ]
  },

  /* ===================== 1. e4 SEMI-OPEN GAMES ===================== */
  {
    id: 'sicilian-najdorf',
    eco: 'B90',
    name: 'Sicilian Defense — Najdorf',
    category: 'e4-semi',
    side: 'b',
    style: 'Sharp & Unbalanced',
    difficulty: 'Advanced',
    summary: 'The Rolls-Royce of chess openings: asymmetrical, combative, and favored by Fischer, Kasparov & MVL.',
    whitePlan: 'Choose Be3/f3/Qd2/O-O-O (English Attack) or Bg5/f4 to launch a fierce kingside pawn storm.',
    blackPlan: 'Control b5 with 5...a6, strike the center with ...e5 or ...e6, and attack down the half-open c-file.',
    trapOrTip: '5...a6 is a multi-purpose gem: stops Bb5+/Nb5 AND prepares queenside expansion with ...b5!',
    moves: [
      mvStep('e2e4', 'e4', 'King’s pawn opening.'),
      mvStep('c7c5', 'c5', 'Sicilian Defense—fights for d4 asymmetrically with a flank pawn.'),
      mvStep('g1f3', 'Nf3', 'Prepares to open the center with d4.'),
      mvStep('d7d6', 'd6', 'Controls e5 and keeps Black’s structure flexible.'),
      mvStep('d2d4', 'd4', 'Opens the center for active piece play.'),
      mvStep('c5d4', 'cxd4', 'Trades a wing pawn for a central pawn and opens the c-file.'),
      mvStep('f3d4', 'Nxd4', 'Centralizes the Knight.'),
      mvStep('g8f6', 'Nf6', 'Develops with an attack on e4.'),
      mvStep('b1c3', 'Nc3', 'Defends e4.'),
      mvStep('a7a6', 'a6!', 'The Najdorf—prevents Bb5/Nb5 and prepares ...e5 or ...b5.')
    ]
  },
  {
    id: 'sicilian-dragon',
    eco: 'B70',
    name: 'Sicilian Defense — Dragon',
    category: 'e4-semi',
    side: 'b',
    style: 'Razor-Sharp Race',
    difficulty: 'Intermediate',
    summary: 'Black fianchettoes the g7 "Dragon Bishop" aiming straight down the long h8–a1 diagonal.',
    whitePlan: 'Yugoslav Attack: Be3, f3, Qd2, O-O-O, then h4-h5 + Bh6 to trade off the Dragon Bishop and mate.',
    blackPlan: 'Castle kingside, place Rooks on c8, sacrifice an exchange on c3 (...Rxc3!) to shatter White’s King shelter.',
    trapOrTip: 'Pure opposite-side castling race—every single tempo counts once White castles queenside!',
    moves: [
      mvStep('e2e4', 'e4', 'Central pawn.'),
      mvStep('c7c5', 'c5', 'Sicilian Defense.'),
      mvStep('g1f3', 'Nf3', 'Develops toward d4.'),
      mvStep('d7d6', 'd6', 'Controls e5.'),
      mvStep('d2d4', 'd4', 'Opens the center.'),
      mvStep('c5d4', 'cxd4', 'Opens the c-file.'),
      mvStep('f3d4', 'Nxd4', 'Recaptures centrally.'),
      mvStep('g8f6', 'Nf6', 'Hits e4.'),
      mvStep('b1c3', 'Nc3', 'Defends e4.'),
      mvStep('g7g6', 'g6', 'Prepares ...Bg7—the fire-breathing Dragon Bishop!')
    ]
  },
  {
    id: 'sicilian-alapin',
    eco: 'B22',
    name: 'Sicilian Defense — Alapin (2. c3)',
    category: 'e4-semi',
    side: 'w',
    style: 'Anti-Sicilian Solid',
    difficulty: 'Beginner',
    summary: 'White sidesteps mountains of Open Sicilian theory by preparing a clean pawn center with c3 + d4.',
    whitePlan: 'Build a full d4+e4 pawn center, develop smoothly, and punish sloppy Black setups with e5 or Qa4+.',
    blackPlan: 'Counterattack White’s center right away with 2...Nf6 (hitting e4) or 2...d5!',
    trapOrTip: 'Top beginner/intermediate Anti-Sicilian—easy to learn and completely avoids Najdorf/Dragon fireworks.',
    moves: [
      mvStep('e2e4', 'e4', 'Center pawn.'),
      mvStep('c7c5', 'c5', 'Sicilian Defense.'),
      mvStep('c2c3', 'c3', 'Alapin: prepares to recapture on d4 with a pawn.'),
      mvStep('g8f6', 'Nf6', 'Immediately challenges e4.'),
      mvStep('e4e5', 'e5', 'Gains space and pushes the Knight to d5.'),
      mvStep('f6d5', 'Nd5', 'Black centralizes the Knight.'),
      mvStep('d2d4', 'd4', 'White claims a full center and opens piece lines.')
    ]
  },
  {
    id: 'french-defense',
    eco: 'C00',
    name: 'French Defense',
    category: 'e4-semi',
    side: 'b',
    style: 'Counterattacking Structure',
    difficulty: 'Intermediate',
    summary: 'Black prepares ...d5 on move 2, creating a rock-solid pawn chain and attacking White’s d4 base with ...c5.',
    whitePlan: 'Keep a space advantage with e5 (Advance) or Nc3, and attack Black’s kingside while the c8 Bishop is hemmed in.',
    blackPlan: 'Undermine White’s center immediately with ...c5 and ...Qb6/...Nc6, freeing the light-squared Bishop later.',
    trapOrTip: 'In the French, ALWAYS remember your thematic break is ...c5! (followed by ...f6 if White locks the center).',
    moves: [
      mvStep('e2e4', 'e4', 'Center control.'),
      mvStep('e7e6', 'e6', 'Prepares a rock-solid ...d5 push on move 2.'),
      mvStep('d2d4', 'd4', 'White grabs the full two-pawn center.'),
      mvStep('d7d5', 'd5', 'Immediately challenges White’s e4 pawn.'),
      mvStep('b1c3', 'Nc3', 'Classical/Winawer main line—defends e4 dynamically.'),
      mvStep('g8f6', 'Nf6', 'Classical French—pressures e4 and invites 4. e5 Nfd7 5. f4 c5!')
    ]
  },
  {
    id: 'caro-kann-defense',
    eco: 'B12',
    name: 'Caro-Kann Defense',
    category: 'e4-semi',
    side: 'b',
    style: 'Solid & Positional',
    difficulty: 'Beginner',
    summary: 'Like the French, prepares ...d5—but keeps the c8 light-squared Bishop completely FREE to develop outside!',
    whitePlan: 'Seize space with 3. e5 (Advance) or 3. Nc3 dxe4 4. Nxe4, aiming for a kingside attack or piece activity.',
    blackPlan: 'Develop ...Bf5 (or ...Bg4) BEFORE playing ...e6, keeping a nearly indestructible endgame pawn structure.',
    trapOrTip: 'One of the safest, highest-win-rate defenses for Black at every level—super resilient against traps.',
    moves: [
      mvStep('e2e4', 'e4', 'King’s pawn opening.'),
      mvStep('c7c6', 'c6', 'Supports ...d5 without blocking the c8 Bishop!'),
      mvStep('d2d4', 'd4', 'White takes the center.'),
      mvStep('d7d5', 'd5', 'Challenges e4 right away.'),
      mvStep('b1c3', 'Nc3', 'Defends e4 (3. e5 Bf5 is the popular Advance Variation).'),
      mvStep('d5e4', 'dxe4', 'Black resolves central tension cleanly.'),
      mvStep('c3e4', 'Nxe4', 'White centralizes; Black replies 4...Bf5 or 4...Nd7.')
    ]
  },
  {
    id: 'scandinavian-defense',
    eco: 'B01',
    name: 'Scandinavian Defense',
    category: 'e4-semi',
    side: 'b',
    style: 'Direct & Practical',
    difficulty: 'Beginner',
    summary: 'Black strikes e4 on move 1! Simple, forcing, and immediately breaks White’s standard e4 repertoire.',
    whitePlan: 'Gain rapid development tempo by attacking Black’s Queen with Nc3, Bd2, Nf3, and d4.',
    blackPlan: 'Tuck the Queen safely on a5 (or d6/d8), play ...c6, ...Bf5, ...e6, and enjoy a super solid pawn fortress.',
    trapOrTip: 'After 3...Qa5, always give your Queen a retreat path with ...c6 so Bd2 / Nd5 tricks never trap her.',
    moves: [
      mvStep('e2e4', 'e4', 'King’s pawn.'),
      mvStep('d7d5', 'd5', 'Immediate central challenge on move 1!'),
      mvStep('e4d5', 'exd5', 'White’s only way to test Black.'),
      mvStep('d8d5', 'Qxd5', 'Recaptures immediately (2...Nf6 is the Modern Scandinavian).'),
      mvStep('b1c3', 'Nc3', 'Develops with tempo on the Queen.'),
      mvStep('d5a5', 'Qa5', 'Safe active square pinning the Knight once ...Nf6/...c6 arrive.')
    ]
  },
  {
    id: 'pirc-defense',
    eco: 'B07',
    name: 'Pirc Defense',
    category: 'e4-semi',
    side: 'b',
    style: 'Hypermodern Counterattack',
    difficulty: 'Intermediate',
    summary: 'Black invites White to build a giant center, then slices into it with ...Bg7, ...O-O, and ...c5 or ...e5.',
    whitePlan: 'Choose the sharp Austrian Attack (f4 + Nf3 + Bd3) or classical Nf3/Be2/O-O to leverage the central space.',
    blackPlan: 'Fianchetto with ...g6 and ...Bg7, castle quickly, and undermine White’s overextended center.',
    trapOrTip: 'Do not sit passively—once castled, strike White’s center with ...c5 or ...e5 before White storms h4-h5!',
    moves: [
      mvStep('e2e4', 'e4', 'Claims center.'),
      mvStep('d7d6', 'd6', 'Flexible hypermodern start.'),
      mvStep('d2d4', 'd4', 'White builds a full center.'),
      mvStep('g8f6', 'Nf6', 'Attacks e4.'),
      mvStep('b1c3', 'Nc3', 'Defends e4.'),
      mvStep('g7g6', 'g6', 'Prepares ...Bg7 and kingside castling.')
    ]
  },
  {
    id: 'alekhine-defense',
    eco: 'B02',
    name: 'Alekhine’s Defense',
    category: 'e4-semi',
    side: 'b',
    style: 'Hypermodern Provocation',
    difficulty: 'Advanced',
    summary: 'Black lures White’s pawns forward with 1...Nf6, hoping to make White’s broad center an overextended target.',
    whitePlan: 'Claim huge space with e5, d4, c4 (Four Pawns) or keep a compact strong center with Nf3 + Be2.',
    blackPlan: 'Dance the Knight to d5/b6, attack the pawn chain with ...d6 and ...c5, and put heavy piece pressure on e5.',
    trapOrTip: 'White shouldn’t overpush blindly—if White chases the Knight too recklessly, Black’s pieces shred the center.',
    moves: [
      mvStep('e2e4', 'e4', 'King’s pawn.'),
      mvStep('g8f6', 'Nf6', 'Provokes White’s e-pawn forward immediately!'),
      mvStep('e4e5', 'e5', 'Chases the Knight with space.'),
      mvStep('f6d5', 'Nd5', 'Central outpost.'),
      mvStep('d2d4', 'd4', 'Claims central space.'),
      mvStep('d7d6', 'd6', 'Starts chipping away at the e5 spearhead.')
    ]
  },
  {
    id: 'modern-defense',
    eco: 'B06',
    name: 'Modern Defense',
    category: 'e4-semi',
    side: 'b',
    style: 'Hypermodern & Flexible',
    difficulty: 'Intermediate',
    summary: 'Black delays ...Nf6 to keep the g7 Bishop’s diagonal crystal-clear and prepare swift queenside expansion.',
    whitePlan: 'Take the center with d4, Nc3, Be3/Nf3, and punish Black if Black falls too far behind in development.',
    blackPlan: 'Fianchetto ...Bg7, play ...d6/...a6/...b5 or ...c5, targeting White’s d4 pawn from afar.',
    trapOrTip: 'Unlike the Pirc, delaying ...Nf6 avoids pinning tricks with Bg5 and lets Black play ...e5 or ...c5 flexibly.',
    moves: [
      mvStep('e2e4', 'e4', 'Central pawn.'),
      mvStep('g7g6', 'g6', 'Immediately prepares the fianchetto Bishop.'),
      mvStep('d2d4', 'd4', 'White builds a broad center.'),
      mvStep('f8g7', 'Bg7', 'Exerts long-range pressure directly down to d4 and b2.'),
      mvStep('b1c3', 'Nc3', 'Develops and reinforces e4.'),
      mvStep('d7d6', 'd6', 'Covers e5 and prepares ...c6 or ...Nd7.')
    ]
  },

  /* ===================== 1. d4 CLOSED & INDIAN DEFENSES ===================== */
  {
    id: 'queens-gambit-declined',
    eco: 'D30',
    name: 'Queen’s Gambit Declined (QGD)',
    category: 'd4',
    side: 'both',
    style: 'Classical & Rock-Solid',
    difficulty: 'Beginner',
    summary: 'The gold standard of positional chess: White offers the c-pawn to fight for e4, Black holds d5 firmly.',
    whitePlan: 'Develop Nc3, Nf3, Bg5, e3, Bd3, pressure d5, and launch a queenside minority attack or central e4 break.',
    blackPlan: 'Castle early with ...Nf6, ...Be7, ...O-O, then liberate the position with ...c5 or ...e5.',
    trapOrTip: 'Not a true gambit—if Black tries to cling to the c4 pawn with ...b5?, White destroys the queenside with a4!',
    moves: [
      mvStep('d2d4', 'd4', 'Claims central space with a protected pawn.'),
      mvStep('d7d5', 'd5', 'Equal central foothold.'),
      mvStep('c2c4', 'c4', 'Queen’s Gambit: challenges Black’s d5 pawn with a flank pawn.'),
      mvStep('e7e6', 'e6', 'Declines the gambit solidly, keeping a pawn anchored on d5.'),
      mvStep('b1c3', 'Nc3', 'Adds pressure on d5 and controls e4.'),
      mvStep('g8f6', 'Nf6', 'Reinforces d5 and prepares ...Be7 + ...O-O.'),
      mvStep('c1g5', 'Bg5', 'Pins the f6 Knight—classic QGD pressure.')
    ]
  },
  {
    id: 'queens-gambit-accepted',
    eco: 'D20',
    name: 'Queen’s Gambit Accepted (QGA)',
    category: 'd4',
    side: 'b',
    style: 'Active & Open',
    difficulty: 'Intermediate',
    summary: 'Black takes the c4 pawn temporarily—not to hold it, but to trade into active piece play with ...c5!',
    whitePlan: 'Regain the c4 pawn smoothly via Nf3/e3/Bxc4 and use the open central files and strong e4/d4 space.',
    blackPlan: 'Give the pawn back gracefully, play ...Nf6, ...e6, and strike the center immediately with ...c5!',
    trapOrTip: 'Remember: in the QGA, NEVER try to hold c4 with 3...b5?—4. a4 c6 5. axb5 cxb5 6. Qf3! wins Black’s a8 Rook!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('d7d5', 'd5', 'Central reply.'),
      mvStep('c2c4', 'c4', 'Queen’s Gambit.'),
      mvStep('d5c4', 'dxc4', 'Accepts the pawn to open lines and free the c8 Bishop.'),
      mvStep('g1f3', 'Nf3', 'Stops ...e5 and prepares e3 + Bxc4.'),
      mvStep('g8f6', 'Nf6', 'Develops actively toward ...e6 and ...c5.'),
      mvStep('e2e3', 'e3', 'Prepares to recapture on c4 with the light-squared Bishop.')
    ]
  },
  {
    id: 'slav-defense',
    eco: 'D10',
    name: 'Slav Defense',
    category: 'd4',
    side: 'b',
    style: 'Ultra-Solid & Tactical',
    difficulty: 'Intermediate',
    summary: 'Black defends d5 with ...c6 so the c8 Bishop stays completely unblocked (the 1. d4 cousin of the Caro-Kann).',
    whitePlan: 'Develop Nf3, Nc3, e3/Bg5, and fight for an e4 break or queenside pressure on b7.',
    blackPlan: 'Bring out ...Bf5 or ...Bg4 before playing ...e6, or take ...dxc4 and hold with ...b5 (Mainline Slav).',
    trapOrTip: 'Rock-solid structure that avoids the "bad French/QGD light-squared Bishop" problem!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('d7d5', 'd5', 'Classical reply.'),
      mvStep('c2c4', 'c4', 'Queen’s Gambit.'),
      mvStep('c7c6', 'c6', 'Supports d5 while keeping the c8 Bishop free!'),
      mvStep('g1f3', 'Nf3', 'Natural development.'),
      mvStep('g8f6', 'Nf6', 'Controls e4 and reinforces d5.'),
      mvStep('b1c3', 'Nc3', 'Adds pressure to d5; Black can play 4...dxc4 or 4...e6 (Semi-Slav).')
    ]
  },
  {
    id: 'london-system',
    eco: 'D02',
    name: 'London System',
    category: 'd4',
    side: 'w',
    style: 'Universal Solid System',
    difficulty: 'Beginner',
    summary: 'White builds an unbreakable d4-e3-c3 pawn pyramid with Bf4 outside the chain—playable against almost anything!',
    whitePlan: 'Form the pyramid (d4, Bf4, e3, c3, Nd2, Nf3, Bd3), plant a Knight on e5, and launch a kingside attack.',
    blackPlan: 'Challenge the pyramid early with ...c5 and ...Qb6 (targeting b2!) or trade off the f4 Bishop with ...Bd6.',
    trapOrTip: 'Super beginner-friendly system: always bring Bf4 out BEFORE e3, and meet ...Nh5 with Bg3 (opening the h-file if traded!).',
    moves: [
      mvStep('d2d4', 'd4', 'Claims center.'),
      mvStep('d7d5', 'd5', 'Symmetrical reply.'),
      mvStep('c1f4', 'Bf4', 'Signature London move—develops the Bishop outside the pawn chain.'),
      mvStep('g8f6', 'Nf6', 'Develops naturally.'),
      mvStep('e2e3', 'e3', 'Starts the solid central pawn triangle.'),
      mvStep('c7c5', 'c5', 'Black’s most active challenge against the London.'),
      mvStep('c2c3', 'c3', 'Completes the rock-solid c3-d4-e3 pyramid.')
    ]
  },
  {
    id: 'kings-indian-defense',
    eco: 'E60',
    name: 'King’s Indian Defense (KID)',
    category: 'd4',
    side: 'b',
    style: 'Dynamic Kingside Attack',
    difficulty: 'Intermediate',
    summary: 'Black lets White build a massive pawn center, then locks it and launches an all-out ...f5 kingside mating storm!',
    whitePlan: 'Expand on the queenside with c4-c5, b4, and c6 to break through on the c-file before Black mates on the kingside.',
    blackPlan: 'Fianchetto ...Bg7, castle, play ...e5 (locking with d5), then move ...Nf6-e8/h5 and unleash ...f5-f4-g5!',
    trapOrTip: 'Classic opposite-wing battle: White attacks the queenside, Black storms the kingside with pawns and pieces!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('g8f6', 'Nf6', 'Prevents 2. e4 right away.'),
      mvStep('c2c4', 'c4', 'Takes queenside & central space.'),
      mvStep('g7g6', 'g6', 'Prepares the powerhouse g7 Bishop.'),
      mvStep('b1c3', 'Nc3', 'Prepares e4.'),
      mvStep('f8g7', 'Bg7', 'Completes the fianchetto.'),
      mvStep('e2e4', 'e4', 'White builds a classic broad pawn center.'),
      mvStep('d7d6', 'd6', 'Stops e5 and prepares ...O-O and ...e5!')
    ]
  },
  {
    id: 'nimzo-indian-defense',
    eco: 'E20',
    name: 'Nimzo-Indian Defense',
    category: 'd4',
    side: 'b',
    style: 'Hypermodern Masterpiece',
    difficulty: 'Advanced',
    summary: 'Black pins the c3 Knight immediately with ...Bb4, fighting for the e4 square with piece control instead of pawns.',
    whitePlan: 'Gain the Bishop pair and build a huge center with e3/Bd3/Ne2 or Qc2 to avoid doubled c-pawns.',
    blackPlan: 'Double White’s c-pawns with ...Bxc3+, blockade c4 with ...c5/...Ba6/...Nc6, and target the static weaknesses.',
    trapOrTip: 'Statistically one of the strongest, most respected grandmaster defenses against 1. d4 ever invented.',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('g8f6', 'Nf6', 'Controls e4.'),
      mvStep('c2c4', 'c4', 'Claims queenside space.'),
      mvStep('e7e6', 'e6', 'Opens the f8–a3 diagonal.'),
      mvStep('b1c3', 'Nc3', 'Prepares e4.'),
      mvStep('f8b4', 'Bb4!', 'Pins the c3 Knight—fighting for e4 and threatening doubled pawns.')
    ]
  },
  {
    id: 'queens-indian-defense',
    eco: 'E12',
    name: 'Queen’s Indian Defense (QID)',
    category: 'd4',
    side: 'b',
    style: 'Solid & Hypermodern',
    difficulty: 'Intermediate',
    summary: 'When White plays 3. Nf3 (avoiding the Nimzo), Black fianchettoes ...Bb7 to clamp down on the e4 square.',
    whitePlan: 'Fianchetto with g3 + Bg2 to neutralize the b7 Bishop along the long light-squared diagonal.',
    blackPlan: 'Control e4 with ...Bb7 + ...Nf6, castle safely, and strike with ...c5 or ...d5 at the ideal moment.',
    trapOrTip: 'Natural partner to the Nimzo-Indian: learn both and you have a complete, airtight repertoire vs 1. d4!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('g8f6', 'Nf6', 'Indian start.'),
      mvStep('c2c4', 'c4', 'Central expansion.'),
      mvStep('e7e6', 'e6', 'Flexible pawn move.'),
      mvStep('g1f3', 'Nf3', 'Sidesteps the Nimzo-Indian pin.'),
      mvStep('b7b6', 'b6', 'Prepares ...Bb7 to dominate the a8–h1 diagonal and e4 square.'),
      mvStep('g2g3', 'g3', 'White prepares Bg2 to contest the long diagonal.')
    ]
  },
  {
    id: 'grunfeld-defense',
    eco: 'D80',
    name: 'Grünfeld Defense',
    category: 'd4',
    side: 'b',
    style: 'Hypermodern & Razor-Sharp',
    difficulty: 'Advanced',
    summary: 'Black hands White a huge center on purpose, then blasts it apart with ...Bg7, ...c5, and intense piece pressure!',
    whitePlan: 'Maintain the imposing d4+e4 pawn center, support d4 with Be3/Qd2/Rc1, and roll the central pawns forward.',
    blackPlan: 'Pressure d4 relentlessly with ...Bg7, ...c5, ...Nc6, and ...Bg4 until White’s center collapses.',
    trapOrTip: 'Favorite weapon of Bobby Fischer, Garry Kasparov, and Peter Svidler—super dynamic and concrete!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('g8f6', 'Nf6', 'Indian defense.'),
      mvStep('c2c4', 'c4', 'Claims space.'),
      mvStep('g7g6', 'g6', 'Prepares ...Bg7.'),
      mvStep('b1c3', 'Nc3', 'Develops.'),
      mvStep('d7d5', 'd5!', 'The Grünfeld strike—challenges the center immediately!'),
      mvStep('c4d5', 'cxd5', 'Exchange Variation.'),
      mvStep('f6d5', 'Nxd5', 'Invites 5. e4 Nxc3 6. bxc3 Bg7 followed by ...c5!')
    ]
  },
  {
    id: 'benoni-defense',
    eco: 'A60',
    name: 'Modern Benoni Defense',
    category: 'd4',
    side: 'b',
    style: 'Asymmetrical & Combative',
    difficulty: 'Advanced',
    summary: 'Black creates an asymmetrical queenside pawn majority and fierce dark-squared counterplay along a1–h8.',
    whitePlan: 'Use the central pawn majority to push e4–e5, cramp Black, and target the backward d6 pawn.',
    blackPlan: 'Fianchetto ...Bg7, control the e5 square, and roll the queenside majority with ...a6 and ...b5!',
    trapOrTip: 'If you hate boring draws against 1. d4, the Modern Benoni guarantees a double-edged fight!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('g8f6', 'Nf6', 'Indian setup.'),
      mvStep('c2c4', 'c4', 'Space grab.'),
      mvStep('c7c5', 'c5', 'Benoni strike—invites 3. d5.'),
      mvStep('d4d5', 'd5', 'White gains central space.'),
      mvStep('e7e6', 'e6', 'Attacks the d5 wedge.'),
      mvStep('b1c3', 'Nc3', 'Develops naturally.'),
      mvStep('e6d5', 'exd5', 'Opens the e-file for Black’s Rook.'),
      mvStep('c4d5', 'cxd5', 'Creates the signature asymmetrical Benoni structure.'),
      mvStep('d7d6', 'd6', 'Stops e5/d6 advances and prepares ...g6 + ...Bg7.')
    ]
  },
  {
    id: 'catalan-opening',
    eco: 'E00',
    name: 'Catalan Opening',
    category: 'd4',
    side: 'w',
    style: 'Positional Squeeze',
    difficulty: 'Intermediate',
    summary: 'Combines the Queen’s Gambit with a deadly g2 fianchetto Bishop slicing straight across Black’s queenside.',
    whitePlan: 'Turn the g2 Bishop into a monster along h1–a8, regain c4 with tempo, and squeeze Black’s queenside.',
    blackPlan: 'Either keep the diagonal blocked with ...c6 (Closed Catalan) or take ...dxc4 and fight for ...c5 (Open Catalan).',
    trapOrTip: 'Magnus Carlsen & Ding Liren’s favorite positional crusher—huge long-term pressure with minimal risk!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('g8f6', 'Nf6', 'Indian defense.'),
      mvStep('c2c4', 'c4', 'Queen’s Gambit wing push.'),
      mvStep('e7e6', 'e6', 'Solid flexible reply.'),
      mvStep('g2g3', 'g3', 'Catalan! Prepares the powerful Bg2 fianchetto.'),
      mvStep('d7d5', 'd5', 'Stakes central space.'),
      mvStep('f1g2', 'Bg2', 'Exerts relentless pressure down the long light-squared diagonal.')
    ]
  },
  {
    id: 'dutch-defense',
    eco: 'A80',
    name: 'Dutch Defense',
    category: 'd4',
    side: 'b',
    style: 'Aggressive & Unbalanced',
    difficulty: 'Intermediate',
    summary: 'Black responds to 1. d4 with 1...f5—clamping down on e4 and launching a bold kingside attack!',
    whitePlan: 'Fianchetto with g3 + Bg2, castle, and exploit the weakened e8–h5 diagonal and e5 square.',
    blackPlan: 'Choose the Stonewall (...d5, ...e6, ...c6) or Leningrad (...g6, ...Bg7) to attack White’s King.',
    trapOrTip: 'Remember that pushing ...f5 slightly weakens your King—develop quickly and watch out for Bg5/Nh3-f4 ideas.',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('f7f5', 'f5', 'Dutch Defense—controls e4 immediately with a flank pawn!'),
      mvStep('g2g3', 'g3', 'White’s most principled positional response.'),
      mvStep('g8f6', 'Nf6', 'Develops and reinforces e4 control.'),
      mvStep('f1g2', 'Bg2', 'Fianchettoes along the long diagonal.'),
      mvStep('e7e6', 'e6', 'Prepares either the Classical (...Be7) or Stonewall (...d5) Dutch.')
    ]
  },
  {
    id: 'trompowsky-attack',
    eco: 'A45',
    name: 'Trompowsky Attack',
    category: 'd4',
    side: 'w',
    style: 'Practical Anti-Indian',
    difficulty: 'Intermediate',
    summary: 'White immediately pins/attacks Black’s f6 Knight on move 2 to bypass all Indian defense theory!',
    whitePlan: 'Either double Black’s f-pawns with Bxf6 or drop back Bf4/Bh4 with quick e3/f3/Nd2 development.',
    blackPlan: 'Jump 2...Ne4 (hitting the Bishop!) or play 2...e6 / 2...d5 to grab the center.',
    trapOrTip: 'Amazing surprise weapon against 1...Nf6 players—takes them out of Nimzo/KID/Grünfeld prep on move 2!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('g8f6', 'Nf6', 'Indian setup.'),
      mvStep('c1g5', 'Bg5', 'Trompowsky! Threatens to shatter Black’s kingside pawns with Bxf6.'),
      mvStep('f6e4', 'Ne4', 'Black’s sharpest reply—chases the Bishop and seizes activity.'),
      mvStep('g5f4', 'Bf4', 'Safe active retreat (5. h4 is the wild Raptor Variation).'),
      mvStep('d7d5', 'd5', 'Claims the center cleanly.')
    ]
  },

  /* ===================== FLANK & HYPERMODERN OPENINGS ===================== */
  {
    id: 'english-opening',
    eco: 'A10',
    name: 'English Opening',
    category: 'flank',
    side: 'w',
    style: 'Strategic & Flexible',
    difficulty: 'Intermediate',
    summary: 'White fights for d5 from the flank on move 1—often playing a Sicilian Defense with an extra tempo!',
    whitePlan: 'Fianchetto Bg2 to dominate the h1–a8 diagonal, control d5 with Nc3 + e3/Rb1, and expand with b4.',
    blackPlan: 'Play 1...e5 (Reversed Sicilian), 1...c5 (Symmetrical), or 1...Nf6 + ...e6 + ...d5.',
    trapOrTip: 'Super versatile: you can stay in pure English lines or transpose smoothly into Queen’s Gambit setups.',
    moves: [
      mvStep('c2c4', 'c4', 'English Opening—controls d5 from the flank.'),
      mvStep('e7e5', 'e5', 'Reversed Sicilian—Black grabs central space.'),
      mvStep('b1c3', 'Nc3', 'Reinforces d5 and e4 control.'),
      mvStep('g8f6', 'Nf6', 'Natural central development.'),
      mvStep('g2g3', 'g3', 'Prepares Bg2 to rule the long light-squared diagonal.')
    ]
  },
  {
    id: 'reti-opening',
    eco: 'A04',
    name: 'Réti Opening',
    category: 'flank',
    side: 'w',
    style: 'Hypermodern',
    difficulty: 'Intermediate',
    summary: 'White develops Nf3 first, controls e5/d4 with pieces, and undermines Black’s d5 pawn with c4 and Bg2.',
    whitePlan: 'Fianchetto with g3/Bg2 (and often b3/Bb2), castle early, and attack Black’s central pawns from afar.',
    blackPlan: 'Hold d5 solidly with ...c6 or ...e6, or gain space with 2...d4 (Advance Réti) supported by ...Nc6 + ...e5.',
    trapOrTip: 'Pure hypermodern style—zero early weaknesses and endless transpositions into Catalan/English/QGD.',
    moves: [
      mvStep('g1f3', 'Nf3', 'Flexible hypermodern start controlling d4 and e5.'),
      mvStep('d7d5', 'd5', 'Black claims the center.'),
      mvStep('c2c4', 'c4', 'Réti Gambit/strike—challenges d5 from the side.'),
      mvStep('d5d4', 'd4', 'Black claims central space.'),
      mvStep('g2g3', 'g3', 'Prepares Bg2 to pressure Black’s extended pawn chain.')
    ]
  },
  {
    id: 'kings-indian-attack',
    eco: 'A07',
    name: 'King’s Indian Attack (KIA)',
    category: 'flank',
    side: 'w',
    style: 'Universal System',
    difficulty: 'Beginner',
    summary: 'Bobby Fischer’s favorite universal setup for White: Nf3, g3, Bg2, O-O, d3, Nbd2, and e4 against almost anything!',
    whitePlan: 'Castle quickly, push e4–e5 to build a kingside space clamp, and launch an attack with Re1, Nf1, h4, and Bf4.',
    blackPlan: 'Develop smoothly on the queenside with ...c5, ...Nc6, ...e5, and ...Be7 to fight for central space.',
    trapOrTip: 'Because it’s a system (like the London), you can play KIA comfortably against 1...e6, 1...c5, 1...d5, or 1...c6!',
    moves: [
      mvStep('g1f3', 'Nf3', 'Develops the kingside Knight.'),
      mvStep('d7d5', 'd5', 'Black claims the center.'),
      mvStep('g2g3', 'g3', 'Prepares the fianchetto.'),
      mvStep('g8f6', 'Nf6', 'Black develops naturally.'),
      mvStep('f1g2', 'Bg2', 'Strong kingside Bishop.'),
      mvStep('c7c6', 'c6', 'Solid pawn chain.'),
      mvStep('e1g1', 'O-O', 'King is safe by move 4; White follows up with d3, Nbd2, and e4.')
    ]
  },
  {
    id: 'birds-opening',
    eco: 'A02',
    name: 'Bird’s Opening (1. f4)',
    category: 'flank',
    side: 'w',
    style: 'Offbeat & Aggressive',
    difficulty: 'Intermediate',
    summary: 'Essentially a Dutch Defense with an extra tempo! White clamps down on e5 right on move 1.',
    whitePlan: 'Develop Nf3, e3, b3, Bb2, and Be2/Bb5 to pile control onto the e5 square and attack the kingside.',
    blackPlan: 'Reply solidly with 1...d5 + ...g6 + ...Bg7, or play the wild From’s Gambit (1...e5! 2. fxe5 d6).',
    trapOrTip: 'Watch out for From’s Gambit (1...e5!)—know 2. fxe5 d6 3. exd6 Bxd6 4. Nf3 (stopping ...Qh4+!).',
    moves: [
      mvStep('f2f4', 'f4', 'Bird’s Opening—fights for e5 on move 1.'),
      mvStep('d7d5', 'd5', 'Classical central response.'),
      mvStep('g1f3', 'Nf3', 'Controls e5 and guards h4.'),
      mvStep('g8f6', 'Nf6', 'Develops toward the center.'),
      mvStep('e2e3', 'e3', 'Solidly supports f4 and opens the f1 Bishop.')
    ]
  },
  {
    id: 'larsens-opening',
    eco: 'A01',
    name: 'Nimzo-Larsen Attack (1. b3)',
    category: 'flank',
    side: 'w',
    style: 'Hypermodern & Creative',
    difficulty: 'Beginner',
    summary: 'White fianchettoes the dark-squared Bishop immediately to sniper-fire straight across the center at e5 and g7!',
    whitePlan: 'Put intense long-range pressure on e5 with Bb2, e3, Nf3, and Bb5 (or f4) to undermine Black’s center.',
    blackPlan: 'Build a strong pawn center with 1...e5 (or 1...d5), defend e5 solidly with ...Nc6/...Bd6, and castle.',
    trapOrTip: 'Fun, low-theory surprise opening used even by Hikaru Nakamura and Magnus Carlsen in blitz & rapid!',
    moves: [
      mvStep('b2b3', 'b3', 'Prepares an immediate Bb2 fianchetto.'),
      mvStep('e7e5', 'e5', 'Black claims the center.'),
      mvStep('c1b2', 'Bb2', 'Immediately targets the e5 pawn along the a1–h8 diagonal!'),
      mvStep('b8c6', 'Nc6', 'Defends e5 naturally.'),
      mvStep('e2e3', 'e3', 'Prepares Bb5 and Nf3 to pile pressure on e5.')
    ]
  },

  /* ===================== FAMOUS GAMBITS & TRAPS ===================== */
  {
    id: 'scholars-mate-and-refutation',
    eco: 'C20',
    name: 'Scholar’s Mate (4-Move Mate & Defense)',
    category: 'gambits',
    side: 'both',
    style: 'Classic Beginner Trap',
    difficulty: 'Beginner',
    summary: 'The most famous 4-move checkmate trap in chess—and the exact defensive pattern every player must know!',
    whitePlan: 'Aims Qh5 + Bc4 at f7 (hope-chess trap); if Black blunders with 3...Nf6??, 4. Qxf7# is instant checkmate.',
    blackPlan: 'CRITICAL REFUTATION: 1. e4 e5 2. Qh5 Nc6! 3. Bc4 g6! 4. Qf3 Nf6!—Black blocks mate and gains huge tempo!',
    trapOrTip: 'NEVER play 2...g6?? right away (3. Qxe5+ forks King & Rook!). Always play 2...Nc6! FIRST, THEN 3...g6!',
    moves: [
      mvStep('e2e4', 'e4', 'Opens lines for Queen and Bishop.'),
      mvStep('e7e5', 'e5', 'Classical reply.'),
      mvStep('d1h5', 'Qh5', 'Early Queen sortie threatening e5 and f7.'),
      mvStep('b8c6', 'Nc6!', 'Correct first defense—protects e5 before kicking the Queen.'),
      mvStep('f1c4', 'Bc4', 'Threatens 4. Qxf7# checkmate!'),
      mvStep('g8f6', 'Nf6??', 'Blunder! Allows mate (3...g6! 4. Qf3 Nf6! completely refutes White’s attack).'),
      mvStep('h5f7', 'Qxf7#', 'Scholar’s Mate—Checkmate in 4 moves.')
    ]
  },
  {
    id: 'smith-morra-gambit',
    eco: 'B21',
    name: 'Smith-Morra Gambit',
    category: 'gambits',
    side: 'w',
    style: 'Aggressive Anti-Sicilian',
    difficulty: 'Intermediate',
    summary: 'White sacrifices a pawn on move 3 against the Sicilian for blazing-fast development and open c/d files!',
    whitePlan: 'Develop Nf3, Bc4, O-O, Qe2, Rd1, and unleash explosive sacrifices on e6, f7, or d5.',
    blackPlan: 'Stay calm, develop ...Nc6, ...e6, ...a6, ...Nge7, and avoid falling behind in castling (or decline with 3...Nf6).',
    trapOrTip: 'Deadly club-level weapon against Sicilian players—keep the initiative burning every single move!',
    moves: [
      mvStep('e2e4', 'e4', 'Center pawn.'),
      mvStep('c7c5', 'c5', 'Sicilian Defense.'),
      mvStep('d2d4', 'd4', 'Immediate central strike.'),
      mvStep('c5d4', 'cxd4', 'Black accepts.'),
      mvStep('c2c3', 'c3!', 'Smith-Morra Gambit—offers a pawn for two open central files.'),
      mvStep('d4c3', 'dxc3', 'Black accepts the gambit pawn.'),
      mvStep('b1c3', 'Nxc3', 'White gains free development and sweeping diagonals for Bc4/Bf4.')
    ]
  },
  {
    id: 'stafford-gambit',
    eco: 'C42',
    name: 'Stafford Gambit',
    category: 'gambits',
    side: 'b',
    style: 'Tricky Blitz Gambit',
    difficulty: 'Intermediate',
    summary: 'A venomous Petroff sideline packed with lethal mating traps on f2 and the h4–e1 diagonal.',
    whitePlan: 'Refute cleanly with 5. d3 (or 5. Nc3) + Be2/O-O—keep the extra pawn and do NOT get greedy on f7 or allow ...Bc5/...Ng4!',
    blackPlan: 'Play ...Bc5, ...Ng4, ...Qh4, and ...h5 to ambush White’s King if White develops carelessly.',
    trapOrTip: 'Famous trap: after 5. e5 Ne4 6. d3? Bc5!—if White takes on e4, ...Bxf2+ wins White’s Queen!',
    moves: [
      mvStep('e2e4', 'e4', 'King’s pawn.'),
      mvStep('e7e5', 'e5', 'Classical reply.'),
      mvStep('g1f3', 'Nf3', 'Hits e5.'),
      mvStep('g8f6', 'Nf6', 'Petroff Defense.'),
      mvStep('f3e5', 'Nxe5', 'White takes e5.'),
      mvStep('b8c6', 'Nc6?!', 'Stafford Gambit—sacrifices a pawn for lightning-fast piece traps!'),
      mvStep('e5c6', 'Nxc6', 'White trades Knights.'),
      mvStep('d7c6', 'dxc6', 'Opens the d-file and c8 Bishop; ...Bc5 and ...Ng4 are coming fast!')
    ]
  },
  {
    id: 'englund-gambit',
    eco: 'A40',
    name: 'Englund Gambit',
    category: 'gambits',
    side: 'b',
    style: 'Sneaky Trap Gambit',
    difficulty: 'Beginner',
    summary: 'Black shocks 1. d4 players with 1...e5?! aiming for a famous ...Qb4+ double-attack trick.',
    whitePlan: 'After 1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2! Qxb2 6. Nc3!—White traps Black’s attack and crushes!',
    blackPlan: 'Hope White blunders 5. Qd2? or 6. Bc3?? (which falls into 6...Bb4! winning White’s Rook/Queen!).',
    trapOrTip: 'Refutation cheatsheet for White: ALWAYS play 6. Nc3! (NOT 6. Bc3?? Bb4!). White gets a massive winning lead.',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('e7e5', 'e5?!', 'Englund Gambit—sacrifices the e-pawn to lure White into traps.'),
      mvStep('d4e5', 'dxe5', 'Accepts the pawn cleanly.'),
      mvStep('b8c6', 'Nc6', 'Attacks e5.'),
      mvStep('g1f3', 'Nf3', 'Defends e5 naturally.'),
      mvStep('d8e7', 'Qe7', 'Sets up the ...Qb4+ trap.'),
      mvStep('c1f4', 'Bf4', 'Reinforces e5—ready to answer 4...Qb4+ with 5. Bd2! Qxb2 6. Nc3!')
    ]
  },
  {
    id: 'budapest-gambit',
    eco: 'A51',
    name: 'Budapest Gambit',
    category: 'gambits',
    side: 'b',
    style: 'Tactical Surprise Gambit',
    difficulty: 'Intermediate',
    summary: 'Black sacrifices the e-pawn against 1. d4 Nf6 2. c4 with 2...e5!? to spring nasty ...Ng4/...Bc5/...Nd3# traps.',
    whitePlan: 'Develop smoothly with Bf4/Nf3/e3, return the extra pawn if needed for a better structure and Bishop pair.',
    blackPlan: 'Target e5 with ...Ng4 and ...Nc6, develop ...Bc5 quickly, and look for smothered mate tricks on d3!',
    trapOrTip: 'Smothered Mate Trap alert: if White carelessly blocks the e-file, ...Nd3# can smother White’s King in under 10 moves!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('g8f6', 'Nf6', 'Indian start.'),
      mvStep('c2c4', 'c4', 'Queen’s Gambit wing push.'),
      mvStep('e7e5', 'e5!?', 'Budapest Gambit—immediately disrupts White’s quiet 1. d4 plan.'),
      mvStep('d4e5', 'dxe5', 'White accepts the pawn.'),
      mvStep('f6g4', 'Ng4', 'Attacks e5 and prepares ...Nc6 + ...Bc5.')
    ]
  },
  {
    id: 'benko-gambit',
    eco: 'A57',
    name: 'Benko Gambit',
    category: 'gambits',
    side: 'b',
    style: 'Positional Pawn Sacrifice',
    difficulty: 'Advanced',
    summary: 'Black sacrifices the b5/a6 pawn purely for PERMANENT queenside pressure down the open a- and b-files—even into the endgame!',
    whitePlan: 'Consolidate the extra pawn with e4, Nf3, Be2, and either castle by hand (g3/Kg2) or return the pawn at the right time.',
    blackPlan: 'Put Rooks on a8 and b8, a Bishop on g7 aiming straight at b2, and dominate the queenside forever.',
    trapOrTip: 'Unlike most gambits, Black actually WANTS to trade Queens—the open a/b files stay deadly in the endgame!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('g8f6', 'Nf6', 'Indian start.'),
      mvStep('c2c4', 'c4', 'Claims space.'),
      mvStep('c7c5', 'c5', 'Benoni strike.'),
      mvStep('d4d5', 'd5', 'Space advance.'),
      mvStep('b7b5', 'b5!', 'Benko Gambit—undermines White’s queenside structure.'),
      mvStep('c4b5', 'cxb5', 'White accepts.'),
      mvStep('a7a6', 'a6!', 'Forces open both the a-file and b-file for Black’s Rooks and g7 Bishop.')
    ]
  },
  {
    id: 'danish-gambit',
    eco: 'C21',
    name: 'Danish Gambit',
    category: 'gambits',
    side: 'w',
    style: 'Ultra-Aggressive Gambit',
    difficulty: 'Beginner',
    summary: 'White sacrifices TWO pawns by move 4 so both Bishops slice straight at Black’s uncastled King!',
    whitePlan: 'Aim Bc4 and Bb2 like laser beams at f7 and g7, bring Qb3/Nf3/O-O out fast, and mate before Black develops.',
    blackPlan: 'Play 4...d5! (Schlechter Defense) to return one pawn, open lines, and trade off White’s dangerous Bishops.',
    trapOrTip: 'Huge fun for attacking players: if Black takes both pawns and plays passively, White’s twin Bishops are lethal.',
    moves: [
      mvStep('e2e4', 'e4', 'Center pawn.'),
      mvStep('e7e5', 'e5', 'Classical reply.'),
      mvStep('d2d4', 'd4', 'Center Game.'),
      mvStep('e5d4', 'exd4', 'Black captures.'),
      mvStep('c2c3', 'c3!', 'First gambit pawn.'),
      mvStep('d4c3', 'dxc3', 'Black takes.'),
      mvStep('f1c4', 'Bc4', 'Offers the b2 pawn too!'),
      mvStep('c3b2', 'cxb2', 'Black takes the second pawn.'),
      mvStep('c1b2', 'Bxb2', 'Both White Bishops now dominate the entire board!')
    ]
  },
  {
    id: 'halloween-gambit',
    eco: 'C47',
    name: 'Halloween Gambit',
    category: 'gambits',
    side: 'w',
    style: 'Wild Shock Gambit',
    difficulty: 'Intermediate',
    summary: 'White shockingly sacrifices an entire Knight on move 4 to bulldoze Black’s Knights across the board with pawns!',
    whitePlan: 'Play d4-d5 and e5 to chase both Black Knights into clumsy squares and overwhelm the center.',
    blackPlan: 'Play calmly with 4...Nxe5 5. d4 Ng6 6. e5 Ng8!—keep the extra piece and counterattack with ...d6 and ...Bb4.',
    trapOrTip: 'Pure shock value in blitz! Black must NOT panic—5...Nc6? allows 6. d5 and White’s pawns roll forward.',
    moves: [
      mvStep('e2e4', 'e4', 'Center pawn.'),
      mvStep('e7e5', 'e5', 'Classical reply.'),
      mvStep('g1f3', 'Nf3', 'Knight develops.'),
      mvStep('b8c6', 'Nc6', 'Defends e5.'),
      mvStep('b1c3', 'Nc3', 'Three Knights.'),
      mvStep('g8f6', 'Nf6', 'Four Knights.'),
      mvStep('f3e5', 'Nxe5?!', 'Halloween Gambit—sacrifices a full Knight for a central pawn steamroller!'),
      mvStep('c6e5', 'Nxe5', 'Black takes the Knight.'),
      mvStep('d2d4', 'd4', 'Kicks the Knight with a massive pawn center.')
    ]
  },
  {
    id: 'blackmar-diemer-gambit',
    eco: 'D00',
    name: 'Blackmar-Diemer Gambit',
    category: 'gambits',
    side: 'w',
    style: 'Aggressive 1. d4 Gambit',
    difficulty: 'Beginner',
    summary: 'For 1. d4 players who crave King’s Gambit chaos: White sacrifices the e4 pawn for an open f-file and rapid attack!',
    whitePlan: 'Recapture on f3 with Nxf3, castle fast, bring Bc4 + Bg5 + Qe2 out, and storm the open f-file.',
    blackPlan: 'Stay solid with ...Nf6, ...c6, ...Bf5/...Bg4, and castle safely before White’s pieces swarm f7.',
    trapOrTip: 'Great shock weapon against players expecting a quiet Queen’s Gambit or London System!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('d7d5', 'd5', 'Symmetrical reply.'),
      mvStep('e2e4', 'e4!?', 'Blackmar-Diemer Gambit—immediate central sacrifice!'),
      mvStep('d5e4', 'dxe4', 'Black takes the pawn.'),
      mvStep('b1c3', 'Nc3', 'Attacks e4.'),
      mvStep('g8f6', 'Nf6', 'Defends e4.'),
      mvStep('f2f3', 'f3!', 'Offers the pawn permanently to blast open the f-file.'),
      mvStep('e4f3', 'exf3', 'Black accepts; White recaptures 5. Nxf3 with a roaring lead in development.')
    ]
  },

  /* ===================== MORE CLASSIC VARIATIONS ===================== */
  {
    id: 'sicilian-closed',
    eco: 'B23',
    name: 'Sicilian Defense — Closed',
    category: 'e4-semi',
    side: 'w',
    style: 'Positional Kingside Attack',
    difficulty: 'Beginner',
    summary: 'White avoids open tactical battles and instead builds a slow, crushing kingside attack with Nc3, g3, Bg2, and f4.',
    whitePlan: 'Develop Nc3, g3, Bg2, d3, f4, Nf3, O-O, and march f5 to open lines against Black’s King.',
    blackPlan: 'Mirror with ...Nc6, ...g6, ...Bg7, and expand rapidly on the queenside with ...Rb8 and ...b5-b4.',
    trapOrTip: 'Super intuitive plan for White—almost zero memorization needed compared to the Open Sicilian.',
    moves: [
      mvStep('e2e4', 'e4', 'King’s pawn.'),
      mvStep('c7c5', 'c5', 'Sicilian Defense.'),
      mvStep('b1c3', 'Nc3', 'Closed Sicilian—avoids early d4.'),
      mvStep('b8c6', 'Nc6', 'Controls d4.'),
      mvStep('g2g3', 'g3', 'Prepares Bg2 and a future f4 kingside push.'),
      mvStep('g7g6', 'g6', 'Black prepares ...Bg7 to fight for d4.')
    ]
  },
  {
    id: 'sicilian-rossolimo',
    eco: 'B30',
    name: 'Sicilian Defense — Rossolimo (3. Bb5)',
    category: 'e4-semi',
    side: 'w',
    style: 'Strategic Anti-Sicilian',
    difficulty: 'Intermediate',
    summary: 'Magnus Carlsen’s World Championship weapon against 2...Nc6 Sicilians: damages Black’s structure or wins rapid development.',
    whitePlan: 'Trade Bxc6 to double Black’s pawns, castle quickly, play Re1/c3/d4, and dominate the light squares.',
    blackPlan: 'Reply 3...g6 (fianchettoing Bg7) or 3...e6 to fight back with the Bishop pair and open lines.',
    trapOrTip: 'Clean, modern, grandmaster-approved way to sidestep the Sveshnikov and Accelerated Dragon!',
    moves: [
      mvStep('e2e4', 'e4', 'King’s pawn.'),
      mvStep('c7c5', 'c5', 'Sicilian Defense.'),
      mvStep('g1f3', 'Nf3', 'Develops Knight.'),
      mvStep('b8c6', 'Nc6', 'Attacks d4.'),
      mvStep('f1b5', 'Bb5!', 'Rossolimo Attack—pressures c6 just like a Ruy Lopez against the Sicilian!'),
      mvStep('g7g6', 'g6', 'Main modern reply preparing ...Bg7.')
    ]
  },
  {
    id: 'french-advance',
    eco: 'C02',
    name: 'French Defense — Advance Variation',
    category: 'e4-semi',
    side: 'w',
    style: 'Space & Pawn Chain',
    difficulty: 'Beginner',
    summary: 'White immediately locks the center with 3. e5 to cramp Black’s kingside and defend the d4 pawn chain base.',
    whitePlan: 'Anchor d4 solidly with c3 + Nf3, develop Bd3, castle, and attack Black’s cramped kingside.',
    blackPlan: 'Hammer d4 immediately with 3...c5! followed by ...Nc6, ...Qb6, and ...Nh6-f5.',
    trapOrTip: 'White’s #1 trap to avoid: NEVER forget that 5...Qb6 attacks BOTH d4 and b2—defend d4 firmly!',
    moves: [
      mvStep('e2e4', 'e4', 'King’s pawn.'),
      mvStep('e7e6', 'e6', 'French Defense.'),
      mvStep('d2d4', 'd4', 'Claims center.'),
      mvStep('d7d5', 'd5', 'Strikes e4.'),
      mvStep('e4e5', 'e5', 'Locks the center and seizes kingside space.'),
      mvStep('c7c5', 'c5!', 'Immediate thematic strike at the base of White’s pawn chain.'),
      mvStep('c2c3', 'c3', 'Reinforces d4 solidly.')
    ]
  },
  {
    id: 'caro-kann-advance',
    eco: 'B12',
    name: 'Caro-Kann — Advance Variation',
    category: 'e4-semi',
    side: 'w',
    style: 'Space & Dynamic',
    difficulty: 'Intermediate',
    summary: 'White grabs kingside space with 3. e5—Black frees the c8 Bishop to f5 before closing the pawn chain with ...e6.',
    whitePlan: 'Choose the aggressive Short Variation (Nf3/Be2/O-O) or Tal Variation (h4!) to trap/harass the f5 Bishop.',
    blackPlan: 'Play 3...Bf5, tuck the Bishop safely via ...h6 if needed, then break the center with ...c5!',
    trapOrTip: 'Notice how much easier Black’s light-squared Bishop breathes here compared to the Advance French!',
    moves: [
      mvStep('e2e4', 'e4', 'King’s pawn.'),
      mvStep('c7c6', 'c6', 'Caro-Kann Defense.'),
      mvStep('d2d4', 'd4', 'Takes center.'),
      mvStep('d7d5', 'd5', 'Challenges e4.'),
      mvStep('e4e5', 'e5', 'Seizes space.'),
      mvStep('c8f5', 'Bf5!', 'Activates the light-squared Bishop outside the pawn chain before ...e6.'),
      mvStep('g1f3', 'Nf3', 'Short Variation—smooth development and Be2/O-O.')
    ]
  },
  {
    id: 'colle-system',
    eco: 'D05',
    name: 'Colle System',
    category: 'd4',
    side: 'w',
    style: 'Solid & Hidden Attack',
    difficulty: 'Beginner',
    summary: 'A quiet-looking d4/Nf3/e3/Bd3/c3 setup that suddenly explodes open with the central e4! pawn break.',
    whitePlan: 'Castle kingside, line up Bd3 + Re1 + Nbd2, then unleash e3–e4! to open lines straight at Black’s King.',
    blackPlan: 'Prevent a free e4 break with ...c5, ...Nc6, and ...Bg4 or ...Bf5.',
    trapOrTip: 'Closely related to the London System, but leaves the c1 Bishop back to supercharge the e4 break!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('d7d5', 'd5', 'Classical reply.'),
      mvStep('g1f3', 'Nf3', 'Controls e5.'),
      mvStep('g8f6', 'Nf6', 'Develops Knight.'),
      mvStep('e2e3', 'e3', 'Solidly reinforces d4 and opens Bd3.'),
      mvStep('e7e6', 'e6', 'Symmetrical structure.'),
      mvStep('f1d3', 'Bd3', 'Aims at h7—White follows with O-O, Nbd2, c3, and e4!')
    ]
  },
  {
    id: 'bogo-indian-defense',
    eco: 'E11',
    name: 'Bogo-Indian Defense',
    category: 'd4',
    side: 'b',
    style: 'Solid & Positional',
    difficulty: 'Intermediate',
    summary: 'When White plays 3. Nf3, Black checks immediately with 3...Bb4+ to trade dark-squared Bishops and simplify comfortably.',
    whitePlan: 'Block with Bd2 or Nbd2, keep the Bishop pair or space edge, and play for a smooth central clamp.',
    blackPlan: 'Trade off White’s good Bishop, put pawns on dark squares (...d6/...e5 or ...d5/...c5), and equalize effortlessly.',
    trapOrTip: 'Super practical companion to the Nimzo-Indian with far less theory than the Queen’s Indian!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('g8f6', 'Nf6', 'Indian start.'),
      mvStep('c2c4', 'c4', 'Claims space.'),
      mvStep('e7e6', 'e6', 'Opens the f8 Bishop.'),
      mvStep('g1f3', 'Nf3', 'Sidesteps the Nimzo pin.'),
      mvStep('f8b4', 'Bb4+', 'Bogo-Indian check—forces an immediate decision on d2.'),
      mvStep('c1d2', 'Bd2', 'Offers the Bishop trade (4...Qe7 or 4...Bxd2+ are both strong).')
    ]
  },
  {
    id: 'tarrasch-defense',
    eco: 'D32',
    name: 'Tarrasch Defense (QGD)',
    category: 'd4',
    side: 'b',
    style: 'Active Piece Play',
    difficulty: 'Intermediate',
    summary: 'Black strikes immediately with 3...c5! accepting an isolated d5 pawn in exchange for effortless, active piece play.',
    whitePlan: 'Fianchetto with g3 + Bg2 to pile pressure onto the isolated d5 pawn and trade down into a winning endgame.',
    blackPlan: 'Use your super-active Bishops and Knights around the d5 outpost to attack before White reaches an endgame.',
    trapOrTip: 'Great for players who hate cramped QGD positions—every Black piece springs to life quickly!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('d7d5', 'd5', 'Classical reply.'),
      mvStep('c2c4', 'c4', 'Queen’s Gambit.'),
      mvStep('e7e6', 'e6', 'Supports d5.'),
      mvStep('b1c3', 'Nc3', 'Develops.'),
      mvStep('c7c5', 'c5!', 'Tarrasch Defense—fights for immediate piece activity!')
    ]
  },
  {
    id: 'chigorin-defense',
    eco: 'D07',
    name: 'Chigorin Defense',
    category: 'd4',
    side: 'b',
    style: 'Unorthodox & Piece-Driven',
    difficulty: 'Intermediate',
    summary: 'Black breaks textbook rules by playing 2...Nc6 against the Queen’s Gambit, favoring dynamic Knights and fast tactics.',
    whitePlan: 'Take central space with Nc3/Nf3/cxd5 and use the Bishop pair to outplay Black’s Knights.',
    blackPlan: 'Pin White’s Knight with ...Bg4, castle queenside (...Qd7/...O-O-O), and attack d4 fiercely!',
    trapOrTip: 'Fun surprise weapon vs 1. d4: takes positional Queen’s Gambit players into wild piece skirmishes!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('d7d5', 'd5', 'Central reply.'),
      mvStep('c2c4', 'c4', 'Queen’s Gambit.'),
      mvStep('b8c6', 'Nc6!?', 'Chigorin Defense—immediately attacks d4 with a piece instead of playing ...e6/...c6.'),
      mvStep('g1f3', 'Nf3', 'Defends d4 cleanly.'),
      mvStep('c8g4', 'Bg4', 'Pressures the f3 defender of d4.')
    ]
  },
  {
    id: 'semi-slav-defense',
    eco: 'D45',
    name: 'Semi-Slav Defense',
    category: 'd4',
    side: 'b',
    style: 'Triangle Fortress & Sharp',
    difficulty: 'Advanced',
    summary: 'Combines the QGD (...e6) and Slav (...c6) into a fierce triangle waiting to unleash ...dxc4 + ...b5!',
    whitePlan: 'Play 5. Bg5 (Botvinnik/Moscow) for razor-sharp complications, or 5. e3 (Meran) to fight for e4.',
    blackPlan: 'Wait until White moves Bd3, THEN capture ...dxc4 with tempo and expand on the queenside with ...b5 + ...Bb7!',
    trapOrTip: 'One of the richest, sharpest battlegrounds in modern grandmaster chess!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('d7d5', 'd5', 'Central reply.'),
      mvStep('c2c4', 'c4', 'Queen’s Gambit.'),
      mvStep('c7c6', 'c6', 'Slav start.'),
      mvStep('g1f3', 'Nf3', 'Develops.'),
      mvStep('g8f6', 'Nf6', 'Controls e4.'),
      mvStep('b1c3', 'Nc3', 'Adds pressure to d5.'),
      mvStep('e7e6', 'e6', 'Completes the resilient Semi-Slav triangle!')
    ]
  },
  {
    id: 'ponziani-opening',
    eco: 'C44',
    name: 'Ponziani Opening',
    category: 'e4-open',
    side: 'w',
    style: 'Tricky & Solid',
    difficulty: 'Beginner',
    summary: 'White plays an immediate 3. c3 to build a massive d4 center while setting sneaky Qa4/Bb5 traps!',
    whitePlan: 'Push d4 immediately to seize the center, develop Qa4/Bb5 if Black gets careless, and castle smoothly.',
    blackPlan: 'Counterattack White’s center right away with 3...Nf6! (hitting e4) or 3...d5!',
    trapOrTip: 'Underrated club crusher: 3...Bc5? lets White play 4. d4! with a huge center and free tempo.',
    moves: [
      mvStep('e2e4', 'e4', 'King’s pawn.'),
      mvStep('e7e5', 'e5', 'Classical reply.'),
      mvStep('g1f3', 'Nf3', 'Attacks e5.'),
      mvStep('b8c6', 'Nc6', 'Defends e5.'),
      mvStep('c2c3', 'c3', 'Ponziani! Prepares an immediate d4 central takeover.'),
      mvStep('g8f6', 'Nf6', 'Best counterattack hitting e4.'),
      mvStep('d2d4', 'd4', 'White builds the dream center immediately.')
    ]
  },
  {
    id: 'queens-pawn-veresov',
    eco: 'D01',
    name: 'Richter-Veresov Attack',
    category: 'd4',
    side: 'w',
    style: 'Direct & Aggressive',
    difficulty: 'Beginner',
    summary: 'White plays Nc3 + Bg5 on moves 2–3 to aim straight for an explosive e4 break and kingside attack!',
    whitePlan: 'Push e4 early (or f3 + e4), castle queenside, and hurl pieces toward Black’s King.',
    blackPlan: 'Solidify d5 with ...c6 or ...Bf5, neutralize the pin, and counterattack White’s unguarded c-pawn.',
    trapOrTip: 'Fun offbeat 1. d4 weapon that skips Queen’s Gambit theory while threatening a fast e4 center!',
    moves: [
      mvStep('d2d4', 'd4', 'Queen’s pawn.'),
      mvStep('d7d5', 'd5', 'Central reply.'),
      mvStep('b1c3', 'Nc3', 'Prepares e4 and Bg5.'),
      mvStep('g8f6', 'Nf6', 'Develops and stops 3. e4 briefly.'),
      mvStep('c1g5', 'Bg5', 'Pins the f6 defender to renew the e4 threat!')
    ]
  },
  {
    id: 'english-symmetrical',
    eco: 'A30',
    name: 'English Opening — Symmetrical',
    category: 'flank',
    side: 'b',
    style: 'Solid & Strategic',
    difficulty: 'Intermediate',
    summary: 'Black mirrors 1. c4 with 1...c5, fighting for the d4 square and creating rich Hedgehog or Maroczy battles.',
    whitePlan: 'Choose Nf3 + d4 to open the position, or Nc3 + g3 + Bg2 to dominate the long light-squared diagonal.',
    blackPlan: 'Mirror with ...Nc6, ...g6, ...Bg7 (or ...Nf6/...e6/...d5) to keep complete balance and queenside play.',
    trapOrTip: 'Rock-solid reply to 1. c4 that avoids letting White play a Reversed Sicilian!',
    moves: [
      mvStep('c2c4', 'c4', 'English Opening.'),
      mvStep('c7c5', 'c5', 'Symmetrical English—clamps down on d4.'),
      mvStep('b1c3', 'Nc3', 'Develops toward d5.'),
      mvStep('b8c6', 'Nc6', 'Mirrors control of d4.'),
      mvStep('g2g3', 'g3', 'Prepares Bg2.'),
      mvStep('g7g6', 'g6', 'Black matches the fianchetto.')
    ]
  },
  {
    id: 'polish-orangutan',
    eco: 'A00',
    name: 'Polish Opening (Orangutan 1. b4)',
    category: 'flank',
    side: 'w',
    style: 'Wild Flank Surprise',
    difficulty: 'Beginner',
    summary: 'White grabs queenside space immediately on move 1, aiming Bb2 right at g7 and Black’s kingside Rook!',
    whitePlan: 'Fianchetto Bb2, pressure e5/g7, and disrupt Black’s normal development with b5 kicks.',
    blackPlan: 'Take the center calmly with 1...e5! (hitting b4) or 1...d5 + 2...Nf6 + 3...e6.',
    trapOrTip: 'Watch the classic b4 trap: 1. b4 e5 2. Bb2 Bxb4? 3. Bxe5! hits g7 immediately!',
    moves: [
      mvStep('b2b4', 'b4', 'Polish / Orangutan—claims queenside space immediately!'),
      mvStep('e7e5', 'e5', 'Black claims the center and attacks b4.'),
      mvStep('c1b2', 'Bb2', 'Defends b4 indirectly by hitting e5 (and g7!).'),
      mvStep('f7f6', 'f6', 'Solidly defends e5 (or 2...d6 / 2...Bxb4 3. Bxe5 Nf6).'),
      mvStep('b4b5', 'b5', 'Claims queenside space and denies c6 to Black’s Knight.')
    ]
  },

  /* ===================== 5D CHESS OPENING SETUPS ===================== */
  {
    id: '5d-anti-snipe-castle',
    eco: '5D-01',
    name: '5D Anti-Snipe Castling Setup',
    category: '5d',
    side: 'both',
    style: '5D Defensive Core',
    difficulty: 'Beginner',
    summary: 'The #1 rule of 5D Chess openings: move your King off e1/e8 and shield the e-file before Rooks can snipe Turn 1!',
    whitePlan: 'Develop Nf3 + Bb5/Bc4 and castle O-O by move 4–5 so your current King isn’t stacked on the same square as Turn 1.',
    blackPlan: 'Mirror swift development (...Nf6, ...Be7, ...O-O) and NEVER leave the e-file wide open back to Turn 1.',
    trapOrTip: '5D RULE: If your Turn-1 King sat on e1 and your e-file opens on Turn 4, an enemy Rook or Queen can travel STRAIGHT BACK IN TIME along (dt=-k) to checkmate your Turn-1 Past King!',
    moves: [
      mvStep('e2e4', 'e4', 'Claims center while keeping e4 occupied for now.'),
      mvStep('e7e5', 'e5', 'Symmetrical reply.'),
      mvStep('g1f3', 'Nf3', 'Clears the g1 square so White can castle early.'),
      mvStep('b8c6', 'Nc6', 'Develops and defends e5.'),
      mvStep('f1c4', 'Bc4', 'Clears f1 for fast castling while aiming at f7.'),
      mvStep('f8c5', 'Bc5', 'Black also clears the kingside for early castling.'),
      mvStep('e1g1', 'O-O', '5D PRIORITY: Castles early and puts a Rook on f1 to guard across time!'),
      mvStep('g8f6', 'Nf6', 'Black prepares immediate ...O-O as well.')
    ]
  },
  {
    id: '5d-solid-corridor-shield',
    eco: '5D-02',
    name: '5D Time-Corridor Shield (London Shell)',
    category: '5d',
    side: 'w',
    style: '5D Fortress',
    difficulty: 'Beginner',
    summary: 'Builds a multi-layered d4-e3-c3 pawn shield that blocks BOTH spatial diagonals AND 2-axis diagonal time-travel rays!',
    whitePlan: 'Keep e3 and d4 firmly anchored across turns so enemy Queens/Bishops cannot slide along (dx=dt) diagonals into Turn 1.',
    blackPlan: 'Build a matching solid shell (...d5, ...e6, ...Nf6, ...Be7, ...O-O) before opening any timeline branches.',
    trapOrTip: '5D TIP: In 5D Chess, Bishops slide diagonally through SPACE + TIME (1 file/rank per 1 turn back!). Solid pawns block those diagonal corridors!',
    moves: [
      mvStep('d2d4', 'd4', 'Anchors the center with a protected pawn.'),
      mvStep('d7d5', 'd5', 'Solid reply.'),
      mvStep('c1f4', 'Bf4', 'Activates the Bishop along spatial AND time-diagonal rays.'),
      mvStep('g8f6', 'Nf6', 'Guards e4 and prepares castling.'),
      mvStep('e2e3', 'e3', 'Shields the e-file and Turn-1 e1 King from vertical time snipes!'),
      mvStep('e7e6', 'e6', 'Black builds a matching e-file shield for the e8 King.'),
      mvStep('g1f3', 'Nf3', 'Prepares fast O-O to connect Rooks across timelines.')
    ]
  },
  {
    id: '5d-quantum-knight-outposts',
    eco: '5D-03',
    name: '5D Quantum Knight Outposts',
    category: '5d',
    side: 'both',
    style: '5D Tactical',
    difficulty: 'Intermediate',
    summary: 'Deploys Knights quickly to c3/f3/c6/f6 so by Turn 3 they can leap 2 turns back + 1 square sideways into the enemy back rank!',
    whitePlan: 'Position Knights on f3/c3/d5/e5 where they threaten 4D L-leaps (2 turns back + 1 file over) onto d7/e7/f7.',
    blackPlan: 'Track enemy Knights 1 file away from your Turn-1 King (d1/f1/d8/f8) on Turn 3—they can deliver a 4D smothered check!',
    trapOrTip: '5D KNIGHT MATH: A Knight jumps (2, 1) across ANY 2 of the 4 axes—so from f7 on Turn 3, it leaps 2 turns back + 1 file left straight onto e7/e8 on Turn 1!',
    moves: [
      mvStep('g1f3', 'Nf3', 'Deploys the kingside Knight on move 1 to reach 4D range early.'),
      mvStep('d7d5', 'd5', 'Black takes the center.'),
      mvStep('d2d4', 'd4', 'Stabilizes the center.'),
      mvStep('g8f6', 'Nf6', 'Black activates a Knight too.'),
      mvStep('b1c3', 'Nc3', 'Both Knights now patrol central squares with 4D leap potential.'),
      mvStep('b8c6', 'Nc6', 'Mirrors Knight development before both sides guard the e-file.')
    ]
  },
  {
    id: '5d-fairy-fianchetto-guard',
    eco: '5D-04',
    name: '5D Fianchetto & Fairy Shield',
    category: '5d',
    side: 'both',
    style: '5D Anti-Fairy / Hypermodern',
    difficulty: 'Intermediate',
    summary: 'A clean kingside fianchetto (g3 + Bg2 + O-O) that guards against Bishops, Queens, and 3D/4D Unicorn & Dragon diagonals.',
    whitePlan: 'Fianchetto with g3/Bg2, castle early, and place your Queen/Rooks on open files ready to jump across parallel branches.',
    blackPlan: 'Mirror with ...g6/...Bg7/...O-O to keep your King surrounded by defenders on all 4 axes.',
    trapOrTip: '5D +1 RULE: Remember not to create more than 1 extra branch ahead of your opponent—inactive timelines do NOT shift The Present!',
    moves: [
      mvStep('g2g3', 'g3', 'Prepares a compact kingside fianchetto shelter.'),
      mvStep('d7d5', 'd5', 'Black claims the center.'),
      mvStep('f1g2', 'Bg2', 'Controls the long diagonal across space and time.'),
      mvStep('g8f6', 'Nf6', 'Develops toward the center.'),
      mvStep('g1f3', 'Nf3', 'Protects g1/h2 and clears castling.'),
      mvStep('g7g6', 'g6', 'Black builds a matching fianchetto fortress.'),
      mvStep('e1g1', 'O-O', 'Safely tucks White’s King off the e1 starting square.'),
      mvStep('f8g7', 'Bg7', 'Black prepares ...O-O next turn.')
    ]
  }
];

export const ALL_OPENINGS = [...CHESS_OPENINGS, ...SECRET_OPENINGS];

export function getVisibleOpenings(includeSecrets = false) {
  return includeSecrets ? ALL_OPENINGS : CHESS_OPENINGS;
}

export function uciToCoords(uci) {
  if (!uci || uci.length < 4) return null;
  const fx = 'abcdefgh'.indexOf(uci[0]);
  const fy = 8 - parseInt(uci[1], 10);
  const tx = 'abcdefgh'.indexOf(uci[2]);
  const ty = 8 - parseInt(uci[3], 10);
  if (fx < 0 || fx > 7 || fy < 0 || fy > 7 || tx < 0 || tx > 7 || ty < 0 || ty > 7) {
    return null;
  }
  const promoRaw = uci.length >= 5 ? uci[4].toUpperCase() : null;
  const promotion = promoRaw && 'QRBNUD'.includes(promoRaw) ? promoRaw : null;
  return { fx, fy, tx, ty, promotion };
}

export function findOpeningById(id, includeSecrets = true) {
  const pool = includeSecrets ? ALL_OPENINGS : CHESS_OPENINGS;
  return pool.find((o) => o.id === id) || pool[0];
}

export const OPENING_DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

export function filterOpenings({
  query = '',
  category = 'all',
  side = 'all',
  difficulty = 'all',
  includeSecrets = false
} = {}) {
  const q = String(query || '').trim().toLowerCase();
  const diffNorm = String(difficulty || 'all').trim().toLowerCase();
  const pool = getVisibleOpenings(includeSecrets);
  return pool.filter((op) => {
    if (category && category !== 'all' && op.category !== category) return false;
    if (side && side !== 'all' && op.side !== side && op.side !== 'both') return false;
    if (diffNorm && diffNorm !== 'all' && String(op.difficulty || '').toLowerCase() !== diffNorm) {
      return false;
    }
    if (!q) return true;
    const lineStr = op.moves.map((m) => m.san).join(' ').toLowerCase();
    return (
      op.name.toLowerCase().includes(q) ||
      op.eco.toLowerCase().includes(q) ||
      op.style.toLowerCase().includes(q) ||
      op.difficulty.toLowerCase().includes(q) ||
      op.summary.toLowerCase().includes(q) ||
      op.whitePlan.toLowerCase().includes(q) ||
      op.blackPlan.toLowerCase().includes(q) ||
      op.trapOrTip.toLowerCase().includes(q) ||
      lineStr.includes(q)
    );
  });
}

export function formatOpeningLine(moves, maxPly = null) {
  const limit = maxPly === null ? moves.length : Math.min(moves.length, maxPly);
  const parts = [];
  for (let i = 0; i < limit; i++) {
    if (i % 2 === 0) {
      parts.push(`${Math.floor(i / 2) + 1}. ${moves[i].san}`);
    } else {
      parts.push(moves[i].san);
    }
  }
  return parts.join(' ');
}

export function buildMovesPositionAtPly(moves, ply = null, variant = 'classic') {
  const targetVariant = variant === 'classic' ? 'classic' : 'standard';
  const mv = Multiverse.createVariant(targetVariant);
  const safeMoves = Array.isArray(moves) ? moves : [];
  const targetPly = ply === null ? safeMoves.length : Math.max(0, Math.min(safeMoves.length, ply));
  const turnHistory = [];
  const appliedMoves = [];
  let lastMove = null;

  for (let i = 0; i < targetPly; i++) {
    const step = safeMoves[i];
    const coords = uciToCoords(step.uci);
    if (!coords) {
      return { mv, board: mv.getMovableBoards(mv.activePlayer)[0] || null, lastMove, turnHistory, appliedMoves, error: `Invalid UCI ${step.uci}` };
    }
    const playable = mv.getMovableBoards(mv.activePlayer);
    const board = playable.find((b) => b.l === 0) || playable[0];
    if (!board) {
      return { mv, board: null, lastMove, turnHistory, appliedMoves, error: `No playable board at ply ${i}` };
    }
    const candidates = generatePieceMovesFromBoard(mv, board, coords.fx, coords.fy, true, {
      filterChecks: targetVariant === 'classic'
    });
    const rawMatch = candidates.find((m) => m.isSpatial && m.to.x === coords.tx && m.to.y === coords.ty);
    if (!rawMatch) {
      return {
        mv,
        board,
        lastMove,
        turnHistory,
        appliedMoves,
        error: `Illegal opening move at ply ${i + 1} (${step.san} / ${step.uci})`
      };
    }
    const match = coords.promotion
      ? { ...rawMatch, promotion: coords.promotion, needsPromo: false }
      : rawMatch;

    turnHistory.push(mv.clone());
    applyMoveToMultiverse(mv, match, false);
    mv.moveLog.push({
      turnNumber: mv.moveLog.length + 1,
      color: match.color,
      moves: [formatMoveNotation(match, targetVariant === 'classic')]
    });
    mv.activePlayer = mv.activePlayer === 'w' ? 'b' : 'w';
    lastMove = match;
    appliedMoves.push(match);
  }

  const playableNow = mv.getMovableBoards(mv.activePlayer);
  const currentBoard = playableNow.find((b) => b.l === 0) || playableNow[0] || Array.from(mv.boards.values()).pop() || null;
  return { mv, board: currentBoard, lastMove, turnHistory, appliedMoves, error: null };
}

export function buildOpeningPositionAtPly(opening, ply = null, variant = 'classic') {
  return buildMovesPositionAtPly(opening ? opening.moves : [], ply, variant);
}

function parseSingleNotationToUci(notation, color) {
  if (!notation || typeof notation !== 'string') return null;
  const trimmed = notation.trim();
  // Ignore non-spatial 5D jumps (parallel `>` or branch `>>`)
  if (trimmed.includes('>')) return null;

  // Strip optional 5D origin prefix like `(L0 T1) ` — only track L0 for opening book matching
  let body = trimmed;
  const prefixMatch = body.match(/^\((L[+-]?\d+)\s+T\d+\)\s*(.+)$/);
  if (prefixMatch) {
    if (prefixMatch[1] !== 'L0') return null;
    body = prefixMatch[2].trim();
  }

  if (body === 'O-O') return color === 'w' ? 'e1g1' : 'e8g8';
  if (body === 'O-O-O') return color === 'w' ? 'e1c1' : 'e8c8';

  const m = body.match(/^[KQRBNUD]?([a-h][1-8])(?:→|x)([a-h][1-8])(?:=([QRBNUD]))?/);
  if (!m) return null;
  return `${m[1]}${m[2]}${m[3] ? m[3].toLowerCase() : ''}`;
}

export function extractUciHistoryFromMoveLog(moveLog) {
  if (!Array.isArray(moveLog)) return [];
  const ucis = [];
  for (const entry of moveLog) {
    if (!entry || !Array.isArray(entry.moves) || entry.moves.length === 0) continue;
    const uci = parseSingleNotationToUci(entry.moves[0], entry.color);
    if (!uci) break;
    ucis.push(uci);
  }
  return ucis;
}

export function detectOpeningFromUciSequence(uciList, includeSecrets = false) {
  const played = Array.isArray(uciList) ? uciList : [];
  if (played.length === 0) {
    return {
      matched: null,
      matchedPlies: 0,
      isCompleteLine: false,
      continuations: [
        { uci: 'e2e4', san: 'e4', label: "King's Pawn (Italian, Ruy Lopez, Sicilian)" },
        { uci: 'd2d4', san: 'd4', label: "Queen's Pawn (QGD, London, Indian)" },
        { uci: 'c2c4', san: 'c4', label: 'English Opening' },
        { uci: 'g1f3', san: 'Nf3', label: 'Réti / King’s Indian Attack' }
      ]
    };
  }

  const pool = getVisibleOpenings(includeSecrets);

  // Prefer classical openings over 5D/secret entries when exact short prefixes tie
  let bestFullPrefixMatch = null;
  let bestFullPrefixLen = 0;

  let bestOngoingMatch = null;
  let bestOngoingLen = 0;

  const nextMoveMap = new Map();

  for (const op of pool) {
    const opUcis = op.moves.map((m) => m.uci);
    const minLen = Math.min(played.length, opUcis.length);
    let shared = 0;
    while (shared < minLen && played[shared] === opUcis[shared]) {
      shared++;
    }

    const isSecondary = op.category === '5d' || op.isSecret;

    if (shared === played.length) {
      const prevSecondary = bestOngoingMatch && (bestOngoingMatch.category === '5d' || bestOngoingMatch.isSecret);
      if (shared > bestOngoingLen || (shared === bestOngoingLen && prevSecondary && !isSecondary)) {
        bestOngoingLen = shared;
        bestOngoingMatch = op;
      }
      if (played.length < op.moves.length) {
        const nextStep = op.moves[played.length];
        if (!nextMoveMap.has(nextStep.uci)) {
          nextMoveMap.set(nextStep.uci, {
            uci: nextStep.uci,
            san: nextStep.san,
            openingNames: [op.name],
            openingId: op.id
          });
        } else {
          const item = nextMoveMap.get(nextStep.uci);
          if (item.openingNames.length < 2 && !item.openingNames.includes(op.name)) {
            item.openingNames.push(op.name);
          }
        }
      }
    }

    if (shared === opUcis.length && shared > 0) {
      const prevSecondary = bestFullPrefixMatch && (bestFullPrefixMatch.category === '5d' || bestFullPrefixMatch.isSecret);
      if (shared > bestFullPrefixLen || (shared === bestFullPrefixLen && prevSecondary && !isSecondary)) {
        bestFullPrefixLen = shared;
        bestFullPrefixMatch = op;
      }
    }
  }

  let fallbackMatch = null;
  let fallbackLen = 0;
  if (!bestOngoingMatch && !bestFullPrefixMatch) {
    for (const op of pool) {
      const opUcis = op.moves.map((m) => m.uci);
      let shared = 0;
      while (shared < Math.min(played.length, opUcis.length) && played[shared] === opUcis[shared]) {
        shared++;
      }
      if (shared >= 2 && shared > fallbackLen) {
        fallbackLen = shared;
        fallbackMatch = op;
      }
    }
  }

  const matched = bestOngoingMatch || bestFullPrefixMatch || fallbackMatch;
  const matchedPlies = bestOngoingMatch
    ? bestOngoingLen
    : bestFullPrefixMatch
      ? bestFullPrefixLen
      : fallbackLen;

  const continuations = Array.from(nextMoveMap.values())
    .slice(0, 5)
    .map((c) => ({
      uci: c.uci,
      san: c.san,
      openingId: c.openingId,
      label: c.openingNames.join(' / ')
    }));

  return {
    matched,
    matchedPlies,
    isCompleteLine: Boolean(matched && matchedPlies >= matched.moves.length),
    continuations
  };
}
