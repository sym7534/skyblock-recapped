import "server-only";
import type { RecapError } from "@/lib/recap/types";

// HYPIXEL_API_URL points the client at a local mock for end-to-end checks; leave it unset in production.
const BASE = process.env.HYPIXEL_API_URL?.trim().replace(/\/+$/, "") || "https://api.hypixel.net/v2";
const PROFILES_TIMEOUT_MS = 10_000;
const OPTIONAL_TIMEOUT_MS = 6_000;
/** A full recap spends up to this many requests, so a new one is refused when fewer remain. */
export const RECAP_REQUEST_COST = 5;

export type HypixelResult<T> = { ok: true; data: T } | { ok: false; error: RecapError };

/**
 * The key's budget as Hypixel last reported it, shared by every request in this instance.
 * Decremented locally on each send so a burst of concurrent recaps is counted before the
 * responses come back.
 */
const budget = { remaining: null as number | null, resetAt: 0 };

export function resetHypixelBudget(): void {
  budget.remaining = null;
  budget.resetAt = 0;
}

function secondsUntilReset(now: number): number {
  return Math.max(1, Math.ceil((budget.resetAt - now) / 1000));
}

/** Null when the budget allows `reserve` more requests, else how long to wait. */
function budgetWait(reserve: number, now: number): number | null {
  if (budget.remaining === null || now >= budget.resetAt) return null;
  return budget.remaining < reserve ? secondsUntilReset(now) : null;
}

function headerNumber(headers: Headers, name: string): number | null {
  const raw = headers.get(name);
  if (raw === null || raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function recordBudget(headers: Headers, status: number, now: number): void {
  const remaining = headerNumber(headers, "ratelimit-remaining");
  const reset = headerNumber(headers, "ratelimit-reset");
  const retryAfter = headerNumber(headers, "retry-after");
  if (remaining !== null) budget.remaining = remaining;
  if (reset !== null) budget.resetAt = now + reset * 1000;
  if (status === 429) {
    // A 429 without budget headers still means "stop": hold off until the window turns.
    if (remaining === null) budget.remaining = 0;
    if (retryAfter !== null) budget.resetAt = Math.max(budget.resetAt, now + retryAfter * 1000);
    if (budget.resetAt <= now) budget.resetAt = now + 60_000;
  }
}

const MESSAGES = {
  missing: "Live recaps aren't switched on yet. Try the demo in the meantime!",
  invalidKey: "Our connection to Hypixel isn't working right now. Please try again later.",
  rateLimited: "Lots of players are getting recapped right now. Please try again in a moment.",
  unavailable: "Hypixel isn't answering right now. Please try again in a few minutes.",
  unknown: "Something went wrong while loading this player. Please try again.",
} as const;

export function rateLimitedError(retryAfterSeconds: number): RecapError {
  return { code: "rate_limited", message: MESSAGES.rateLimited, retryAfterSeconds };
}

/** Hypixel's own error bodies are tiny; anything bigger is not one of them. */
const ERROR_BODY_LIMIT = 16 * 1024;

/** Parses a small JSON body, giving up (and cancelling the rest) past ERROR_BODY_LIMIT. */
async function readSmallJson(res: Response): Promise<unknown> {
  const reader = res.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > ERROR_BODY_LIMIT) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    await reader.cancel().catch(() => {});
    return null;
  }
}

/**
 * Only Hypixel's own JSON answer means the key is wrong. A CDN block page (HTML, served to some
 * shared hosting IPs) is an outage from our side, not a key problem to chase.
 */
function isKeyRejection(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const { success, cause } = body as { success?: unknown; cause?: unknown };
  return success === false && typeof cause === "string" && /api[\s_-]?key/i.test(cause);
}

function errorForStatus(status: number, headers: Headers): RecapError {
  if (status === 429) {
    return rateLimitedError(headerNumber(headers, "retry-after") ?? headerNumber(headers, "ratelimit-reset") ?? 60);
  }
  if (status >= 500) return { code: "hypixel_unavailable", message: MESSAGES.unavailable };
  return { code: "unknown", message: MESSAGES.unknown };
}

interface RequestOptions {
  timeoutMs: number;
  /** Requests that must remain in the budget before this one is sent. */
  reserve: number;
}

async function request(
  path: string,
  params: Record<string, string>,
  { timeoutMs, reserve }: RequestOptions,
): Promise<HypixelResult<Record<string, unknown>>> {
  const key = process.env.HYPIXEL_API_KEY?.trim();
  if (!key) return { ok: false, error: { code: "missing_api_key", message: MESSAGES.missing } };

  const wait = budgetWait(reserve, Date.now());
  if (wait !== null) return { ok: false, error: rateLimitedError(wait) };
  if (budget.remaining !== null) budget.remaining -= 1;

  const url = `${BASE}${path}?${new URLSearchParams(params)}`;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "API-Key": key, accept: "application/json" },
      // Raw profile payloads run to several MB: never let them into the data cache.
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    return { ok: false, error: { code: "hypixel_unavailable", message: MESSAGES.unavailable } };
  }
  recordBudget(res.headers, res.status, Date.now());
  if (res.status === 403) {
    return isKeyRejection(await readSmallJson(res))
      ? { ok: false, error: { code: "invalid_api_key", message: MESSAGES.invalidKey } }
      : { ok: false, error: { code: "hypixel_unavailable", message: MESSAGES.unavailable } };
  }
  if (!res.ok) {
    await res.body?.cancel().catch(() => {});
    return { ok: false, error: errorForStatus(res.status, res.headers) };
  }
  try {
    const body: unknown = await res.json();
    if (!body || typeof body !== "object" || (body as { success?: unknown }).success !== true) {
      return { ok: false, error: { code: "hypixel_unavailable", message: MESSAGES.unavailable } };
    }
    return { ok: true, data: body as Record<string, unknown> };
  } catch {
    // A body cut off by the timeout or a broken proxy page.
    return { ok: false, error: { code: "hypixel_unavailable", message: MESSAGES.unavailable } };
  }
}

/** The essential call: every SkyBlock profile of the player (raw response). */
export function fetchProfiles(uuid: string): Promise<HypixelResult<unknown>> {
  return request("/skyblock/profiles", { uuid }, { timeoutMs: PROFILES_TIMEOUT_MS, reserve: RECAP_REQUEST_COST });
}

async function optional(path: string, params: Record<string, string>): Promise<unknown | null> {
  const result = await request(path, params, { timeoutMs: OPTIONAL_TIMEOUT_MS, reserve: 1 });
  return result.ok ? result.data : null;
}

export interface Enrichments {
  player: unknown | null;
  museum: unknown | null;
  garden: unknown | null;
  bingo: unknown | null;
}

/** The optional sources, in parallel. Each one that fails is simply null. */
export async function fetchEnrichments(uuid: string, profileId: string): Promise<Enrichments> {
  const [player, museum, garden, bingo] = await Promise.all([
    optional("/player", { uuid }),
    optional("/skyblock/museum", { profile: profileId }),
    optional("/skyblock/garden", { profile: profileId }),
    optional("/skyblock/bingo", { uuid }),
  ]);
  return { player, museum, garden, bingo };
}

export const HYPIXEL_MESSAGES = MESSAGES;
