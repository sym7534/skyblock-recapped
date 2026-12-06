/**
 * Server entry point: resolves a player, fetches everything, returns a RecapResult.
 * STUB - replaced by the fetch-layer implementation. Signatures are the contract.
 */
import "server-only";
import type { RecapData, RecapResult } from "./types";

/** True when HYPIXEL_API_KEY is set (the only required configuration). */
export function isApiKeyConfigured(): boolean {
  return Boolean(process.env.HYPIXEL_API_KEY?.trim());
}

/** The year being recapped: RECAP_YEAR if set, else the current UTC year (previous year during January). */
export function getRecapYear(now: number = Date.now()): number {
  void now;
  throw new Error("getRecapYear: not implemented");
}

/**
 * @param player  Minecraft name or UUID (dashed or not), as typed by the visitor.
 * @param profile Optional profile cute name ("Apple") or profile id. Defaults to the selected profile.
 * Never throws: every failure is an `{ ok: false, error }` result.
 */
export async function getRecap(player: string, profile?: string): Promise<RecapResult> {
  void player;
  void profile;
  throw new Error("getRecap: not implemented");
}

/** The built-in demo recap, built from bundled synthetic fixtures. Works without an API key. */
export async function getDemoRecap(): Promise<RecapData> {
  throw new Error("getDemoRecap: not implemented");
}
