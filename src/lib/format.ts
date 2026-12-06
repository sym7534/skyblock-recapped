/** Display formatting shared by the story, the share card and the OG image. */

const COMPACT_UNITS: [number, string][] = [
  [1e12, "T"],
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "K"],
];

/** 1234 -> "1,234". */
export function formatInt(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return Math.round(value).toLocaleString("en-US");
}

/**
 * 1_530_000 -> "1.53M", 12_400 -> "12.4K", 950 -> "950".
 * Keeps three significant digits and trims trailing zeros.
 */
export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  for (const [size, unit] of COMPACT_UNITS) {
    if (abs >= size) {
      const scaled = abs / size;
      const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
      const fixed = scaled.toFixed(digits);
      // Trim zeros only after a decimal point: "1.50" -> "1.5", but "640" stays "640".
      const text = fixed.includes(".") ? fixed.replace(/\.?0+$/, "") : fixed;
      return `${sign}${text}${unit}`;
    }
  }
  return `${sign}${Math.round(abs)}`;
}

/** Coins, compact: 1_200_000_000 -> "1.2B coins". */
export function formatCoins(value: number): string {
  return `${formatCompact(value)} coins`;
}

/** 83_456 ms -> "1:23", 3_723_000 ms -> "1:02:03". */
export function formatRunTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const ss = String(seconds).padStart(2, "0");
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${ss}`;
  return `${minutes}:${ss}`;
}

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** Epoch ms -> "Mar 3, 2026" (UTC, so server and client render the same text). */
export function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Epoch ms -> "Mar 3" (UTC). */
export function formatDayMonth(ms: number): string {
  return new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** 1 -> "1st", 22 -> "22nd". */
export function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  const suffix = ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${suffix}`;
}
