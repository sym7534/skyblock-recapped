import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProfileRef, RecapData, RecapInput } from "./types";

const cacheLife = vi.fn();
vi.mock("next/cache", () => ({ cacheLife: (...args: unknown[]) => cacheLife(...args) }));

vi.mock("./build", () => ({
  listProfiles: vi.fn(),
  buildRecap: vi.fn((input: RecapInput) => ({
    meta: { year: input.year, generatedAt: input.now, demo: input.demo },
    player: { uuid: input.player.uuid, name: input.player.name },
    profile: { id: input.profileId },
    progress: null,
  })),
  snapshotFromRecap: vi.fn(),
  computeProgress: vi.fn(),
}));

vi.mock("@/fixtures/demo", () => ({
  getDemoInput: vi.fn(() => ({ year: 2026, now: 1, demo: true, player: { uuid: "demo", name: "Demo" }, profileId: "d" })),
}));

vi.mock("@/lib/mojang", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/mojang")>()),
  resolvePlayer: vi.fn(),
}));

vi.mock("@/lib/hypixel/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/hypixel/client")>()),
  fetchProfiles: vi.fn(),
  fetchEnrichments: vi.fn(),
}));

vi.mock("@/lib/hypixel/resources", () => ({
  getResources: vi.fn(async () => ({ skills: { s: 1 }, collections: { c: 1 } })),
}));

vi.mock("@/lib/coflnet", () => ({ getAuctionHistory: vi.fn(async () => null) }));

vi.mock("@/lib/snapshots/policy", () => ({ applySnapshotPolicy: vi.fn(async () => null) }));

import { getAuctionHistory } from "@/lib/coflnet";
import { fetchEnrichments, fetchProfiles } from "@/lib/hypixel/client";
import { resolvePlayer } from "@/lib/mojang";
import { applySnapshotPolicy } from "@/lib/snapshots/policy";
import { buildRecap, listProfiles } from "./build";
import { getDemoRecap, getRecap, getRecapYear } from "./get-recap";

const UUID = "28667672039044989b0019b14a2c34d6";
const PROFILES: ProfileRef[] = [
  { id: "aaaa-1111", name: "Mango", gameMode: "normal", selected: true, level: 200 },
  { id: "bbbb-2222", name: "Apple", gameMode: "ironman", selected: false, level: 90 },
];
const RAW = { success: true, profiles: ["raw"] };
const ENRICH = { player: { p: 1 }, museum: null, garden: { g: 1 }, bingo: null };

let fetchSpy: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("HYPIXEL_API_KEY", "test-key");
  vi.stubEnv("RECAP_YEAR", "");
  fetchSpy = vi.fn(() => Promise.reject(new Error("no network in tests")));
  vi.stubGlobal("fetch", fetchSpy);
  vi.mocked(resolvePlayer).mockResolvedValue({ ok: true, uuid: UUID, name: "Refraction" });
  vi.mocked(fetchProfiles).mockResolvedValue({ ok: true, data: RAW });
  vi.mocked(fetchEnrichments).mockResolvedValue(ENRICH);
  vi.mocked(listProfiles).mockReturnValue(PROFILES);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("getRecapYear", () => {
  it("is the current UTC year, or the previous one during January", () => {
    expect(getRecapYear(Date.UTC(2026, 11, 6))).toBe(2026);
    expect(getRecapYear(Date.UTC(2027, 0, 1))).toBe(2026);
    expect(getRecapYear(Date.UTC(2027, 0, 31, 23, 59))).toBe(2026);
    expect(getRecapYear(Date.UTC(2027, 1, 1))).toBe(2027);
  });

  it("honours a valid RECAP_YEAR and ignores an invalid one", () => {
    vi.stubEnv("RECAP_YEAR", "2025");
    expect(getRecapYear(Date.UTC(2026, 11, 6))).toBe(2025);
    for (const bad of ["abc", "1999", "20251", "2025.5"]) {
      vi.stubEnv("RECAP_YEAR", bad);
      expect(getRecapYear(Date.UTC(2026, 11, 6))).toBe(2026);
    }
  });
});

describe("getRecap", () => {
  it("rejects input that is not a name or uuid before doing anything", async () => {
    const result = await getRecap("not a name!");
    expect(result).toMatchObject({ ok: false, error: { code: "invalid_name" } });
    expect(resolvePlayer).not.toHaveBeenCalled();
  });

  it("returns missing_api_key without the key", async () => {
    vi.stubEnv("HYPIXEL_API_KEY", "");
    expect(await getRecap("Refraction")).toMatchObject({ ok: false, error: { code: "missing_api_key" } });
    expect(resolvePlayer).not.toHaveBeenCalled();
  });

  it("maps resolution failures", async () => {
    vi.mocked(resolvePlayer).mockResolvedValueOnce({ ok: false, reason: "not_found" });
    expect(await getRecap("Nobody")).toMatchObject({ ok: false, error: { code: "player_not_found" } });
    vi.mocked(resolvePlayer).mockResolvedValueOnce({ ok: false, reason: "unavailable" });
    expect(await getRecap("Nobody")).toMatchObject({ ok: false, error: { code: "unknown" } });
    expect(fetchProfiles).not.toHaveBeenCalled();
  });

  it("builds the recap from every source for the selected profile", async () => {
    vi.useFakeTimers({ now: Date.UTC(2026, 11, 6, 12), toFake: ["Date"] });
    const history = { purchases: [], purchasesComplete: true, topPurchases: [], sales: [], salesComplete: true };
    vi.mocked(getAuctionHistory).mockResolvedValueOnce(history);
    const progress = { since: 1, days: 9, gains: [] };
    vi.mocked(applySnapshotPolicy).mockResolvedValueOnce(progress);

    const result = await getRecap("refraction");
    vi.useRealTimers();

    expect(result.ok).toBe(true);
    expect(fetchProfiles).toHaveBeenCalledWith(UUID);
    expect(fetchEnrichments).toHaveBeenCalledWith(UUID, "aaaa-1111");
    expect(getAuctionHistory).toHaveBeenCalledWith(UUID, 2026, Date.UTC(2026, 11, 6, 12));
    expect(buildRecap).toHaveBeenCalledWith({
      year: 2026,
      now: Date.UTC(2026, 11, 6, 12),
      demo: false,
      player: { uuid: UUID, name: "Refraction" },
      profileId: "aaaa-1111",
      hypixel: { profiles: RAW, ...ENRICH },
      resources: { skills: { s: 1 }, collections: { c: 1 } },
      auctionHistory: history,
    });
    expect(result.ok && result.recap.progress).toEqual(progress);
    expect(cacheLife).toHaveBeenCalledWith({ stale: 300, revalidate: 3600, expire: 21600 });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each([
    ["apple", "bbbb-2222"],
    ["APPLE", "bbbb-2222"],
    ["BBBB-2222", "bbbb-2222"],
    ["bbbb2222", "bbbb-2222"],
    [undefined, "aaaa-1111"],
    ["  ", "aaaa-1111"],
  ])("picks the profile for %j", async (requested, id) => {
    await getRecap("Refraction", requested);
    expect(vi.mocked(buildRecap).mock.calls[0][0].profileId).toBe(id);
  });

  it("falls back to the first profile when none is marked selected", async () => {
    vi.mocked(listProfiles).mockReturnValue(PROFILES.map((p) => ({ ...p, selected: false })).reverse());
    await getRecap("Refraction");
    expect(vi.mocked(buildRecap).mock.calls[0][0].profileId).toBe("bbbb-2222");
  });

  it("lists the real profiles when the requested one does not exist", async () => {
    const result = await getRecap("Refraction", "Banana");
    expect(result).toEqual({
      ok: false,
      error: expect.objectContaining({ code: "profile_not_found", playerName: "Refraction", profileNames: ["Mango", "Apple"] }),
    });
    expect(cacheLife).toHaveBeenCalledWith({ stale: 60, revalidate: 120, expire: 600 });
    expect(await getRecap("Refraction", "<b>x</b>")).toMatchObject({ ok: false, error: { code: "profile_not_found" } });
  });

  it("returns no_profiles for players who never joined SkyBlock", async () => {
    vi.mocked(listProfiles).mockReturnValue([]);
    expect(await getRecap("Refraction")).toMatchObject({
      ok: false,
      error: { code: "no_profiles", playerName: "Refraction" },
    });
    expect(fetchEnrichments).not.toHaveBeenCalled();
  });

  it("passes Hypixel failures through and never caches them", async () => {
    vi.mocked(fetchProfiles).mockResolvedValueOnce({
      ok: false,
      error: { code: "rate_limited", message: "busy", retryAfterSeconds: 30 },
    });
    expect(await getRecap("Refraction")).toEqual({
      ok: false,
      error: { code: "rate_limited", message: "busy", retryAfterSeconds: 30, playerName: "Refraction" },
    });
    expect(cacheLife).toHaveBeenCalledWith({ stale: 0, revalidate: 0, expire: 0 });
  });

  it("never throws, even when the builder does", async () => {
    vi.mocked(buildRecap).mockImplementationOnce(() => {
      throw new Error("builder bug");
    });
    expect(await getRecap("Refraction")).toMatchObject({ ok: false, error: { code: "unknown" } });
    vi.mocked(resolvePlayer).mockRejectedValueOnce(new Error("boom"));
    expect(await getRecap("Refraction")).toMatchObject({ ok: false, error: { code: "unknown" } });
  });

  it("shares one load between concurrent identical requests", async () => {
    let release!: () => void;
    vi.mocked(fetchProfiles).mockImplementation(
      () => new Promise((resolve) => (release = () => resolve({ ok: true, data: RAW }))),
    );
    const a = getRecap("Refraction");
    const b = getRecap("refraction", undefined);
    await vi.waitFor(() => expect(fetchProfiles).toHaveBeenCalled());
    release();
    const [ra, rb] = await Promise.all([a, b]);
    expect(ra.ok && rb.ok).toBe(true);
    expect(fetchProfiles).toHaveBeenCalledTimes(1);

    vi.mocked(fetchProfiles).mockResolvedValue({ ok: true, data: RAW });
    await getRecap("Refraction");
    expect(fetchProfiles).toHaveBeenCalledTimes(2);
  });
});

describe("getDemoRecap", () => {
  it("builds the demo without network, key or store", async () => {
    vi.stubEnv("HYPIXEL_API_KEY", "");
    const recap: RecapData = await getDemoRecap();
    expect(recap.meta.demo).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(applySnapshotPolicy).not.toHaveBeenCalled();
    expect(resolvePlayer).not.toHaveBeenCalled();
  });
});
