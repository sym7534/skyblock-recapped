import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import bundledCollections from "@/data/hypixel/collections.json";
import bundledSkills from "@/data/hypixel/skills.json";
import { getResources, resetResourcesMemo } from "./resources";

const liveSkills = {
  success: true,
  lastUpdated: 1,
  version: "live",
  skills: {
    FARMING: {
      name: "Farming",
      description: "long text",
      maxLevel: 60,
      levels: [{ level: 1, totalExpRequired: 50, unlocks: ["a", "b"] }],
    },
  },
};
const liveCollections = {
  success: true,
  lastUpdated: 1,
  version: "live",
  collections: {
    FARMING: {
      name: "Farming",
      items: { WHEAT: { name: "Wheat", maxTiers: 1, tiers: [{ tier: 1, amountRequired: 50, unlocks: ["x"] }] } },
    },
  },
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  resetResourcesMemo();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getResources", () => {
  it("uses the live tables, trimmed to the bundled shape, and memoises them", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      json(String(url).endsWith("/skills") ? liveSkills : liveCollections),
    );
    const first = await getResources();
    expect(first.skills).toEqual({
      success: true,
      lastUpdated: 1,
      version: "live",
      skills: { FARMING: { name: "Farming", maxLevel: 60, levels: [{ level: 1, totalExpRequired: 50 }] } },
    });
    expect(first.collections).toMatchObject({
      version: "live",
      collections: { FARMING: { items: { WHEAT: { tiers: [{ tier: 1, amountRequired: 50 }] } } } },
    });
    await getResources();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("falls back to the bundled snapshot per table", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      String(url).endsWith("/skills") ? json({}, 503) : json(liveCollections),
    );
    const result = await getResources();
    expect(result.skills).toEqual(bundledSkills);
    expect((result.collections as { version: string }).version).toBe("live");
  });

  it("falls back on network errors and odd payloads, and retries live later", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed")).mockResolvedValueOnce(json({ success: true }));
    const now = Date.now();
    const result = await getResources(now);
    expect(result).toEqual({ skills: bundledSkills, collections: bundledCollections });

    fetchMock.mockImplementation(async (url: string) =>
      json(String(url).endsWith("/skills") ? liveSkills : liveCollections),
    );
    await getResources(now + 1000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const later = await getResources(now + 2 * 60 * 60 * 1000);
    expect((later.skills as { version: string }).version).toBe("live");
  });
});
