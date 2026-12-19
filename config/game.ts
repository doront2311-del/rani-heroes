// Every tunable value from docs/SPEC.md lives here (never hard-coded in game code).

export const GAME = {
  nav: { secondTapWindowMs: 4000, minIconPx: 64, homeLongPressMs: 1200 },
  golden: { perWorld: 1, coinMultiplier: 2 },
  session: { gripReminderMs: 5000, softLimitMin: 15, extendMin: 5, idleEndMin: 5 },
  trace: {
    tolerance: [14, 11, 9] as [number, number, number],
    minCoverage: [0.7, 0.8, 0.85] as [number, number, number],
    mirrorMargin: 0.1,
    /** Max share of the drawing allowed far outside the path before it counts as scribbling. */
    maxStray: [0.35, 0.3, 0.25] as [number, number, number],
    /** Check the drawing this long after the pen lifts. */
    settleMs: 1000,
    /** Ink width in box units (100x100). */
    inkWidth: 7,
    /** Guide per round: dots → see-through → blank (the last round is always free writing). */
    stagePlan: ["dots", "ghost", "ghost", "blank"] as ("dots" | "ghost" | "blank")[],
  },
  input: { allowFingerInWriting: false },
  /** Catch engine: seconds for a runner to cross the screen, per level. */
  catch: { crossSec: [7, 5.5, 4.5] as [number, number, number] },
  memory: { pairsByLevel: [2, 3, 4] as [number, number, number], flipBackMs: 1000 },
  puzzle: { rounds: 2, snapDist: 14 },
  dice: { boardCells: 24, hopMs: 350 },
  dots: { rounds: 1 },
  /** How many game icons a world offers per visit (writing is always one of them). */
  world: { iconsPerVisit: 4 },
  letters: { writeReps: 4, unlockAt: "practicing" as const, distractors: 3 },
  math: { maxSum: 10, choices: 3, unlockDigitsAtAccuracy: 0.8 },
  track: {
    starThresholds: [0.6, 0.75, 0.9] as [number, number, number],
    widthFrom: 18,
    widthTo: 8,
    /** Hero speed along the track (box units per ms) and how much slower it runs while the pen is outside. */
    heroSpeed: 0.09,
    slowFactor: 0.35,
  },
  mastery: { daysRequired: 2 },
  difficulty: {
    upAfter: 2,
    downAfter: 2,
    levels: 3,
    /** A mission at or above this first-try accuracy counts as good (level up streak). */
    goodAt: 0.75,
    /** A mission below this first-try accuracy counts as hard (level down streak). */
    hardBelow: 0.5,
  },
  /** An item still practicing with first-try accuracy below this is "weak" and comes back first. */
  learning: { weakBelow: 0.75 },
  mission: { items: [4, 6] as [number, number], nextItemDelayMs: 900, praiseEvery: 2 },
  review: { intervalsDays: [2, 5, 10] },
  stars: { byAccuracy: [0.5, 0.75, 0.9] as [number, number, number], goldenBonus: 2, sessionBonus: 5 },
  levels: { first: 30, step: 90, visualEvery: 5, nearHintAt: 0.8, celebrateMs: 2500 },
  economy: { coinsByStars: [1, 2, 3] as [number, number, number] },
  backup: { remindAfterDays: 14 },
  parent: {
    /** Long press on the gear before the exercise shows. */
    holdMs: 3000,
    /** Multiplication factors for the gate exercise. */
    gateFactors: [3, 9] as [number, number],
    /** The gate stays open this long after the last parent action. */
    gateOpenMin: 10,
    sessionOptions: [10, 15, 20, 25, 30],
    /** Manual grant buttons. */
    grantCoins: 10,
    grantStars: 10,
    /** Photo for an added word: longest side in px and JPEG quality. */
    photoPx: 240,
    photoQuality: 0.7,
    /** Target values for the KPI table (SPEC 2.2). */
    targets: { letters: 22, numbers: 10, addAccuracy: 0.8, playDays: 5, sessionMin: [15, 20] as [number, number] },
    /** Writing gallery: compare the first week with this many weeks later. */
    galleryWeeksApart: 3,
  },
} as const;

export type GameConfig = typeof GAME;
