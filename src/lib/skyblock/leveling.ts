/**
 * XP tables and level maths. Tables are copied from NotEnoughUpdates-REPO
 * constants (leveling.json, pets.json, garden.json); skill tables come from the
 * Hypixel skills resource at runtime.
 */

export interface LevelInfo {
  level: number;
  maxLevel: number;
  /** 0..1 toward the next level, 1 when maxed. */
  progress: number;
  maxed: boolean;
}

/**
 * Level from cumulative thresholds: `totals[i]` is the total xp needed for level i + 1.
 * `cap` limits the level (e.g. Farming 50 without Jacob perks).
 */
export function levelFromTotals(xp: number, totals: readonly number[], cap = totals.length): LevelInfo {
  const maxLevel = Math.max(0, Math.min(cap, totals.length));
  const safeXp = Number.isFinite(xp) && xp > 0 ? xp : 0;
  let level = 0;
  while (level < maxLevel && safeXp >= totals[level]) level++;
  if (level >= maxLevel) return { level: maxLevel, maxLevel, progress: 1, maxed: true };
  const floor = level === 0 ? 0 : totals[level - 1];
  const span = totals[level] - floor;
  const progress = span > 0 ? clamp01((safeXp - floor) / span) : 0;
  return { level, maxLevel, progress, maxed: false };
}

/** Level from per-level costs: `steps[i]` is the xp needed to go from level i to i + 1. */
export function levelFromSteps(xp: number, steps: readonly number[], cap = steps.length): LevelInfo {
  return levelFromTotals(xp, cumulative(steps), cap);
}

export function cumulative(steps: readonly number[]): number[] {
  const out: number[] = [];
  let sum = 0;
  for (const step of steps) {
    sum += step;
    out.push(sum);
  }
  return out;
}

function clamp01(n: number): number {
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

/** Catacombs and dungeon classes, levels 1-50 (leveling.json "catacombs"). */
export const CATACOMBS_STEPS: readonly number[] = [
  50, 75, 110, 160, 230, 330, 470, 670, 950, 1340, 1890, 2665, 3760, 5260, 7380, 10300, 14400, 20000,
  27600, 38000, 52500, 71500, 97000, 132000, 180000, 243000, 328000, 445000, 600000, 800000, 1065000,
  1410000, 1900000, 2500000, 3300000, 4300000, 5600000, 7200000, 9200000, 12000000, 15000000, 19000000,
  24000000, 30000000, 38000000, 48000000, 60000000, 75000000, 93000000, 116250000,
];
export const CATACOMBS_CAP = 50;

/**
 * Heart of the Mountain: level 1 is free, so a step of 0 comes first ("HOTM" in leveling.json).
 * Its xp lives in skill_tree.experience.mining since the 2025 skill tree rework.
 */
export const HOTM_STEPS: readonly number[] = [0, 3000, 9000, 25000, 60000, 100000, 150000, 210000, 290000, 400000];

/** Cumulative slayer xp per level ("slayer_xp" in leveling.json). */
export const SLAYER_TOTALS: Readonly<Record<string, readonly number[]>> = {
  zombie: [5, 15, 200, 1000, 5000, 20000, 100000, 400000, 1000000],
  spider: [5, 15, 200, 1000, 5000, 20000, 100000, 400000, 1000000],
  wolf: [10, 30, 250, 1500, 5000, 20000, 100000, 400000, 1000000],
  enderman: [10, 30, 250, 1500, 5000, 20000, 100000, 400000, 1000000],
  blaze: [10, 30, 250, 1500, 5000, 20000, 100000, 400000, 1000000],
  vampire: [20, 75, 240, 840, 2400],
};

/** Garden level 1 is free; capped at 15 (garden.json "garden_exp"). */
export const GARDEN_STEPS: readonly number[] = [
  0, 70, 70, 140, 240, 600, 1500, 2000, 2500, 3000, 10000, 10000, 10000, 10000, 10000,
];

/** pets.json "pet_levels": xp from level n to n + 1, starting at a rarity offset. */
const PET_LEVELS: readonly number[] = [
  100, 110, 120, 130, 145, 160, 175, 190, 210, 230, 250, 275, 300, 330, 360, 400, 440, 490, 540, 600, 660,
  730, 800, 880, 960, 1050, 1150, 1260, 1380, 1510, 1650, 1800, 1960, 2130, 2310, 2500, 2700, 2920, 3160,
  3420, 3700, 4000, 4350, 4750, 5200, 5700, 6300, 7000, 7800, 8700, 9700, 10800, 12000, 13300, 14700,
  16200, 17800, 19500, 21300, 23200, 25200, 27400, 29800, 32400, 35200, 38200, 41400, 44800, 48400,
  52200, 56200, 60400, 64800, 69400, 74200, 79200, 84700, 90700, 97200, 104200, 111700, 119700, 128200,
  137200, 146700, 156700, 167700, 179700, 192700, 206700, 221700, 237700, 254700, 272700, 291700, 311700,
  333700, 357700, 383700, 411700, 441700, 476700, 516700, 561700, 611700, 666700, 726700, 791700, 861700,
  936700, 1016700, 1101700, 1191700, 1286700, 1386700, 1496700, 1616700, 1746700, 1886700,
];

const PET_RARITY_OFFSET: Readonly<Record<string, number>> = {
  COMMON: 0,
  UNCOMMON: 6,
  RARE: 11,
  EPIC: 16,
  LEGENDARY: 20,
  MYTHIC: 20,
  SPECIAL: 20,
  VERY_SPECIAL: 20,
};

/** pets.json "custom_pet_leveling": the dragons go to 200 with 1,886,700 xp per level past 100. */
const PETS_TO_200 = new Set(["GOLDEN_DRAGON", "JADE_DRAGON", "ROSE_DRAGON"]);
const LEVEL_200_STEP = 1_886_700;

/** The Bingo pet levels like a Common pet at every rarity. */
const FLAT_OFFSET_PETS = new Set(["BINGO"]);

export const PET_RARITIES = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"] as const;

/** Same walk as SkyCrypt's getPetLevel: levels 1..max, steps taken from the rarity offset. */
export function petLevel(type: string, rarity: string, xp: number): LevelInfo {
  const offset = FLAT_OFFSET_PETS.has(type) ? 0 : (PET_RARITY_OFFSET[rarity] ?? 20);
  const maxLevel = PETS_TO_200.has(type) ? 200 : 100;
  const steps = PET_LEVELS.slice(offset, offset + 99);
  if (maxLevel === 200) for (let i = 0; i < 100; i++) steps.push(LEVEL_200_STEP);
  const totals = cumulative(steps.slice(0, maxLevel - 1));
  const info = levelFromTotals(xp, totals);
  return { ...info, level: info.level + 1, maxLevel };
}
