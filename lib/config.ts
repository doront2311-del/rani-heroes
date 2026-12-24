// Every tunable value of the game lives here (SPEC: config tables per story).

export const CONFIG = {
  // Generated lines play faster to match the recorded pace (seconds per spoken letter).
  voice: { secPerLetter: 0.155, maxRate: 1.4, minLettersForPace: 6 },
  // After a right answer the next round waits for the voice to finish, within these limits.
  round: { minWaitMs: 1500, maxWaitMs: 7000 },
  nav: { secondTapWindowMs: 4000, minIconPx: 64 },
  session: { softLimitMin: 15, extendMin: 5, idleEndMin: 5, gripReminderMs: 5000 },
  golden: { perWorld: 1, coinMultiplier: 2 },
  mission: { items: [4, 6] as [number, number] },
  letters: {
    order: ["ו", "ר", "נ", "י", "ד", "ה", "ז", "ח", "ת", "ג", "ב", "כ", "פ", "ל", "ט", "מ", "ס", "ע", "צ", "ק", "א", "ש"],
    writeReps: 4,
    unlockAt: "practicing" as const,
    // A new letter opens only while fewer than this many letters are still in "practicing".
    maxPracticing: 3,
    distractors: 3,
  },
  trace: {
    // Distance allowed from the line, in units of the 100x100 box, per level 1/2/3.
    tolerance: [14, 11, 9] as [number, number, number],
    minCoverage: [0.7, 0.8, 0.85] as [number, number, number],
    // Share of the child's ink that must lie near the letter (stops scribbling over everything).
    minPrecision: 0.7,
    minStrokeCoverage: 0.5,
    mirrorMargin: 0.1,
    // Blank writing compares the shape only (any size or place); smaller ink than this is not scaled.
    minInkSize: 12,
    // Ms after the pen lifts before the drawing is checked.
    idleCheckMs: 1300,
    // Stage of each writing round, per level: dots → faint → blank.
    stagesByLevel: {
      1: ["dots", "dots", "faint", "faint"],
      2: ["dots", "faint", "faint", "blank"],
      3: ["faint", "blank", "blank", "blank"],
    } as Record<1 | 2 | 3, ("dots" | "faint" | "blank")[]>,
  },
  input: { allowFingerInWriting: false, dragMinPx: 16 }, // a shorter move is a tap, not a drag
  mastery: { daysRequired: 2 },
  difficulty: { upAfter: 2, downAfter: 2, successAccuracy: 0.9, hardAccuracy: 0.5 },
  review: { intervalsDays: [2, 5, 10] },
  stars: { byAccuracy: [0.5, 0.75, 0.9] as [number, number, number], goldenBonus: 2, sessionBonus: 5 },
  levels: { first: 30, step: 90, visualEvery: 5, nearHintAt: 0.8 },
  economy: { coinsByStars: [1, 2, 3] as [number, number, number] },
  memory: { pairsByLevel: { 1: 3, 2: 4, 3: 5 } as Record<1 | 2 | 3, number> },
  catch: { itemsPerMission: 5, speedByLevel: { 1: 14, 2: 10, 3: 7 } as Record<1 | 2 | 3, number>, bubblesByLevel: { 1: 4, 2: 5, 3: 6 } as Record<1 | 2 | 3, number> },
  quiz: {
    stages: 8,
    passAt: 7, // stages passed out of 8
    stageMistakes: 1, // wrong taps or lines allowed in a stage
    mistakesByStage: {}, // a different allowance for one stage, e.g. { connect: 2 }
    // "Draw a line": the letter in the middle, pictures below; some start with the letter.
    connectPictures: 6,
    connectTargets: 3,
    connectSnapPx: 90, // a line that ends this close to a picture counts as reaching it
    connectMinDragPx: 24, // shorter than this is a tap (says the name), not a line
    choiceRounds: 3, // questions in each "pick the letter" stage
    choices: 4,
    bubbleRounds: 3,
    pictureRounds: 3,
    findAllTargets: 4,
    findAllCells: 12,
  },
  picture: { itemsPerMission: 4, choicesByLevel: { 1: 3, 2: 4, 3: 4 } as Record<1 | 2 | 3, number> },
  puzzle: {
    itemsPerMission: 4,
    piecesByLevel: { 1: 2, 2: 3, 3: 4 } as Record<1 | 2 | 3, number>,
    distractorsByLevel: { 1: 0, 2: 1, 3: 2 } as Record<1 | 2 | 3, number>, // pieces of other letters
    // All in units of the 100x100 letter box.
    minPiece: 18,
    snap: 24, // how close to its place a piece has to land
    sameTol: 9, // pieces this alike can take each other's place
    differTol: 16, // a piece of another letter must differ by at least this much
  },
  sounds: { pictures: 6, finds: 3 },
  drag: { itemsPerMission: 5, ownPictures: 3, snapPx: 60, choicesByLevel: { 1: 2, 2: 3, 3: 4 } as Record<1 | 2 | 3, number> },
  parent: { gateHoldMs: 3000 },
} as const;

export type Level = 1 | 2 | 3;
