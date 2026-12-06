import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchEnrichments, fetchProfiles, resetHypixelBudget } from "./client";

const KEY = "test-key-0000-not-real";
const UUID = "28667672039044989b0019b14a2c34d6";

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("HYPIXEL_API_KEY", KEY);
  resetHypixelBudget();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("fetchProfiles", () => {
  it("sends the key as a header, never in the URL", async () => {
    fetchMock.mockResolvedValueOnce(json({ success: true, profiles: [] }));
    const result = await fetchProfiles(UUID);
    expect(result).toEqual({ ok: true, data: { success: true, profiles: [] } });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(`https://api.hypixel.net/v2/skyblock/profiles?uuid=${UUID}`);
    expect(String(url)).not.toContain(KEY);
    expect((init as RequestInit).headers).toMatchObject({ "API-Key": KEY });
  });

  it("returns missing_api_key without sending anything", async () => {
    vi.stubEnv("HYPIXEL_API_KEY", "  ");
    const result = await fetchProfiles(UUID);
    expect(result).toMatchObject({ ok: false, error: { code: "missing_api_key" } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [403, "invalid_api_key"],
    [500, "hypixel_unavailable"],
    [502, "hypixel_unavailable"],
    [503, "hypixel_unavailable"],
    [400, "unknown"],
  ])("maps HTTP %i to %s", async (status, code) => {
    fetchMock.mockResolvedValueOnce(json({ success: false, cause: `Invalid API key ${KEY}` }, status));
    const result = await fetchProfiles(UUID);
    expect(result).toMatchObject({ ok: false, error: { code } });
    expect(JSON.stringify(result)).not.toContain(KEY);
  });

  describe("403", () => {
    it("is invalid_api_key when Hypixel itself rejects the key", async () => {
      fetchMock.mockResolvedValueOnce(json({ success: false, cause: "Invalid API key" }, 403));
      expect(await fetchProfiles(UUID)).toEqual({
        ok: false,
        error: expect.objectContaining({ code: "invalid_api_key" }),
      });
    });

    it("is hypixel_unavailable for a CDN block page", async () => {
      fetchMock.mockResolvedValueOnce(
        new Response("<!DOCTYPE html><title>Access denied</title><p>Sorry, you have been blocked</p>", {
          status: 403,
          headers: { "content-type": "text/html" },
        }),
      );
      expect(await fetchProfiles(UUID)).toMatchObject({ ok: false, error: { code: "hypixel_unavailable" } });
    });

    it("is hypixel_unavailable for a JSON 403 about something else", async () => {
      fetchMock.mockResolvedValueOnce(json({ success: false, cause: "Forbidden" }, 403));
      expect(await fetchProfiles(UUID)).toMatchObject({ ok: false, error: { code: "hypixel_unavailable" } });
    });

    it("does not read an oversized body to the end", async () => {
      const big = JSON.stringify({ success: false, cause: "Invalid API key", pad: "x".repeat(100_000) });
      fetchMock.mockResolvedValueOnce(new Response(big, { status: 403 }));
      expect(await fetchProfiles(UUID)).toMatchObject({ ok: false, error: { code: "hypixel_unavailable" } });
    });

    it("still records the budget headers", async () => {
      vi.useFakeTimers({ now: Date.UTC(2026, 11, 6, 12) });
      fetchMock.mockResolvedValueOnce(
        json({ success: false, cause: "Invalid API key" }, 403, { "ratelimit-remaining": "2", "ratelimit-reset": "40" }),
      );
      await fetchProfiles(UUID);
      expect(await fetchProfiles(UUID)).toEqual({
        ok: false,
        error: expect.objectContaining({ code: "rate_limited", retryAfterSeconds: 40 }),
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  it("maps 429 to rate_limited with the wait from the headers", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ success: false, cause: "Key throttle" }, 429, { "retry-after": "42", "ratelimit-remaining": "0" }),
    );
    const result = await fetchProfiles(UUID);
    expect(result).toEqual({
      ok: false,
      error: expect.objectContaining({ code: "rate_limited", retryAfterSeconds: 42 }),
    });
  });

  it("maps timeouts and network errors to hypixel_unavailable", async () => {
    fetchMock.mockRejectedValueOnce(new DOMException("The operation timed out.", "TimeoutError"));
    expect(await fetchProfiles(UUID)).toMatchObject({ ok: false, error: { code: "hypixel_unavailable" } });
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    expect(await fetchProfiles(UUID)).toMatchObject({ ok: false, error: { code: "hypixel_unavailable" } });
  });

  it("treats success:false or a non-JSON body as unavailable", async () => {
    fetchMock.mockResolvedValueOnce(json({ success: false }));
    expect(await fetchProfiles(UUID)).toMatchObject({ ok: false, error: { code: "hypixel_unavailable" } });
    fetchMock.mockResolvedValueOnce(new Response("<html>maintenance</html>", { status: 200 }));
    expect(await fetchProfiles(UUID)).toMatchObject({ ok: false, error: { code: "hypixel_unavailable" } });
  });
});

describe("rate-limit guard", () => {
  it("fails fast once the remaining budget cannot cover a recap, until the window resets", async () => {
    vi.useFakeTimers({ now: Date.UTC(2026, 11, 6, 12) });
    fetchMock.mockImplementation(async () =>
      json({ success: true, profiles: [] }, 200, { "ratelimit-remaining": "4", "ratelimit-reset": "90" }),
    );
    expect(await fetchProfiles(UUID)).toMatchObject({ ok: true });

    const refused = await fetchProfiles(UUID);
    expect(refused).toEqual({
      ok: false,
      error: expect.objectContaining({ code: "rate_limited", retryAfterSeconds: 90 }),
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.setSystemTime(Date.UTC(2026, 11, 6, 12, 1, 31));
    expect(await fetchProfiles(UUID)).toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("counts requests locally so a burst cannot overspend", async () => {
    vi.useFakeTimers({ now: Date.UTC(2026, 11, 6, 12) });
    fetchMock.mockResolvedValueOnce(
      json({ success: true }, 200, { "ratelimit-remaining": "7", "ratelimit-reset": "200" }),
    );
    await fetchProfiles(UUID);
    fetchMock.mockImplementation(async () => json({ success: true }));
    // 7 left and each essential call needs 5 in reserve: 7, 6 and 5 pass, 4 does not.
    const results = await Promise.all([fetchProfiles(UUID), fetchProfiles(UUID), fetchProfiles(UUID), fetchProfiles(UUID)]);
    expect(results.map((r) => r.ok)).toEqual([true, true, true, false]);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("holds off after a 429 that carries no budget headers", async () => {
    fetchMock.mockResolvedValueOnce(json({ success: false }, 429));
    expect(await fetchProfiles(UUID)).toMatchObject({ ok: false, error: { code: "rate_limited" } });
    expect(await fetchProfiles(UUID)).toMatchObject({ ok: false, error: { code: "rate_limited" } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("fetchEnrichments", () => {
  it("runs the optional calls in parallel and turns each failure into null", async () => {
    const started: string[] = [];
    const releases: (() => void)[] = [];
    fetchMock.mockImplementation((input: string) => {
      const url = new URL(String(input));
      started.push(url.pathname);
      return new Promise<Response>((resolve) => {
        releases.push(() => {
          if (url.pathname.endsWith("/museum")) resolve(json({ success: false }, 500));
          else if (url.pathname.endsWith("/garden")) resolve(json({ success: false, cause: "No garden" }, 404));
          else resolve(json({ success: true, path: url.pathname }));
        });
      });
    });

    const pending = fetchEnrichments(UUID, "profile-id-1");
    await vi.waitFor(() => expect(started).toHaveLength(4));
    releases.forEach((release) => release());
    const result = await pending;

    expect(result.player).toEqual({ success: true, path: "/v2/player" });
    expect(result.bingo).toEqual({ success: true, path: "/v2/skyblock/bingo" });
    expect(result.museum).toBeNull();
    expect(result.garden).toBeNull();
    expect(started).toEqual(
      expect.arrayContaining(["/v2/player", "/v2/skyblock/museum", "/v2/skyblock/garden", "/v2/skyblock/bingo"]),
    );
  });

  it("passes the profile id to museum and garden", async () => {
    fetchMock.mockImplementation(async () => json({ success: true }));
    await fetchEnrichments(UUID, "abc-123");
    const urls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(urls).toContain("https://api.hypixel.net/v2/skyblock/museum?profile=abc-123");
    expect(urls).toContain("https://api.hypixel.net/v2/skyblock/garden?profile=abc-123");
    expect(urls).toContain(`https://api.hypixel.net/v2/skyblock/bingo?uuid=${UUID}`);
  });

  it("skips optional calls when the budget is exhausted", async () => {
    vi.useFakeTimers({ now: Date.UTC(2026, 11, 6, 12) });
    fetchMock.mockResolvedValueOnce(json({ success: true }, 200, { "ratelimit-remaining": "0", "ratelimit-reset": "30" }));
    await fetchProfiles(UUID);
    const result = await fetchEnrichments(UUID, "p");
    expect(result).toEqual({ player: null, museum: null, garden: null, bingo: null });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
