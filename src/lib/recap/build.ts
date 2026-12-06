/**
 * Pure recap builder: raw API responses in, `RecapData` out. No I/O.
 * STUB - replaced by the builder implementation. Signatures are the contract.
 */
import type {
  ProfileRef,
  RecapData,
  RecapInput,
  RecapProgress,
  RecapSnapshot,
} from "./types";

/** Every SkyBlock profile the player is a member of, selected one first. Empty when there are none. */
export function listProfiles(rawProfiles: unknown, uuid: string): ProfileRef[] {
  void rawProfiles;
  void uuid;
  throw new Error("listProfiles: not implemented");
}

/** Builds the full recap for `input.profileId`. Never throws on missing or odd fields. */
export function buildRecap(input: RecapInput): RecapData {
  void input;
  throw new Error("buildRecap: not implemented");
}

/** Compact numbers worth comparing later (levels, xp, coins, kill counts...). */
export function snapshotFromRecap(recap: RecapData): RecapSnapshot {
  void recap;
  throw new Error("snapshotFromRecap: not implemented");
}

/** Gains between two snapshots of the same profile; null when there is nothing worth showing. */
export function computeProgress(
  baseline: RecapSnapshot,
  current: RecapSnapshot,
): RecapProgress | null {
  void baseline;
  void current;
  throw new Error("computeProgress: not implemented");
}
