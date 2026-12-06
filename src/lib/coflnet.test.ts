import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanItemName, getAuctionHistory, parseCoflnetDate, resetCoflnetCooldown } from "./coflnet";

const UUID = "28667672039044989b0019b14a2c34d6";
const YEAR = 2026;
const NOW = Date.UTC(2026, 11, 6, 12);

interface FakeBid {
  auctionId: string;
  itemName: string;
  tag: string;
  end: string;
  highestBid: number;
  highestOwnBid?: number;
  startingBid: number;
  bin: boolean;
}

/** Coflnet's wire format: UTC without a zone. */
const wire = (ms: number) => new Date(ms).toISOString().slice(0, 19);

function bid(i: number, price: number, endMs: number, won = true): FakeBid {
  return {
    auctionId: `a${i}`,
    itemName: `Item ${i}`,
    tag: `TAG_${i}`,
    end: wire(endMs),
    highestBid: price,
    highestOwnBid: won ? price : Math.floor(price / 2),
    startingBid: price,
    bin: true,
  };
}

/**
 * A fake Coflnet that applies the same filters as the real one: EndAfter / EndBefore in
 * unix seconds, HighestBid "lo-hi", pages of 10, newest first.
 */
function fakeCoflnet(data: { bids: FakeBid[]; auctions: FakeBid[] }, opts: { fail?: (url: URL) => number | null } = {}) {
  const stats = { requests: 0, active: 0, maxActive: 0, urls: [] as string[] };
  const handler = async (input: string, init?: RequestInit) => {
    const url = new URL(String(input));
    stats.requests += 1;
    stats.urls.push(url.pathname.split("/").pop() + url.search);
    stats.active += 1;
    stats.maxActive = Math.max(stats.maxActive, stats.active);
    try {
      await new Promise((r) => setTimeout(r, 1));
      expect((init?.headers as Record<string, string>)["user-agent"]).toBe("SkyBlockRecapped/1.0");
      const status = opts.fail?.(url);
      if (status) return new Response("{}", { status });
      const kind = url.pathname.endsWith("/bids") ? "bids" : "auctions";
      const p = url.searchParams;
      const after = Number(p.get("EndAfter") ?? -Infinity) * 1000;
      const before = Number(p.get("EndBefore") ?? Infinity) * 1000;
      const [lo, hi] = (p.get("HighestBid") ?? "0-1e30").split("-").map(Number);
      const rows = data[kind]
        .filter((b) => {
          const end = Date.parse(`${b.end}Z`);
          return end >= after && end <= before && b.highestBid >= lo && b.highestBid <= hi;
        })
        .sort((a, b) => Date.parse(`${b.end}Z`) - Date.parse(`${a.end}Z`));
      const page = Number(p.get("page") ?? 0);
      return new Response(JSON.stringify(rows.slice(page * 10, page * 10 + 10)), { status: 200 });
    } finally {
      stats.active -= 1;
    }
  };
  return { handler, stats };
}

const day = (n: number) => Date.UTC(YEAR, 0, 1) + n * 86_400_000;

beforeEach(() => {
  resetCoflnetCooldown();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("helpers", () => {
  it("strips colour codes from item names", () => {
    expect(cleanItemName("§aSword of Bad Health")).toBe("Sword of Bad Health");
    expect(cleanItemName("§6§lLegendary §r§5Hyperion ")).toBe("Legendary Hyperion");
    expect(cleanItemName(null)).toBe("");
  });

  it("reads Coflnet dates as UTC", () => {
    expect(parseCoflnetDate("2026-09-09T13:52:55")).toBe(Date.UTC(2026, 8, 9, 13, 52, 55));
    expect(parseCoflnetDate("2026-09-09T13:52:55Z")).toBe(Date.UTC(2026, 8, 9, 13, 52, 55));
    expect(parseCoflnetDate("nope")).toBeNull();
  });
});

describe("getAuctionHistory", () => {
  it("pages the year until a short page and ranks the purchases", async () => {
    const bids = [
      ...Array.from({ length: 23 }, (_, i) => bid(i, 1_000_000 + i * 10_000, day(i + 1))),
      bid(100, 9_000_000_000, day(30), false),
      bid(101, 5_000_000, Date.UTC(YEAR - 1, 11, 31, 23)),
      bid(102, 7_000_000, NOW + 3_600_000),
    ];
    const auctions = [
      { ...bid(200, 250_000, day(10)), itemName: "§aSword of Bad Health" },
      { ...bid(201, 0, day(11)), highestBid: 0 },
    ];
    const fake = fakeCoflnet({ bids, auctions });
    vi.stubGlobal("fetch", vi.fn(fake.handler));

    const history = await getAuctionHistory(UUID, YEAR, NOW);
    expect(history).not.toBeNull();
    expect(history!.purchasesComplete).toBe(true);
    expect(history!.purchases).toHaveLength(23);
    expect(history!.purchases[0].auctionId).toBe("a22");
    expect(history!.topPurchases.map((p) => p.auctionId)).toEqual(["a22", "a21", "a20", "a19", "a18"]);
    expect(history!.purchases.some((p) => ["a100", "a101", "a102"].includes(p.auctionId))).toBe(false);
    expect(history!.sales).toEqual([
      {
        auctionId: "a200",
        itemName: "Sword of Bad Health",
        tag: "TAG_200",
        price: 250_000,
        end: day(10),
        bin: true,
      },
    ]);
    expect(history!.salesComplete).toBe(true);
    expect(fake.stats.urls).toContain(`bids?page=0&EndAfter=${Date.UTC(YEAR, 0, 1) / 1000}&EndBefore=${Date.UTC(YEAR + 1, 0, 1) / 1000}`);
    expect(fake.stats.requests).toBe(3 + 1);
  });

  it("finds the true top purchases with price bands when paging stops at the cap", async () => {
    // 150 cheap recent wins push the expensive older ones far beyond 8 pages.
    const recent = Array.from({ length: 150 }, (_, i) => bid(i, 500_000 + i, day(100 + i)));
    const old = [
      bid(900, 2_500_000_000, day(5)),
      bid(901, 400_000_000, day(6)),
      bid(902, 300_000_000, day(7)),
      bid(903, 260_000_000, day(8), false),
      bid(904, 90_000_000, day(9)),
      bid(905, 60_000_000, day(10)),
      bid(906, 20_000_000, day(11)),
    ];
    const auctions = Array.from({ length: 60 }, (_, i) => bid(500 + i, 1_000_000, day(20 + i)));
    const fake = fakeCoflnet({ bids: [...recent, ...old], auctions });
    vi.stubGlobal("fetch", vi.fn(fake.handler));

    const history = await getAuctionHistory(UUID, YEAR, NOW);
    expect(history!.purchasesComplete).toBe(false);
    expect(history!.purchases).toHaveLength(80);
    expect(history!.topPurchases.map((p) => p.auctionId)).toEqual(["a900", "a901", "a902", "a904", "a905"]);
    expect(history!.salesComplete).toBe(false);
    expect(fake.stats.requests).toBe(14);
    expect(history!.sales).toHaveLength(30);
    expect(fake.stats.maxActive).toBeLessThanOrEqual(3);
    expect(fake.stats.urls.filter((u) => u.includes("HighestBid"))).toEqual([
      expect.stringContaining("HighestBid=1000000000-"),
      expect.stringContaining("HighestBid=250000000-999999999"),
      expect.stringContaining("HighestBid=50000000-249999999"),
    ]);
  });

  it("de-duplicates auctions that show up twice", async () => {
    const twice = bid(1, 5_000_000, day(3));
    const bids = [twice, { ...twice }, bid(2, 1_000_000, day(2))];
    const fake = fakeCoflnet({ bids, auctions: [] });
    vi.stubGlobal("fetch", vi.fn(fake.handler));
    const history = await getAuctionHistory(UUID, YEAR, NOW);
    expect(history!.purchases.map((p) => p.auctionId)).toEqual(["a1", "a2"]);
    expect(history!.topPurchases.map((p) => p.auctionId)).toEqual(["a1", "a2"]);
  });

  it("returns what it gathered, marked incomplete, when a later page fails", async () => {
    const bids = Array.from({ length: 35 }, (_, i) => bid(i, 1_000_000 + i, day(i + 1)));
    const auctions = [bid(300, 1_000, day(4))];
    const fake = fakeCoflnet(
      { bids, auctions },
      { fail: (url) => (url.pathname.endsWith("/bids") && url.searchParams.get("page") === "2" ? 500 : null) },
    );
    vi.stubGlobal("fetch", vi.fn(fake.handler));
    const history = await getAuctionHistory(UUID, YEAR, NOW);
    expect(history!.purchasesComplete).toBe(false);
    expect(history!.purchases).toHaveLength(20);
    expect(history!.sales).toHaveLength(1);
    expect(history!.salesComplete).toBe(true);
  });

  it("returns null when nothing usable came back", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 503 })));
    expect(await getAuctionHistory(UUID, YEAR, NOW)).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
    expect(await getAuctionHistory(UUID, YEAR, NOW)).toBeNull();
  });

  it("backs off for a while after a 429", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await getAuctionHistory(UUID, YEAR, NOW)).toBeNull();
    const calls = fetchMock.mock.calls.length;
    expect(calls).toBeLessThanOrEqual(2);
    expect(await getAuctionHistory(UUID, YEAR, NOW)).toBeNull();
    expect(fetchMock.mock.calls.length).toBe(calls);
  });

  it("stops at the overall deadline", async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal(
        "fetch",
        vi.fn(
          (_url: string, init?: RequestInit) =>
            new Promise<Response>((_, reject) => {
              init?.signal?.addEventListener("abort", () => reject(init.signal!.reason));
            }),
        ),
      );
      const pending = getAuctionHistory(UUID, YEAR, NOW);
      await vi.advanceTimersByTimeAsync(6_100);
      expect(await pending).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
