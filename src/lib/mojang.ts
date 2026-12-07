import "server-only";
import { cacheLife } from "next/cache";

export type PlayerQuery = { kind: "name"; value: string } | { kind: "uuid"; value: string };

export type ResolveResult =
  | { ok: true; uuid: string; name: string }
  /** not_found is definitive; unavailable means every provider failed transiently. */
  | { ok: false; reason: "not_found" | "unavailable" };

const NAME_RE = /^[A-Za-z0-9_]{1,16}$/;
const UUID_RE = /^[0-9a-f]{32}$/;
const PROVIDER_TIMEOUT_MS = 3500;
const USER_AGENT = "SkyBlockRecapped/1.0";

/** Classifies what a visitor typed; null when it is neither a name nor a UUID. */
export function parsePlayerQuery(input: string): PlayerQuery | null {
  const trimmed = input.trim();
  // Names are case-insensitive upstream; lowercasing lets "Foo" and "foo" share one cache entry.
  if (NAME_RE.test(trimmed)) return { kind: "name", value: trimmed.toLowerCase() };
  const hex = trimmed.toLowerCase();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(hex) || UUID_RE.test(hex)) {
    return { kind: "uuid", value: hex.replaceAll("-", "") };
  }
  return null;
}

type Attempt = { found: { uuid: string; name: string } } | "not_found" | "retry";

interface Provider {
  url: (query: PlayerQuery) => string;
  parse: (status: number, body: unknown) => Attempt;
}

function identity(id: unknown, name: unknown): { uuid: string; name: string } | null {
  if (typeof id !== "string" || typeof name !== "string") return null;
  const uuid = id.toLowerCase().replaceAll("-", "");
  if (!UUID_RE.test(uuid) || !NAME_RE.test(name)) return null;
  return { uuid, name };
}

/** Mojang-style APIs: 200 {id, name}; 204 or 404 means the account does not exist. */
function mojangStyle(status: number, body: unknown): Attempt {
  if (status === 204 || status === 404) return "not_found";
  if (status !== 200 || !body || typeof body !== "object") return "retry";
  const found = identity((body as { id?: unknown }).id, (body as { name?: unknown }).name);
  return found ? { found } : "retry";
}

const PROVIDERS: Provider[] = [
  {
    url: (q) =>
      q.kind === "name"
        ? `https://api.minecraftservices.com/minecraft/profile/lookup/name/${encodeURIComponent(q.value)}`
        : `https://api.minecraftservices.com/minecraft/profile/lookup/${q.value}`,
    parse: mojangStyle,
  },
  {
    url: (q) =>
      q.kind === "name"
        ? `https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(q.value)}`
        : `https://sessionserver.mojang.com/session/minecraft/profile/${q.value}`,
    parse: mojangStyle,
  },
  {
    url: (q) => `https://playerdb.co/api/player/minecraft/${encodeURIComponent(q.value)}`,
    parse: (status, body) => {
      const b = (body ?? {}) as { code?: unknown; data?: { player?: { username?: unknown; raw_id?: unknown } } };
      if (status === 200 && b.code === "player.found") {
        const found = identity(b.data?.player?.raw_id, b.data?.player?.username);
        return found ? { found } : "retry";
      }
      // playerdb reports a missing account as a 4xx with one of these codes; its 5xx mean Mojang failed upstream.
      if (status < 500 && typeof b.code === "string" && /not_found|invalid_username|invalid_uuid/.test(b.code)) {
        return "not_found";
      }
      return "retry";
    },
  },
];

async function attempt(provider: Provider, query: PlayerQuery): Promise<Attempt> {
  try {
    const res = await fetch(provider.url(query), {
      headers: { accept: "application/json", "user-agent": USER_AGENT },
      cache: "no-store",
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });
    if (res.status === 429 || res.status >= 500) return "retry";
    const body: unknown = res.status === 204 ? null : await res.json().catch(() => null);
    return provider.parse(res.status, body);
  } catch {
    return "retry";
  }
}

/** Tries each provider in order; a definitive "no such player" stops the chain. */
export async function resolvePlayerUncached(query: PlayerQuery): Promise<ResolveResult> {
  for (const provider of PROVIDERS) {
    const result = await attempt(provider, query);
    if (result === "not_found") return { ok: false, reason: "not_found" };
    if (result !== "retry") return { ok: true, ...result.found };
  }
  return { ok: false, reason: "unavailable" };
}

/**
 * resolvePlayerUncached behind the Next cache: a day for hits, briefly for unknown names, never for outages.
 * Remote for the same reason as the recap cache (see recap/get-recap): it runs at request time.
 */
export async function resolvePlayer(query: PlayerQuery): Promise<ResolveResult> {
  "use cache: remote";
  const result = await resolvePlayerUncached(query);
  if (result.ok) cacheLife("days");
  else if (result.reason === "not_found") cacheLife({ stale: 60, revalidate: 300, expire: 900 });
  else cacheLife({ stale: 0, revalidate: 0, expire: 0 });
  return result;
}
