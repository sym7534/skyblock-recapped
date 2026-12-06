import { describe, expect, it } from "vitest";
import collectionsResource from "@/data/hypixel/collections.json";
import skillsResource from "@/data/hypixel/skills.json";
import { DEMO_NOW, getDemoInput } from "@/fixtures/demo";
import { COOP_UUID, DEMO_UUID, KIWI_ID, MANGO_ID, PINEAPPLE_ID } from "@/fixtures/demo/profiles";
import { buildRecap, computeProgress, listProfiles, snapshotFromRecap } from "./build";
import type { RecapData, RecapInput, RecapSnapshot } from "./types";

const recap = buildRecap(getDemoInput());
const YEAR_START = Date.UTC(2026, 0, 1);
const YEAR_END = Date.UTC(2027, 0, 1);
const inYear = (t: number | null | undefined) => typeof t === "number" && t >= YEAR_START && t < YEAR_END;

const NULLABLE_SECTIONS = [
  "level", "skills", "collections", "combat", "slayers", "dungeons", "mining", "farming",
  "fishing", "pets", "rift", "crimson", "museum", "wealth",
] as const;

describe("demo recap: every section", () => {
  it("fills every section", () => {
    for (const key of NULLABLE_SECTIONS) expect(recap[key], key).not.toBeNull();
    for (const [key, value] of Object.entries(recap.events)) expect(value, `events.${key}`).not.toBeNull();
    expect(recap.auctions.lifetime).not.toBeNull();
    expect(recap.auctions.year).not.toBeNull();
    expect(recap.farming?.contests).not.toBeNull();
    expect(recap.farming?.garden).not.toBeNull();
    expect(recap.fishing?.trophyFish).not.toBeNull();
  });

  it("meta, player and profile", () => {
    expect(recap.meta).toEqual({
      year: 2026,
      generatedAt: DEMO_NOW,
      demo: true,
      sources: { museum: true, garden: true, bingo: true, auctionHistory: true, networkPlayer: true },
      apiDisabled: { skills: false, collections: false, inventory: false, banking: false, museum: false },
    });
    expect(recap.player).toEqual({
      uuid: DEMO_UUID,
      name: "RecappedDemo",
      rank: { label: "MVP+", color: "#55FFFF", plusColor: "#FF5555" },
      firstLogin: Date.UTC(2019, 6, 2, 15, 20),
    });
    expect(recap.profile).toMatchObject({ id: MANGO_ID, name: "Mango", gameMode: "normal", selected: true, ageDays: 2092, joinedThisYear: false });
  });

  it("takes the player name from Mojang, falling back to Hypixel's displayname", () => {
    const renamed = getDemoInput();
    renamed.player.name = "Refraction";
    expect(buildRecap(renamed).player.name).toBe("Refraction");
    for (const blank of ["", "   "]) {
      const unnamed = getDemoInput();
      unnamed.player.name = blank;
      expect(buildRecap(unnamed).player.name).toBe("RecappedDemo");
    }
    const neither = getDemoInput();
    neither.player.name = "";
    neither.hypixel.player = null;
    expect(buildRecap(neither).player.name).toBe("Player");
  });

  it("does not count the member who left the co-op", () => {
    expect(recap.profile.memberCount).toBe(2);
    expect(recap.collections?.top[0]).toMatchObject({ id: "WHEAT", amount: 484_300_512 });
  });

  it("lists profiles selected first, then by level", () => {
    expect(recap.profiles.map((p) => [p.name, p.gameMode, p.selected, p.level])).toEqual([
      ["Mango", "normal", true, 312],
      ["Pineapple", "ironman", false, 87],
      ["Kiwi", "bingo", false, 4],
    ]);
  });

  it("level", () => {
    expect(recap.level).toEqual({ level: 312, xp: 31_247, xpInLevel: 47 });
  });

  it("skills, with per-player caps and cosmetic skills", () => {
    const s = recap.skills!;
    expect(s.average).toBe(49.2);
    expect(s.totalXp).toBe(1_169_462_000);
    expect(s.maxedCount).toBe(5);
    expect(s.top?.id).toBe("farming");
    const by = Object.fromEntries(s.list.map((x) => [x.id, x]));
    expect(by.farming).toMatchObject({ level: 60, maxLevel: 60, maxed: true });
    expect(by.taming).toMatchObject({ level: 56, maxLevel: 57, maxed: false });
    expect(by.foraging.maxLevel).toBe(57);
    expect(by.runecrafting).toMatchObject({ level: 23, maxLevel: 25, cosmetic: true });
    expect(by.social).toMatchObject({ level: 11, xp: 12_600, cosmetic: true });
  });

  it("collections", () => {
    const c = recap.collections!;
    expect(c).toMatchObject({ unlockedTiers: 381, totalTiers: 793, maxedCount: 40, totalCollections: 90, minionsCrafted: 711 });
    expect(c.top[0]).toEqual({ id: "WHEAT", name: "Wheat", category: "Farming", amount: 484_300_512, tier: 11, maxTier: 11 });
    expect(c.top[1]).toMatchObject({ id: "NETHER_STALK", name: "Nether Wart", tier: 12 });
    expect(c.byCategory.find((x) => x.category === "Farming")).toEqual({ category: "Farming", maxed: 13, total: 20 });
  });

  it("combat uses friendly mob names and skips the total key", () => {
    const c = recap.combat!;
    expect(c).toMatchObject({ totalKills: 4_812_377, totalDeaths: 3_904, highestCrit: 1_284_556_120, bestiaryMilestone: 271 });
    expect(c.topKills[0]).toEqual({ id: "zealot_enderman", name: "Zealot", count: 912_440 });
    expect(c.topKills.map((k) => k.id)).not.toContain("total");
    expect(c.topDeaths[0]).toEqual({ id: "maxor", name: "Necron", count: 412 });
  });

  it("slayers", () => {
    const s = recap.slayers!;
    expect(s).toMatchObject({ totalXp: 6_407_800, totalKills: 9_844 });
    expect(s.top).toMatchObject({ id: "zombie", name: "Revenant Horror", level: 9, highestTier: 5 });
    expect(s.bosses.find((b) => b.id === "vampire")).toMatchObject({ level: 3, maxLevel: 5 });
  });

  it("dungeons", () => {
    const d = recap.dungeons!;
    expect(d).toMatchObject({
      catacombsLevel: 45,
      progress: 0.7654,
      selectedClass: "mage",
      classAverage: 39.6,
      totalRuns: 3_417,
      highestFloor: "M7",
      secretsFound: 48_211,
      personalBestsThisYear: 6,
    });
    expect(d.floors.map((f) => f.floor)).toEqual(["E", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "M3", "M5", "M6", "M7"]);
    expect(d.favoriteFloor).toMatchObject({ floor: "F7", completions: 1_604 });
    expect(d.classes[0]).toMatchObject({ id: "mage", level: 46 });
  });

  it("mining", () => {
    expect(recap.mining).toEqual({
      hotmLevel: 10,
      powder: { mithril: 14_800_000, gemstone: 21_300_000, glacite: 6_100_000 },
      nucleusRuns: 187,
      mineshaftsEntered: 412,
      corpsesLooted: 1_530,
      fossilsDonated: 8,
    });
  });

  it("farming contests count only 2026 and skip unclaimed entries", () => {
    const c = recap.farming!.contests!;
    expect(c).toMatchObject({ thisYear: 30, allTime: 35 });
    expect(c.medalsThisYear).toEqual({ diamond: 3, platinum: 6, gold: 8, silver: 7, bronze: 4 });
    expect(c.bestThisYear).toMatchObject({ crop: "NETHER_STALK", cropName: "Nether Wart", collected: 1_412_880, position: 4, participants: 1_922, medal: "diamond" });
    expect(inYear(c.bestThisYear?.date)).toBe(true);
    expect(c.favoriteCropThisYear).toEqual({ crop: "NETHER_STALK", cropName: "Nether Wart", count: 12 });
    expect(c.personalBests[0]).toMatchObject({ crop: "SUGAR_CANE", collected: 1_530_220 });
  });

  it("garden", () => {
    expect(recap.farming!.garden).toMatchObject({ level: 15, plotsUnlocked: 24, visitorsServed: 6_208, uniqueVisitors: 131, copper: 184_220 });
    expect(recap.farming!.garden!.topCrops[0]).toMatchObject({ crop: "NETHER_STALK", amount: 3_577_300_000 });
  });

  it("fishing", () => {
    expect(recap.fishing).toEqual({
      itemsFished: 311_840,
      treasuresFished: 18_402,
      seaCreaturesKilled: 41_907,
      trophyFish: { total: 7_215, byTier: { bronze: 5_590, silver: 1_296, gold: 293, diamond: 36 }, uniqueCaught: 18, totalSpecies: 18 },
    });
  });

  it("pets level to 200 where the game allows", () => {
    const p = recap.pets!;
    expect(p).toMatchObject({ count: 11, uniqueTypes: 10, maxedCount: 5, totalXp: 450_021_730 });
    expect(p.active).toMatchObject({ type: "GOLDEN_DRAGON", name: "Golden Dragon", rarity: "legendary", level: 200, maxLevel: 200 });
  });

  it("events", () => {
    expect(recap.events).toEqual({
      bingo: { eventsThisYear: 5, pointsThisYear: 412, goalsThisYear: 97, eventsAllTime: 8, bestThisYear: { name: "August 2026", points: 121, goals: 25 } },
      spooky: { candyThisYear: 18_420, festivalsThisYear: 5, candyAllTime: 96_300 },
      chocolate: { allTime: 412_000_000_000, prestige: 6, uniqueRabbits: 441, totalRabbits: 577 },
      winter: { giftsGiven: 3_120, giftsReceived: 2_877 },
      mythological: { burrowsDug: 21_480, kills: 6_904 },
    });
  });

  it("rift, crimson and museum", () => {
    expect(recap.rift).toEqual({ soulsFound: 42, timecharms: 8, timecharmsThisYear: 2, motesLifetime: 14_200_000, visits: 311 });
    expect(recap.crimson).toMatchObject({ faction: "mages", kuudraTotal: 1_128, highestKuudra: "Infernal", dojoPoints: 6_420 });
    expect(recap.crimson!.kuudra[0]).toEqual({ id: "none", name: "Basic", completions: 61 });
    const m = recap.museum!;
    expect(m).toMatchObject({ donatedThisYear: 8, donatedTotal: 14, value: 38_400_000_000 });
    expect(m.recentThisYear[0]).toMatchObject({ id: "DARK_CLAYMORE", name: "Dark Claymore" });
    expect(m.recentThisYear.every((x) => inYear(x.date))).toBe(true);
  });

  it("wealth", () => {
    expect(recap.wealth).toEqual({
      purse: 184_302_114,
      bank: 9_800_000_000,
      personalBank: 250_000_000,
      total: 10_234_302_114,
      magicalPower: 1_642,
      fairySouls: 253,
    });
  });

  it("auctions: lifetime stats and the 2026 trades", () => {
    expect(recap.auctions.lifetime).toMatchObject({ spent: 61_300_000_000, sold: 1_702, highestBid: 4_200_000_000 });
    const y = recap.auctions.year!;
    expect(y).toMatchObject({ complete: true, purchases: 16, totalSpent: 7_996_001_200, sales: 6, totalEarned: 2_293_001_400 });
    expect(y.topPurchases).toHaveLength(5);
    expect(y.topPurchases[0]).toMatchObject({ itemName: "Dark Claymore", price: 4_200_000_000, rarity: "legendary" });
    expect(y.topPurchases.every((p) => !p.itemName.includes("§") && inYear(p.date))).toBe(true);
    expect(y.mostBought).toEqual({ itemName: "Recombobulator 3000", tag: "RECOMBOBULATOR_3000", count: 4 });
    expect(y.busiestMonth).toMatchObject({ month: 7, purchases: 5 });
    expect(y.topSales[0]).toMatchObject({ itemName: "Hyperion", price: 1_090_000_000 });
  });

  it("year activity and timeline", () => {
    const a = recap.yearActivity;
    expect(a.byMonth).toEqual([6, 6, 5, 5, 6, 5, 6, 13, 6, 7, 6, 2]);
    expect(a.total).toBe(73);
    expect(a.busiestMonth).toBe(7);
    expect(a.timeline).toHaveLength(8);
    const dates = a.timeline.map((t) => t.date);
    expect([...dates].sort((x, y) => x - y)).toEqual(dates);
    expect(dates.every(inYear)).toBe(true);
    expect(a.timeline.find((t) => t.title === "New M7 personal best")?.detail).toBe("S+ in 6:38");
    expect(a.timeline.map((t) => t.title)).toEqual(
      expect.arrayContaining(["Sold a Hyperion", "Bought a Dark Claymore", "Donated a Dark Claymore"]),
    );
  });

  describe("best sale in the timeline", () => {
    const SALE_END = Date.UTC(2026, 9, 28, 20, 10);
    const withTrades = (sales: [string, number][], purchases: [string, number][]) => {
      const input = getDemoInput();
      const entry = (prefix: string) => ([itemName, price]: [string, number], i: number) => ({
        auctionId: `${prefix}${i}`,
        itemName,
        tag: itemName.toUpperCase().replace(/ /g, "_"),
        price,
        end: SALE_END - i * 86_400_000,
        bin: true,
      });
      const bought = purchases.map(entry("p"));
      input.auctionHistory = {
        purchases: bought,
        purchasesComplete: true,
        topPurchases: [...bought].sort((x, y) => y.price - x.price),
        sales: sales.map(entry("s")),
        salesComplete: true,
      };
      return buildRecap(input);
    };
    const saleTitles = (r: RecapData) => r.yearActivity.timeline.filter((t) => t.title.startsWith("Sold")).map((t) => t.title);

    it("skips a sale that is tiny next to the year's biggest buy, but keeps the buy and topSales", () => {
      const r = withTrades([["Satin Trousers", 497_000]], [["Rose Dragon", 1_090_000_000]]);
      expect(saleTitles(r)).toEqual([]);
      expect(r.yearActivity.timeline.map((t) => t.title)).toContain("Bought a Rose Dragon");
      expect(r.auctions.year?.topSales[0]).toMatchObject({ itemName: "Satin Trousers", price: 497_000 });
    });

    it("needs at least 10% of the biggest buy", () => {
      expect(saleTitles(withTrades([["Midas' Sword", 108_000_000]], [["Elephant", 1_090_000_000]]))).toEqual([]);
      expect(saleTitles(withTrades([["Midas' Sword", 109_000_000]], [["Elephant", 1_090_000_000]]))).toEqual(["Sold a Midas' Sword"]);
    });

    it("needs at least 1M coins even with no purchases", () => {
      expect(saleTitles(withTrades([["Satin Trousers", 999_999]], []))).toEqual([]);
      expect(saleTitles(withTrades([["Satin Trousers", 1_000_000]], []))).toEqual(["Sold Satin Trousers"]);
    });

    it("keeps a small biggest buy", () => {
      const r = withTrades([], [["Elephant", 5_000]]);
      expect(r.yearActivity.timeline.map((t) => t.title)).toContain("Bought an Elephant");
    });
  });

  it("fun facts and milestones", () => {
    expect(recap.funFacts.length).toBeGreaterThanOrEqual(4);
    expect(recap.funFacts.length).toBeLessThanOrEqual(8);
    expect(recap.milestones.length).toBeLessThanOrEqual(8);
    expect(recap.milestones[0]).toMatchObject({ id: "m7_clear", tier: "mythic" });
    expect(recap.milestones.map((m) => m.id)).toContain("pet_200_golden_dragon");
    const copy = [...recap.funFacts.flatMap((f) => [f.label, f.note ?? ""]), ...recap.milestones.flatMap((m) => [m.title, m.detail])];
    expect(copy.some((t) => t.includes("—"))).toBe(false);
  });

  it("persona", () => {
    expect(recap.persona.id).toBe("farmer");
    expect(recap.persona.scores.map((s) => s.axis)).toEqual(["farming", "mining", "combat", "fishing", "dungeons", "economy", "collecting", "events"]);
    expect(recap.persona.scores.find((s) => s.axis === "farming")?.score).toBe(78);
    expect(recap.persona.runnerUp?.id).toBe("slayer");
  });

  it("leaves progress to the caller", () => {
    expect(recap.progress).toBeNull();
  });
});

describe("listProfiles", () => {
  const member = (extra: object = {}) => ({ leveling: { experience: 500 }, ...extra });

  it("returns the demo profiles selected first, then by level", () => {
    expect(listProfiles(getDemoInput().hypixel.profiles, DEMO_UUID).map((p) => p.id)).toEqual([MANGO_ID, PINEAPPLE_ID, KIWI_ID]);
  });

  it("accepts a dashed uuid", () => {
    const dashed = DEMO_UUID.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
    expect(listProfiles(getDemoInput().hypixel.profiles, dashed)).toHaveLength(3);
  });

  it("skips profiles the player left or was only invited to", () => {
    const raw = {
      profiles: [
        { profile_id: "a", cute_name: "Apple", members: { [DEMO_UUID]: member() } },
        { profile_id: "b", cute_name: "Banana", members: { [DEMO_UUID]: member({ profile: { deletion_notice: { timestamp: 1 } } }) } },
        { profile_id: "c", cute_name: "Cherry", members: { [DEMO_UUID]: member({ profile: { coop_invitation: { confirmed: false } } }) } },
        { profile_id: "d", cute_name: "Date", members: { [COOP_UUID]: member() } },
      ],
    };
    expect(listProfiles(raw, DEMO_UUID).map((p) => p.name)).toEqual(["Apple"]);
  });

  it("breaks level ties by name", () => {
    const raw = {
      profiles: [
        { profile_id: "z", cute_name: "Zucchini", members: { [DEMO_UUID]: member() } },
        { profile_id: "b", cute_name: "Blueberry", members: { [DEMO_UUID]: member() } },
      ],
    };
    expect(listProfiles(raw, DEMO_UUID).map((p) => p.name)).toEqual(["Blueberry", "Zucchini"]);
  });

  it("returns an empty list for junk", () => {
    for (const junk of [null, undefined, {}, [], "x", 5, { profiles: null }, { profiles: [null, 3, "x"] }]) {
      expect(listProfiles(junk, DEMO_UUID)).toEqual([]);
    }
  });
});

describe("snapshots and progress", () => {
  const current = snapshotFromRecap(recap);
  const DAY = 86_400_000;
  const earlier = (changes: Record<string, number>, overrides: Partial<RecapSnapshot> = {}): RecapSnapshot => ({
    ...current,
    takenAt: current.takenAt - 30 * DAY - 3_600_000,
    metrics: { ...current.metrics, ...changes },
    ...overrides,
  });

  it("captures the headline numbers", () => {
    expect(current).toMatchObject({ v: 1, takenAt: DEMO_NOW, uuid: DEMO_UUID, profileId: MANGO_ID });
    expect(current.metrics).toMatchObject({
      "level.level": 312,
      "level.xp": 31_247,
      "skill.farming": 412_500_000,
      "skill.farming.level": 60,
      "slayer.zombie.level": 9,
      "dungeons.catacombsLevel": 45,
      "wealth.total": 10_234_302_114,
    });
    expect(Object.values(current.metrics).every(Number.isFinite)).toBe(true);
  });

  it("prefers a level gain over the xp behind it", () => {
    const p = computeProgress(earlier({ "level.level": 306, "level.xp": 30_600, "skill.taming": 80_000_000 }), current)!;
    expect(p.since).toBe(current.takenAt - 30 * DAY - 3_600_000);
    expect(p.days).toBe(30);
    expect(p.gains.map((g) => g.id)).toEqual(["level.level", "skill.taming"]);
    expect(p.gains[0]).toEqual({ id: "level.level", label: "SkyBlock levels", from: 306, to: 312, delta: 6, format: "level" });
  });

  it("shows xp when the level did not move", () => {
    const p = computeProgress(earlier({ "level.xp": 31_200 }), current)!;
    expect(p.gains).toEqual([{ id: "level.xp", label: "SkyBlock XP", from: 31_200, to: 31_247, delta: 47, format: "number" }]);
  });

  it("keeps at most six gains, most notable first", () => {
    const lowered = Object.fromEntries(Object.entries(current.metrics).map(([k, v]) => [k, v - 1]));
    const p = computeProgress(earlier(lowered), current)!;
    expect(p.gains).toHaveLength(6);
    expect(p.gains[0].id).toBe("level.level");
    expect(p.gains.every((g) => g.delta > 0)).toBe(true);
  });

  it("ignores losses", () => {
    const p = computeProgress(earlier({ "wealth.total": 20_000_000_000, "combat.totalKills": 4_800_000 }), current)!;
    expect(p.gains.map((g) => g.id)).toEqual(["combat.totalKills"]);
  });

  it("returns null for another player or profile, a later baseline, or no growth", () => {
    const gained = { "level.level": 300 };
    expect(computeProgress(earlier(gained, { profileId: KIWI_ID }), current)).toBeNull();
    expect(computeProgress(earlier(gained, { uuid: COOP_UUID }), current)).toBeNull();
    expect(computeProgress(earlier(gained, { takenAt: current.takenAt + 1 }), current)).toBeNull();
    expect(computeProgress(earlier({}), current)).toBeNull();
  });

  it("never throws on junk snapshots", () => {
    const junk = [null, undefined, {}, { metrics: null }, { metrics: { "level.level": "x" } }] as unknown as RecapSnapshot[];
    for (const a of junk) {
      for (const b of junk) expect(computeProgress(a, b)).toBeNull();
      expect(computeProgress(a, current)).toBeNull();
    }
    expect(snapshotFromRecap(null as unknown as RecapData)).toMatchObject({ v: 1, metrics: {} });
  });
});

/** Every number in the tree is finite: NaN or Infinity means a maths path missed a guard. */
function nonFiniteNumbers(value: unknown, path = "recap"): string[] {
  if (typeof value === "number") return Number.isFinite(value) ? [] : [path];
  if (Array.isArray(value)) return value.flatMap((v, i) => nonFiniteNumbers(v, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => nonFiniteNumbers(v, `${path}.${k}`));
  }
  return [];
}

function expectValidRecap(r: RecapData) {
  expect(r.meta.year).toBeTypeOf("number");
  expect(Object.keys(r.meta.apiDisabled).sort()).toEqual(["banking", "collections", "inventory", "museum", "skills"]);
  expect(r.player.uuid).toBeTypeOf("string");
  expect(r.player.name).toBeTypeOf("string");
  expect(r.profile.id).toBeTypeOf("string");
  expect(r.profile.name).toBeTypeOf("string");
  expect(r.profile.memberCount).toBeGreaterThanOrEqual(1);
  expect(Array.isArray(r.profiles)).toBe(true);
  for (const key of NULLABLE_SECTIONS) expect(r[key] === null || typeof r[key] === "object", key).toBe(true);
  expect(Object.keys(r.events).sort()).toEqual(["bingo", "chocolate", "mythological", "spooky", "winter"]);
  expect(Object.keys(r.auctions).sort()).toEqual(["lifetime", "year"]);
  expect(r.yearActivity.byMonth).toHaveLength(12);
  expect(r.yearActivity.timeline.length).toBeLessThanOrEqual(8);
  expect(Array.isArray(r.funFacts)).toBe(true);
  expect(r.funFacts.length).toBeLessThanOrEqual(8);
  expect(r.milestones.length).toBeLessThanOrEqual(8);
  expect(r.persona.id).toBeTypeOf("string");
  expect(r.persona.scores).toHaveLength(8);
  for (const s of r.persona.scores) {
    expect(s.score).toBeGreaterThanOrEqual(0);
    expect(s.score).toBeLessThanOrEqual(100);
  }
  expect(r.progress).toBeNull();
  expect(nonFiniteNumbers(r)).toEqual([]);
  expect(() => snapshotFromRecap(r)).not.toThrow();
}

/** Replaces every leaf with a value of the wrong type, keeping the keys. */
function scramble(value: unknown, depth = 0): unknown {
  if (depth > 12) return null;
  if (Array.isArray(value)) return value.length % 2 ? { 0: "nope" } : value.map((v) => scramble(v, depth + 1));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v], i) => [k, i % 5 === 4 ? null : scramble(v, depth + 1)]));
  }
  if (typeof value === "number") return depth % 2 ? String(value) + "x" : { value };
  if (typeof value === "string") return depth % 2 ? 7 : [value];
  if (typeof value === "boolean") return "true";
  return value;
}

describe("robustness", () => {
  const base = (hypixel: Partial<RecapInput["hypixel"]>, extra: Partial<RecapInput> = {}): RecapInput => ({
    year: 2026,
    now: DEMO_NOW,
    demo: false,
    player: { uuid: DEMO_UUID, name: "Someone" },
    profileId: "p1",
    hypixel: { profiles: null, player: null, museum: null, garden: null, bingo: null, ...hypixel },
    resources: { skills: skillsResource, collections: collectionsResource },
    auctionHistory: null,
    ...extra,
  });

  const cases: [string, RecapInput][] = [
    ["an empty object", {} as RecapInput],
    ["nulls everywhere", { year: null, now: null, demo: null, player: null, profileId: null, hypixel: null, resources: null, auctionHistory: null } as unknown as RecapInput],
    ["no profiles", base({})],
    ["profiles of the wrong type", base({ profiles: "profiles" }, { resources: { skills: 4, collections: [] } })],
    ["a profile list with junk entries", base({ profiles: { profiles: [null, 1, "x", { members: [] }, { profile_id: "p1", members: "x" }] } })],
    ["a nearly empty profile", base({ profiles: { success: true, profiles: [{ profile_id: "p1", members: { [DEMO_UUID]: {} } }] } })],
    [
      "a profile with wrong-typed blocks",
      base({
        profiles: {
          profiles: [{
            profile_id: "p1",
            banking: "rich",
            members: {
              [DEMO_UUID]: {
                player_data: { experience: { SKILL_FARMING: "lots" } },
                leveling: { experience: "high" },
                collection: [1, 2],
                slayer: { slayer_bosses: { zombie: { xp: {} } } },
                dungeons: { dungeon_types: { catacombs: { experience: null, tier_completions: "x" } } },
                pets_data: { pets: [{ type: 3, exp: "x", tier: null }] },
                jacobs_contest: { contests: { "nope": 1, "1:2_3:WHEAT": { collected: "x" } } },
                player_stats: { kills: [], deaths: null },
                trophy_fish: 5,
                events: { easter: { rabbits: "x" } },
              },
            },
          }],
        },
        museum: { members: [] },
        garden: { garden: "x" },
        bingo: { events: { key: 5 } },
        player: { player: { newPackageRank: 5 } },
      }, { auctionHistory: { purchases: "x", sales: null, topPurchases: [null] } as unknown as RecapInput["auctionHistory"] }),
    ],
    ["the demo with every leaf scrambled", scramble(getDemoInput()) as RecapInput],
    ["the demo with scrambled responses but sane input", { ...getDemoInput(), hypixel: scramble(getDemoInput().hypixel) as RecapInput["hypixel"] }],
  ];

  it.each(cases)("survives %s", (_name, input) => {
    let r: RecapData | undefined;
    expect(() => {
      r = buildRecap(input);
    }).not.toThrow();
    expectValidRecap(r!);
  });

  it("returns null sections and flags missing API blocks for a nearly empty profile", () => {
    const r = buildRecap(base({ profiles: { profiles: [{ profile_id: "p1", members: { [DEMO_UUID]: {} } }] } }));
    expect(r.skills).toBeNull();
    expect(r.collections).toBeNull();
    expect(r.slayers).toBeNull();
    expect(r.dungeons).toBeNull();
    expect(r.auctions).toEqual({ lifetime: null, year: null });
    expect(r.meta.apiDisabled).toMatchObject({ skills: true, collections: true, inventory: true, banking: true });
  });

  it("does not count lifetime totals as this year's figures", () => {
    const input = getDemoInput();
    input.year = 2025;
    const r = buildRecap(input);
    expect(r.farming?.contests?.thisYear).not.toBe(30);
    expect(r.museum?.donatedThisYear).toBe(2);
    expect(r.museum?.donatedTotal).toBe(14);
    expect(r.auctions.year?.purchases ?? 0).toBe(0);
    expect(r.rift?.timecharmsThisYear).not.toBe(2);
    expect(r.yearActivity.byMonth.every((n) => n >= 0)).toBe(true);
  });
});
