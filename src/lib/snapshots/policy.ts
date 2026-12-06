import { computeProgress, snapshotFromRecap } from "@/lib/recap/build";
import type { RecapData, RecapProgress, RecapSnapshot } from "@/lib/recap/types";
import type { SnapshotStore } from "./store";

const STORE_TIMEOUT_MS = 1500;
const MIN_GAP_MS = 7 * 24 * 60 * 60 * 1000;

export const snapshotKeys = (year: number, uuid: string, profileId: string) => ({
  baseline: `recap:snap:v1:baseline:${year}:${uuid}:${profileId}`,
  latest: `recap:snap:v1:latest:${uuid}:${profileId}`,
});

/** Resolves to the store's answer, or to `fallback` on failure or after the time box. */
async function timeboxed<T, F>(work: () => Promise<T>, fallback: F): Promise<T | F> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<F>((resolve) => {
    timer = setTimeout(() => resolve(fallback), STORE_TIMEOUT_MS);
  });
  try {
    return await Promise.race([work().catch(() => fallback), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

const isEarlier = (s: RecapSnapshot | null, current: RecapSnapshot): s is RecapSnapshot =>
  s !== null && s.uuid === current.uuid && s.profileId === current.profileId && s.takenAt < current.takenAt;

/**
 * Records this live recap and returns exact gains since the year's baseline.
 * The baseline is the first snapshot seen this year, or the last one from before this visit.
 * Gains only show once the baseline is at least a week old. Never rejects.
 */
export async function applySnapshotPolicy(
  store: SnapshotStore,
  recap: RecapData,
): Promise<RecapProgress | null> {
  if (!store.enabled || recap.meta.demo) return null;
  try {
    const current = snapshotFromRecap(recap);
    const keys = snapshotKeys(recap.meta.year, current.uuid, current.profileId);

    // A failed read must not count as "no baseline", or a store hiccup would overwrite the real one.
    const FAILED = Symbol("failed");
    const stored = await timeboxed(() => store.get(keys.baseline), FAILED);
    const writes: Promise<unknown>[] = [];
    let baseline: RecapSnapshot | null = null;
    if (stored === FAILED) {
      baseline = null;
    } else if (isEarlier(stored, current)) {
      baseline = stored;
    } else {
      const latest = await timeboxed(() => store.get(keys.latest), FAILED);
      if (latest !== FAILED) {
        const chosen = isEarlier(latest, current) ? latest : current;
        baseline = chosen;
        writes.push(timeboxed(() => store.set(keys.baseline, chosen), undefined));
      }
    }
    // Only after "latest" was read: it is this visit's fallback baseline.
    writes.push(timeboxed(() => store.set(keys.latest, current), undefined));
    await Promise.all(writes);

    if (!baseline) return null;
    if (current.takenAt - baseline.takenAt < MIN_GAP_MS) return null;
    return computeProgress(baseline, current);
  } catch {
    return null;
  }
}
