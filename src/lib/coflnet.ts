import type { AuctionHistory, AuctionHistoryEntry } from "./recap/types";

const BASE = "https://sky.coflnet.com/api/player";
const USER_AGENT = "SkyBlockRecapped/1.0";
const PAGE_SIZE = 10;
const MAX_REQUESTS = 14;
const MAX_CONCURRENCY = 3;
const DEADLINE_MS = 6000;
const BID_PAGES = 8;
const SALE_PAGES = 4;
/** Requests kept back for the price bands while it is not yet known whether they are needed. */
const BAND_RESERVE = 3;
const BAND_PAGES = 2;
const TOP = 5;
/** Coflnet asks for a pause after a 429; the whole instance honours it. */
const COOLDOWN_MS = 60_000;

/** Descending, non-overlapping HighestBid ranges (inclusive bounds). */
const BANDS: [number, number][] = [
  [1_000_000_000, 1_000_000_000_000_000],
  [250_000_000, 999_999_999],
  [50_000_000, 249_999_999],
  [10_000_000, 49_999_999],
  [1_000_000, 9_999_999],
];

let cooldownUntil = 0;

export function resetCoflnetCooldown(): void {
  cooldownUntil = 0;
}

interface RawBid {
  auctionId?: unknown;
  itemName?: unknown;
  tag?: unknown;
  end?: unknown;
  highestBid?: unknown;
  highestOwnBid?: unknown;
  bin?: unknown;
}

export function cleanItemName(name: unknown): string {
  return typeof name === "string" ? name.replace(/§./g, "").replace(/\s+/g, " ").trim() : "";
}

/** Coflnet sends UTC without a zone designator. */
export function parseCoflnetDate(value: unknown): number | null {
  if (typeof value !== "string" || value === "") return null;
  const iso = /(?:Z|[+-]\d\d:?\d\d)$/i.test(value) ? value : `${value}Z`;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

interface YearWindow {
  start: number;
  end: number;
  now: number;
}

function normalise(raw: RawBid, price: number, end: number): AuctionHistoryEntry | null {
  if (typeof raw.auctionId !== "string" || raw.auctionId === "") return null;
  return {
    auctionId: raw.auctionId,
    itemName: cleanItemName(raw.itemName) || "Unknown item",
    tag: typeof raw.tag === "string" ? raw.tag : "",
    price,
    end,
    bin: raw.bin === true,
  };
}

function inWindow(end: number | null, w: YearWindow): end is number {
  return end !== null && end >= w.start && end < w.end && end <= w.now;
}

export function toPurchase(raw: RawBid, w: YearWindow): AuctionHistoryEntry | null {
  const end = parseCoflnetDate(raw.end);
  const highest = num(raw.highestBid);
  if (!inWindow(end, w) || highest <= 0 || num(raw.highestOwnBid) < highest) return null;
  return normalise(raw, highest, end);
}

export function toSale(raw: RawBid, w: YearWindow): AuctionHistoryEntry | null {
  const end = parseCoflnetDate(raw.end);
  const highest = num(raw.highestBid);
  if (!inWindow(end, w) || highest <= 0) return null;
  return normalise(raw, highest, end);
}

class Budget {
  used = 0;
  active = 0;
  stopped = false;
  /**
   * Requests held back for the purchases (bid pages still to come, then the price bands), so
   * sales paging can never starve the top-purchases slide.
   */
  reserved = BID_PAGES + BAND_RESERVE;
  private waiters: (() => void)[] = [];
  readonly signal: AbortSignal;

  constructor(signal: AbortSignal) {
    this.signal = signal;
  }

  take(lowPriority: boolean): boolean {
    if (this.stopped || this.signal.aborted) return false;
    const limit = lowPriority ? MAX_REQUESTS - this.reserved : MAX_REQUESTS;
    if (this.used >= limit) return false;
    this.used += 1;
    if (!lowPriority) this.reserved = Math.max(0, this.reserved - 1);
    return true;
  }

  async slot(): Promise<() => void> {
    while (this.active >= MAX_CONCURRENCY) await new Promise<void>((r) => this.waiters.push(r));
    this.active += 1;
    return () => {
      this.active -= 1;
      this.waiters.shift()?.();
    };
  }
}

type Page = RawBid[] | null;

async function getPage(
  budget: Budget,
  uuid: string,
  kind: "bids" | "auctions",
  params: Record<string, string>,
  lowPriority = false,
): Promise<Page> {
  if (!budget.take(lowPriority)) return null;
  const release = await budget.slot();
  try {
    if (budget.stopped || budget.signal.aborted) return null;
    const res = await fetch(`${BASE}/${uuid}/${kind}?${new URLSearchParams(params)}`, {
      headers: { accept: "application/json", "user-agent": USER_AGENT },
      cache: "no-store",
      signal: budget.signal,
    });
    if (res.status === 429) {
      cooldownUntil = Date.now() + COOLDOWN_MS;
      budget.stopped = true;
    }
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      return null;
    }
    const body: unknown = await res.json();
    return Array.isArray(body) ? (body as RawBid[]) : null;
  } catch {
    return null;
  } finally {
    release();
  }
}

function addUnique(target: Map<string, AuctionHistoryEntry>, entry: AuctionHistoryEntry | null) {
  if (entry && !target.has(entry.auctionId)) target.set(entry.auctionId, entry);
}

const newestFirst = (a: AuctionHistoryEntry, b: AuctionHistoryEntry) => b.end - a.end;
const priciestFirst = (a: AuctionHistoryEntry, b: AuctionHistoryEntry) => b.price - a.price || b.end - a.end;

interface Paged {
  entries: Map<string, AuctionHistoryEntry>;
  complete: boolean;
  /** At least one page answered. */
  answered: boolean;
}

async function pageThrough(
  budget: Budget,
  uuid: string,
  kind: "bids" | "auctions",
  yearFilter: Record<string, string>,
  maxPages: number,
  convert: (raw: RawBid) => AuctionHistoryEntry | null,
  lowPriority: boolean,
): Promise<Paged> {
  const entries = new Map<string, AuctionHistoryEntry>();
  let answered = false;
  for (let page = 0; page < maxPages; page++) {
    const rows = await getPage(budget, uuid, kind, { page: String(page), ...yearFilter }, lowPriority);
    if (!rows) return { entries, complete: false, answered };
    answered = true;
    for (const row of rows) addUnique(entries, convert(row));
    if (rows.length < PAGE_SIZE) return { entries, complete: true, answered };
  }
  return { entries, complete: false, answered };
}

/**
 * The paged list stopped short, so the true top purchases may be older than what we saw.
 * Walk price bands from the top down until TOP wins are known: everything above the last
 * finished band has then been seen.
 */
async function topFromBands(
  budget: Budget,
  uuid: string,
  yearFilter: Record<string, string>,
  w: YearWindow,
  known: Map<string, AuctionHistoryEntry>,
): Promise<AuctionHistoryEntry[]> {
  const wins = new Map<string, AuctionHistoryEntry>();
  for (const [lo, hi] of BANDS) {
    for (let page = 0; page < BAND_PAGES; page++) {
      const rows = await getPage(budget, uuid, "bids", {
        page: String(page),
        ...yearFilter,
        HighestBid: `${lo}-${hi}`,
      });
      if (!rows) return [...merge(wins, known).values()].sort(priciestFirst).slice(0, TOP);
      for (const row of rows) addUnique(wins, toPurchase(row, w));
      if (rows.length < PAGE_SIZE) break;
    }
    if (wins.size >= TOP) break;
  }
  return [...merge(wins, known).values()].sort(priciestFirst).slice(0, TOP);
}

function merge(a: Map<string, AuctionHistoryEntry>, b: Map<string, AuctionHistoryEntry>) {
  const out = new Map(a);
  for (const entry of b.values()) addUnique(out, entry);
  return out;
}

/**
 * The player's auction history for the recap year from Coflnet. Frugal by design (shared
 * IPs, ~100 requests a minute): at most 14 requests, 3 at a time, 6 s overall.
 * Never rejects. Partial data comes back with the complete flags false; null when nothing answered.
 */
export async function getAuctionHistory(
  uuid: string,
  year: number,
  now: number = Date.now(),
): Promise<AuctionHistory | null> {
  if (Date.now() < cooldownUntil) return null;
  const w: YearWindow = { start: Date.UTC(year, 0, 1), end: Date.UTC(year + 1, 0, 1), now };
  const yearFilter = {
    EndAfter: String(Math.floor(w.start / 1000)),
    EndBefore: String(Math.floor(w.end / 1000)),
  };
  // A plain timer rather than AbortSignal.timeout, so it can be cleared once the work is done.
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), DEADLINE_MS);
  const budget = new Budget(deadline.signal);

  try {
    const purchasesTask = (async () => {
      const paged = await pageThrough(budget, uuid, "bids", yearFilter, BID_PAGES, (r) => toPurchase(r, w), false);
      let top: AuctionHistoryEntry[];
      if (paged.complete || !paged.answered) {
        budget.reserved = 0;
        top = [...paged.entries.values()].sort(priciestFirst).slice(0, TOP);
      } else {
        budget.reserved = Math.min(budget.reserved, BAND_RESERVE);
        top = await topFromBands(budget, uuid, yearFilter, w, paged.entries);
        budget.reserved = 0;
      }
      return { ...paged, top };
    })();
    const salesTask = pageThrough(budget, uuid, "auctions", yearFilter, SALE_PAGES, (r) => toSale(r, w), true);

    const [purchases, sales] = await Promise.all([purchasesTask, salesTask]);
    if (!purchases.answered && !sales.answered) return null;
    return {
      purchases: [...purchases.entries.values()].sort(newestFirst),
      purchasesComplete: purchases.complete,
      topPurchases: purchases.top,
      sales: [...sales.entries.values()].sort(newestFirst),
      salesComplete: sales.complete,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
