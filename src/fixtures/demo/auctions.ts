/** Normalised Coflnet auction history for the demo player's 2026. */
import type { AuctionHistory, AuctionHistoryEntry } from "@/lib/recap/types";

const utc = (iso: string) => Date.parse(`${iso}Z`);

function entry(auctionId: string, itemName: string, tag: string, price: number, end: string, bin = true): AuctionHistoryEntry {
  return { auctionId, itemName, tag, price, end: utc(end), bin };
}

const purchases: AuctionHistoryEntry[] = [
  entry("p23", "Recombobulator 3000", "RECOMBOBULATOR_3000", 7_900_000, "2026-11-30T21:10:00"),
  entry("p22", "§6Dark Claymore", "DARK_CLAYMORE", 4_200_000_000, "2026-11-02T22:31:00", false),
  entry("p21", "Booster Cookie", "BOOSTER_COOKIE", 5_400_000, "2026-10-21T08:00:00"),
  entry("p20", "Terminator", "TERMINATOR", 1_120_000_000, "2026-09-18T23:50:00"),
  entry("p19", "Recombobulator 3000", "RECOMBOBULATOR_3000", 8_100_000, "2026-08-29T14:00:00"),
  entry("p18", "Booster Cookie", "BOOSTER_COOKIE", 5_100_000, "2026-08-24T19:30:00"),
  entry("p17", "Kismet Feather", "KISMET_FEATHER", 4_300_000, "2026-08-20T20:00:00"),
  entry("p16", "Recombobulator 3000", "RECOMBOBULATOR_3000", 8_000_000, "2026-08-11T09:15:00"),
  entry("p15", "Enchanted Diamond", "ENCHANTED_DIAMOND", 1_200, "2026-08-03T12:00:00"),
  entry("p14", "§dDivan's Drill", "DIVAN_DRILL", 512_000_000, "2026-07-07T12:44:00"),
  entry("p13", "Booster Cookie", "BOOSTER_COOKIE", 4_900_000, "2026-06-15T18:00:00"),
  entry("p12", "Necron's Chestplate", "POWER_WITHER_CHESTPLATE", 640_000_000, "2026-05-30T01:14:00"),
  entry("p11", "Recombobulator 3000", "RECOMBOBULATOR_3000", 7_600_000, "2026-05-02T10:00:00"),
  entry("p10", "[Lvl 200] Golden Dragon", "PET_GOLDEN_DRAGON", 1_450_000_000, "2026-03-21T19:02:00", false),
  entry("p09", "Juju Shortbow", "JUJU_SHORTBOW", 18_000_000, "2026-02-17T22:00:00"),
  entry("p08", "Booster Cookie", "BOOSTER_COOKIE", 4_700_000, "2026-01-12T07:00:00"),
];

/** The true top purchases from price-filtered queries, highest first. */
const topPurchases: AuctionHistoryEntry[] = [...purchases].sort((a, b) => b.price - a.price).slice(0, 5);

const sales: AuctionHistoryEntry[] = [
  entry("s07", "Hyperion", "HYPERION", 1_090_000_000, "2026-10-28T20:10:00"),
  entry("s06", "Enchanted Diamond", "ENCHANTED_DIAMOND", 1_400, "2026-09-02T09:00:00"),
  entry("s05", "Midas' Sword", "MIDAS_SWORD", 51_000_000, "2026-06-30T15:00:00"),
  entry("s04", "[Lvl 100] Ender Dragon", "PET_ENDER_DRAGON", 720_000_000, "2026-04-11T16:25:00"),
  entry("s03", "Warden Helmet", "WARDEN_HELMET", 410_000_000, "2026-02-03T09:40:00"),
  entry("s02", "Shadow Fury", "SHADOW_FURY", 22_000_000, "2026-01-19T18:00:00"),
];

export const demoAuctionHistory: AuctionHistory = {
  purchases,
  purchasesComplete: true,
  topPurchases,
  sales,
  salesComplete: true,
};
