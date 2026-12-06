import type { RecapSnapshot } from "@/lib/recap/types";

export interface SnapshotStore {
  /** False for the no-op store, so callers can skip the work entirely. */
  readonly enabled: boolean;
  get(key: string): Promise<RecapSnapshot | null>;
  set(key: string, snapshot: RecapSnapshot): Promise<void>;
}

/** Long enough for a snapshot taken early in one year to still be there as next year's baseline. */
const TTL_SECONDS = 400 * 24 * 60 * 60;
const REQUEST_TIMEOUT_MS = 1500;

export function parseSnapshot(value: unknown): RecapSnapshot | null {
  let parsed: unknown = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!parsed || typeof parsed !== "object") return null;
  const s = parsed as Partial<RecapSnapshot>;
  if (
    s.v !== 1 ||
    typeof s.takenAt !== "number" ||
    typeof s.uuid !== "string" ||
    typeof s.profileId !== "string" ||
    !s.metrics ||
    typeof s.metrics !== "object"
  ) {
    return null;
  }
  return s as RecapSnapshot;
}

export const noopStore: SnapshotStore = {
  enabled: false,
  get: async () => null,
  set: async () => {},
};

export function createMemoryStore(): SnapshotStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    enabled: true,
    data,
    get: async (key) => parseSnapshot(data.get(key) ?? null),
    set: async (key, snapshot) => {
      data.set(key, JSON.stringify(snapshot));
    },
  };
}

/** Upstash / Vercel KV over the Redis REST protocol, with plain fetch. */
export function createRedisRestStore(url: string, token: string): SnapshotStore {
  const endpoint = url.replace(/\/+$/, "");
  async function command(args: string[]): Promise<unknown> {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`snapshot store HTTP ${res.status}`);
    const body = (await res.json()) as { result?: unknown; error?: unknown };
    if (body.error) throw new Error("snapshot store command failed");
    return body.result ?? null;
  }
  return {
    enabled: true,
    get: async (key) => parseSnapshot(await command(["GET", key])),
    set: async (key, snapshot) => {
      await command(["SET", key, JSON.stringify(snapshot), "EX", String(TTL_SECONDS)]);
    },
  };
}

type Env = Record<string, string | undefined>;

/** The first complete URL + token pair (Vercel KV names first, then Upstash), trimmed. */
function redisCredentials(env: Env): { url: string; token: string } | null {
  const pairs: [string | undefined, string | undefined][] = [
    [env.KV_REST_API_URL, env.KV_REST_API_TOKEN],
    [env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN],
  ];
  for (const [url, token] of pairs) {
    if (url?.trim() && token?.trim()) return { url: url.trim(), token: token.trim() };
  }
  return null;
}

/** True exactly when getSnapshotStore(env) returns a real store. */
export function isSnapshotStoreConfigured(env: Env = process.env): boolean {
  return redisCredentials(env) !== null;
}

/** The Redis REST store when configured (Vercel KV or Upstash variable names), else the no-op store. */
export function getSnapshotStore(env: Env = process.env): SnapshotStore {
  if (!isSnapshotStoreConfigured(env)) return noopStore;
  const { url, token } = redisCredentials(env)!;
  return createRedisRestStore(url, token);
}
