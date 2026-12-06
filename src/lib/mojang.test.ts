import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cacheLife = vi.fn();
vi.mock("next/cache", () => ({ cacheLife: (...args: unknown[]) => cacheLife(...args) }));

import { parsePlayerQuery, resolvePlayer, resolvePlayerUncached } from "./mojang";

const REFRACTION = "28667672039044989b0019b14a2c34d6";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  cacheLife.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parsePlayerQuery", () => {
  it.each(["Refraction", "a", "Name_With_16chrs", "  padded_  "])("accepts the name %j", (input) => {
    expect(parsePlayerQuery(input)).toEqual({ kind: "name", value: input.trim().toLowerCase() });
  });

  it.each([
    "28667672-0390-4498-9b00-19b14a2c34d6",
    "28667672039044989B0019B14A2C34D6",
    REFRACTION,
  ])("accepts the uuid %j", (input) => {
    expect(parsePlayerQuery(input)).toEqual({ kind: "uuid", value: REFRACTION });
  });

  it.each(["", "   ", "seventeen_chars_x", "bad-name", "名前", "a b", "2866767203904498-9b0019b14a2c34d6", "<script>"])(
    "rejects %j",
    (input) => {
      expect(parsePlayerQuery(input)).toBeNull();
    },
  );
});

describe("resolvePlayerUncached", () => {
  it("uses minecraftservices first and returns the canonical name", async () => {
    fetchMock.mockResolvedValueOnce(json({ id: REFRACTION, name: "Refraction" }));
    await expect(resolvePlayerUncached({ kind: "name", value: "refraction" })).resolves.toEqual({
      ok: true,
      uuid: REFRACTION,
      name: "Refraction",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "https://api.minecraftservices.com/minecraft/profile/lookup/name/refraction",
    );
  });

  it("stops at a definitive not-found", async () => {
    fetchMock.mockResolvedValueOnce(json({ errorMessage: "Couldn't find any profile" }, 404));
    await expect(resolvePlayerUncached({ kind: "name", value: "nobody" })).resolves.toEqual({
      ok: false,
      reason: "not_found",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls through on 429, 5xx and network errors", async () => {
    fetchMock
      .mockResolvedValueOnce(json({}, 429))
      .mockRejectedValueOnce(new DOMException("timed out", "TimeoutError"))
      .mockResolvedValueOnce(
        json({ code: "player.found", data: { player: { username: "Refraction", raw_id: REFRACTION } } }),
      );
    await expect(resolvePlayerUncached({ kind: "name", value: "refraction" })).resolves.toEqual({
      ok: true,
      uuid: REFRACTION,
      name: "Refraction",
    });
    expect(fetchMock.mock.calls.map((c) => new URL(String(c[0])).host)).toEqual([
      "api.minecraftservices.com",
      "api.mojang.com",
      "playerdb.co",
    ]);
  });

  it("reports unavailable when every provider fails transiently", async () => {
    fetchMock.mockImplementation(async () => json({ code: "minecraft.api_failure" }, 500));
    await expect(resolvePlayerUncached({ kind: "name", value: "refraction" })).resolves.toEqual({
      ok: false,
      reason: "unavailable",
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("treats a 204 from the legacy Mojang API as not found", async () => {
    fetchMock.mockResolvedValueOnce(json({}, 503)).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(resolvePlayerUncached({ kind: "name", value: "nobody" })).resolves.toMatchObject({
      reason: "not_found",
    });
  });

  it("looks up the current name for a uuid", async () => {
    fetchMock
      .mockResolvedValueOnce(json({}, 500))
      .mockResolvedValueOnce(json({ id: REFRACTION, name: "Refraction", properties: [] }));
    await expect(resolvePlayerUncached({ kind: "uuid", value: REFRACTION })).resolves.toMatchObject({
      ok: true,
      name: "Refraction",
    });
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      `https://api.minecraftservices.com/minecraft/profile/lookup/${REFRACTION}`,
    );
    expect(String(fetchMock.mock.calls[1][0])).toBe(
      `https://sessionserver.mojang.com/session/minecraft/profile/${REFRACTION}`,
    );
  });

  it("ignores malformed answers and tries the next provider", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ id: "not-a-uuid", name: "x" }))
      .mockResolvedValueOnce(json({ id: REFRACTION, name: "Refraction" }));
    await expect(resolvePlayerUncached({ kind: "name", value: "refraction" })).resolves.toMatchObject({ ok: true });
  });
});

describe("resolvePlayer cache lifetimes", () => {
  it("caches hits for days", async () => {
    fetchMock.mockResolvedValueOnce(json({ id: REFRACTION, name: "Refraction" }));
    await resolvePlayer({ kind: "name", value: "refraction" });
    expect(cacheLife).toHaveBeenCalledWith("days");
  });

  it("never caches outages", async () => {
    fetchMock.mockImplementation(async () => json({}, 503));
    await resolvePlayer({ kind: "name", value: "refraction" });
    expect(cacheLife).toHaveBeenCalledWith({ stale: 0, revalidate: 0, expire: 0 });
  });
});
