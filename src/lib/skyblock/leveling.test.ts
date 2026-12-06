import { describe, expect, it } from "vitest";
import skills from "@/data/hypixel/skills.json";
import {
  CATACOMBS_CAP,
  CATACOMBS_STEPS,
  GARDEN_STEPS,
  HOTM_STEPS,
  SLAYER_TOTALS,
  levelFromSteps,
  levelFromTotals,
  petLevel,
} from "./leveling";

const farmingTotals = skills.skills.FARMING.levels.map((l) => l.totalExpRequired);

describe("levelFromTotals", () => {
  it("counts the thresholds reached and the progress toward the next", () => {
    expect(levelFromTotals(0, [10, 30])).toEqual({ level: 0, maxLevel: 2, progress: 0, maxed: false });
    expect(levelFromTotals(20, [10, 30])).toEqual({ level: 1, maxLevel: 2, progress: 0.5, maxed: false });
    expect(levelFromTotals(30, [10, 30])).toEqual({ level: 2, maxLevel: 2, progress: 1, maxed: true });
  });

  it("stops at the cap", () => {
    expect(levelFromTotals(1_000, [10, 30, 60], 2)).toMatchObject({ level: 2, maxLevel: 2, maxed: true });
  });

  it("treats junk xp as zero", () => {
    expect(levelFromTotals(Number.NaN, [10]).level).toBe(0);
    expect(levelFromTotals(-5, [10]).level).toBe(0);
  });
});

describe("skill levels from the resource table", () => {
  it("caps Farming at 50 without Jacob perks and at 60 with all ten", () => {
    expect(levelFromTotals(412_500_000, farmingTotals, 50)).toMatchObject({ level: 50, maxed: true });
    expect(levelFromTotals(412_500_000, farmingTotals, 60)).toMatchObject({ level: 60, maxed: true });
    expect(levelFromTotals(111_672_424, farmingTotals, 60).level).toBe(59);
  });
});

describe("Catacombs", () => {
  it("needs 569,809,640 xp for level 50", () => {
    expect(levelFromSteps(569_809_640, CATACOMBS_STEPS, CATACOMBS_CAP)).toMatchObject({ level: 50, maxed: true });
    expect(levelFromSteps(569_809_639, CATACOMBS_STEPS, CATACOMBS_CAP).level).toBe(49);
    expect(levelFromSteps(50, CATACOMBS_STEPS, CATACOMBS_CAP).level).toBe(1);
  });
});

describe("Heart of the Mountain", () => {
  it("starts at level 1 and tops out at 10 with 1,247,000 xp", () => {
    expect(levelFromSteps(0, HOTM_STEPS).level).toBe(1);
    expect(levelFromSteps(3_000, HOTM_STEPS).level).toBe(2);
    expect(levelFromSteps(1_246_999, HOTM_STEPS).level).toBe(9);
    expect(levelFromSteps(1_247_000, HOTM_STEPS)).toMatchObject({ level: 10, maxed: true });
  });
});

describe("Garden", () => {
  it("reaches level 15 at 60,120 xp", () => {
    expect(levelFromSteps(60_120, GARDEN_STEPS).level).toBe(15);
    expect(levelFromSteps(10_120, GARDEN_STEPS).level).toBe(10);
  });
});

describe("slayer", () => {
  it("uses cumulative thresholds per boss", () => {
    expect(levelFromTotals(1_000_000, SLAYER_TOTALS.zombie)).toMatchObject({ level: 9, maxed: true });
    expect(levelFromTotals(999_999, SLAYER_TOTALS.zombie).level).toBe(8);
    expect(levelFromTotals(2_400, SLAYER_TOTALS.vampire)).toMatchObject({ level: 5, maxLevel: 5 });
    expect(levelFromTotals(4, SLAYER_TOTALS.wolf).level).toBe(0);
  });
});

describe("petLevel", () => {
  it("levels a legendary pet to 100 at 25,353,230 xp", () => {
    expect(petLevel("ENDER_DRAGON", "LEGENDARY", 0)).toMatchObject({ level: 1, maxLevel: 100 });
    expect(petLevel("ENDER_DRAGON", "LEGENDARY", 25_353_229).level).toBe(99);
    expect(petLevel("ENDER_DRAGON", "LEGENDARY", 25_353_230)).toMatchObject({ level: 100, maxed: true });
  });

  it("uses the rarity offset", () => {
    expect(petLevel("BEE", "COMMON", 5_624_785)).toMatchObject({ level: 100, maxed: true });
    expect(petLevel("BEE", "COMMON", 5_624_784).level).toBe(99);
    expect(petLevel("BEE", "RARE", 100).level).toBeLessThan(petLevel("BEE", "COMMON", 100).level + 1);
  });

  it("takes the dragons to 200 with 1,886,700 xp per level past 100", () => {
    expect(petLevel("GOLDEN_DRAGON", "LEGENDARY", 25_353_230)).toMatchObject({ level: 100, maxLevel: 200, maxed: false });
    expect(petLevel("GOLDEN_DRAGON", "LEGENDARY", 25_353_230 + 1_886_700).level).toBe(101);
    expect(petLevel("GOLDEN_DRAGON", "LEGENDARY", 214_023_230)).toMatchObject({ level: 200, maxed: true });
  });

  it("levels the Bingo pet like a Common at every rarity", () => {
    expect(petLevel("BINGO", "LEGENDARY", 5_624_785).level).toBe(100);
  });
});
