/**
 * SkyBlock calendar maths. One SkyBlock day is 20 real minutes, a month 31 days,
 * a year 12 months (124 real hours). Year 1 began at the epoch below.
 * Matches EliteFarmers' SkyBlockTime (FarmingWeight/src/util/skyblocktime.ts).
 */

export const SKYBLOCK_EPOCH_MS = 1_560_275_700_000;
export const SKYBLOCK_DAY_MS = 20 * 60 * 1000;
export const SKYBLOCK_MONTH_DAYS = 31;
export const SKYBLOCK_YEAR_DAYS = 12 * SKYBLOCK_MONTH_DAYS;
export const SKYBLOCK_YEAR_MS = SKYBLOCK_YEAR_DAYS * SKYBLOCK_DAY_MS;

export interface SkyBlockDate {
  /** 1-based, as shown in game ("Year 530"). */
  year: number;
  /** 1-based, 1 = Early Spring. */
  month: number;
  /** 1-based. */
  day: number;
}

export function skyblockDateAt(ms: number): SkyBlockDate {
  const elapsedDays = Math.floor((ms - SKYBLOCK_EPOCH_MS) / SKYBLOCK_DAY_MS);
  const dayOfYear = ((elapsedDays % SKYBLOCK_YEAR_DAYS) + SKYBLOCK_YEAR_DAYS) % SKYBLOCK_YEAR_DAYS;
  return {
    year: Math.floor(elapsedDays / SKYBLOCK_YEAR_DAYS) + 1,
    month: Math.floor(dayOfYear / SKYBLOCK_MONTH_DAYS) + 1,
    day: (dayOfYear % SKYBLOCK_MONTH_DAYS) + 1,
  };
}

/** Real time at the start of a zero-indexed SkyBlock year / month / day. */
export function timeFromZeroIndexed(year: number, month = 0, day = 0): number {
  const days = year * SKYBLOCK_YEAR_DAYS + month * SKYBLOCK_MONTH_DAYS + day;
  return SKYBLOCK_EPOCH_MS + days * SKYBLOCK_DAY_MS;
}

/**
 * Jacob contest keys look like "160:6_30:WHEAT" or "160:6_30:INK_SACK:3".
 * The year counts from zero while month and day count from one (Elite's fromContestKey).
 */
export function parseContestKey(key: string): { time: number; crop: string } | null {
  const parts = key.split(":");
  if (parts.length < 3) return null;
  const year = Number(parts[0]);
  const [monthText, dayText] = parts[1].split("_");
  const month = Number(monthText);
  const day = Number(dayText);
  const crop = parts.slice(2).join(":");
  if (!Number.isInteger(year) || year < 0) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  if (!Number.isInteger(day) || day < 1 || day > SKYBLOCK_MONTH_DAYS) return null;
  if (!crop) return null;
  return { time: timeFromZeroIndexed(year, month - 1, day - 1), crop };
}

/**
 * `candy_collected.spooky_festival_<n>`: n is read as the zero-indexed SkyBlock year,
 * like contest keys. Likely but not proven: activity timestamps in real 2026 profiles
 * matched the zero-indexed reading in 3 of 4 checks and the one-indexed one in 2 of 4.
 * Being wrong shifts a festival by one SkyBlock year (124 hours).
 * The festival runs Autumn 29th to 31st; this returns the start.
 */
export function spookyFestivalTime(festival: number): number {
  return timeFromZeroIndexed(festival, 7, 28);
}

/**
 * Bingo event ids count months from December 2021 (id 0); /resources/skyblock/bingo
 * returned id 60 = "December 2026" starting 2026-12-01T05:00Z.
 */
export function bingoEvent(id: number): { year: number; month: number; start: number; name: string } {
  const monthsSinceYearZero = 2021 * 12 + 11 + id;
  const year = Math.floor(monthsSinceYearZero / 12);
  const month = monthsSinceYearZero - year * 12;
  const start = Date.UTC(year, month, 1, 5, 0, 0);
  const name = `${new Date(start).toLocaleString("en-US", { month: "long", timeZone: "UTC" })} ${year}`;
  return { year, month, start, name };
}
