/**
 * The built-in demo player: synthetic raw API responses for a fictional account.
 * STUB - replaced by the builder implementation. Signature is the contract.
 */
import type { RecapInput } from "@/lib/recap/types";

/**
 * A complete, deterministic RecapInput (fixed `year` and `now`, bundled resources),
 * so the demo recap is identical on every render and needs no network.
 */
export function getDemoInput(): RecapInput {
  throw new Error("getDemoInput: not implemented");
}
