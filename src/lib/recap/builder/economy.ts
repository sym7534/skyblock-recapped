/** Coins and auctions: lifetime totals from Hypixel, dated history from Coflnet. */
import { itemName, itemRarity, isKnownItem, stripColorCodes } from "@/lib/skyblock/names";
import type { AuctionEntry, AuctionHistoryEntry, RecapAuctions, RecapWealth } from "../types";
import type { BuildContext } from "./context";
import { arr, get, isObj, num, numOrNull, str } from "./safe";

export function buildWealth(ctx: BuildContext): RecapWealth | null {
  const member = ctx.member;
  if (!member) return null;
  const purse = Math.max(0, num(get(member, "currencies", "coin_purse")));
  const bank = numOrNull(get(ctx.profile, "banking", "balance"));
  const personalBank = numOrNull(get(member, "profile", "bank_account"));
  const magicalPower = numOrNull(get(member, "accessory_bag_storage", "highest_magical_power"));
  const fairySouls = numOrNull(get(member, "fairy_soul", "total_collected"));
  return {
    purse,
    bank,
    personalBank,
    total: purse + Math.max(0, bank ?? 0) + Math.max(0, personalBank ?? 0),
    magicalPower,
    fairySouls,
  };
}

function lifetime(ctx: BuildContext): RecapAuctions["lifetime"] {
  const raw = get(ctx.member, "player_stats", "auctions");
  if (!isObj(raw)) return null;
  const soldTotal = num(get(raw, "total_sold", "total"), num(raw.completed));
  return {
    spent: Math.max(0, num(raw.gold_spent)),
    earned: Math.max(0, num(raw.gold_earned)),
    bids: Math.max(0, num(raw.bids)),
    won: Math.max(0, num(raw.won)),
    highestBid: Math.max(0, num(raw.highest_bid)),
    created: Math.max(0, num(raw.created)),
    sold: Math.max(0, soldTotal),
    fees: Math.max(0, num(raw.fees)),
  };
}

function cleanEntries(value: unknown): AuctionHistoryEntry[] {
  return arr(value)
    .filter(isObj)
    .map((e) => ({
      auctionId: str(e.auctionId),
      itemName: str(e.itemName),
      tag: str(e.tag),
      price: Math.max(0, num(e.price)),
      end: num(e.end),
      bin: e.bin === true,
    }));
}

/** Coflnet names can carry colour codes or be empty; the tag is the fallback. */
function displayName(entry: AuctionHistoryEntry): string {
  const cleaned = stripColorCodes(entry.itemName);
  if (cleaned) return cleaned;
  return entry.tag ? itemName(entry.tag) : "Unknown item";
}

export function toAuctionEntry(entry: AuctionHistoryEntry): AuctionEntry {
  return {
    auctionId: entry.auctionId,
    itemName: displayName(entry),
    tag: entry.tag,
    price: entry.price,
    date: entry.end,
    rarity: entry.tag && isKnownItem(entry.tag) ? itemRarity(entry.tag) : null,
  };
}

export interface YearTrades {
  purchases: AuctionHistoryEntry[];
  sales: AuctionHistoryEntry[];
  topPurchases: AuctionHistoryEntry[];
  complete: boolean;
}

export function yearTrades(ctx: BuildContext): YearTrades | null {
  const history = ctx.input.auctionHistory;
  if (!isObj(history)) return null;
  const inYear = (e: AuctionHistoryEntry) => ctx.inYear(e.end);
  const byPrice = (a: AuctionHistoryEntry, b: AuctionHistoryEntry) => b.price - a.price;
  const purchases = cleanEntries(history.purchases).filter(inYear);
  const sales = cleanEntries(history.sales).filter(inYear);
  const topFromHistory = cleanEntries(history.topPurchases).filter(inYear).sort(byPrice);
  // Paging can stop early; the price-filtered top list is the truth when it is there.
  const topPurchases = topFromHistory.length > 0 ? topFromHistory : [...purchases].sort(byPrice);
  return { purchases, sales, topPurchases, complete: history.purchasesComplete === true };
}

function buildYear(ctx: BuildContext): RecapAuctions["year"] {
  const trades = yearTrades(ctx);
  if (!trades) return null;
  const { purchases, sales } = trades;

  const byTag = new Map<string, { itemName: string; tag: string; count: number }>();
  for (const p of purchases) {
    const key = p.tag || displayName(p);
    const entry = byTag.get(key) ?? { itemName: displayName(p), tag: p.tag, count: 0 };
    entry.count++;
    byTag.set(key, entry);
  }
  const mostBought = [...byTag.values()].sort((a, b) => b.count - a.count)[0];

  const months = Array.from({ length: 12 }, () => ({ purchases: 0, spent: 0 }));
  for (const p of purchases) {
    const m = months[new Date(p.end).getUTCMonth()];
    m.purchases++;
    m.spent += p.price;
  }
  let busiest: { month: number; purchases: number; spent: number } | null = null;
  for (let month = 0; month < 12; month++) {
    const m = months[month];
    if (m.purchases > 0 && (!busiest || m.purchases > busiest.purchases)) busiest = { month, ...m };
  }

  return {
    complete: trades.complete,
    purchases: purchases.length,
    totalSpent: purchases.reduce((s, p) => s + p.price, 0),
    topPurchases: trades.topPurchases.slice(0, 5).map(toAuctionEntry),
    mostBought: mostBought && mostBought.count >= 3 ? mostBought : null,
    busiestMonth: busiest,
    sales: sales.length,
    totalEarned: sales.reduce((s, p) => s + p.price, 0),
    topSales: [...sales]
      .sort((a, b) => b.price - a.price)
      .slice(0, 3)
      .map(toAuctionEntry),
  };
}

export function buildAuctions(ctx: BuildContext): RecapAuctions {
  let life: RecapAuctions["lifetime"] = null;
  let year: RecapAuctions["year"] = null;
  try {
    life = lifetime(ctx);
  } catch {
    life = null;
  }
  try {
    year = buildYear(ctx);
  } catch {
    year = null;
  }
  return { lifetime: life, year };
}
