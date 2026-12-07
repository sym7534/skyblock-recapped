/**
 * Server entry point: resolves a player, fetches everything, returns a RecapResult.
 *
 * Caching (Cache Components): only the finished RecapData is cached, never the raw Hypixel
 * payloads (several MB). Player resolution is cached separately for a day in ../mojang.
 *
 * Both use "use cache: remote". Recaps are built at request time, where plain "use cache" keeps
 * its entries in one server instance's memory. On a serverless host that memory is neither shared
 * nor kept, so every view would call Hypixel again. The remote handler is the host's shared cache
 * (Vercel's Runtime Cache); with no handler configured, as under `next start`, it is an
 * in-memory cache in the one server process.
 */
import "server-only";
import { cacheLife } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getDemoInput } from "@/fixtures/demo";
import { getAuctionHistory } from "@/lib/coflnet";
import { fetchEnrichments, fetchProfiles, HYPIXEL_MESSAGES } from "@/lib/hypixel/client";
import { getResources } from "@/lib/hypixel/resources";
import { parsePlayerQuery, resolvePlayer } from "@/lib/mojang";
import { applySnapshotPolicy } from "@/lib/snapshots/policy";
import { getSnapshotStore } from "@/lib/snapshots/store";
import { buildRecap, listProfiles } from "./build";
import type { ProfileRef, RecapData, RecapError, RecapErrorCode, RecapResult } from "./types";

/** True when HYPIXEL_API_KEY is set (the only required configuration). */
export function isApiKeyConfigured(): boolean {
  return Boolean(process.env.HYPIXEL_API_KEY?.trim());
}

/** The year being recapped: RECAP_YEAR if set, else the current UTC year (previous year during January). */
export function getRecapYear(now: number = Date.now()): number {
  const configured = process.env.RECAP_YEAR?.trim();
  if (configured && /^\d{4}$/.test(configured)) {
    const year = Number(configured);
    // SkyBlock opened in 2019.
    if (year >= 2019 && year <= 2100) return year;
  }
  const date = new Date(now);
  const year = date.getUTCFullYear();
  return date.getUTCMonth() === 0 ? year - 1 : year;
}

function failure(code: RecapErrorCode, message: string, extra: Partial<RecapError> = {}): RecapResult {
  return { ok: false, error: { code, message, ...extra } };
}

/** Answers that will not change in the next few minutes; everything else is a transient failure. */
const DEFINITIVE: ReadonlySet<RecapErrorCode> = new Set(["no_profiles", "profile_not_found"]);

/** Cute names and ids only; anything else can never match, so it collapses to one cache key. */
function normaliseProfileArg(profile: string | undefined): string | null {
  if (typeof profile !== "string") return null;
  const key = profile.trim().toLowerCase();
  if (key === "") return null;
  return /^[a-z0-9-]{1,40}$/.test(key) ? key : "-";
}

function pickProfile(profiles: ProfileRef[], key: string | null): ProfileRef | null {
  if (key === null) return profiles.find((p) => p.selected) ?? profiles[0] ?? null;
  const undashed = key.replaceAll("-", "");
  return (
    profiles.find(
      (p) => p.name.toLowerCase() === key || (undashed !== "" && p.id.toLowerCase().replaceAll("-", "") === undashed),
    ) ?? null
  );
}

async function loadRecap(uuid: string, name: string, profileKey: string | null): Promise<RecapResult> {
  try {
    const now = Date.now();
    const year = getRecapYear(now);

    const profilesResult = await fetchProfiles(uuid);
    if (!profilesResult.ok) return { ok: false, error: { ...profilesResult.error, playerName: name } };
    const rawProfiles = profilesResult.data;

    const profiles = listProfiles(rawProfiles, uuid);
    if (profiles.length === 0) {
      return failure("no_profiles", `${name} hasn't played SkyBlock yet.`, { playerName: name });
    }
    const chosen = pickProfile(profiles, profileKey);
    if (!chosen) {
      return failure("profile_not_found", `${name} doesn't have a profile with that name.`, {
        playerName: name,
        profileNames: profiles.map((p) => p.name),
      });
    }

    const [enrichments, auctionHistory, resources] = await Promise.all([
      fetchEnrichments(uuid, chosen.id),
      getAuctionHistory(uuid, year, now),
      getResources(),
    ]);

    const recap = buildRecap({
      year,
      now,
      demo: false,
      player: { uuid, name },
      profileId: chosen.id,
      hypixel: { profiles: rawProfiles, ...enrichments },
      resources,
      auctionHistory,
    });
    const progress = await applySnapshotPolicy(getSnapshotStore(), recap);
    return { ok: true, recap: { ...recap, progress } };
  } catch {
    return failure("unknown", HYPIXEL_MESSAGES.unknown, { playerName: name });
  }
}

/**
 * Concurrent identical requests in this instance (page, OG image and share card all asking at
 * once) share one load. The promise always settles: every call below is time-boxed.
 */
const inflight = new Map<string, Promise<RecapResult>>();

function dedupe(key: string, work: () => Promise<RecapResult>): Promise<RecapResult> {
  const existing = inflight.get(key);
  if (existing) return existing;
  const pending = work().finally(() => inflight.delete(key));
  inflight.set(key, pending);
  return pending;
}

/**
 * The year is derived inside the cached scope (reading the clock outside one would block
 * prerendering), so it is not part of the key: for up to six hours after the year rolls over
 * (February 1) an entry can still show the old year.
 */
async function cachedRecap(uuid: string, name: string, profileKey: string | null): Promise<RecapResult> {
  "use cache: remote";
  const result = await dedupe(`${uuid}|${profileKey ?? ""}`, () => loadRecap(uuid, name, profileKey));
  if (result.ok) {
    // Hypixel's API policy asks for caching measured in hours: reused for an hour, then refreshed
    // by the next visit (a shared store may serve the old copy while it does), never used past six.
    cacheLife({ stale: 300, revalidate: 3600, expire: 21600 });
  } else if (DEFINITIVE.has(result.error.code)) {
    cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  } else {
    // expire 0 is never stored in production, so rate limits and outages are retried on the next visit.
    cacheLife({ stale: 0, revalidate: 0, expire: 0 });
  }
  return result;
}

/**
 * @param player  Minecraft name or UUID (dashed or not), as typed by the visitor.
 * @param profile Optional profile cute name ("Apple") or profile id. Defaults to the selected profile.
 * Never throws: every failure is an `{ ok: false, error }` result.
 */
export async function getRecap(player: string, profile?: string): Promise<RecapResult> {
  try {
    const query = typeof player === "string" ? parsePlayerQuery(player) : null;
    if (!query) {
      return failure("invalid_name", "That doesn't look like a Minecraft name. Names are 1-16 letters, numbers or underscores.");
    }
    if (!isApiKeyConfigured()) return failure("missing_api_key", HYPIXEL_MESSAGES.missing);

    const resolved = await resolvePlayer(query);
    if (!resolved.ok) {
      if (resolved.reason === "not_found") {
        return failure(
          "player_not_found",
          query.kind === "name"
            ? `We couldn't find a Minecraft account called ${player.trim()}.`
            : "We couldn't find a Minecraft account with that UUID.",
        );
      }
      return failure("unknown", "We couldn't reach the Minecraft account service. Please try again in a minute.");
    }
    return await cachedRecap(resolved.uuid, resolved.name, normaliseProfileArg(profile));
  } catch (error) {
    // Next.js signals prerender bail-outs by throwing; those must reach the framework.
    unstable_rethrow(error);
    return failure("unknown", HYPIXEL_MESSAGES.unknown);
  }
}

/** The built-in demo recap, built from bundled synthetic fixtures. Works without an API key. */
export async function getDemoRecap(): Promise<RecapData> {
  "use cache";
  cacheLife("max");
  return buildRecap(getDemoInput());
}
