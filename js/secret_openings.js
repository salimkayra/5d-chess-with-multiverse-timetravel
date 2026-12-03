/* ============================================================================
 * 16 Secret Deadly Trap Openings (Unlocked via `wwssaadd` in Openings Guide)
 * + Complete Counter-Every-Opening Refutation Vault (All 79 Openings Covered)
 * ============================================================================ */

export const SECRET_UNLOCK_CODE = 'wwssaadd';
export const SECRET_UNLOCK_STORAGE_KEY = '5d_chess_secret_openings_v1';

function step(uci, san, note) {
  return { uci, san, note };
}

/* ============================================================================
 * 16 Secret Openings (8 Deadly Traps + 8 MORE Deadly Traps)
 * ============================================================================ */
export const SECRET_OPENINGS = [
  /* -------- SET 1: 8 Deadly Chess Opening Traps -------- */
  {
    id: 'secret-legals-mate',
    eco: 'C41',
    name: "Legal's Mate Trap",
    category: 'secret',
    isSecret: true,
    secretIndex: 1,
    side: 'w',
    style: 'Secret Queen-Sac Mate',
    difficulty: 'Beginner',
    summary: 'White breaks a pin by boldly sacrificing the Queen on d1—leading to a stunning forced checkmate in 2!',
    whitePlan: 'When Black pins Nf3 with ...Bg4 and fails to guard e5, unleash 5. Nxe5! Bxd1?? 6. Bxf7+ Ke7 7. Nd5#!',
    blackPlan: 'NEVER take the Queen! Play 5...dxe5 6. Qxg4 to stay alive (or avoid the pin before ...Nf6).',
    trapOrTip: 'SECRET TRAP #1: Only works when Black’s d8 Queen does not guard e5 and White’s c3 Knight isn’t blocked!',
    moves: [
      step('e2e4', 'e4', 'Opens the center and diagonals.'),
      step('e7e5', 'e5', 'Symmetrical reply.'),
      step('g1f3', 'Nf3', 'Develops and hits e5.'),
      step('d7d6', 'd6', 'Philidor Defense.'),
      step('f1c4', 'Bc4', 'Aims straight at f7.'),
      step('c8g4', 'Bg4?', 'Pins the Knight—setting up Legal’s classic illusion.'),
      step('b1c3', 'Nc3', 'Prepares the killer Nd5# mating square!'),
      step('g7g6', 'g6??', 'Careless move that forgets e5 is undefended.'),
      step('f3e5', 'Nxe5!!', 'LEGENDARY QUEEN SACRIFICE—invites Black to take the Queen!'),
      step('g4d1', 'Bxd1??', 'Black falls for the greedy bait.'),
      step('c4f7', 'Bxf7+', 'Check! Forces Black’s King to e7.'),
      step('e8e7', 'Ke7', 'Only legal square.'),
      step('c3d5', 'Nd5#', 'LEGAL’S MATE! Pure minor-piece checkmate in 7 moves!')
    ]
  },
  {
    id: 'secret-icbm-tennison',
    eco: 'A06',
    name: 'ICBM — Tennison Gambit',
    category: 'secret',
    isSecret: true,
    secretIndex: 2,
    side: 'w',
    style: 'Secret Queen Snipe',
    difficulty: 'Intermediate',
    summary: 'The Intercontinental Ballistic Missile Gambit: sacrifices Knight & Bishop to snipe Black’s Queen right off d8!',
    whitePlan: 'Gambit e4 and d3 to open the d-file, then unleash 6. Nxf7! Kxf7 7. Bg6+! Kxg6 8. Qxd8!',
    blackPlan: 'Meet 3. Ng5 with 3...Qd5! or 5...e6! instead of 5...h6?? to completely disarm the missile.',
    trapOrTip: 'SECRET TRAP #2: After 5...h6??, Black’s King is decoyed straight off the defense of d8 via Nxf7 + Bg6+!',
    moves: [
      step('e2e4', 'e4', 'King’s pawn opening.'),
      step('d7d5', 'd5', 'Scandinavian Defense.'),
      step('g1f3', 'Nf3', 'Tennison Gambit—offers the e4 pawn as bait!'),
      step('d5e4', 'dxe4', 'Black takes the pawn.'),
      step('f3g5', 'Ng5', 'Attacks e4 and eyes f7.'),
      step('g8f6', 'Nf6', 'Defends e4 naturally.'),
      step('d2d3', 'd3!', 'Offers a second pawn to blast open the d-file and c1–h6 diagonal.'),
      step('e4d3', 'exd3', 'Black accepts.'),
      step('f1d3', 'Bxd3', 'Aims straight down the b1–h7 diagonal!'),
      step('h7h6', 'h6??', 'Fatal kick—launches the ICBM!'),
      step('g5f7', 'Nxf7!!', 'Forks Queen & Rook, forcing the King to step onto f7.'),
      step('e8f7', 'Kxf7', 'Forced to avoid losing Queen or Rook cleanly.'),
      step('d3g6', 'Bg6+!!', 'DISCOVERED ATTACK ON BLACK’S QUEEN!'),
      step('f7g6', 'Kxg6', 'King takes Bishop—leaving d8 completely undefended.'),
      step('d1d8', 'Qxd8!', 'BOOM! White wins Black’s Queen!')
    ]
  },
  {
    id: 'secret-fried-liver-full',
    eco: 'C57',
    name: 'Fried Liver Attack — Full King Hunt',
    category: 'secret',
    isSecret: true,
    secretIndex: 3,
    side: 'w',
    style: 'Secret King-Hunt Sac',
    difficulty: 'Beginner',
    summary: 'The full Fried Liver assault: 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 rips Black’s King into the middle of the board!',
    whitePlan: 'Pin the d5 Knight with Qf3+, bring Nc3 and d4/O-O/Re1 crashing onto Ke6 before Black can escape.',
    blackPlan: 'NEVER play 5...Nxd5??—play 5...Na5! (Polerio Defense) to kick White’s Bishop and seize the initiative.',
    trapOrTip: 'SECRET TRAP #3: After 7. Qf3+, Black MUST walk into 7...Ke6 to guard d5—every other move drops the Knight!',
    moves: [
      step('e2e4', 'e4', 'Opens the center.'),
      step('e7e5', 'e5', 'Symmetrical reply.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends e5.'),
      step('f1c4', 'Bc4', 'Targets f7.'),
      step('g8f6', 'Nf6', 'Two Knights Defense.'),
      step('f3g5', 'Ng5', 'Double-attacks f7.'),
      step('d7d5', 'd5', 'Blocks the Bishop diagonal.'),
      step('e4d5', 'exd5', 'Captures d5.'),
      step('f6d5', 'Nxd5?', 'Blunder—walks straight into the Fried Liver!'),
      step('g5f7', 'Nxf7!', 'Sacrifices the Knight to drag Black’s King out.'),
      step('e8f7', 'Kxf7', 'Forced to recapture.'),
      step('d1f3', 'Qf3+', 'Double-attacks the exposed King AND the d5 Knight!'),
      step('f7e6', 'Ke6', 'Only way to defend d5—Black’s King is stranded in mid-board.'),
      step('b1c3', 'Nc3', 'Adds a third attacker onto the pinned d5 Knight!')
    ]
  },
  {
    id: 'secret-englund-mate-trap',
    eco: 'A40',
    name: 'Englund Gambit — Back-Rank Mate Trap',
    category: 'secret',
    isSecret: true,
    secretIndex: 4,
    side: 'b',
    style: 'Secret 8-Move Mate',
    difficulty: 'Beginner',
    summary: 'Black lures 1. d4 players into 6. Bc3?? Bb4! and delivers a jaw-dropping back-rank checkmate on move 8!',
    whitePlan: 'Crush this trap completely by playing 6. Nc3! (NEVER 6. Bc3??) to trap Black’s Queen attack.',
    blackPlan: 'Play 3...Qe7, 4...Qb4+ (triple fork!), 5...Qxb2, and if White plays 6. Bc3?? unleash 6...Bb4!',
    trapOrTip: 'SECRET TRAP #4: If White trades 7. Qd2 Bxc3 8. Qxc3??, 8...Qc1# is instant checkmate!',
    moves: [
      step('d2d4', 'd4', 'Queen’s pawn opening.'),
      step('e7e5', 'e5?!', 'Englund Gambit—sacrifices e5 to spring the trap.'),
      step('d4e5', 'dxe5', 'White accepts.'),
      step('b8c6', 'Nc6', 'Develops and hits e5.'),
      step('g1f3', 'Nf3', 'Defends e5.'),
      step('d8e7', 'Qe7', 'Eyes e5 and prepares ...Qb4+.'),
      step('c1f4', 'Bf4', 'Reinforces e5—looks completely natural.'),
      step('e7b4', 'Qb4+!', 'Forks King, Bishop on f4, AND the b2 pawn!'),
      step('f4d2', 'Bd2', 'Blocks check and saves the Bishop.'),
      step('b4b2', 'Qxb2', 'Attacks the a1 Rook!'),
      step('d2c3', 'Bc3??', 'THE FATAL MISTAKE! (6. Nc3! refutes everything.)'),
      step('f8b4', 'Bb4!', 'Pins the Bishop to White’s King and Queen!'),
      step('d1d2', 'Qd2', 'Tries to defend c3.'),
      step('b4c3', 'Bxc3', 'Eliminates the defender.'),
      step('d2c3', 'Qxc3??', 'Allows instant back-rank checkmate!'),
      step('b2c1', 'Qc1#', 'CHECKMATE ON MOVE 8!')
    ]
  },
  {
    id: 'secret-danish-gambit-blitz',
    eco: 'C21',
    name: 'Danish Gambit — Twin-Bishop Blitz',
    category: 'secret',
    isSecret: true,
    secretIndex: 5,
    side: 'w',
    style: 'Secret Double-Pawn Blitz',
    difficulty: 'Beginner',
    summary: 'White sacrifices TWO pawns by move 4 to unleash twin laser-beam Bishops slicing straight into Black’s uncastled King!',
    whitePlan: 'Blast open the center with c3 + Bc4 + Bxb2, then surge forward with Nc3/Nge2/O-O/Qb3 for an unstoppable attack.',
    blackPlan: 'Play the Schlechter Defense (4...d5! 5. Bxd5 Nf6) to give back a pawn and kill White’s momentum.',
    trapOrTip: 'SECRET TRAP #5: Taking both pawns without playing ...d5! leaves Black helpless against White’s twin Bishops!',
    moves: [
      step('e2e4', 'e4', 'Central opening.'),
      step('e7e5', 'e5', 'Classical reply.'),
      step('d2d4', 'd4', 'Center Game.'),
      step('e5d4', 'exd4', 'Black captures.'),
      step('c2c3', 'c3!', 'First gambit pawn.'),
      step('d4c3', 'dxc3', 'Black takes.'),
      step('f1c4', 'Bc4!', 'Offers b2 as a second gambit pawn!'),
      step('c3b2', 'cxb2', 'Black gets greedy and takes both.'),
      step('c1b2', 'Bxb2', 'Twin Bishops aim like lasers at f7 and g7!'),
      step('f8b4', 'Bb4+', 'Black tries to check and trade.'),
      step('b1c3', 'Nc3', 'Develops with massive central pressure.'),
      step('g8f6', 'Nf6', 'Develops the Knight.'),
      step('g1e2', 'Nge2', 'Avoids any pin and prepares O-O + Qb3 / Nd5!')
    ]
  },
  {
    id: 'secret-fishing-pole-trap',
    eco: 'C65',
    name: 'Fishing Pole Trap',
    category: 'secret',
    isSecret: true,
    secretIndex: 6,
    side: 'b',
    style: 'Secret Poisoned-Knight Mate',
    difficulty: 'Beginner',
    summary: 'Black dangles a "free" Knight on g4 backed by ...h5!—taking the bait opens the h-file for unstoppable checkmate!',
    whitePlan: 'REFUSE THE BAIT! Play 6. d4! (or 5. d4!) and never touch the g4 Knight.',
    blackPlan: 'After 4. O-O Ng4! 5. h3 h5! 6. hxg4?? hxg4, swing ...Qh4 and ...g3! to seal forced checkmate on h2/h1!',
    trapOrTip: 'SECRET TRAP #6: 8...g3! cuts off White’s King escape via f2—Black threatens ...Qh2# and ...Qh1#!',
    moves: [
      step('e2e4', 'e4', 'Central pawn.'),
      step('e7e5', 'e5', 'Classical reply.'),
      step('g1f3', 'Nf3', 'Attacks e5.'),
      step('b8c6', 'Nc6', 'Defends e5.'),
      step('f1b5', 'Bb5', 'Ruy Lopez.'),
      step('g8f6', 'Nf6', 'Berlin Defense.'),
      step('e1g1', 'O-O', 'White castles early.'),
      step('f6g4', 'Ng4!', 'Casts the Fishing Pole line toward h2!'),
      step('h2h3', 'h3?', 'White tries to kick the Knight.'),
      step('h7h5', 'h5!!', 'BAIT SET! Leaves the Knight en prise to blast open the h-file.'),
      step('h3g4', 'hxg4??', 'White bites the hook—fatal blunder!'),
      step('h5g4', 'hxg4', 'Opens the h-file AND kicks White’s f3 Knight away from h2!'),
      step('f3e1', 'Ne1', 'Forced retreat.'),
      step('d8h4', 'Qh4!', 'Threatens ...Qh2# and ...Qh1#!'),
      step('f2f3', 'f3', 'Desperately tries to create an escape square on f2.'),
      step('g4g3', 'g3!!', 'Seals f2 shut—unstoppable checkmate on h2/h1 next move!')
    ]
  },
  {
    id: 'secret-budapest-kieninger',
    eco: 'A52',
    name: 'Budapest Gambit — Kieninger Smothered Mate',
    category: 'secret',
    isSecret: true,
    secretIndex: 7,
    side: 'b',
    style: 'Secret 8-Move Smothered Mate',
    difficulty: 'Intermediate',
    summary: 'One of the deadliest traps in chess: Black sacrifices the b4 Bishop so White’s Queen gets distracted from d3—Nd3#!',
    whitePlan: 'Avoid 7. a3? and NEVER play 8. axb4??—play 7. e3! or 8. Bxe5 Nxe5 9. axb4 to stay completely safe.',
    blackPlan: 'Pin d2 with ...Bb4+, line up ...Qe7 on the e-file, play ...Ngxe5!, and if 8. axb4?? unleash 8...Nd3#!',
    trapOrTip: 'SECRET TRAP #7: White’s e2 pawn CANNOT take the Knight on d3 because Black’s Queen on e7 pins it to White’s King!',
    moves: [
      step('d2d4', 'd4', 'Queen’s pawn.'),
      step('g8f6', 'Nf6', 'Indian start.'),
      step('c2c4', 'c4', 'Claims space.'),
      step('e7e5', 'e5!?', 'Budapest Gambit!'),
      step('d4e5', 'dxe5', 'White accepts.'),
      step('f6g4', 'Ng4', 'Targets e5.'),
      step('c1f4', 'Bf4', 'Defends e5.'),
      step('b8c6', 'Nc6', 'Adds a second attacker on e5.'),
      step('g1f3', 'Nf3', 'Adds a second defender on e5.'),
      step('f8b4', 'Bb4+', 'Check! Draws White’s Knight awkwardly to d2.'),
      step('b1d2', 'Nbd2', 'Blocks check—accidentally boxing in White’s King!'),
      step('d8e7', 'Qe7', 'Adds a third attacker on e5 AND x-rays White’s e1 King!'),
      step('a2a3', 'a3?', 'Tries to win the Bishop on b4...'),
      step('g4e5', 'Ngxe5!', 'Leaves the b4 Bishop completely hanging as bait!'),
      step('a3b4', 'axb4??', 'White grabs the "free" Bishop—walks straight into smothered mate!'),
      step('e5d3', 'Nd3#', 'KIENINGER SMOTHERED MATE! e2 is pinned by Qe7!')
    ]
  },
  {
    id: 'secret-alien-gambit',
    eco: 'B15',
    name: 'The Alien Gambit',
    category: 'secret',
    isSecret: true,
    secretIndex: 8,
    side: 'w',
    style: 'Secret Caro-Kann Sac',
    difficulty: 'Intermediate',
    summary: 'Witty Alien’s viral Caro-Kann chaos weapon: 5. Ng5 h6 6. Nxf7!! strips Black’s King of castling for a ferocious attack!',
    whitePlan: 'After 6. Nxf7 Kxf7, swarm Black’s exposed King with 7. Nf3, Bc4/Bd3, Ne5+, and O-O—every misstep by Black loses!',
    blackPlan: 'Stay ice-cold after 6...Kxf7: play 7...Bf5 or 7...e6, tuck the King onto g8 via ...Kg8, and cash in the extra Knight.',
    trapOrTip: 'SECRET TRAP #8: If Black avoids 5...h6 and plays 5...Bf5?, White still gets huge active play—know 6...Kxf7 + ...e6 + ...Kg8!',
    moves: [
      step('e2e4', 'e4', 'King’s pawn.'),
      step('c7c6', 'c6', 'Caro-Kann Defense.'),
      step('d2d4', 'd4', 'Takes the center.'),
      step('d7d5', 'd5', 'Challenges e4.'),
      step('b1c3', 'Nc3', 'Defends e4.'),
      step('d5e4', 'dxe4', 'Black captures.'),
      step('c3e4', 'Nxe4', 'Centralizes the Knight.'),
      step('g8f6', 'Nf6', 'Attacks the Knight.'),
      step('e4g5', 'Ng5!?', 'THE ALIEN GAMBIT! Provokes ...h6 to unlock f7.'),
      step('h7h6', 'h6', 'Black kicks the Knight—just as White hoped!'),
      step('g5f7', 'Nxf7!!', 'Full Knight sacrifice stripping Black of castling rights!'),
      step('e8f7', 'Kxf7', 'Forced capture; White roars in with Nf3, Bc4/Bd3, and Ne5+!')
    ]
  },

  /* -------- SET 2: 8 MORE Deadly Chess Opening Traps -------- */
  {
    id: 'secret-blackburne-shilling',
    eco: 'C50',
    name: 'Blackburne Shilling Gambit',
    category: 'secret',
    isSecret: true,
    secretIndex: 9,
    side: 'b',
    style: 'Secret 7-Move Smothered Mate',
    difficulty: 'Beginner',
    summary: 'Black dangles the e5 pawn with 3...Nd4?!—if White greedily plays 4. Nxe5??, Black unleashes ...Qg5 & ...Nf3#!',
    whitePlan: 'REFUTE INSTANTLY with 4. Nxd4! exd4 5. O-O—White keeps a clean positional & development advantage!',
    blackPlan: 'If White grabs 4. Nxe5??, play 4...Qg5! 5. Nxf7?? Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#!',
    trapOrTip: 'SECRET TRAP #9: On move 7, 7. Qe2 Nxe2 loses White’s Queen—and 7. Be2 walks straight into 7...Nf3# smothered mate!',
    moves: [
      step('e2e4', 'e4', 'Center pawn.'),
      step('e7e5', 'e5', 'Classical reply.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends e5.'),
      step('f1c4', 'Bc4', 'Italian Game.'),
      step('c6d4', 'Nd4?!', 'Blackburne Shilling bait—leaves e5 completely undefended!'),
      step('f3e5', 'Nxe5??', 'Greedy blunder! (4. Nxd4! refutes the gambit cleanly.)'),
      step('d8g5', 'Qg5!', 'Double-attacks the e5 Knight AND the g2 pawn!'),
      step('e5f7', 'Nxf7??', 'Tries to fork Queen & Rook—falls deeper into the trap!'),
      step('g5g2', 'Qxg2', 'Attacks the h1 Rook!'),
      step('h1f1', 'Rf1', 'Saves the Rook—boxing in White’s King!'),
      step('g2e4', 'Qxe4+', 'Check! Only legal blocks are Qe2 (loses Queen) or Be2.'),
      step('c4e2', 'Be2', 'Blocks check—sealing White’s own King in!'),
      step('d4f3', 'Nf3#', 'BLACKBURNE SHILLING SMOTHERED MATE IN 7!')
    ]
  },
  {
    id: 'secret-fritz-variation',
    eco: 'C57',
    name: 'Fritz Variation Trap (Two Knights)',
    category: 'secret',
    isSecret: true,
    secretIndex: 10,
    side: 'b',
    style: 'Secret Counter-Sacrifice',
    difficulty: 'Intermediate',
    summary: 'Black shocks Fried Liver players with 5...Nd4!—turning the tables with lethal tactics against d5, g2, and White’s King!',
    whitePlan: 'Avoid greedy 6. d6? Qxd6 7. Nxf7?? Qc6!—play the precise 6. c3! b5 7. Bf1 Nxd5 8. Ne4 to fight back safely.',
    blackPlan: 'After 5...Nd4!, meet 6. c3 with 6...b5! 7. Bf1 Nxd5!—if White plays 8. cxd4? Qxg5 destroys White!',
    trapOrTip: 'SECRET TRAP #10: If White tries 6. d6 Qxd6 7. Nxf7??, Black plays 7...Qc6! attacking BOTH c4 and g2 at once!',
    moves: [
      step('e2e4', 'e4', 'Center pawn.'),
      step('e7e5', 'e5', 'Symmetrical reply.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends e5.'),
      step('f1c4', 'Bc4', 'Targets f7.'),
      step('g8f6', 'Nf6', 'Two Knights Defense.'),
      step('f3g5', 'Ng5', 'Fried Liver attempt.'),
      step('d7d5', 'd5', 'Blocks the diagonal.'),
      step('e4d5', 'exd5', 'White captures.'),
      step('c6d4', 'Nd4!', 'THE FRITZ VARIATION—counterattacks instead of retreating!'),
      step('c2c3', 'c3', 'Kicks the Knight.'),
      step('b7b5', 'b5!', 'Counter-kicks White’s Bishop before saving the Knight!'),
      step('c4f1', 'Bf1', 'Forced retreat to guard g2.'),
      step('f6d5', 'Nxd5!', 'If 8. cxd4?? Qxg5! Black emerges completely winning!')
    ]
  },
  {
    id: 'secret-traxler-counterattack',
    eco: 'C57',
    name: 'Traxler Counterattack',
    category: 'secret',
    isSecret: true,
    secretIndex: 11,
    side: 'b',
    style: 'Secret Wild Counter-Sac',
    difficulty: 'Advanced',
    summary: 'The wildest counterattack in chess! Black ignores f7 completely with 4...Bc5!! and sacrifices the Bishop on f2!',
    whitePlan: 'Do NOT take with 5. Nxf7?!—play 5. Bxf7+! Ke7 6. Bd5 (or 6. Bb3) to keep an extra pawn cleanly and safely!',
    blackPlan: 'After 5. Nxf7? Bxf2+!! 6. Kxf2 Nxe4+ 7. Kg1 Qh4, hunt White’s King relentlessly with ...Qf2#, ...Nd4, and ...Rf8!',
    trapOrTip: 'SECRET TRAP #11: Against 4. Ng5 Bc5!!, White’s 5. Nxf7? hands Black one of the fiercest mating attacks in chess!',
    moves: [
      step('e2e4', 'e4', 'Opens the center.'),
      step('e7e5', 'e5', 'Classical reply.'),
      step('g1f3', 'Nf3', 'Attacks e5.'),
      step('b8c6', 'Nc6', 'Defends e5.'),
      step('f1c4', 'Bc4', 'Eyes f7.'),
      step('g8f6', 'Nf6', 'Two Knights Defense.'),
      step('f3g5', 'Ng5', 'Attacks f7.'),
      step('f8c5', 'Bc5!!', 'TRAXLER COUNTERATTACK! Completely ignores f7 to aim at f2!'),
      step('g5f7', 'Nxf7?', 'White grabs the fork—unleashing Black’s storm! (5. Bxf7+! is safer.)'),
      step('c5f2', 'Bxf2+!!', 'BOOM! Drags White’s King out into the open!'),
      step('e1f2', 'Kxf2', 'King takes Bishop.'),
      step('f6e4', 'Nxe4+', 'Check! Knight jumps in with tempo.'),
      step('f2g1', 'Kg1', 'Steps back (7. Ke3 Qh4 is even wilder).'),
      step('d8h4', 'Qh4!', 'Threatens ...Qf2# mate immediately!')
    ]
  },
  {
    id: 'secret-jobava-london-fork',
    eco: 'D01',
    name: 'Jobava London — c7 Fork Trap',
    category: 'secret',
    isSecret: true,
    secretIndex: 12,
    side: 'w',
    style: 'Secret Royal-Rook Fork',
    difficulty: 'Beginner',
    summary: 'A lethal Jobava London trick: 2. Nc3 + 3. Bf4 + 4. Nb5! threatens an unstoppable 5. Nxc7+ King-and-Rook fork!',
    whitePlan: 'Pair Nc3 with Bf4 so Nb5 immediately raids c7—if Black develops passively with 4...Nc6??, 5. Nxc7+ wins the Rook!',
    blackPlan: 'Stop Nb5 or guard c7 immediately with 3...a6! or 4...Na6! (protecting c7 from the rim).',
    trapOrTip: 'SECRET TRAP #12: 4...Bd6? also fails to 5. Nxd6+ cxd6, wrecking Black’s structure—Black MUST know 3...a6 or 4...Na6!',
    moves: [
      step('d2d4', 'd4', 'Queen’s pawn.'),
      step('d7d5', 'd5', 'Symmetrical reply.'),
      step('b1c3', 'Nc3', 'Jobava London move order—prepares Nb5!'),
      step('g8f6', 'Nf6', 'Natural development.'),
      step('c1f4', 'Bf4', 'Eyes c7 along the h2–b8 diagonal!'),
      step('e7e6', 'e6', 'Natural move—unfortunately leaves c7 vulnerable.'),
      step('c3b5', 'Nb5!', 'THE JOBAVA RAID! Double-attacks c7 with Knight & Bishop!'),
      step('b8c6', 'Nc6??', 'Natural-looking blunder that misses the fork (4...Na6! was required).'),
      step('b5c7', 'Nxc7+!', 'FORK! Checks Black’s King and wins the a8 Rook!')
    ]
  },
  {
    id: 'secret-busch-gass-gambit',
    eco: 'C40',
    name: 'Busch-Gass Gambit',
    category: 'secret',
    isSecret: true,
    secretIndex: 13,
    side: 'b',
    style: 'Secret f2 Bishop Sac',
    difficulty: 'Intermediate',
    summary: 'A venomous anti-e4 surprise: 2...Bc5?! lures 3. Nxe5?! Bxf2+! 4. Kxf2 Qh4+! forking King, e4, and e5!',
    whitePlan: 'Simple refutation: play 3. Nxe5 Nc6 4. Nxc6 dxc6 (or avoid traps cleanly with 3. Nc3! / 3. Bc4!).',
    blackPlan: 'If White grabs 3. Nxe5 and allows 3...Bxf2+ 4. Kxf2 Qh4+ 5. g3 Qxe4, Black forks the h1 Rook AND e5 Knight!',
    trapOrTip: 'SECRET TRAP #13: On move 5, White MUST play 5. Kg1! (NOT 5. g3?? Qxe4! which forks the h1 Rook and e5 Knight!).',
    moves: [
      step('e2e4', 'e4', 'Center pawn.'),
      step('e7e5', 'e5', 'Classical reply.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('f8c5', 'Bc5?!', 'Busch-Gass Gambit—leaves e5 hanging as a poisoned trap!'),
      step('f3e5', 'Nxe5', 'White takes the pawn.'),
      step('c5f2', 'Bxf2+!', 'Sacrifices the Bishop to rip White’s King off e1!'),
      step('e1f2', 'Kxf2', 'Forced recapture.'),
      step('d8h4', 'Qh4+', 'Check! Eyes e4 and forces an immediate choice.'),
      step('g2g3', 'g3??', 'THE BLUNDER! (5. Kg1! keeps White ahead.)'),
      step('h4e4', 'Qxe4!', 'DOUBLE FORK! Attacks both the e5 Knight AND the h1 Rook!')
    ]
  },
  {
    id: 'secret-albin-lasker-trap',
    eco: 'D08',
    name: 'Albin Countergambit — Lasker Trap',
    category: 'secret',
    isSecret: true,
    secretIndex: 14,
    side: 'b',
    style: 'Secret Underpromotion Trap',
    difficulty: 'Advanced',
    summary: 'The ONLY famous opening trap in chess featuring a Knight underpromotion (7...fxg1=N+!!) on move 7!',
    whitePlan: 'Avoid 4. e3?!—play 4. Nf3! to blockade d4 and safely refute the Albin Countergambit.',
    blackPlan: 'Push 3...d4, check 4...Bb4+, capture 5...dxe3, and after 6. Bxb4?? unleash 6...exf2+ 7. Ke2 fxg1=N+!!',
    trapOrTip: 'SECRET TRAP #14: Why promote to a KNIGHT instead of a Queen?! Because 7...fxg1=N+! is CHECK—so White has NO time to take Black’s Queen on d8!',
    moves: [
      step('d2d4', 'd4', 'Queen’s pawn.'),
      step('d7d5', 'd5', 'Central reply.'),
      step('c2c4', 'c4', 'Queen’s Gambit.'),
      step('e7e5', 'e5!?', 'Albin Countergambit—strikes back right away!'),
      step('d4e5', 'dxe5', 'White accepts.'),
      step('d5d4', 'd4', 'Wedges a nasty pawn deep into White’s camp.'),
      step('e2e3', 'e3?', 'Walks straight into the Lasker Trap! (4. Nf3! is best.)'),
      step('f8b4', 'Bb4+', 'Check!'),
      step('c1d2', 'Bd2', 'Blocks check—seemingly winning the b4 Bishop.'),
      step('d4e3', 'dxe3!', 'Ignores the b4 Bishop completely!'),
      step('d2b4', 'Bxb4??', 'White takes the "free" Bishop—fatal mistake!'),
      step('e3f2', 'exf2+', 'Check! Forces White’s King to e2 (7. Kxf2?? Qxd1 loses the Queen!).'),
      step('e1e2', 'Ke2', 'Avoids dropping the Queen—or so White thinks...'),
      step('f2g1n', 'fxg1=N+!!', 'THE LASKER UNDERPROMOTION! Knight check keeps the initiative and wins White’s Queen/attack!')
    ]
  },
  {
    id: 'secret-dutch-hopton-trap',
    eco: 'A80',
    name: 'Dutch Defense — Hopton Bishop Trap',
    category: 'secret',
    isSecret: true,
    secretIndex: 15,
    side: 'w',
    style: 'Secret 6-Move Queen Mate',
    difficulty: 'Beginner',
    summary: 'White lets Black "trap" the g3 Bishop with ...h6, ...g5, ...f4—then drops 5. e3! and checkmates with 6. Qh5#!',
    whitePlan: 'Play 2. Bg5! provoking ...h6/...g5/...f4?, then play 5. e3!—if Black takes 5...fxg3??, 6. Qh5# is instant mate!',
    blackPlan: 'NEVER chase the Bishop with ...g5/...f4! Play 2...Nf6 or 2...g6 3...Bg7 to keep the kingside safe.',
    trapOrTip: 'SECRET TRAP #15: Even if Black spots 6. Qh5# and plays 5...h5, White still crushes with 6. Bd3! threatening Bg6#!',
    moves: [
      step('d2d4', 'd4', 'Queen’s pawn.'),
      step('f7f5', 'f5', 'Dutch Defense—weakens the e8–h5 diagonal slightly.'),
      step('c1g5', 'Bg5!', 'Hopton Attack—baits Black into chasing the Bishop!'),
      step('h7h6', 'h6', 'Kicks the Bishop.'),
      step('g5h4', 'Bh4', 'Retreats patiently.'),
      step('g7g5', 'g5?', 'Overextends—weakening the kingside fatally!'),
      step('h4g3', 'Bg3', 'Invites ...f4 to "trap" the Bishop.'),
      step('f5f4', 'f4??', 'Black thinks the Bishop is trapped!'),
      step('e2e3', 'e3!!', 'IGNORES THE BISHOP—opens the Queen’s lethal diagonal to h5!'),
      step('f4g3', 'fxg3??', 'Black greedily grabs the "trapped" Bishop...'),
      step('d1h5', 'Qh5#', 'CHECKMATE IN 6 MOVES!')
    ]
  },
  {
    id: 'secret-caro-kann-smothered',
    eco: 'B15',
    name: 'Caro-Kann — Smothered Mate Trap (Nd6#)',
    category: 'secret',
    isSecret: true,
    secretIndex: 16,
    side: 'w',
    style: 'Secret 6-Move Smothered Mate',
    difficulty: 'Beginner',
    summary: 'The fastest viral trap against the Caro-Kann: 5. Qe2! pins e7—and the natural 5...Nbd7?? walks into 6. Nd6#!',
    whitePlan: 'After 4. Nxe4 Nf6 (or 4...Nd7), play 5. Qe2!—if Black blindly plays the other Knight to d7/f6, deliver 6. Nd6#!',
    blackPlan: 'Spot 5. Qe2! immediately and play 5...Nxe4 6. Qxe4 Nf6 (or 5...e6!) to break the pin completely.',
    trapOrTip: 'SECRET TRAP #16: Black’s e7 pawn CANNOT capture on d6 because White’s Queen on e2 pins it straight to Black’s King!',
    moves: [
      step('e2e4', 'e4', 'King’s pawn.'),
      step('c7c6', 'c6', 'Caro-Kann Defense.'),
      step('d2d4', 'd4', 'Takes center.'),
      step('d7d5', 'd5', 'Strikes e4.'),
      step('b1c3', 'Nc3', 'Defends e4.'),
      step('d5e4', 'dxe4', 'Black captures.'),
      step('c3e4', 'Nxe4', 'Centralizes the Knight.'),
      step('g8f6', 'Nf6', 'Develops the Knight (4...Nd7 5. Qe2 Ngf6 reaches the exact same trap!).'),
      step('d1e2', 'Qe2!', 'SNEAKY PIN! Pins e7 to Black’s King while setting up Nd6#!'),
      step('b8d7', 'Nbd7??', 'Natural development blunder—blocks the King’s d7 escape AND the Queen’s view of d6!'),
      step('e4d6', 'Nd6#', 'SMOTHERED CHECKMATE IN 6 MOVES!')
    ]
  }
];

/* ============================================================================
 * Secret Counter-Every-Opening Refutation Vault (Covers ALL 79 Openings!)
 * ============================================================================ */
function makeCounter(counterName, counterSide, whyItCrushes, blunderToAvoid, moves) {
  return { counterName, counterSide, whyItCrushes, blunderToAvoid, moves };
}

export const OPENING_COUNTERS = {
  /* ---- Counters for 1. e4 Open Games (12) ---- */
  'italian-giuoco-piano': makeCounter(
    'Two Knights Active Counter (3...Nf6!)',
    'b',
    'Instead of passively mirroring with 3...Bc5, hit e4 immediately with 3...Nf6! and meet 4. d3 with ...Bc5 / ...d5 to seize equal central control.',
    'Do not allow White a free c3 + d4 pawn roller without contesting e4 or d4.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Black claims center.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends e5.'),
      step('f1c4', 'Bc4', 'Italian Game.'),
      step('g8f6', 'Nf6!', 'COUNTER: Attacks e4 immediately to disrupt White’s calm c3+d4 build.'),
      step('d2d3', 'd3', 'White defends e4.'),
      step('f8c5', 'Bc5', 'Black activates cleanly and prepares ...d6 / ...O-O / ...Na5.')
    ]
  ),
  'italian-fried-liver': makeCounter(
    'Polerio Defense (5...Na5!)',
    'b',
    'NEVER take on d5 with the Knight! Kick White’s c4 Bishop with 5...Na5!, then harass White’s pieces with ...h6 and ...e4 for a winning initiative.',
    '5...Nxd5?? walks straight into 6. Nxf7! Kxf7 7. Qf3+!',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Classical reply.'),
      step('g1f3', 'Nf3', 'Attacks e5.'),
      step('b8c6', 'Nc6', 'Defends e5.'),
      step('f1c4', 'Bc4', 'Targets f7.'),
      step('g8f6', 'Nf6', 'Two Knights.'),
      step('f3g5', 'Ng5', 'Fried Liver threat.'),
      step('d7d5', 'd5', 'Blocks diagonal.'),
      step('e4d5', 'exd5', 'White captures.'),
      step('c6a5', 'Na5!!', 'KILLER COUNTER: Sidesteps Fried Liver, attacks Bc4, and grabs huge initiative!'),
      step('c4b5', 'Bb5+', 'White checks.'),
      step('c7c6', 'c6', 'Forces White onto the back foot with ...h6 and ...e4 coming!')
    ]
  ),
  'ruy-lopez': makeCounter(
    'Berlin Wall / Morphy Active Counter (3...a6 4. Ba4 Nf6 5. O-O Be7)',
    'b',
    'Meet the Ruy Lopez by grabbing queenside space with ...a6 + ...b5 (or trading Queens cleanly via 3...Nf6 4. O-O Nxe4 Berlin Defense) to neutralize White’s pressure.',
    'Do not leave e5 hanging after ...a6 if White hasn’t castled, and watch for Re1 + Bxc6 tactics.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Symmetrical reply.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends e5.'),
      step('f1b5', 'Bb5', 'Ruy Lopez.'),
      step('g8f6', 'Nf6!', 'COUNTER: Berlin Defense—counterattacks e4 immediately!'),
      step('e1g1', 'O-O', 'White castles.'),
      step('f6e4', 'Nxe4!', 'Snatches the central pawn to force an ultra-solid endgame or active play.')
    ]
  ),
  'scotch-game': makeCounter(
    'Classical 4...Bc5! & 4...Nf6 Pressure',
    'b',
    'Develop with tempo immediately! 4...Bc5 forces White’s d4 Knight to decide, and 4...Nf6 attacks e4 straight away.',
    'Avoid 4...Nxd4? 5. Qxd4 which gives White a monster centralized Queen with zero targets.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Classical reply.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends e5.'),
      step('d2d4', 'd4', 'Scotch Game.'),
      step('e5d4', 'exd4', 'Black captures.'),
      step('f3d4', 'Nxd4', 'White centralizes.'),
      step('g8f6', 'Nf6!', 'COUNTER: Immediately pressures e4 so White cannot consolidate freely!'),
      step('b1c3', 'Nc3', 'White defends e4.'),
      step('f8b4', 'Bb4!', 'Pins the defender of e4—Black gets awesome active counterplay!')
    ]
  ),
  'vienna-game': makeCounter(
    'Central Counterstrike (3...d5!)',
    'b',
    'Meet the Vienna Gambit (3. f4) with the classic central blow 3...d5!—completely shutting down White’s kingside attack and planting a monster Knight on e4.',
    'NEVER take 3...exf4? (4. e5! kicks your Knight back to g8 and gives White a crushing center).',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Classical reply.'),
      step('b1c3', 'Nc3', 'Vienna Game.'),
      step('g8f6', 'Nf6', 'Best setup.'),
      step('f2f4', 'f4', 'Vienna Gambit.'),
      step('d7d5', 'd5!!', 'KILLER COUNTER: Strikes the center instead of falling for 3...exf4?.'),
      step('f4e5', 'fxe5', 'White takes e5.'),
      step('f6e4', 'Nxe4!', 'Black dominates the center with ...Bb4/...Qh4+ ideas!')
    ]
  ),
  'kings-gambit': makeCounter(
    'Falkbeer Countergambit (2...d5!)',
    'b',
    'Turn the tables on King’s Gambit attackers! Instead of defending passively after 2...exf4, smash the center with 2...d5! and punish White’s weakened kingside.',
    'Avoid grabbing 2...exf4 and forgetting to guard h4/f7—2...d5! steals the initiative right back.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Classical reply.'),
      step('f2f4', 'f4', 'King’s Gambit.'),
      step('d7d5', 'd5!!', 'KILLER COUNTER: Falkbeer Countergambit—counters in the center immediately!'),
      step('e4d5', 'exd5', 'White takes d5.'),
      step('e5e4', 'e4!', 'Cramps White’s kingside development and opens deadly lines!')
    ]
  ),
  'bishops-opening': makeCounter(
    'Berlin Counter-Attack (2...Nf6 + 3...c6 + ...d5)',
    'b',
    'Attack e4 right away with 2...Nf6, prepare ...c6 and ...d5, and seize the entire center before White can launch f4.',
    'Avoid mirroring passively with 2...Bc5 when 2...Nf6 immediately takes the initiative.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Central reply.'),
      step('f1c4', 'Bc4', 'Bishop’s Opening.'),
      step('g8f6', 'Nf6!', 'COUNTER: Attacks e4 with tempo.'),
      step('d2d3', 'd3', 'White defends e4.'),
      step('c7c6', 'c6!', 'Prepares an immediate ...d5 central takeover.'),
      step('g1f3', 'Nf3', 'White develops.'),
      step('d7d5', 'd5!', 'Black seizes the center with tempo against White’s Bishop!')
    ]
  ),
  'four-knights-game': makeCounter(
    'Rubinstein Counter-Gambit (4...Nd4!)',
    'b',
    'Break symmetry immediately with 4...Nd4!—escaping boring draws and seizing the Bishop pair or massive central activity.',
    'Do not fear 5. Nxe5 Qe7 6. Nf3 Nxb5 7. Nxb5 Qxe4+—Black wins the pawn right back with a great game!',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Classical reply.'),
      step('g1f3', 'Nf3', 'Develops.'),
      step('b8c6', 'Nc6', 'Defends.'),
      step('b1c3', 'Nc3', 'Three Knights.'),
      step('g8f6', 'Nf6', 'Four Knights.'),
      step('f1b5', 'Bb5', 'Spanish Four Knights.'),
      step('c6d4', 'Nd4!', 'COUNTER: Breaks symmetry and fights for the Bishop pair!')
    ]
  ),
  'petroff-defense': makeCounter(
    'Nimzowitsch Attack (3. Nxe5 d6 4. Nf3 Nxe4 5. Nc3!)',
    'w',
    'Trade off Black’s annoying e4 Knight right away with 5. Nc3!, castle queenside (Be3/Qd2/O-O-O), and launch a fierce kingside attack!',
    'Avoid playing passively and letting Black trade into a dead-even symmetrical endgame.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Central reply.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('g8f6', 'Nf6', 'Petroff Defense.'),
      step('f3e5', 'Nxe5', 'White captures.'),
      step('d7d6', 'd6', 'Kicks Knight.'),
      step('e5f3', 'Nf3', 'Retreats.'),
      step('f6e4', 'Nxe4', 'Black recaptures.'),
      step('b1c3', 'Nc3!', 'KILLER COUNTER: Immediately challenges e4 to launch Be3 + Qd2 + O-O-O!')
    ]
  ),
  'philidor-defense': makeCounter(
    'Immediate Space Crush (3. d4! + Bc4 + Nc3)',
    'w',
    'Punish Black’s passive 2...d6 immediately with 3. d4!—claiming huge central space and faster piece development on every rank.',
    'Never hesitate with 3. d3?—grab the full center with 3. d4! immediately.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Central reply.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('d7d6', 'd6', 'Philidor Defense.'),
      step('d2d4', 'd4!', 'COUNTER: Immediately grabs space and forces Black onto the defensive.'),
      step('e5d4', 'exd4', 'Black yields the center.'),
      step('f3d4', 'Nxd4', 'White commands open lines and fast development.')
    ]
  ),
  'evans-gambit': makeCounter(
    'Declined Calmly (4...Bb6!) — Zero Attack for White',
    'b',
    'Frustrate Evans Gambit fanatics by simply declining with 4...Bb6!—White’s b4 pawn becomes overextended and Black develops smoothly with zero risk!',
    'Accepting 4...Bxb4 without knowing exact theory lets White build a massive d4 center with free tempi.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Central reply.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends e5.'),
      step('f1c4', 'Bc4', 'Italian Game.'),
      step('f8c5', 'Bc5', 'Giuoco Piano.'),
      step('b2b4', 'b4', 'Evans Gambit.'),
      step('c5b6', 'Bb6!!', 'KILLER COUNTER: Declines cleanly—White gets zero tempo and a loose queenside!')
    ]
  ),
  'ponziani-opening': makeCounter(
    'Immediate Central Strike (3...Nf6! / 3...d5!)',
    'b',
    'Because White’s c3 pawn blocks the b1 Knight from c3, hit e4 immediately with 3...Nf6! (or 3...d5!) to exploit the awkward Knight.',
    'Avoid 3...Bc5? which hands White a free 4. d4! with tempo.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Classical reply.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends e5.'),
      step('c2c3', 'c3', 'Ponziani Opening.'),
      step('d7d5', 'd5!!', 'KILLER COUNTER: Immediately blasts open the center while c3 blocks White’s Knight!'),
      step('d1a4', 'Qa4', 'White pins c6.'),
      step('f7f6', 'f6!', 'Solidly holds e5—Black gets easy, active piece play.')
    ]
  ),

  /* ---- Counters for 1. e4 Semi-Open Games (13) ---- */
  'sicilian-najdorf': makeCounter(
    'English Attack (Be3 + f3 + Qd2 + O-O-O)',
    'w',
    'The cleanest, deadliest weapon against the Najdorf: lock down g4 with f3, castle queenside, and hurl g4–g5–h4 right at Black’s King!',
    'Do not let Black play ...d5 freely—control d5 with Nc3 and Be3 before launching g4.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('c7c5', 'c5', 'Sicilian.'),
      step('g1f3', 'Nf3', 'Develops.'),
      step('d7d6', 'd6', 'Najdorf setup.'),
      step('d2d4', 'd4', 'Opens center.'),
      step('c5d4', 'cxd4', 'Trades.'),
      step('f3d4', 'Nxd4', 'Centralizes.'),
      step('g8f6', 'Nf6', 'Hits e4.'),
      step('b1c3', 'Nc3', 'Defends e4.'),
      step('a7a6', 'a6', 'Najdorf.'),
      step('c1e3', 'Be3!', 'KILLER COUNTER: Starts the English Attack (f3, Qd2, O-O-O, g4–h4)!')
    ]
  ),
  'sicilian-dragon': makeCounter(
    'Yugoslav Attack (Be3 + f3 + Qd2 + O-O-O + Bh6)',
    'w',
    'Play Be3, f3, Qd2, O-O-O, then trade off Black’s prized Dragon Bishop with Bh6 and tear open the h-file with h4–h5!',
    'Play f3 before Qd2/Bc4 so Black can never jump ...Ng4 to trade off your dark-squared Bishop!',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('c7c5', 'c5', 'Sicilian.'),
      step('g1f3', 'Nf3', 'Develops.'),
      step('d7d6', 'd6', 'Controls e5.'),
      step('d2d4', 'd4', 'Opens center.'),
      step('c5d4', 'cxd4', 'Trades.'),
      step('f3d4', 'Nxd4', 'Centralizes.'),
      step('g8f6', 'Nf6', 'Hits e4.'),
      step('b1c3', 'Nc3', 'Defends e4.'),
      step('g7g6', 'g6', 'Dragon Variation.'),
      step('c1e3', 'Be3!', 'KILLER COUNTER: Yugoslav Attack—next up: f3, Qd2, O-O-O, Bh6, and h4–h5!')
    ]
  ),
  'sicilian-alapin': makeCounter(
    'Direct 2...d5! Equalizer',
    'b',
    'Meet 2. c3 head-on with 2...d5!—preventing White from ever building a comfortable c3+d4 center and seizing rapid piece activity.',
    'Do not let White play d4 unchallenged with slow moves like 2...e6? 3. d4 without contesting the center.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('c7c5', 'c5', 'Sicilian.'),
      step('c2c3', 'c3', 'Alapin Sicilian.'),
      step('d7d5', 'd5!!', 'KILLER COUNTER: Immediately stops White’s ideal center!'),
      step('e4d5', 'exd5', 'White captures.'),
      step('d8d5', 'Qxd5', 'Notice Nc3 is BLOCKED by White’s own c3 pawn—Black’s Queen sits safely in the center!')
    ]
  ),
  'sicilian-closed': makeCounter(
    'Queenside Avalanche (c5 + Nc6 + g6 + Bg7 + d6 + Rb8 + b5)',
    'b',
    'Outrace White’s slow kingside build by storming the queenside with ...d6, ...e6, ...Rb8, and ...b5–b4 to shred White’s Nc3!',
    'Don’t neglect central control—...e6 + ...Nge7 covers d5 tightly while ...b5 rolls forward.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('c7c5', 'c5', 'Sicilian.'),
      step('b1c3', 'Nc3', 'Closed Sicilian.'),
      step('b8c6', 'Nc6', 'Controls d4.'),
      step('g2g3', 'g3', 'Prepares Bg2.'),
      step('g7g6', 'g6', 'Matches the fianchetto.'),
      step('f1g2', 'Bg2', 'White develops.'),
      step('f8g7', 'Bg7!', 'COUNTER: Dominates the long diagonal before launching ...d6 + ...Rb8 + ...b5!')
    ]
  ),
  'sicilian-rossolimo': makeCounter(
    'Fianchetto & Bishop Pair Counter (3...g6 4. Bxc6 dxc6)',
    'b',
    'Welcome 4. Bxc6 by recapturing 4...dxc6 (or 4...bxc6)—your light-squared Bishop is instantly freed and the Bishop pair dominates the open board!',
    'Avoid playing 3...Nd4? without preparation—3...g6 + ...Bg7 is super resilient and dynamic.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('c7c5', 'c5', 'Sicilian.'),
      step('g1f3', 'Nf3', 'Develops.'),
      step('b8c6', 'Nc6', 'Hits d4.'),
      step('f1b5', 'Bb5', 'Rossolimo.'),
      step('g7g6', 'g6!', 'COUNTER: Prepares ...Bg7 and welcomes Bxc6 for the Bishop pair.'),
      step('b5c6', 'Bxc6', 'White doubles pawns.'),
      step('d7c6', 'dxc6!', 'Opens the d-file AND frees Black’s c8 Bishop immediately!')
    ]
  ),
  'french-defense': makeCounter(
    'Tarrasch Squeeze (3. Nd2!) — Zero Pins & Smooth Attack',
    'w',
    '3. Nd2! defends e4 without allowing Black’s annoying ...Bb4 pin (Winawer) AND keeps c3 available to fortify d4 against ...c5!',
    'Avoid letting Black trade off your light-squared Bishop carelessly while d4 is under fire.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e6', 'e6', 'French Defense.'),
      step('d2d4', 'd4', 'Takes center.'),
      step('d7d5', 'd5', 'Hits e4.'),
      step('b1d2', 'Nd2!', 'KILLER COUNTER: Sidesteps the Winawer pin and keeps c3 ready to anchor d4!'),
      step('c7c5', 'c5', 'Black strikes.'),
      step('e4d5', 'exd5', 'White isolates Black’s d-pawn or seizes smooth piece play.')
    ]
  ),
  'french-advance': makeCounter(
    'Relentless d4 Demolition (3...c5! 4. c3 Nc6 5. Nf3 Qb6!)',
    'b',
    'Pile every piece onto White’s d4 pawn chain base: 3...c5, 4...Nc6, 5...Qb6, and ...Nh6-f5 until White’s center collapses!',
    'Never block your c-pawn with ...Nc6 before pushing ...c5!',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e6', 'e6', 'French Defense.'),
      step('d2d4', 'd4', 'Takes center.'),
      step('d7d5', 'd5', 'Hits e4.'),
      step('e4e5', 'e5', 'Advance French.'),
      step('c7c5', 'c5!', 'COUNTER: Immediately attacks the d4 base!'),
      step('c2c3', 'c3', 'Defends d4.'),
      step('b8c6', 'Nc6', 'Second attacker on d4.'),
      step('g1f3', 'Nf3', 'Second defender.'),
      step('d8b6', 'Qb6!!', 'Third attacker on d4 AND eyes b2—maximum pressure!')
    ]
  ),
  'caro-kann-defense': makeCounter(
    'Two Knights Attack (2. Nc3 d5 3. Nf3!)',
    'w',
    'Bypass heavy Caro-Kann mainlines with 2. Nc3 + 3. Nf3!—gaining rapid development, annoying h3/g4 Bishop chases, and sharp attacking chances!',
    'Don’t push carelessly without protecting d4—keep e4/d4 flexible while developing fast.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('c7c6', 'c6', 'Caro-Kann.'),
      step('b1c3', 'Nc3', 'Two Knights setup.'),
      step('d7d5', 'd5', 'Black pushes d5.'),
      step('g1f3', 'Nf3!', 'KILLER COUNTER: Forces Black to declare intentions while White develops at top speed!'),
      step('c8g4', 'Bg4', 'Black pins.'),
      step('h2h3', 'h3!', 'Wins the Bishop pair or pushes Black back!')
    ]
  ),
  'caro-kann-advance': makeCounter(
    'Tal Attack (4. h4!) — Trapping the f5 Bishop',
    'w',
    'Punish 3...Bf5 immediately with 4. h4!—threatening g4 + h5 to trap Black’s prized Bishop on the spot!',
    'Make sure to follow up with Bd3/Nge2/Nf4 once Black creates a hole with ...h6 or ...h5.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('c7c6', 'c6', 'Caro-Kann.'),
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Challenges e4.'),
      step('e4e5', 'e5', 'Advance.'),
      step('c8f5', 'Bf5', 'Black frees the Bishop.'),
      step('h2h4', 'h4!!', 'KILLER COUNTER: Tal Variation—threatens g4 + h5 to trap Black’s Bishop immediately!')
    ]
  ),
  'scandinavian-defense': makeCounter(
    'Tempo Blitz (2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6 5. Nf3)',
    'w',
    'Every developing move comes with threats against Black’s exposed Queen: Nc3, d4, Nf3, Bd2, and Bc4 leave White miles ahead in development!',
    'Never ignore Black’s ...Bg4/c6 setup—put Bd2 on the diagonal to threaten devastating discovered attacks like Nd5!',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('d7d5', 'd5', 'Scandinavian.'),
      step('e4d5', 'exd5', 'White captures.'),
      step('d8d5', 'Qxd5', 'Queen enters early.'),
      step('b1c3', 'Nc3!', 'Tempo #1 on the Queen.'),
      step('d5a5', 'Qa5', 'Queen retreats.'),
      step('d2d4', 'd4!', 'Seizes center while opening Bd2 discovered-attack threats!'),
      step('g8f6', 'Nf6', 'Black develops.'),
      step('g1f3', 'Nf3!', 'Smooth lead in development—Bc4 + Bd2 + O-O next!')
    ]
  ),
  'pirc-defense': makeCounter(
    'Austrian Attack (4. f4!)',
    'w',
    'Take EVERY square Black gives you! Put pawns on e4, d4, and f4, develop Nf3 + Bd3, and smash straight through the center with e5!',
    'Castle safely and keep d4 protected before blasting open e5.',
    [
      step('e2e4', 'e4', 'Center.'),
      step('d7d6', 'd6', 'Pirc Defense.'),
      step('d2d4', 'd4', 'Center.'),
      step('g8f6', 'Nf6', 'Attacks e4.'),
      step('b1c3', 'Nc3', 'Defends e4.'),
      step('g7g6', 'g6', 'Fianchetto prep.'),
      step('f2f4', 'f4!!', 'KILLER COUNTER: Austrian Attack—prepares Nf3, Bd3, O-O, and a crushing e5 break!')
    ]
  ),
  'alekhine-defense': makeCounter(
    'Modern Solid Squeeze (4. Nf3!)',
    'w',
    'Don’t overextend into Black’s provocation! Keep a rock-solid, spacious center with 2. e5 Nd5 3. d4 d6 4. Nf3!—Black’s pieces stay cramped.',
    'Overpushing with careless f4/c4 pawn grabs without development is exactly what Alekhine players hope for!',
    [
      step('e2e4', 'e4', 'Center.'),
      step('g8f6', 'Nf6', 'Alekhine Defense.'),
      step('e4e5', 'e5', 'Takes space.'),
      step('f6d5', 'Nd5', 'Knight jumps.'),
      step('d2d4', 'd4', 'Center.'),
      step('d7d6', 'd6', 'Black attacks e5.'),
      step('g1f3', 'Nf3!', 'KILLER COUNTER: Modern Variation—keeps a compact, rock-solid space advantage!')
    ]
  ),
  'modern-defense': makeCounter(
    'Classical 150 Attack (Be3 + Qd2 + f3 + Bh6)',
    'w',
    'Punish Black’s slow flank start with e4, d4, Nc3, Be3, Qd2, and Bh6—trading off Black’s beloved g7 Bishop and attacking h5!',
    'Always guard d4 and prevent ...c5 from shattering your center before castling.',
    [
      step('e2e4', 'e4', 'Center.'),
      step('g7g6', 'g6', 'Modern Defense.'),
      step('d2d4', 'd4', 'Full center.'),
      step('f8g7', 'Bg7', 'Long diagonal.'),
      step('b1c3', 'Nc3', 'Develops.'),
      step('d7d6', 'd6', 'Covers e5.'),
      step('c1e3', 'Be3!', 'KILLER COUNTER: 150 Attack—Qd2 + Bh6 + h4 coming straight at Black’s kingside!')
    ]
  ),

  /* ---- Counters for 1. d4 & Indian Defenses (18) ---- */
  'queens-gambit-declined': makeCounter(
    'Exchange Variation Minority Attack (cxd5 + Bg5 + Rb1 + b4-b5)',
    'w',
    'Clarify the center with cxd5 exd5, develop Bg5/e3/Bd3/Nge2, then march b4–b5 to create a permanent weak c6/d5 pawn target!',
    'Keep Nge2 (instead of Nf3) so f3 + e4 remains a deadly second plan!',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Symmetrical.'),
      step('c2c4', 'c4', 'Queen’s Gambit.'),
      step('e7e6', 'e6', 'QGD.'),
      step('b1c3', 'Nc3', 'Pressures d5.'),
      step('g8f6', 'Nf6', 'Defends d5.'),
      step('c4d5', 'cxd5!', 'COUNTER: Carlsbad Exchange—sets up the unstoppable b4–b5 minority attack!'),
      step('e6d5', 'exd5', 'Recaptures.'),
      step('c1g5', 'Bg5!', 'Pins f6 and dominates the queenside.')
    ]
  ),
  'queens-gambit-accepted': makeCounter(
    'Central Takeover (3. e4!)',
    'w',
    'If Black yields the center on move 2, seize it IMMEDIATELY with 3. e4!—gaining a monstrous d4+e4 pawn duo and recapturing c4 with tempo!',
    'Meet 3...e5 or 3...c5 cleanly with 4. Nf3 to keep a huge lead in piece activity.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Central reply.'),
      step('c2c4', 'c4', 'Queen’s Gambit.'),
      step('d5c4', 'dxc4', 'QGA.'),
      step('e2e4', 'e4!!', 'KILLER COUNTER: Grabs the full two-pawn center immediately!'),
      step('g8f6', 'Nf6', 'Black counterattacks e4.'),
      step('e4e5', 'e5!', 'Gains massive space and regains c4 on White’s terms!')
    ]
  ),
  'slav-defense': makeCounter(
    'Exchange Symmetry Breaker / Slow Slav (4. e3 Bf5 5. Nc3)',
    'w',
    'Meet 4...Bf5 with 5. Nc3 e6 6. Nh4! to hunt down Black’s proud light-squared Bishop and claim the Bishop pair!',
    'Watch out for ...dxc4 + ...b5—playing e3/a4 stops Black from keeping the c4 pawn.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Central reply.'),
      step('c2c4', 'c4', 'Queen’s Gambit.'),
      step('c7c6', 'c6', 'Slav Defense.'),
      step('g1f3', 'Nf3', 'Develops.'),
      step('g8f6', 'Nf6', 'Controls e4.'),
      step('b1c3', 'Nc3', 'Adds pressure.'),
      step('d5c4', 'dxc4', 'Black takes.'),
      step('a2a4', 'a4!', 'KILLER COUNTER: Permanently stops ...b5 so White regains c4 with a strong center!')
    ]
  ),
  'london-system': makeCounter(
    'Anti-London c5 + Qb6 Strike!',
    'b',
    'London players hate early queenside pressure! Play ...c5 + ...Nc6 + ...Qb6! to hammer BOTH d4 AND the unguarded b2 pawn the instant White plays Bf4!',
    'Never play passively with ...e6/...Be7 without ...c5—attack the empty b2 square left behind by Bf4!',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Central reply.'),
      step('c1f4', 'Bf4', 'London System—leaves b2 undefended!'),
      step('c7c5', 'c5!', 'COUNTER: Immediately strikes d4.'),
      step('e2e3', 'e3', 'White builds the pyramid.'),
      step('b8c6', 'Nc6', 'Adds pressure to d4.'),
      step('c2c3', 'c3', 'Completes triangle.'),
      step('d8b6', 'Qb6!!', 'KILLER COUNTER: Attacks b2 immediately, forcing White into awkward defense!')
    ]
  ),
  'kings-indian-defense': makeCounter(
    'Sämisch Fortress (5. f3! + Be3 + Qd2 + O-O-O)',
    'w',
    'Cement e4 solidly with 5. f3!—stopping ...Ng4 completely, denying Black’s kingside play, and preparing Be3 + Qd2 + g4–h4!',
    'Don’t let Black open the f-file for free—keep your center rock-solid with f3 and strike first.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('g8f6', 'Nf6', 'Indian start.'),
      step('c2c4', 'c4', 'Space.'),
      step('g7g6', 'g6', 'KID setup.'),
      step('b1c3', 'Nc3', 'Develops.'),
      step('f8g7', 'Bg7', 'Fianchetto.'),
      step('e2e4', 'e4', 'Full center.'),
      step('d7d6', 'd6', 'KID.'),
      step('f2f3', 'f3!!', 'KILLER COUNTER: Sämisch Variation—blocks ...Ng4 and prepares Be3/Qd2/g4!')
    ]
  ),
  'nimzo-indian-defense': makeCounter(
    'Classical 4. Qc2! (Zero Doubled Pawns + Bishop Pair)',
    'w',
    '4. Qc2! defends c3 with the Queen so if Black takes ...Bxc3+, White recaptures Qxc3 with zero pawn weaknesses AND the Bishop pair!',
    'Avoid letting Black blockade c4 while your pieces lag behind—fight for e4 cleanly.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('g8f6', 'Nf6', 'Indian.'),
      step('c2c4', 'c4', 'Space.'),
      step('e7e6', 'e6', 'Flexible.'),
      step('b1c3', 'Nc3', 'Develops.'),
      step('f8b4', 'Bb4', 'Nimzo-Indian pin.'),
      step('d1c2', 'Qc2!', 'KILLER COUNTER: Defends c3 cleanly to preserve structure & threaten e4!')
    ]
  ),
  'queens-indian-defense': makeCounter(
    'Fianchetto Neutralizer (4. g3 Ba6 5. b3!)',
    'w',
    'Neutralize Black’s b7 Bishop immediately with 4. g3 + Bg2—leaving White with a lasting space edge and safe King!',
    'Watch for 4...Ba6 attacking c4—answer calmly with 5. b3 or 5. Nbd2.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('g8f6', 'Nf6', 'Indian.'),
      step('c2c4', 'c4', 'Space.'),
      step('e7e6', 'e6', 'Flexible.'),
      step('g1f3', 'Nf3', 'Develops.'),
      step('b7b6', 'b6', 'QID.'),
      step('g2g3', 'g3!', 'COUNTER: Prepares Bg2 to dominate the long diagonal.'),
      step('c8b7', 'Bb7', 'Black fianchettoes.'),
      step('f1g2', 'Bg2!', 'Completely neutralizes Black’s Bishop while White keeps more space!')
    ]
  ),
  'grunfeld-defense': makeCounter(
    'Russian System (5. e4 Nxc3 6. bxc3 Bg7 7. Nf3 + Rb1/Qb3)',
    'w',
    'Embrace the giant center! Play 5. e4 Nxc3 6. bxc3 Bg7 7. Nf3 c5 8. Rb1!—dodging the g7 x-ray and keeping a monstrous central steamroller!',
    'Get your Rook off a1 early (Rb1!) so Black’s g7 Bishop never wins an exchange on a1.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('g8f6', 'Nf6', 'Indian.'),
      step('c2c4', 'c4', 'Space.'),
      step('g7g6', 'g6', 'Prepares Bg7.'),
      step('b1c3', 'Nc3', 'Develops.'),
      step('d7d5', 'd5', 'Grünfeld.'),
      step('c4d5', 'cxd5', 'Exchange.'),
      step('f6d5', 'Nxd5', 'Recaptures.'),
      step('e2e4', 'e4!', 'KILLER COUNTER: Builds a huge central pawn phalanx with tempo!'),
      step('d5c3', 'Nxc3', 'Black trades.'),
      step('b2c3', 'bxc3', 'Rock-solid center—Nf3 + Be2/Bc4 + Rb1 next!')
    ]
  ),
  'benoni-defense': makeCounter(
    'Taimanov Flick-Knife Attack (f4 + Bb5+!)',
    'w',
    'Punish Black’s cramped setup before ...b5 ever arrives: play e4, f4, and Bb5+! to force awkward blocks and blast open e5!',
    'Don’t play passively—White’s central e4–e5 break is much faster than Black’s ...b5!',
    [
      step('d2d4', 'd4', 'Center.'),
      step('g8f6', 'Nf6', 'Indian.'),
      step('c2c4', 'c4', 'Space.'),
      step('c7c5', 'c5', 'Benoni.'),
      step('d4d5', 'd5', 'Space grab.'),
      step('e7e6', 'e6', 'Attacks d5.'),
      step('b1c3', 'Nc3', 'Develops.'),
      step('e6d5', 'exd5', 'Trades.'),
      step('c4d5', 'cxd5', 'Benoni structure.'),
      step('d7d6', 'd6', 'Stops e5.'),
      step('e2e4', 'e4!', 'COUNTER: Takes massive central space—f4 + Bb5+ + e5 coming!')
    ]
  ),
  'catalan-opening': makeCounter(
    'Closed Catalan Fortress (4...Be7 5. Nf3 O-O 6. O-O c6!)',
    'b',
    'Blunt White’s monster g2 Bishop by placing a rock-solid pawn chain on d5 + c6, tucking your King safely away, and freeing with ...b6 + ...Bb7!',
    'Never open the h1–a8 diagonal carelessly while your a8 Rook is unguarded!',
    [
      step('d2d4', 'd4', 'Center.'),
      step('g8f6', 'Nf6', 'Indian.'),
      step('c2c4', 'c4', 'Space.'),
      step('e7e6', 'e6', 'Solid.'),
      step('g2g3', 'g3', 'Catalan.'),
      step('d7d5', 'd5', 'Center.'),
      step('f1g2', 'Bg2', 'Catalan Bishop.'),
      step('f8e7', 'Be7', 'Prepares fast castling.'),
      step('g1f3', 'Nf3', 'White develops.'),
      step('e8g8', 'O-O', 'King is safe.'),
      step('e1g1', 'O-O', 'White castles.'),
      step('c7c6', 'c6!', 'KILLER COUNTER: Builds a brick wall shutting down White’s g2 Bishop!')
    ]
  ),
  'dutch-defense': makeCounter(
    'Staunton Gambit (2. e4!)',
    'w',
    'Exploit the weaknesses created by 1...f5 immediately! 2. e4! fxe4 3. Nc3 Nf6 4. Bg5 gives White blazing development against Black’s exposed King!',
    'Alternatively, 2. Bg5! (Hopton Attack) immediately tests the weakened e8–h5 diagonal.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('f7f5', 'f5', 'Dutch Defense.'),
      step('e2e4', 'e4!!', 'KILLER COUNTER: Staunton Gambit—rips open the weakened kingside on move 2!'),
      step('f5e4', 'fxe4', 'Black takes.'),
      step('b1c3', 'Nc3', 'Attacks e4.'),
      step('g8f6', 'Nf6', 'Defends e4.'),
      step('c1g5', 'Bg5!', 'Pins f6 and piles overwhelming pressure onto e4 and Black’s King!')
    ]
  ),
  'trompowsky-attack': makeCounter(
    'Active Center Counter (2...Ne4 3. Bf4 c5!)',
    'b',
    'Kick the Bishop immediately with 2...Ne4 and strike White’s center with 3...c5! + ...Qb6—punishing the missing c1 Bishop on b2!',
    'Never fear 3. h4?—calmly play 3...c5! or 3...d5 to grab the center.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('g8f6', 'Nf6', 'Indian.'),
      step('c1g5', 'Bg5', 'Trompowsky.'),
      step('f6e4', 'Ne4!', 'COUNTER: Chases White’s Bishop with tempo.'),
      step('g5f4', 'Bf4', 'Retreats.'),
      step('c7c5', 'c5!', 'Strikes the center immediately while b2 is unguarded!')
    ]
  ),
  'colle-system': makeCounter(
    'Queenside Pressure + Anti-e4 Clamp (...c5 + ...Nc6 + ...Bg4)',
    'b',
    'Stop White’s dream e4 break by fighting for d4/e4 immediately with ...c5, ...Nc6, and ...Bg4 (or ...Bf5 before ...e6)!',
    'Don’t copy White passively—putting a Bishop on f5 or g4 destroys White’s slow Colle buildup.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Center.'),
      step('g1f3', 'Nf3', 'Develops.'),
      step('g8f6', 'Nf6', 'Develops.'),
      step('e2e3', 'e3', 'Colle System.'),
      step('c7c5', 'c5!', 'COUNTER: Challenges d4 right away.'),
      step('c2c3', 'c3', 'White fortifies.'),
      step('b8c6', 'Nc6', 'Clamps down on e5/d4.'),
      step('f1d3', 'Bd3', 'Aims at h7.'),
      step('c8g4', 'Bg4!', 'Pins f3 and stops White’s smooth e4 break!')
    ]
  ),
  'bogo-indian-defense': makeCounter(
    'Bishop-Pair & Space Squeeze (4. Nbd2!)',
    'w',
    'Block the check with 4. Nbd2! (instead of trading off good Bishops with Bd2)—then kick the Bishop with a3 to claim the Bishop pair and center!',
    'Avoid trading off your c1 Bishop passively when 4. Nbd2 + a3 wins space for free.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('g8f6', 'Nf6', 'Indian.'),
      step('c2c4', 'c4', 'Space.'),
      step('e7e6', 'e6', 'Flexible.'),
      step('g1f3', 'Nf3', 'Develops.'),
      step('f8b4', 'Bb4+', 'Bogo-Indian.'),
      step('b1d2', 'Nbd2!', 'KILLER COUNTER: Prepares a3 to kick the Bishop and keep both Bishops!')
    ]
  ),
  'tarrasch-defense': makeCounter(
    'Rubinstein Fianchetto (cxd5 + g3 + Bg2 vs Isolated d5)',
    'w',
    'Lock Black into an isolated d5 pawn with cxd5 exd5, fianchetto Bg2, blockade d4, and win a clinical positional endgame!',
    'Don’t let Black launch a wild kingside attack—trade pieces cleanly to expose the weak d5 pawn.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Center.'),
      step('c2c4', 'c4', 'Queen’s Gambit.'),
      step('e7e6', 'e6', 'QGD.'),
      step('b1c3', 'Nc3', 'Develops.'),
      step('c7c5', 'c5', 'Tarrasch.'),
      step('c4d5', 'cxd5!', 'COUNTER: Locks in the isolated d5 target!'),
      step('e6d5', 'exd5', 'Isolated pawn created.'),
      step('g1f3', 'Nf3', 'Develops.'),
      step('b8c6', 'Nc6', 'Black develops.'),
      step('g2g3', 'g3!', 'Prepares Bg2 to aim straight at Black’s isolated d5 pawn!')
    ]
  ),
  'chigorin-defense': makeCounter(
    'Central Push & Bishop Pair (3. cxd5 Qxd5 4. e3 + Nc3)',
    'w',
    'Punish 2...Nc6 by trading on d5 immediately, kicking Black’s Queen with Nc3, and building a dominant center with e4!',
    'Keep d4 protected so ...Bg4 pins don’t win your central pawn.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Center.'),
      step('c2c4', 'c4', 'Queen’s Gambit.'),
      step('b8c6', 'Nc6', 'Chigorin Defense.'),
      step('c4d5', 'cxd5!', 'COUNTER: Forces Black’s Queen out early.'),
      step('d8d5', 'Qxd5', 'Queen recaptures.'),
      step('e2e3', 'e3!', 'Protects d4 cleanly—Nc3 next hits Black’s Queen with tempo!')
    ]
  ),
  'semi-slav-defense': makeCounter(
    'Quiet 5. e3 + Qc2 / Bd3 Squeeze',
    'w',
    'Keep everything protected with 5. e3 Nbd7 6. Qc2 (or Bd3), sidestepping chaotic Botvinnik sacrifices while pressing for e4!',
    'If you play 5. Bg5, be ready for the super-sharp 5...dxc4!—5. e3 stays in complete control.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Center.'),
      step('c2c4', 'c4', 'Queen’s Gambit.'),
      step('c7c6', 'c6', 'Slav.'),
      step('g1f3', 'Nf3', 'Develops.'),
      step('g8f6', 'Nf6', 'Develops.'),
      step('b1c3', 'Nc3', 'Develops.'),
      step('e7e6', 'e6', 'Semi-Slav.'),
      step('e2e3', 'e3!', 'COUNTER: Solid Meran setup preparing Bd3/Qc2 and a powerful e4 push!')
    ]
  ),
  'queens-pawn-veresov': makeCounter(
    'Direct 3...Nbd7 + 4...c6 + 5...e5 Strike!',
    'b',
    'Neutralize the Veresov pin easily with ...Nbd7, ...c6, and ...e5 (or ...Bf5), exploiting White’s blocked c-pawn!',
    'Avoid letting White break open e4 uncontested—reinforce e5 with ...Nbd7 or ...Bf5.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Center.'),
      step('b1c3', 'Nc3', 'Veresov.'),
      step('g8f6', 'Nf6', 'Develops.'),
      step('c1g5', 'Bg5', 'Pins f6.'),
      step('c8f5', 'Bf5!', 'COUNTER: Develops outside the pawn chain and clamps down on e4!'),
      step('f2f3', 'f3', 'White still pushes for e4.'),
      step('c7c5', 'c5!', 'Black blasts open the center while White’s King is exposed!')
    ]
  ),

  /* ---- Counters for Flank & Hypermodern Openings (7) ---- */
  'english-opening': makeCounter(
    'Reversed Sicilian Center Grab (1...e5 2. Nc3 Nf6 3. g3 d5!)',
    'b',
    'Don’t let White dominate the long diagonal unchallenged! Strike right in the center with 3...d5! to open lines for both Black Bishops!',
    'Avoid passive moves that let White play Bg2 + e3 + Nge2 + d4 freely.',
    [
      step('c2c4', 'c4', 'English Opening.'),
      step('e7e5', 'e5', 'Claims center.'),
      step('b1c3', 'Nc3', 'Controls d5.'),
      step('g8f6', 'Nf6', 'Develops.'),
      step('g2g3', 'g3', 'Prepares Bg2.'),
      step('d7d5', 'd5!!', 'KILLER COUNTER: Breaks open the center immediately for active piece play!'),
      step('c4d5', 'cxd5', 'White trades.'),
      step('f6d5', 'Nxd5', 'Black dominates the center with fast development.')
    ]
  ),
  'english-symmetrical': makeCounter(
    'Immediate Central Break (3. Nf3 + d4!)',
    'w',
    'Punish Black’s mirror strategy by seizing the center with Nf3 + d4!—turning the game into a super-favorable Open Sicilian with an extra tempo!',
    'Don’t drift symmetrically forever—strike d4 once Black commits to ...Nc6.',
    [
      step('c2c4', 'c4', 'English.'),
      step('c7c5', 'c5', 'Symmetrical.'),
      step('g1f3', 'Nf3', 'Prepares d4.'),
      step('b8c6', 'Nc6', 'Develops.'),
      step('d2d4', 'd4!', 'KILLER COUNTER: Opens the center immediately for active White pieces!'),
      step('c5d4', 'cxd4', 'Trades.'),
      step('f3d4', 'Nxd4', 'White grabs a clear lead in space and activity.')
    ]
  ),
  'reti-opening': makeCounter(
    'Classical Center Clamp (1...d5 2. c4 e6 + ...Nf6 + ...Be7)',
    'b',
    'Hold the d5 center cleanly without overextending—or play 2...d4 3. g3 Nc6 + ...e5! to grab massive central space!',
    'If you push 2...d4, always back it up with ...Nc6 + ...e5 so Bg2 cannot shred your pawns.',
    [
      step('g1f3', 'Nf3', 'Réti.'),
      step('d7d5', 'd5', 'Takes center.'),
      step('c2c4', 'c4', 'Attacks d5.'),
      step('d5d4', 'd4!', 'COUNTER: Claims space immediately.'),
      step('g2g3', 'g3', 'Prepares Bg2.'),
      step('b8c6', 'Nc6', 'Prepares ...e5!'),
      step('f1g2', 'Bg2', 'White fianchettoes.'),
      step('e7e5', 'e5!', 'Black claims a huge, well-defended central fortress!')
    ]
  ),
  'kings-indian-attack': makeCounter(
    'Active Queenside Space & e5 Clamp (...d5 + ...c5 + ...Nc6 + ...e5)',
    'b',
    'Since White plays quietly on the kingside, grab the ENTIRE center with ...d5, ...c5, ...Nc6, and ...e5 before White ever reaches e4!',
    'Never neglect the e5 square—once Black clamps e5, White’s KIA attack stalls completely.',
    [
      step('g1f3', 'Nf3', 'KIA start.'),
      step('d7d5', 'd5', 'Center.'),
      step('g2g3', 'g3', 'Fianchetto prep.'),
      step('c7c5', 'c5!', 'COUNTER: Takes queenside & central space right away.'),
      step('f1g2', 'Bg2', 'Fianchetto.'),
      step('b8c6', 'Nc6', 'Prepares ...e5.'),
      step('e1g1', 'O-O', 'White castles.'),
      step('e7e5', 'e5!!', 'Black seizes a massive, unchallenged central clamp!')
    ]
  ),
  'birds-opening': makeCounter(
    "From's Gambit (1...e5!!)",
    'b',
    'Punish White’s weakened e1–h4 diagonal on MOVE ONE! 1...e5! 2. fxe5 d6 3. exd6 Bxd6 threatens lethal ...Qh4+ mating nets!',
    'As Black, NEVER forget 4. Nf3 stops ...Qh4+—if White plays 4. g3??, ...Qh4+ wins on the spot!',
    [
      step('f2f4', 'f4', "Bird's Opening."),
      step('e7e5', 'e5!!', "KILLER COUNTER: From's Gambit—targets the weakened e1–h4 diagonal immediately!"),
      step('f4e5', 'fxe5', 'White accepts.'),
      step('d7d6', 'd6', 'Opens the dark-squared Bishop.'),
      step('e5d6', 'exd6', 'White captures.'),
      step('f8d6', 'Bxd6!', 'Threatens ...Qh4+! White must walk a tightrope right out of move 3!')
    ]
  ),
  'larsens-opening': makeCounter(
    'Classical Center Takeover (1...e5 2. Bb2 Nc6 + ...Nf6 + ...d5)',
    'b',
    'Take full possession of the center with 1...e5, protect e5 cleanly with ...Nc6 + ...Bd6 (or ...f6), and expand with ...d5!',
    'Always guard e5 before moving your f6 Knight away so Bb2 doesn’t snipe it.',
    [
      step('b2b3', 'b3', "Larsen's Opening."),
      step('e7e5', 'e5!', 'COUNTER: Claims the center immediately.'),
      step('c1b2', 'Bb2', 'Attacks e5.'),
      step('b8c6', 'Nc6', 'Defends e5 cleanly.'),
      step('e2e3', 'e3', 'White prepares Bb5/Nf3.'),
      step('d7d5', 'd5!', 'Black builds a dominant two-pawn center!')
    ]
  ),
  'polish-orangutan': makeCounter(
    'Center Strike (1...e5 2. Bb2 Bxb4?! Avoid—Play 2...d6 or 2...Bxb4 3. Bxe5 Nf6!)',
    'b',
    'Take the center immediately with 1...e5! and after 2. Bb2, simply play 2...Bxb4 3. Bxe5 Nf6! (guarding g7 AND getting a huge lead in development!).',
    'Do NOT play 2...Bxb4 3. Bxe5 and forget g7 is hanging—3...Nf6! defends g7 cleanly with tempo!',
    [
      step('b2b4', 'b4', 'Polish / Orangutan.'),
      step('e7e5', 'e5!', 'COUNTER: Grabs the center and attacks b4.'),
      step('c1b2', 'Bb2', 'Hits e5.'),
      step('f8b4', 'Bxb4!', 'Captures the flank pawn.'),
      step('b2e5', 'Bxe5', 'Attacks g7.'),
      step('g8f6', 'Nf6!', 'Blocks the diagonal to g7 cleanly—Black leads in development and center control!')
    ]
  ),

  /* ---- Counters for Gambits & Traps (9) ---- */
  'scholars-mate-and-refutation': makeCounter(
    'Exact Scholar’s Mate Refutation (2...Nc6! 3...g6! 4...Nf6!)',
    'b',
    'Defend e5 FIRST with 2...Nc6!, THEN kick the Queen with 3...g6!, THEN develop 4...Nf6! blocking f7—Black emerges miles ahead in development!',
    'NEVER play 2...g6?? on move 2 (3. Qxe5+ forks King and h8 Rook!). ALWAYS play 2...Nc6! first!',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Central reply.'),
      step('d1h5', 'Qh5', 'Early Queen threat.'),
      step('b8c6', 'Nc6!!', 'STEP 1: Defends e5 first!'),
      step('f1c4', 'Bc4', 'Threatens Qxf7#.'),
      step('g7g6', 'g6!!', 'STEP 2: Kicks the Queen while e5 is safe!'),
      step('h5f3', 'Qf3', 'Renews Qxf7#.'),
      step('g8f6', 'Nf6!!', 'STEP 3: Blocks f7 completely—next up ...Nd4! forking Queen & c2!')
    ]
  ),
  'smith-morra-gambit': makeCounter(
    'Alapin Declination (3...Nf6!)',
    'b',
    'Ruin every Smith-Morra player’s day on move 3! Simply DECLINE with 3...Nf6!—transposing cleanly into a great Alapin Sicilian with zero attack for White!',
    'Accepting 3...dxc3 gives White the exact open files and tactical playground they studied.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('c7c5', 'c5', 'Sicilian.'),
      step('d2d4', 'd4', 'Central strike.'),
      step('c5d4', 'cxd4', 'Black takes.'),
      step('c2c3', 'c3', 'Smith-Morra Gambit.'),
      step('g8f6', 'Nf6!!', 'KILLER COUNTER: Declines the gambit and attacks e4 immediately!'),
      step('e4e5', 'e5', 'White pushes.'),
      step('f6d5', 'Nd5!', 'Black completely neutralizes the Morra attack with an easy game!')
    ]
  ),
  'stafford-gambit': makeCounter(
    'Ice-Cold Refutation (5. d3! + Be2 + O-O)',
    'w',
    'Deny EVERY Stafford trap with calm solid moves: 5. d3! (defending e4), Be2 (stopping ...Bg4/...Ng4 pins), and O-O—you keep a clean extra pawn!',
    'NEVER play 5. e5 Ne4 6. d3? Bc5! (which unleashes ...Bxf2+ traps!)—play 5. d3! first!',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('e7e5', 'e5', 'Central reply.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('g8f6', 'Nf6', 'Petroff.'),
      step('f3e5', 'Nxe5', 'White takes.'),
      step('b8c6', 'Nc6', 'Stafford Gambit.'),
      step('e5c6', 'Nxc6', 'Trades.'),
      step('d7c6', 'dxc6', 'Opens lines.'),
      step('d2d3', 'd3!!', 'KILLER COUNTER: Solidly defends e4 and shuts down every Stafford trick!'),
      step('f8c5', 'Bc5', 'Black eyes f2.'),
      step('f1e2', 'Be2!', 'Blocks ...Ng4/...Bg4 pins cleanly—O-O next wins easily!')
    ]
  ),
  'englund-gambit': makeCounter(
    'Exact Englund Refutation (5. Bd2! Qxb2 6. Nc3!!)',
    'w',
    'After 4...Qb4+ 5. Bd2 Qxb2, play 6. Nc3!! (NOT 6. Bc3??!)—protecting the a1 Rook with your Queen/Knight and launching Rb1 to crush Black!',
    'NEVER play 6. Bc3?? which walks into 6...Bb4! and 8...Qc1#!',
    [
      step('d2d4', 'd4', 'White opens.'),
      step('e7e5', 'e5', 'Englund Gambit.'),
      step('d4e5', 'dxe5', 'Accepts.'),
      step('b8c6', 'Nc6', 'Hits e5.'),
      step('g1f3', 'Nf3', 'Defends e5.'),
      step('d8e7', 'Qe7', 'Trap setup.'),
      step('c1f4', 'Bf4', 'Defends e5.'),
      step('e7b4', 'Qb4+', 'Triple fork.'),
      step('f4d2', 'Bd2!', 'Saves Bishop.'),
      step('b4b2', 'Qxb2', 'Hits a1 Rook.'),
      step('b1c3', 'Nc3!!', 'KILLER COUNTER: Defends a1 & stops ...Bb4 traps—Rb1 + Nd5 crush Black!')
    ]
  ),
  'budapest-gambit': makeCounter(
    'Safe Counter-Shield (4. Bf4 Nc6 5. Nf3 Bb4+ 6. Nbd2 Qe7 7. e3!)',
    'w',
    'Play 7. e3! (NOT 7. a3?!)—giving your King breathing room, defending d3, and preparing Be2 + O-O with a huge positional advantage!',
    'NEVER play 7. a3? Ngxe5 8. axb4?? which walks straight into 8...Nd3# smothered mate!',
    [
      step('d2d4', 'd4', 'White opens.'),
      step('g8f6', 'Nf6', 'Indian.'),
      step('c2c4', 'c4', 'Space.'),
      step('e7e5', 'e5', 'Budapest Gambit.'),
      step('d4e5', 'dxe5', 'Accepts.'),
      step('f6g4', 'Ng4', 'Hits e5.'),
      step('c1f4', 'Bf4', 'Defends e5.'),
      step('b8c6', 'Nc6', 'Second attacker.'),
      step('g1f3', 'Nf3', 'Second defender.'),
      step('f8b4', 'Bb4+', 'Check.'),
      step('b1d2', 'Nbd2', 'Blocks.'),
      step('d8e7', 'Qe7', 'Trap prep.'),
      step('e2e3', 'e3!!', 'KILLER COUNTER: Opens f1–a6 for Be2 + O-O and kills Nd3# forever!')
    ]
  ),
  'benko-gambit': makeCounter(
    'Declined Solidly (4. Nf3! or 5. b6!)',
    'w',
    'Deny Black the open a/b files completely! Play 5. b6! (or 4. Nf3 + 5. a4) to keep the queenside sealed shut and dominate the center!',
    'Don’t greedily accept 5. bxa6 Bxa6 without knowing how to castle by hand (g3/Kg2).',
    [
      step('d2d4', 'd4', 'Center.'),
      step('g8f6', 'Nf6', 'Indian.'),
      step('c2c4', 'c4', 'Space.'),
      step('c7c5', 'c5', 'Benoni.'),
      step('d4d5', 'd5', 'Space.'),
      step('b7b5', 'b5', 'Benko Gambit.'),
      step('c4b5', 'cxb5', 'Takes b5.'),
      step('a7a6', 'a6', 'Offers a6.'),
      step('b5b6', 'b6!!', 'KILLER COUNTER: Keeps the a-file and b-file LOCKED SHUT!')
    ]
  ),
  'danish-gambit': makeCounter(
    'Schlechter Defense (4...d5! 5. Bxd5 Nf6)',
    'b',
    'Give back ONE pawn immediately with 4...d5!—breaking up White’s twin Bishops, trading Queens/pieces, and reaching a totally comfortable endgame!',
    'NEVER take 4...cxb2 without knowing exact defense—4...d5! instantly kills White’s attack!',
    [
      step('e2e4', 'e4', 'Center.'),
      step('e7e5', 'e5', 'Central reply.'),
      step('d2d4', 'd4', 'Center Game.'),
      step('e5d4', 'exd4', 'Takes.'),
      step('c2c3', 'c3', 'Danish Gambit.'),
      step('d4c3', 'dxc3', 'Takes.'),
      step('f1c4', 'Bc4', 'Second pawn offered.'),
      step('c3b2', 'cxb2', 'Takes.'),
      step('c1b2', 'Bxb2', 'Twin Bishops.'),
      step('d7d5', 'd5!!', 'KILLER COUNTER: Schlechter Defense—immediately neutralizes White’s Bishops!'),
      step('c4d5', 'Bxd5', 'White captures.'),
      step('g8f6', 'Nf6!', 'Develops with tempo and forces favorable trades!')
    ]
  ),
  'halloween-gambit': makeCounter(
    'Calm Retreat & Keep the Extra Piece (4...Nxe5 5. d4 Ng6!)',
    'b',
    'Do NOT panic! Tuck your Knight smoothly to g6 (NOT c6!), play ...Bb4 and ...d6, and enjoy winning with a FULL extra Knight!',
    '5...Nc6? walks into 6. d5 Ne5 7. f4!—ALWAYS retreat 5...Ng6! (followed by 6. e5 Ng8!).',
    [
      step('e2e4', 'e4', 'Center.'),
      step('e7e5', 'e5', 'Central reply.'),
      step('g1f3', 'Nf3', 'Develops.'),
      step('b8c6', 'Nc6', 'Defends.'),
      step('b1c3', 'Nc3', 'Develops.'),
      step('g8f6', 'Nf6', 'Four Knights.'),
      step('f3e5', 'Nxe5', 'Halloween Gambit.'),
      step('c6e5', 'Nxe5', 'Takes the free Knight.'),
      step('d2d4', 'd4', 'Kicks the Knight.'),
      step('e5g6', 'Ng6!!', 'KILLER COUNTER: Safe square—next ...Bb4 + ...d6 wins with a full extra piece!')
    ]
  ),
  'blackmar-diemer-gambit': makeCounter(
    'Solid Teichmann Defense (5...Bg4! + ...c6 + ...e6)',
    'b',
    'Accept the pawn, pin the f3 Knight with ...Bg4 (or play ...Bf5 + ...c6 + ...e6), trade Queens/attackers, and win comfortably up a pawn!',
    'Don’t neglect castling—complete ...e6, ...Be7, and ...O-O quickly to shut down the open f-file.',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Center.'),
      step('e2e4', 'e4', 'Blackmar-Diemer.'),
      step('d5e4', 'dxe4', 'Takes.'),
      step('b1c3', 'Nc3', 'Hits e4.'),
      step('g8f6', 'Nf6', 'Defends e4.'),
      step('f2f3', 'f3', 'Gambit push.'),
      step('e4f3', 'exf3', 'Takes.'),
      step('g1f3', 'Nxf3', 'Recaptures.'),
      step('c8g4', 'Bg4!', 'KILLER COUNTER: Pins f3 immediately—...c6, ...e6, ...Be7 win smoothly!')
    ]
  ),

  /* ---- Counters for 5D Chess Opening Setups (4) ---- */
  '5d-anti-snipe-castle': makeCounter(
    '5D Diagonal & c-File Counter-Break (1...c5 / ...d5)',
    'b',
    'When White castles early on the kingside, keep your own King castled AND attack down the c-file/a7–g1 diagonal across space + time!',
    'Never leave your own e8 King uncastled once White’s f1/e1 Rooks line up on the center.',
    [
      step('e2e4', 'e4', 'White opens.'),
      step('c7c5', 'c5!', '5D COUNTER: Asymmetrical Sicilian stops White’s symmetrical e-file snipes!'),
      step('g1f3', 'Nf3', 'White develops.'),
      step('e7e6', 'e6!', 'Shields e8 across Time while preparing ...d5 + ...Nf6 + ...O-O.'),
      step('d2d4', 'd4', 'White opens center.'),
      step('c5d4', 'cxd4', 'Opens the c-file for Black’s 4D Rook rays!')
    ]
  ),
  '5d-solid-corridor-shield': makeCounter(
    '5D Anti-London b2 & c-File Breach (1. d4 d5 2. Bf4 c5! 3. e3 Qb6!)',
    'b',
    'Crack White’s 5D London shell early with ...c5 + ...Qb6!—forcing White to spend moves defending b2/d4 before they can build time corridors.',
    'Keep ...e6 or ...Nf6 shielding e8 so White’s Bf4/Qd1 never open a diagonal snipe.',
    [
      step('d2d4', 'd4', 'White opens.'),
      step('d7d5', 'd5', 'Black anchors center.'),
      step('c1f4', 'Bf4', '5D London Shell.'),
      step('c7c5', 'c5!', '5D COUNTER: Immediately fractures White’s d4 shield!'),
      step('e2e3', 'e3', 'White defends d4.'),
      step('d8b6', 'Qb6!', 'Hits b2 and d4 before White’s Rooks can activate across Time!')
    ]
  ),
  '5d-quantum-knight-outposts': makeCounter(
    '5D Pawn-Wall Anti-Knight Clamp (c5 + e6 + a6)',
    'b',
    'Deprive White’s Knights of forward squares (d5/e5/b5) with ...c5 and ...e6—if Knights can’t step within 1 file of your King, 4D Knight leaps miss!',
    'Always check squares 1 file away from your Turn-1 King (d8/f8) on Turn 3+!',
    [
      step('g1f3', 'Nf3', '5D Knight start.'),
      step('d7d5', 'd5', 'Claims center.'),
      step('d2d4', 'd4', 'White stabilizes.'),
      step('e7e6', 'e6!', '5D COUNTER: Shields e8 and controls d5/f5.'),
      step('b1c3', 'Nc3', 'White deploys second Knight.'),
      step('c7c5', 'c5!', 'Takes away d4/b4 outposts and opens Black’s Queen!')
    ]
  ),
  '5d-fairy-fianchetto-guard': makeCounter(
    '5D Center Takeover & Bishop Trade (...e5 + ...Be6 + ...Qd7 + ...Bh3)',
    'b',
    'Against 1. g3, seize the full center with ...e5 + ...d5 and line up ...Be6 + ...Qd7 + ...Bh3 to trade off White’s fianchetto Bishop!',
    'Castle safely before launching ...Bh3 so White’s Bg2 cannot counter-snipe across turns.',
    [
      step('g2g3', 'g3', '5D Fianchetto.'),
      step('e7e5', 'e5!', '5D COUNTER: Grabs maximum central space immediately.'),
      step('f1g2', 'Bg2', 'White fianchettoes.'),
      step('d7d5', 'd5!', 'Full two-pawn center—next ...Nc6, ...Be6, ...Qd7, ...Bh3!')
    ]
  ),

  /* ---- Counters for ALL 16 Secret Deadly Trap Openings! ---- */
  'secret-legals-mate': makeCounter(
    'Do NOT Take the Queen! (5...dxe5!)',
    'b',
    'When White plays 5. Nxe5?!, simply capture the Knight with 5...dxe5!—after 6. Qxg4, Black stays completely safe with an equal/winning piece!',
    'NEVER play 5...Bxd1??—6. Bxf7+ Ke7 7. Nd5# is forced checkmate!',
    [
      step('e2e4', 'e4', 'Center.'),
      step('e7e5', 'e5', 'Center.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('d7d6', 'd6', 'Philidor.'),
      step('f1c4', 'Bc4', 'Targets f7.'),
      step('c8g4', 'Bg4', 'Pins f3.'),
      step('b1c3', 'Nc3', 'Sets Legal’s trap.'),
      step('g7g6', 'g6', 'Black slips.'),
      step('f3e5', 'Nxe5', 'White tries Legal’s sac.'),
      step('d6e5', 'dxe5!!', 'KILLER COUNTER: Refuses the poisoned Queen and wins a clean piece!'),
      step('d1g4', 'Qxg4', 'White gets the Bishop back—ZERO mate, totally safe for Black!')
    ]
  ),
  'secret-icbm-tennison': makeCounter(
    'Disarm the Missile Early (5...e6! or 3...Qd5!)',
    'b',
    'Simply play 5...e6! instead of 5...h6??—blocking the diagonal, protecting f7, and winning effortlessly up a clean pawn!',
    'NEVER kick the Knight with 5...h6?? while your d8 Queen is unprotected behind your King!',
    [
      step('e2e4', 'e4', 'Center.'),
      step('d7d5', 'd5', 'Scandinavian.'),
      step('g1f3', 'Nf3', 'Tennison Gambit.'),
      step('d5e4', 'dxe4', 'Black takes.'),
      step('f3g5', 'Ng5', 'Eyes f7.'),
      step('g8f6', 'Nf6', 'Defends e4.'),
      step('d2d3', 'd3', 'ICBM setup.'),
      step('e4d3', 'exd3', 'Takes.'),
      step('f1d3', 'Bxd3', 'Aims at h7/g6.'),
      step('e7e6', 'e6!!', 'KILLER COUNTER: Shuts down Nxf7 + Bg6+ completely—Black is a clean pawn up!')
    ]
  ),
  'secret-fried-liver-full': makeCounter(
    'Polerio Defense (5...Na5!)',
    'b',
    'Never take on d5 with the f6 Knight! Play 5...Na5! to attack White’s Bishop and steal the initiative for the rest of the game.',
    '5...Nxd5?? walks straight into 6. Nxf7! Kxf7 7. Qf3+ Ke6.',
    [
      step('e2e4', 'e4', 'Center.'),
      step('e7e5', 'e5', 'Center.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends.'),
      step('f1c4', 'Bc4', 'Eyes f7.'),
      step('g8f6', 'Nf6', 'Two Knights.'),
      step('f3g5', 'Ng5', 'Fried Liver attempt.'),
      step('d7d5', 'd5', 'Blocks diagonal.'),
      step('e4d5', 'exd5', 'Takes.'),
      step('c6a5', 'Na5!!', 'KILLER COUNTER: Completely avoids the Fried Liver and attacks Bc4!')
    ]
  ),
  'secret-englund-mate-trap': makeCounter(
    'The 6. Nc3!! Crusher (NEVER 6. Bc3??)',
    'w',
    'After 5...Qxb2, simply develop 6. Nc3!!—protecting a1 AND preparing Rb1 + Nd5 to trap Black’s wandering Queen!',
    '6. Bc3?? loses immediately to 6...Bb4! 7. Qd2 Bxc3 8. Qxc3 Qc1#!',
    [
      step('d2d4', 'd4', 'Center.'),
      step('e7e5', 'e5', 'Englund Gambit.'),
      step('d4e5', 'dxe5', 'Accepts.'),
      step('b8c6', 'Nc6', 'Hits e5.'),
      step('g1f3', 'Nf3', 'Defends.'),
      step('d8e7', 'Qe7', 'Trap prep.'),
      step('c1f4', 'Bf4', 'Defends.'),
      step('e7b4', 'Qb4+', 'Check fork.'),
      step('f4d2', 'Bd2', 'Blocks.'),
      step('b4b2', 'Qxb2', 'Attacks a1.'),
      step('b1c3', 'Nc3!!', 'KILLER COUNTER: Refutes the entire Englund Gambit on the spot!')
    ]
  ),
  'secret-danish-gambit-blitz': makeCounter(
    'Schlechter Pawn Return (4...d5!)',
    'b',
    'Return one pawn right away with 4...d5! 5. Bxd5 Nf6 6. Bxf7+ Kxf7 7. Qxd8 Bb4+!—Black wins the Queen back and emerges better!',
    'Sitting passively after 4...cxb2 gives White a deadly mating attack.',
    [
      step('e2e4', 'e4', 'Center.'),
      step('e7e5', 'e5', 'Center.'),
      step('d2d4', 'd4', 'Center Game.'),
      step('e5d4', 'exd4', 'Takes.'),
      step('c2c3', 'c3', 'Danish.'),
      step('d4c3', 'dxc3', 'Takes.'),
      step('f1c4', 'Bc4', 'Second pawn.'),
      step('c3b2', 'cxb2', 'Takes.'),
      step('c1b2', 'Bxb2', 'Twin Bishops.'),
      step('d7d5', 'd5!!', 'KILLER COUNTER: Shatters White’s diagonal attack instantly!')
    ]
  ),
  'secret-fishing-pole-trap': makeCounter(
    'Refuse the Bait & Smash the Center (6. d4!)',
    'w',
    'Ignore the poisoned Knight completely! Play 6. d4! (or 5. d4!)—Black’s h5 pawn only weakens Black’s own kingside while White rules the center!',
    'NEVER play 6. hxg4?? hxg4! which blasts open the h-file for ...Qh4 and ...g3!',
    [
      step('e2e4', 'e4', 'Center.'),
      step('e7e5', 'e5', 'Center.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends.'),
      step('f1b5', 'Bb5', 'Ruy Lopez.'),
      step('g8f6', 'Nf6', 'Berlin.'),
      step('e1g1', 'O-O', 'Castles.'),
      step('f6g4', 'Ng4', 'Fishing Pole.'),
      step('h2h3', 'h3', 'Kicks.'),
      step('h7h5', 'h5', 'Bait set.'),
      step('d2d4', 'd4!!', 'KILLER COUNTER: Refuses the bait and blasts open the center while Black’s King is stuck!')
    ]
  ),
  'secret-budapest-kieninger': makeCounter(
    'Play 7. e3!! (Stop Nd3# Forever)',
    'w',
    'Skip 7. a3? and play 7. e3!—connecting your Bishop to e2, protecting d3, and castling into a completely winning position!',
    'NEVER play 7. a3? Ngxe5 8. axb4?? Nd3#!',
    [
      step('d2d4', 'd4', 'Center.'),
      step('g8f6', 'Nf6', 'Indian.'),
      step('c2c4', 'c4', 'Space.'),
      step('e7e5', 'e5', 'Budapest.'),
      step('d4e5', 'dxe5', 'Accepts.'),
      step('f6g4', 'Ng4', 'Hits e5.'),
      step('c1f4', 'Bf4', 'Defends.'),
      step('b8c6', 'Nc6', 'Hits e5.'),
      step('g1f3', 'Nf3', 'Defends.'),
      step('f8b4', 'Bb4+', 'Check.'),
      step('b1d2', 'Nbd2', 'Blocks.'),
      step('d8e7', 'Qe7', 'Sets Kieninger trap.'),
      step('e2e3', 'e3!!', 'KILLER COUNTER: Kills the smothered mate trap completely!')
    ]
  ),
  'secret-alien-gambit': makeCounter(
    'Stay Cool & Tuck King to g8 (6...Kxf7 7. Nf3 e6!)',
    'b',
    'Accept the free Knight with 6...Kxf7, solidify the center with 7...e6! + ...Kg8 + ...Bd6, and easily win a full piece ahead!',
    'Don’t play greedy moves like ...Qa5+ ignoring development—simply play ...e6, ...Bd6, ...Rf8, ...Kg8!',
    [
      step('e2e4', 'e4', 'Center.'),
      step('c7c6', 'c6', 'Caro-Kann.'),
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Hits e4.'),
      step('b1c3', 'Nc3', 'Defends.'),
      step('d5e4', 'dxe4', 'Takes.'),
      step('c3e4', 'Nxe4', 'Recaptures.'),
      step('g8f6', 'Nf6', 'Hits Knight.'),
      step('e4g5', 'Ng5', 'Alien Gambit.'),
      step('h7h6', 'h6', 'Kicks.'),
      step('g5f7', 'Nxf7', 'Alien sac.'),
      step('e8f7', 'Kxf7', 'Takes the free Knight.'),
      step('g1f3', 'Nf3', 'White attacks.'),
      step('e7e6', 'e6!!', 'KILLER COUNTER: Solidly shields the King—next ...Bd6, ...Rf8, ...Kg8 wins up a full Knight!')
    ]
  ),
  'secret-blackburne-shilling': makeCounter(
    'Instant Refutation: 4. Nxd4!! (Do NOT Take e5!)',
    'w',
    'Simply capture Black’s jumping Knight with 4. Nxd4! exd4 5. O-O—White keeps zero weaknesses, huge development, and a crushing advantage!',
    'NEVER grab 4. Nxe5??—4...Qg5! launches the lethal Blackburne Shilling mate!',
    [
      step('e2e4', 'e4', 'Center.'),
      step('e7e5', 'e5', 'Center.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends.'),
      step('f1c4', 'Bc4', 'Italian.'),
      step('c6d4', 'Nd4', 'Blackburne Shilling bait.'),
      step('f3d4', 'Nxd4!!', 'KILLER COUNTER: Completely refutes the trap—zero tactics for Black!'),
      step('e5d4', 'exd4', 'Black recaptures.'),
      step('e1g1', 'O-O!', 'White castles into a dominant, totally safe position!')
    ]
  ),
  'secret-fritz-variation': makeCounter(
    'Precise 6. c3 b5 7. Bf1 Nxd5 8. Ne4!',
    'w',
    'Never take 8. cxd4? (allowing 8...Qxg5!)—simply retreat 8. Ne4! (or 8. Nf3) to save the Knight and keep your extra pawn safely!',
    'Avoid 6. d6? Qxd6 7. Nxf7?? Qc6! and NEVER take 8. cxd4? Qxg5!',
    [
      step('e2e4', 'e4', 'Center.'),
      step('e7e5', 'e5', 'Center.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends.'),
      step('f1c4', 'Bc4', 'Italian.'),
      step('g8f6', 'Nf6', 'Two Knights.'),
      step('f3g5', 'Ng5', 'Attacks f7.'),
      step('d7d5', 'd5', 'Blocks.'),
      step('e4d5', 'exd5', 'Takes.'),
      step('c6d4', 'Nd4', 'Fritz Variation.'),
      step('c2c3', 'c3', 'Kicks.'),
      step('b7b5', 'b5', 'Counter-kick.'),
      step('c4f1', 'Bf1', 'Safe retreat.'),
      step('f6d5', 'Nxd5', 'Threatens Qxg5.'),
      step('g5e4', 'Ne4!!', 'KILLER COUNTER: Saves the g5 Knight and keeps White’s structure rock solid!')
    ]
  ),
  'secret-traxler-counterattack': makeCounter(
    '5. Bxf7+!! (NEVER 5. Nxf7?!) — Total Refutation',
    'w',
    'Take on f7 with the BISHOP (5. Bxf7+!!), NOT the Knight! After 5...Ke7 6. Bd5! (or 6. Bb3), Black’s King loses castling and White is safely up a pawn!',
    'NEVER play 5. Nxf7? which unleashes Black’s terrifying 5...Bxf2+!! mating attack!',
    [
      step('e2e4', 'e4', 'Center.'),
      step('e7e5', 'e5', 'Center.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('b8c6', 'Nc6', 'Defends.'),
      step('f1c4', 'Bc4', 'Italian.'),
      step('g8f6', 'Nf6', 'Two Knights.'),
      step('f3g5', 'Ng5', 'Attacks f7.'),
      step('f8c5', 'Bc5', 'Traxler Counterattack.'),
      step('c4f7', 'Bxf7+!!', 'KILLER COUNTER: Takes with CHECK—completely shuts down ...Bxf2+!'),
      step('e8e7', 'Ke7', 'King forced to move.'),
      step('f7b3', 'Bb3!', 'Safe retreat—White is a clean pawn up with Black’s King stranded!')
    ]
  ),
  'secret-jobava-london-fork': makeCounter(
    'Guard c7 Immediately (3...a6! or 4...Na6!)',
    'b',
    'Play 3...a6! (stopping Nb5 forever!) OR if White already jumped 4. Nb5, calmly play 4...Na6! to defend c7 and kick White’s Knight with ...c6!',
    'NEVER play 4...Nc6?? which immediately drops your a8 Rook to 5. Nxc7+!',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Center.'),
      step('b1c3', 'Nc3', 'Jobava London.'),
      step('g8f6', 'Nf6', 'Develops.'),
      step('c1f4', 'Bf4', 'Eyes c7.'),
      step('e7e6', 'e6', 'Develops.'),
      step('c3b5', 'Nb5', 'c7 Fork threat.'),
      step('b8a6', 'Na6!!', 'KILLER COUNTER: Guards c7 cleanly—next ...c6 kicks White’s Knight back!')
    ]
  ),
  'secret-busch-gass-gambit': makeCounter(
    '5. Kg1!! (NEVER 5. g3??) — Win a Free Piece!',
    'w',
    'After 3...Bxf2+ 4. Kxf2 Qh4+, simply step your King back to 5. Kg1!!—zero forks exist and White wins easily a full Bishop up!',
    'NEVER block with 5. g3??—5...Qxe4! forks your e5 Knight and h1 Rook!',
    [
      step('e2e4', 'e4', 'Center.'),
      step('e7e5', 'e5', 'Center.'),
      step('g1f3', 'Nf3', 'Hits e5.'),
      step('f8c5', 'Bc5', 'Busch-Gass.'),
      step('f3e5', 'Nxe5', 'White takes.'),
      step('c5f2', 'Bxf2+', 'Bishop sac.'),
      step('e1f2', 'Kxf2', 'Takes the Bishop.'),
      step('d8h4', 'Qh4+', 'Check.'),
      step('f2g1', 'Kg1!!', 'KILLER COUNTER: Sidesteps every fork—White is a clean Bishop ahead!')
    ]
  ),
  'secret-albin-lasker-trap': makeCounter(
    'Play 4. Nf3!! (Skip 4. e3? Entirely)',
    'w',
    'Blockade the d4 pawn and keep your King safe with 4. Nf3! Nc6 5. g3 + Bg2—Black’s d4 pawn simply falls and the Lasker Trap never happens!',
    'NEVER play 4. e3? Bb4+ 5. Bd2 dxe3 6. Bxb4?? which allows 6...exf2+ 7. Ke2 fxg1=N+!!',
    [
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Center.'),
      step('c2c4', 'c4', 'Queen’s Gambit.'),
      step('e7e5', 'e5', 'Albin Countergambit.'),
      step('d4e5', 'dxe5', 'Accepts.'),
      step('d5d4', 'd4', 'Wedge pawn.'),
      step('g1f3', 'Nf3!!', 'KILLER COUNTER: Completely avoids the Lasker Trap and targets d4 cleanly!')
    ]
  ),
  'secret-dutch-hopton-trap': makeCounter(
    'Ignore the Bishop & Develop (2...Nf6! or 2...g6!)',
    'b',
    'Never chase White’s g5 Bishop with ...g5/...f4! Play 2...Nf6 (or 2...g6 + ...Bg7) to keep your King fortress completely airtight!',
    'NEVER play 2...h6 3. Bh4 g5 4. Bg3 f4??—5. e3! fxg3?? 6. Qh5# is instant checkmate!',
    [
      step('d2d4', 'd4', 'Center.'),
      step('f7f5', 'f5', 'Dutch Defense.'),
      step('c1g5', 'Bg5', 'Hopton Attack.'),
      step('g8f6', 'Nf6!!', 'KILLER COUNTER: Develops calmly and stops every Qh5# trick!'),
      step('g5f6', 'Bxf6', 'If White trades...'),
      step('e7f6', 'exf6!', 'Solid structure with the Bishop pair and zero kingside holes!')
    ]
  ),
  'secret-caro-kann-smothered': makeCounter(
    'Break the Pin Immediately (5...Nxe4! or 5...e6!)',
    'b',
    'The instant White plays 5. Qe2!, trade Knights with 5...Nxe4! 6. Qxe4 Nf6 (or block the e-file with 5...e6!)—completely disarming Nd6#!',
    'NEVER blindly play 5...Nbd7??—6. Nd6# is instant smothered checkmate!',
    [
      step('e2e4', 'e4', 'Center.'),
      step('c7c6', 'c6', 'Caro-Kann.'),
      step('d2d4', 'd4', 'Center.'),
      step('d7d5', 'd5', 'Hits e4.'),
      step('b1c3', 'Nc3', 'Defends.'),
      step('d5e4', 'dxe4', 'Takes.'),
      step('c3e4', 'Nxe4', 'Recaptures.'),
      step('g8f6', 'Nf6', 'Hits Knight.'),
      step('d1e2', 'Qe2', 'Sneaky pin trap.'),
      step('f6e4', 'Nxe4!!', 'KILLER COUNTER: Eliminates the mating Knight on the spot!'),
      step('e2e4', 'Qxe4', 'White recaptures.'),
      step('b8d7', 'Nd7!', 'Now completely safe—next ...Nf6 hits the Queen with tempo!')
    ]
  )
};

export function getCounterForOpening(opening) {
  if (!opening) return null;
  return OPENING_COUNTERS[opening.id] || null;
}
