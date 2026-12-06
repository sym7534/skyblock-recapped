/**
 * Safe readers for untrusted JSON. Every raw field goes through these so a
 * missing block, a null or a wrong type degrades to an empty value instead of throwing.
 */

export type Obj = Record<string, unknown>;

export function isObj(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function obj(value: unknown): Obj {
  return isObj(value) ? value : {};
}

export function objOrNull(value: unknown): Obj | null {
  return isObj(value) ? value : null;
}

export function arr(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** Finite number, or the fallback. Numeric strings count: Hypixel sends a few. */
export function num(value: unknown, fallback = 0): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

export function numOrNull(value: unknown): number | null {
  const parsed = num(value, Number.NaN);
  return Number.isNaN(parsed) ? null : parsed;
}

export function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function strOrNull(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

/** Reads a nested field: get(member, "player_stats", "kills"). */
export function get(value: unknown, ...path: string[]): unknown {
  let current: unknown = value;
  for (const key of path) {
    if (!isObj(current)) return undefined;
    current = current[key];
  }
  return current;
}

export function has(value: unknown, ...path: string[]): boolean {
  return get(value, ...path) !== undefined;
}

/** Numeric entries of an object, skipping anything that is not a number. */
export function numericEntries(value: unknown): [string, number][] {
  const out: [string, number][] = [];
  for (const [key, raw] of Object.entries(obj(value))) {
    const n = numOrNull(raw);
    if (n !== null) out.push([key, n]);
  }
  return out;
}

/** "c06f8906-4c8a-..." -> "c06f89064c8a...". */
export function normalizeUuid(value: unknown): string {
  return str(value).replace(/-/g, "").toLowerCase();
}

/** Runs a section builder; a bug in one section must not take the whole recap down. */
export function attempt<T>(build: () => T, fallback: T): T {
  try {
    return build();
  } catch {
    return fallback;
  }
}

export function round(value: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}
