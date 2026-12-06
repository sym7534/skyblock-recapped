import "server-only";

const BASE = "https://api.hypixel.net/v2/resources/skyblock";
const TIMEOUT_MS = 2500;
const LIVE_TTL_MS = 24 * 60 * 60 * 1000;
/** After a failed live fetch the bundled copy is used, and the live one retried an hour later. */
const FALLBACK_TTL_MS = 60 * 60 * 1000;

export interface SkyblockResources {
  skills: unknown;
  collections: unknown;
}

let memo: { value: Promise<SkyblockResources>; expiresAt: number } | null = null;

export function resetResourcesMemo(): void {
  memo = null;
}

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * The live responses carry long unlock and description texts the builder never reads; keep the
 * same trimmed shape as the bundled snapshots (see scripts/sync-resources.mjs) so the memo stays small.
 */
function trimSkills(raw: Json): Json | null {
  if (raw.success !== true || !isObject(raw.skills)) return null;
  const skills: Json = {};
  for (const [id, s] of Object.entries(raw.skills)) {
    if (!isObject(s) || !Array.isArray(s.levels)) return null;
    skills[id] = {
      name: s.name,
      maxLevel: s.maxLevel,
      levels: s.levels.map((l: Json) => ({ level: l?.level, totalExpRequired: l?.totalExpRequired })),
    };
  }
  return { success: true, lastUpdated: raw.lastUpdated, version: raw.version, skills };
}

function trimCollections(raw: Json): Json | null {
  if (raw.success !== true || !isObject(raw.collections)) return null;
  const collections: Json = {};
  for (const [id, c] of Object.entries(raw.collections)) {
    if (!isObject(c) || !isObject(c.items)) return null;
    const items: Json = {};
    for (const [itemId, item] of Object.entries(c.items)) {
      if (!isObject(item) || !Array.isArray(item.tiers)) return null;
      items[itemId] = {
        name: item.name,
        maxTiers: item.maxTiers,
        tiers: item.tiers.map((t: Json) => ({ tier: t?.tier, amountRequired: t?.amountRequired })),
      };
    }
    collections[id] = { name: c.name, items };
  }
  return { success: true, lastUpdated: raw.lastUpdated, version: raw.version, collections };
}

async function live(path: string, trim: (raw: Json) => Json | null): Promise<Json | null> {
  try {
    const res = await fetch(`${BASE}/${path}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const body: unknown = await res.json();
    return isObject(body) ? trim(body) : null;
  } catch {
    return null;
  }
}

async function load(): Promise<{ value: SkyblockResources; fromLive: boolean }> {
  const [skills, collections] = await Promise.all([
    live("skills", trimSkills),
    live("collections", trimCollections),
  ]);
  if (skills && collections) return { value: { skills, collections }, fromLive: true };
  const [bundledSkills, bundledCollections] = await Promise.all([
    skills ? null : import("@/data/hypixel/skills.json").then((m) => m.default),
    collections ? null : import("@/data/hypixel/collections.json").then((m) => m.default),
  ]);
  return {
    value: { skills: skills ?? bundledSkills, collections: collections ?? bundledCollections },
    fromLive: false,
  };
}

/** Skill and collection tables: live from Hypixel (keyless), else the bundled snapshots. Never rejects. */
export function getResources(now: number = Date.now()): Promise<SkyblockResources> {
  if (memo && now < memo.expiresAt) return memo.value;
  const entry = { value: null as unknown as Promise<SkyblockResources>, expiresAt: now + LIVE_TTL_MS };
  entry.value = load().then(({ value, fromLive }) => {
    if (!fromLive) entry.expiresAt = Date.now() + FALLBACK_TTL_MS;
    return value;
  });
  memo = entry;
  return entry.value;
}
