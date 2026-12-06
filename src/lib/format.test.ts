import { describe, expect, it } from "vitest";
import {
  formatCoins,
  formatCompact,
  formatDate,
  formatInt,
  formatOrdinal,
  formatRunTime,
} from "./format";

describe("formatCompact", () => {
  it("keeps whole numbers whole", () => {
    expect(formatCompact(640_000_000)).toBe("640M");
    expect(formatCompact(100_000)).toBe("100K");
    expect(formatCompact(120_000)).toBe("120K");
    expect(formatCompact(1_000)).toBe("1K");
    expect(formatCompact(10_000_000_000)).toBe("10B");
  });

  it("trims zeros only after the decimal point", () => {
    expect(formatCompact(1_500_000)).toBe("1.5M");
    expect(formatCompact(1_530_000)).toBe("1.53M");
    expect(formatCompact(12_400)).toBe("12.4K");
    expect(formatCompact(4_200_000_000)).toBe("4.2B");
    expect(formatCompact(2_000_000)).toBe("2M");
  });

  it("handles small, negative and odd values", () => {
    expect(formatCompact(950)).toBe("950");
    expect(formatCompact(0)).toBe("0");
    expect(formatCompact(-3_000)).toBe("-3K");
    expect(formatCompact(Number.NaN)).toBe("0");
  });
});

describe("other formatters", () => {
  it("formats coins, integers and ordinals", () => {
    expect(formatCoins(1_200_000_000)).toBe("1.2B coins");
    expect(formatInt(1234567.4)).toBe("1,234,567");
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101].map(formatOrdinal)).toEqual([
      "1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st",
    ]);
  });

  it("formats run times and dates in UTC", () => {
    expect(formatRunTime(83_456)).toBe("1:23");
    expect(formatRunTime(3_723_000)).toBe("1:02:03");
    expect(formatDate(Date.UTC(2026, 2, 3, 23, 30))).toBe("Mar 3, 2026");
  });
});
