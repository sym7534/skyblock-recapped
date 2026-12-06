import { describe, expect, it } from "vitest";
import {
  SKYBLOCK_DAY_MS,
  SKYBLOCK_EPOCH_MS,
  bingoEvent,
  parseContestKey,
  skyblockDateAt,
  spookyFestivalTime,
} from "./calendar";

const NOW = Date.UTC(2026, 11, 6, 18, 0, 0);

describe("skyblockDateAt", () => {
  it("starts Year 1 on Early Spring 1st at the epoch", () => {
    expect(skyblockDateAt(SKYBLOCK_EPOCH_MS)).toEqual({ year: 1, month: 1, day: 1 });
    expect(skyblockDateAt(SKYBLOCK_EPOCH_MS + SKYBLOCK_DAY_MS * 31)).toEqual({ year: 1, month: 2, day: 1 });
    expect(skyblockDateAt(SKYBLOCK_EPOCH_MS + 124 * 3_600_000)).toEqual({ year: 2, month: 1, day: 1 });
  });

  it("puts early December 2026 in Year 530", () => {
    expect(skyblockDateAt(NOW).year).toBe(530);
  });
});

describe("parseContestKey", () => {
  it("reads a zero-indexed year with one-indexed month and day", () => {
    expect(parseContestKey("0:1_1:WHEAT")).toEqual({ time: SKYBLOCK_EPOCH_MS, crop: "WHEAT" });
    const parsed = parseContestKey("160:6_30:WHEAT");
    expect(parsed?.time).toBe(SKYBLOCK_EPOCH_MS + (160 * 372 + 5 * 31 + 29) * SKYBLOCK_DAY_MS);
    expect(skyblockDateAt(parsed!.time)).toEqual({ year: 161, month: 6, day: 30 });
  });

  it("keeps crop ids that contain a colon", () => {
    expect(parseContestKey("482:6_30:INK_SACK:3")?.crop).toBe("INK_SACK:3");
  });

  it("turns a contest key for today into a time a few minutes in the past, never the future", () => {
    const today = skyblockDateAt(NOW);
    const parsed = parseContestKey(`${today.year - 1}:${today.month}_${today.day}:WHEAT`);
    expect(parsed).not.toBeNull();
    expect(parsed!.time).toBeLessThanOrEqual(NOW);
    expect(NOW - parsed!.time).toBeLessThan(SKYBLOCK_DAY_MS);
  });

  it("rejects malformed keys", () => {
    for (const key of ["", "WHEAT", "1:2:", "x:1_1:WHEAT", "1:13_1:WHEAT", "1:1_32:WHEAT", "1:0_1:WHEAT", "-1:1_1:WHEAT"]) {
      expect(parseContestKey(key)).toBeNull();
    }
  });
});

describe("bingoEvent", () => {
  it("matches the live resource: id 60 is December 2026 starting Dec 1 05:00 UTC", () => {
    expect(bingoEvent(60)).toEqual({ year: 2026, month: 11, start: 1_796_101_200_000, name: "December 2026" });
  });

  it("counts months from December 2021", () => {
    expect(bingoEvent(0).name).toBe("December 2021");
    expect(bingoEvent(1).name).toBe("January 2022");
    expect(bingoEvent(49).name).toBe("January 2026");
    expect(bingoEvent(56).name).toBe("August 2026");
  });
});

describe("spookyFestivalTime", () => {
  it("lands on Late Autumn 26th of the festival's year", () => {
    expect(skyblockDateAt(spookyFestivalTime(463))).toEqual({ year: 464, month: 9, day: 26 });
  });

  it("places 2026's festivals inside 2026", () => {
    expect(new Date(spookyFestivalTime(463)).getUTCFullYear()).toBe(2026);
    expect(new Date(spookyFestivalTime(533)).getUTCFullYear()).toBe(2026);
    expect(new Date(spookyFestivalTime(534)).getUTCFullYear()).toBe(2027);
  });
});
