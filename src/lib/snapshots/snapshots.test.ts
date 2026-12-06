import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RecapData, RecapProgress, RecapSnapshot } from "@/lib/recap/types";

vi.mock("@/lib/recap/build", () => ({
  snapshotFromRecap: (recap: RecapData): RecapSnapshot => ({
    v: 1,
    takenAt: recap.meta.generatedAt,
    uuid: recap.player.uuid,
    profileId: recap.profile.id,
    metrics: { "level.xp": (recap.level?.xp as number) ?? 0 },
  }),
  computeProgress: vi.fn(
    (baseline: RecapSnapshot, current: RecapSnapshot): RecapProgress => ({
      since: baseline.takenAt,
      days: Math.round((current.takenAt - baseline.takenAt) / 86_400_000),
      gains: [],
    }),
  ),
}));

import { computeProgress } from "@/lib/recap/build";
import { applySnapshotPolicy, snapshotKeys } from "./policy";
import {
  createMemoryStore,
  createRedisRestStore,
  getSnapshotStore,
  isSnapshotStoreConfigured,
  noopStore,
  type SnapshotStore,
} from "./store";

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 2, 1);
const UUID = "28667672039044989b0019b14a2c34d6";
const PROFILE = "profile-1";
const keys = snapshotKeys(2026, UUID, PROFILE);

function recapAt(at: number, xp = at / DAY, demo = false): RecapData {
  return {
    meta: { year: 2026, generatedAt: at, demo },
    player: { uuid: UUID },
    profile: { id: PROFILE },
    level: { xp },
  } as unknown as RecapData;
}

const snap = (at: number): RecapSnapshot => ({ v: 1, takenAt: at, uuid: UUID, profileId: PROFILE, metrics: {} });

beforeEach(() => {
  vi.mocked(computeProgress).mockClear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("applySnapshotPolicy", () => {
  it("stores the first visit as both baseline and latest, without progress", async () => {
    const store = createMemoryStore();
    expect(await applySnapshotPolicy(store, recapAt(T0))).toBeNull();
    expect(JSON.parse(store.data.get(keys.baseline)!).takenAt).toBe(T0);
    expect(JSON.parse(store.data.get(keys.latest)!).takenAt).toBe(T0);
    expect(computeProgress).not.toHaveBeenCalled();
  });

  it("shows gains once the baseline is at least a week old, and keeps the baseline", async () => {
    const store = createMemoryStore();
    await applySnapshotPolicy(store, recapAt(T0));
    expect(await applySnapshotPolicy(store, recapAt(T0 + 3 * DAY))).toBeNull();
    const progress = await applySnapshotPolicy(store, recapAt(T0 + 8 * DAY));
    expect(progress).toEqual({ since: T0, days: 8, gains: [] });
    expect(JSON.parse(store.data.get(keys.baseline)!).takenAt).toBe(T0);
    expect(JSON.parse(store.data.get(keys.latest)!).takenAt).toBe(T0 + 8 * DAY);
  });

  it("adopts the previous latest snapshot as this year's baseline", async () => {
    const store = createMemoryStore();
    const lastYear = Date.UTC(2025, 11, 20);
    await store.set(snapshotKeys(2025, UUID, PROFILE).latest, snap(lastYear));
    await store.set(keys.latest, snap(lastYear));

    const progress = await applySnapshotPolicy(store, recapAt(T0));
    expect(progress?.since).toBe(lastYear);
    expect(JSON.parse(store.data.get(keys.baseline)!).takenAt).toBe(lastYear);
    expect(JSON.parse(store.data.get(keys.latest)!).takenAt).toBe(T0);
  });

  it("does not overwrite the baseline when reading it failed", async () => {
    const memory = createMemoryStore();
    await memory.set(keys.baseline, snap(T0));
    const flaky: SnapshotStore = {
      enabled: true,
      get: async (key) => {
        if (key === keys.baseline) throw new Error("boom");
        return memory.get(key);
      },
      set: (key, value) => memory.set(key, value),
    };
    expect(await applySnapshotPolicy(flaky, recapAt(T0 + 30 * DAY))).toBeNull();
    expect(JSON.parse(memory.data.get(keys.baseline)!).takenAt).toBe(T0);
    expect(JSON.parse(memory.data.get(keys.latest)!).takenAt).toBe(T0 + 30 * DAY);
  });

  it("time-boxes a hanging store and swallows write failures", async () => {
    vi.useFakeTimers();
    const hanging: SnapshotStore = {
      enabled: true,
      get: () => new Promise(() => {}),
      set: async () => {
        throw new Error("write failed");
      },
    };
    const pending = applySnapshotPolicy(hanging, recapAt(T0));
    await vi.advanceTimersByTimeAsync(1600);
    await expect(pending).resolves.toBeNull();
  });

  it("never touches the store for the demo or when disabled", async () => {
    const store = createMemoryStore();
    const get = vi.spyOn(store, "get");
    expect(await applySnapshotPolicy(store, recapAt(T0, 1, true))).toBeNull();
    expect(get).not.toHaveBeenCalled();
    expect(await applySnapshotPolicy(noopStore, recapAt(T0))).toBeNull();
  });

  it("returns null when computing progress throws", async () => {
    const store = createMemoryStore();
    await store.set(keys.baseline, snap(T0));
    vi.mocked(computeProgress).mockImplementationOnce(() => {
      throw new Error("bug");
    });
    expect(await applySnapshotPolicy(store, recapAt(T0 + 10 * DAY))).toBeNull();
  });
});

describe("Redis REST store", () => {
  it("speaks the Upstash REST protocol", async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const command = JSON.parse(String(init.body)) as string[];
      const result = command[0] === "GET" ? JSON.stringify(snap(T0)) : "OK";
      return new Response(JSON.stringify({ result }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const store = createRedisRestStore("https://kv.example.test/", "tok");

    await expect(store.get("k")).resolves.toEqual(snap(T0));
    await store.set("k", snap(T0));

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://kv.example.test");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ authorization: "Bearer tok" });
    expect(JSON.parse(String(init.body))).toEqual(["GET", "k"]);
    const setCommand = JSON.parse(String(fetchMock.mock.calls[1][1].body));
    expect(setCommand.slice(0, 2)).toEqual(["SET", "k"]);
    expect(JSON.parse(setCommand[2])).toEqual(snap(T0));
    expect(setCommand[3]).toBe("EX");
  });

  it("rejects on errors (the policy swallows them) and ignores garbage values", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "WRONGPASS" }), { status: 200 })));
    await expect(createRedisRestStore("https://kv.example.test", "t").get("k")).rejects.toThrow();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ result: "not json" }), { status: 200 })));
    await expect(createRedisRestStore("https://kv.example.test", "t").get("k")).resolves.toBeNull();
  });

  it("is chosen from either naming scheme, else the no-op store", () => {
    expect(getSnapshotStore({}).enabled).toBe(false);
    expect(getSnapshotStore({ KV_REST_API_URL: "https://a", KV_REST_API_TOKEN: "t" }).enabled).toBe(true);
    expect(getSnapshotStore({ UPSTASH_REDIS_REST_URL: "https://a", UPSTASH_REDIS_REST_TOKEN: "t" }).enabled).toBe(true);
    expect(getSnapshotStore({ KV_REST_API_URL: "https://a", UPSTASH_REDIS_REST_TOKEN: "t" }).enabled).toBe(false);
  });

  it("reports configuration exactly when a real store would be used", () => {
    const envs: Record<string, string | undefined>[] = [
      {},
      { KV_REST_API_URL: "https://a", KV_REST_API_TOKEN: "t" },
      { UPSTASH_REDIS_REST_URL: "https://a", UPSTASH_REDIS_REST_TOKEN: "t" },
      { KV_REST_API_URL: "https://a", UPSTASH_REDIS_REST_TOKEN: "t" },
      { KV_REST_API_URL: "https://a", KV_REST_API_TOKEN: "   " },
      { KV_REST_API_URL: "", KV_REST_API_TOKEN: "t", UPSTASH_REDIS_REST_URL: "https://b", UPSTASH_REDIS_REST_TOKEN: "u" },
    ];
    expect(envs.map((env) => isSnapshotStoreConfigured(env))).toEqual([false, true, true, false, false, true]);
    for (const env of envs) {
      expect(getSnapshotStore(env).enabled).toBe(isSnapshotStoreConfigured(env));
    }
  });
});
