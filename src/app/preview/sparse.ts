import type { RecapData } from "@/lib/recap/types";
import { sampleRecap } from "@/lib/recap/sample";

const utc = (iso: string) => Date.parse(`${iso}Z`);

/**
 * A brand-new profile derived from the sample: most sections null, a few
 * thin ones, the newcomer persona. Checks that a short story still holds up.
 */
export const sparseRecap: RecapData = {
  ...sampleRecap,
  meta: {
    ...sampleRecap.meta,
    sources: { museum: false, garden: false, bingo: false, auctionHistory: false, networkPlayer: true },
    apiDisabled: { skills: false, collections: true, inventory: true, banking: true, museum: true },
  },
  player: { ...sampleRecap.player, name: "FreshSpawn", rank: null },
  profile: {
    ...sampleRecap.profile,
    name: "Kiwi",
    memberCount: 1,
    firstJoin: utc("2026-11-19T16:40:00"),
    ageDays: 17,
    joinedThisYear: true,
  },
  profiles: [{ id: sampleRecap.profile.id, name: "Kiwi", gameMode: "normal", selected: true, level: 3 }],
  level: { level: 3, xp: 342, xpInLevel: 42 },
  skills: {
    average: 3.4,
    totalXp: 61_200,
    maxedCount: 0,
    list: [
      { id: "farming", name: "Farming", level: 8, maxLevel: 50, xp: 24_000, progress: 0.3, maxed: false, cosmetic: false },
      { id: "combat", name: "Combat", level: 6, maxLevel: 60, xp: 15_100, progress: 0.5, maxed: false, cosmetic: false },
      { id: "mining", name: "Mining", level: 5, maxLevel: 60, xp: 11_800, progress: 0.2, maxed: false, cosmetic: false },
      { id: "foraging", name: "Foraging", level: 4, maxLevel: 50, xp: 6_200, progress: 0.7, maxed: false, cosmetic: false },
      { id: "fishing", name: "Fishing", level: 2, maxLevel: 50, xp: 2_900, progress: 0.4, maxed: false, cosmetic: false },
      { id: "enchanting", name: "Enchanting", level: 2, maxLevel: 60, xp: 800, progress: 0.1, maxed: false, cosmetic: false },
      { id: "alchemy", name: "Alchemy", level: 0, maxLevel: 50, xp: 0, progress: 0, maxed: false, cosmetic: false },
      { id: "taming", name: "Taming", level: 0, maxLevel: 50, xp: 0, progress: 0, maxed: false, cosmetic: false },
      { id: "carpentry", name: "Carpentry", level: 0, maxLevel: 50, xp: 0, progress: 0, maxed: false, cosmetic: false },
    ],
    top: { id: "farming", name: "Farming", level: 8, maxLevel: 50, xp: 24_000, progress: 0.3, maxed: false, cosmetic: false },
  },
  collections: null,
  combat: {
    totalKills: 412,
    totalDeaths: 7,
    topKills: [
      { id: "zombie", name: "Zombie", count: 188 },
      { id: "spider", name: "Spider", count: 96 },
      { id: "skeleton", name: "Skeleton", count: 61 },
    ],
    topDeaths: [{ id: "void", name: "The Void", count: 4 }],
    highestCrit: null,
    bestiaryMilestone: null,
  },
  slayers: null,
  dungeons: null,
  mining: null,
  farming: null,
  fishing: null,
  pets: null,
  events: { bingo: null, spooky: null, chocolate: null, winter: null, mythological: null },
  rift: null,
  crimson: null,
  museum: null,
  wealth: { purse: 48_210, bank: null, personalBank: null, total: 48_210, magicalPower: null, fairySouls: 12 },
  auctions: { lifetime: null, year: null },
  yearActivity: { byMonth: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1], busiestMonth: 10, total: 3, timeline: [] },
  funFacts: [],
  milestones: [],
  persona: {
    id: "newcomer",
    title: "The Fresh Spawn",
    tagline: "Every legend starts on the Hub.",
    description:
      "You only just got here, and you already know your way around a hoe. The island is wide open: pick a direction and keep swinging.",
    scores: [
      { axis: "farming", label: "Farming", score: 22 },
      { axis: "mining", label: "Mining", score: 12 },
      { axis: "combat", label: "Combat", score: 16 },
      { axis: "fishing", label: "Fishing", score: 5 },
      { axis: "dungeons", label: "Dungeons", score: 0 },
      { axis: "economy", label: "Economy", score: 4 },
      { axis: "collecting", label: "Collecting", score: 9 },
      { axis: "events", label: "Events", score: 0 },
    ],
    runnerUp: null,
  },
  progress: null,
};
