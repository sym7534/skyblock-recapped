/** The narrative parts: dated activity, timeline, fun facts and milestones. */
import { formatCoins, formatInt, formatOrdinal, formatRunTime } from "@/lib/format";
import { indefiniteArticle, withArticle } from "@/lib/skyblock/grammar";
import { RARITY_RANK, itemRarity } from "@/lib/skyblock/names";
import type {
  FunFact,
  Milestone,
  Rarity,
  RecapData,
  RecapYearActivity,
  TimelineMoment,
} from "../types";
import { datedBestRuns, floorRank, gradeOf } from "./combat";
import type { BuildContext } from "./context";
import { toAuctionEntry, yearTrades } from "./economy";
import { parseBingo, parseMuseum, parseSpookyFestivals, parseTimecharms } from "./events";
import { parseContests } from "./gathering";

type Sections = Omit<RecapData, "yearActivity" | "funFacts" | "milestones" | "persona" | "progress">;

/** A sale next to a far bigger purchase reads as noise in a "highlights" list. */
const MIN_HIGHLIGHT_SALE = 1_000_000;
const MIN_SALE_SHARE_OF_TOP_BUY = 0.1;
/** A couple of candy from walking past the festival is not a highlight. */
const MIN_HIGHLIGHT_CANDY = 25;

/** "[Lvl 200] Golden Dragon" reads better as "Golden Dragon" in a sentence. */
function plainItemName(name: string): string {
  return name.replace(/^\[Lvl \d+\]\s*/i, "").trim() || name;
}

function capitalize(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

export function buildYearActivity(ctx: BuildContext, s: Sections): RecapYearActivity {
  const dates: number[] = [];
  const contests = parseContests(ctx).filter((c) => ctx.inYear(c.date));
  dates.push(...contests.map((c) => c.date));
  const museum = parseMuseum(ctx);
  if (museum) {
    dates.push(...museum.items.map((i) => i.date).filter((d) => ctx.inYear(d)));
    dates.push(...museum.specialDates.filter((d) => ctx.inYear(d)));
  }
  const runs = datedBestRuns(ctx).filter((r) => ctx.inYear(r.time));
  dates.push(...runs.map((r) => r.time));
  const charms = parseTimecharms(ctx).filter((c) => ctx.inYear(c.time));
  dates.push(...charms.map((c) => c.time));
  const trades = yearTrades(ctx);
  if (trades) dates.push(...trades.purchases.map((p) => p.end), ...trades.sales.map((p) => p.end));
  const bingo = (parseBingo(ctx) ?? []).filter((e) => ctx.inYear(e.start));
  dates.push(...bingo.map((e) => e.start));

  const byMonth = Array.from({ length: 12 }, () => 0);
  for (const d of dates) if (ctx.inYear(d)) byMonth[new Date(d).getUTCMonth()]++;
  const total = byMonth.reduce((a, b) => a + b, 0);
  let busiestMonth: number | null = null;
  for (let month = 0; month < 12; month++) {
    if (byMonth[month] > 0 && (busiestMonth === null || byMonth[month] > byMonth[busiestMonth])) busiestMonth = month;
  }

  const candidates: (TimelineMoment & { weight: number })[] = [];
  const add = (weight: number, moment: TimelineMoment) => {
    if (ctx.inYear(moment.date)) candidates.push({ ...moment, weight });
  };

  if (s.profile.joinedThisYear && s.profile.firstJoin !== null) {
    add(90, {
      date: s.profile.firstJoin,
      icon: "star",
      title: `Joined ${s.profile.name}`,
      detail: "Day one on this profile",
    });
  }

  const best = s.farming?.contests?.bestThisYear;
  if (best) {
    add(80, {
      date: best.date,
      icon: "wheat",
      title: best.medal ? `${capitalize(best.medal)} medal in ${best.cropName}` : `Best contest: ${best.cropName}`,
      detail:
        best.position !== null && best.participants !== null
          ? `${formatOrdinal(best.position)} of ${formatInt(best.participants)} farmers`
          : `${formatInt(best.collected)} ${best.cropName} collected`,
    });
  }
  const firstContest = contests[0];
  if (firstContest && (!best || firstContest.date !== best.date)) {
    add(20, {
      date: firstContest.date,
      icon: "hoe",
      title: "First contest of the year",
      detail: `${formatInt(firstContest.collected)} ${firstContest.cropName}`,
    });
  }

  const topBuy = trades?.topPurchases[0];
  if (topBuy) {
    const entry = toAuctionEntry(topBuy);
    add(85, {
      date: entry.date,
      icon: "coin",
      title: `Bought ${withArticle(plainItemName(entry.itemName))}`,
      detail: `${formatCoins(entry.price)}, your biggest buy`,
    });
  }
  const topSale = trades ? [...trades.sales].sort((a, b) => b.price - a.price)[0] : undefined;
  // topPurchases can hold buys beyond an incomplete purchase list, so both count.
  const topBuyPrice = trades
    ? Math.max(0, ...trades.purchases.map((p) => p.price), ...trades.topPurchases.map((p) => p.price))
    : 0;
  if (
    topSale &&
    topSale.price >= MIN_HIGHLIGHT_SALE &&
    (topBuyPrice <= 0 || topSale.price >= topBuyPrice * MIN_SALE_SHARE_OF_TOP_BUY)
  ) {
    const entry = toAuctionEntry(topSale);
    add(60, {
      date: entry.date,
      icon: "chest",
      title: `Sold ${withArticle(plainItemName(entry.itemName))}`,
      detail: `${formatCoins(entry.price)}, your best sale`,
    });
  }

  const hardestRun = runs.reduce<(typeof runs)[number] | null>(
    (b, r) =>
      b === null ||
      floorRank(r.floor) > floorRank(b.floor) ||
      (r.floor === b.floor && r.elapsedMs > 0 && (b.elapsedMs <= 0 || r.elapsedMs < b.elapsedMs))
        ? r
        : b,
    null,
  );
  if (hardestRun) {
    add(75, {
      date: hardestRun.time,
      icon: "clock",
      title: `New ${hardestRun.floor} personal best`,
      detail:
        hardestRun.elapsedMs > 0
          ? `${gradeOf(hardestRun.score)} in ${formatRunTime(hardestRun.elapsedMs)}`
          : `${gradeOf(hardestRun.score)} rank`,
    });
  }

  if (museum) {
    const notable = museum.items
      .filter((i) => ctx.inYear(i.date))
      .sort(
        (a, b) =>
          rarityScore(itemRarity(b.id)) - rarityScore(itemRarity(a.id)) || b.date - a.date,
      )[0];
    if (notable) {
      add(55, { date: notable.date, icon: "museum", title: `Donated ${withArticle(notable.name)}`, detail: "To the Museum" });
    }
  }

  const bestBingo = bingo.reduce<(typeof bingo)[number] | null>((b, e) => (b === null || e.points > b.points ? e : b), null);
  if (bestBingo) {
    add(50, {
      date: bestBingo.start,
      icon: "ticket",
      title: `${bestBingo.name} Bingo`,
      detail: `${formatInt(bestBingo.points)} points, ${formatInt(bestBingo.goals)} goals`,
    });
  }

  const firstCharm = [...charms].sort((a, b) => a.time - b.time)[0];
  if (firstCharm) {
    add(45, { date: firstCharm.time, icon: "portal", title: "Secured a timecharm", detail: firstCharm.name });
  }

  const bestFestival = parseSpookyFestivals(ctx)
    .filter((f) => ctx.inYear(f.time))
    .sort((a, b) => b.candy - a.candy)[0];
  if (bestFestival && bestFestival.candy >= MIN_HIGHLIGHT_CANDY) {
    add(40, {
      date: bestFestival.time,
      icon: "candy",
      title: "Best Spooky Festival haul",
      detail: `${formatInt(bestFestival.candy)} candy`,
    });
  }

  const timeline = candidates
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 8)
    .sort((a, b) => a.date - b.date)
    .map(({ date, icon, title, detail }) => ({ date, icon, title, detail }));

  return { byMonth, busiestMonth, total, timeline };
}

function rarityScore(rarity: Rarity | null): number {
  return rarity === null ? -1 : RARITY_RANK[rarity];
}

export function buildFunFacts(s: Sections): FunFact[] {
  const facts: FunFact[] = [];
  const push = (fact: FunFact) => facts.push(fact);
  const combat = s.combat;

  if (combat?.highestCrit && combat.highestCrit >= 100_000) {
    push({
      id: "highest_crit",
      icon: "sword",
      label: "Hardest hit you ever landed",
      value: combat.highestCrit,
      format: "number",
      note: combat.highestCrit >= 1e9 ? "Something felt that." : null,
    });
  }
  if (combat && combat.totalDeaths >= 10) {
    const killer = combat.topDeaths[0];
    push({
      id: "deaths",
      icon: "skull",
      label: "Times you died",
      value: combat.totalDeaths,
      format: "number",
      note: killer ? `${killer.name} did ${formatInt(killer.count)} of those.` : null,
    });
  }
  const target = combat?.topKills[0];
  if (target && target.count >= 1000) {
    push({
      id: "top_target",
      icon: "flame",
      label: "Your most hunted mob",
      value: target.name,
      format: "text",
      note: `${formatInt(target.count)} of them, gone.`,
    });
  }
  if ((s.dungeons?.secretsFound ?? 0) >= 1000) {
    push({
      id: "secrets",
      icon: "chest",
      label: "Dungeon secrets found",
      value: s.dungeons!.secretsFound!,
      format: "number",
      note: "Every lever, every bat.",
    });
  }
  if ((s.fishing?.itemsFished ?? 0) >= 1000) {
    push({ id: "items_fished", icon: "rod", label: "Things you reeled in", value: s.fishing!.itemsFished, format: "number", note: null });
  }
  if ((s.events.winter?.giftsGiven ?? 0) >= 100) {
    push({ id: "gifts", icon: "snowflake", label: "Gifts you gave away", value: s.events.winter!.giftsGiven, format: "number", note: null });
  }
  if ((s.events.spooky?.candyAllTime ?? 0) >= 1000) {
    push({ id: "candy", icon: "candy", label: "Spooky candy collected", value: s.events.spooky!.candyAllTime, format: "number", note: null });
  }
  if ((s.events.mythological?.burrowsDug ?? 0) >= 500) {
    push({ id: "burrows", icon: "map", label: "Griffin burrows dug", value: s.events.mythological!.burrowsDug, format: "number", note: "Diana says thanks." });
  }
  if ((s.wealth?.fairySouls ?? 0) > 0) {
    push({ id: "fairy_souls", icon: "wing", label: "Fairy souls found", value: s.wealth!.fairySouls!, format: "number", note: null });
  }
  if ((s.collections?.minionsCrafted ?? 0) >= 100) {
    push({ id: "minions", icon: "cube", label: "Unique minions crafted", value: s.collections!.minionsCrafted!, format: "number", note: null });
  }
  if ((s.auctions.lifetime?.highestBid ?? 0) >= 10_000_000) {
    push({ id: "highest_bid", icon: "coin", label: "Biggest bid you ever placed", value: s.auctions.lifetime!.highestBid, format: "coins", note: null });
  }
  const chocolate = s.events.chocolate;
  if (chocolate && chocolate.allTime >= 1e9) {
    push({
      id: "chocolate",
      icon: "egg",
      label: "Chocolate your factory made",
      value: chocolate.allTime,
      format: "number",
      note: `${formatInt(chocolate.uniqueRabbits)} of ${formatInt(chocolate.totalRabbits)} rabbits found.`,
    });
  }
  if ((s.profile.ageDays ?? 0) >= 365) {
    push({ id: "profile_age", icon: "clock", label: "Days on this profile", value: s.profile.ageDays!, format: "number", note: null });
  }
  return facts.slice(0, 8);
}

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

export function buildMilestones(ctx: BuildContext, s: Sections): Milestone[] {
  const list: (Milestone & { strength: number })[] = [];
  const add = (strength: number, m: Milestone) => list.push({ ...m, strength });

  const level = s.level?.level ?? 0;
  const levelMark = [500, 400, 300, 200, 100].find((mark) => level >= mark);
  if (levelMark) {
    const tier: Rarity = levelMark >= 400 ? "mythic" : levelMark >= 300 ? "legendary" : levelMark >= 200 ? "epic" : "rare";
    add(levelMark, {
      id: `level_${levelMark}`,
      icon: "star",
      title: `SkyBlock Level ${levelMark}`,
      detail: `${formatInt(level)} levels and counting.`,
      tier,
      date: null,
    });
  }

  const maxedSkills = (s.skills?.list ?? []).filter((sk) => sk.maxed && !sk.cosmetic && sk.maxLevel >= 50).slice(0, 2);
  for (const skill of maxedSkills) {
    add(skill.maxLevel, {
      id: `skill_${skill.maxLevel}_${skill.id}`,
      icon: skillIcon(skill.id),
      title: `${skill.name} ${skill.maxLevel}`,
      detail: `Hit the ${skill.name} level cap.`,
      tier: skill.maxLevel >= 60 ? "legendary" : "epic",
      date: null,
    });
  }

  const dungeons = s.dungeons;
  if (dungeons) {
    if (dungeons.catacombsLevel >= 30) {
      const capped = dungeons.catacombsLevel >= 50;
      add(dungeons.catacombsLevel, {
        id: `catacombs_${dungeons.catacombsLevel}`,
        icon: "skull",
        title: `Catacombs ${dungeons.catacombsLevel}`,
        detail: capped ? "Reached the Catacombs level cap." : "Deep in the Catacombs grind.",
        tier: capped ? "legendary" : dungeons.catacombsLevel >= 40 ? "epic" : "rare",
        date: null,
      });
    }
    const highest = dungeons.highestFloor;
    if (highest === "M7") {
      add(100, { id: "m7_clear", icon: "sword", title: "Master Mode Floor 7", detail: "Beat the hardest dungeon floor.", tier: "mythic", date: null });
    } else if (highest?.startsWith("M")) {
      add(70, { id: `${highest.toLowerCase()}_clear`, icon: "sword", title: `Master Mode Floor ${highest.slice(1)}`, detail: "Into Master Mode.", tier: "legendary", date: null });
    } else if (highest === "F7") {
      add(60, { id: "f7_clear", icon: "sword", title: "Floor 7 cleared", detail: "Took down Necron's crew.", tier: "epic", date: null });
    }
  }

  for (const boss of s.slayers?.bosses ?? []) {
    if (boss.level < boss.maxLevel) continue;
    add(boss.maxLevel * 7, {
      id: `slayer_${boss.level}_${boss.id}`,
      icon: "skull",
      title: `${boss.name} ${ROMAN[boss.level] ?? boss.level}`,
      detail: `Maxed the ${boss.name.split(" ")[0]} slayer.`,
      tier: boss.maxLevel >= 9 ? "epic" : "rare",
      date: null,
    });
  }

  if ((s.mining?.hotmLevel ?? 0) >= 10) {
    add(80, { id: "hotm_10", icon: "pickaxe", title: "Heart of the Mountain 10", detail: "Reached the top of the mining tree.", tier: "legendary", date: null });
  }

  const trophy = s.fishing?.trophyFish;
  if (trophy && trophy.uniqueCaught >= trophy.totalSpecies && trophy.totalSpecies > 0) {
    add(50, { id: "trophy_all", icon: "fish", title: "Every trophy fish", detail: `Caught all ${trophy.totalSpecies} species.`, tier: "epic", date: null });
  }

  for (const pet of s.pets?.top ?? []) {
    if (pet.maxLevel >= 200 && pet.level >= 200) {
      add(90, { id: `pet_200_${pet.type.toLowerCase()}`, icon: "paw", title: `Level 200 ${pet.name}`, detail: "Raised all the way to the top.", tier: "legendary", date: null });
    }
  }

  const collections = s.collections;
  if (collections && collections.totalCollections > 0) {
    if (collections.maxedCount >= collections.totalCollections) {
      add(95, { id: "collections_all", icon: "book", title: "Every collection maxed", detail: `All ${collections.totalCollections} of them.`, tier: "legendary", date: null });
    } else if (collections.maxedCount >= 50) {
      add(collections.maxedCount, { id: "collections_50", icon: "book", title: `${collections.maxedCount} maxed collections`, detail: `Out of ${collections.totalCollections}.`, tier: "epic", date: null });
    }
  }

  const mp = s.wealth?.magicalPower ?? 0;
  if (mp >= 1200) {
    add(mp / 20, { id: "magical_power", icon: "gem", title: `${formatInt(mp)} Magical Power`, detail: "A seriously stacked accessory bag.", tier: mp >= 1600 ? "legendary" : "epic", date: null });
  }

  if (s.crimson?.highestKuudra === "Infernal") {
    add(55, { id: "kuudra_infernal", icon: "flame", title: "Infernal Kuudra", detail: "Survived the top Kuudra tier.", tier: "epic", date: null });
  }

  if ((s.events.chocolate?.prestige ?? 0) >= 6) {
    add(30, { id: "chocolate_prestige", icon: "egg", title: `Chocolate Factory ${ROMAN[s.events.chocolate!.prestige] ?? s.events.chocolate!.prestige}`, detail: "Hoppity's top prestige.", tier: "epic", date: null });
  }

  if ((s.farming?.garden?.level ?? 0) >= 15) {
    add(20, { id: "garden_15", icon: "hoe", title: "Garden Level 15", detail: "A fully grown Garden.", tier: "rare", date: null });
  }

  const diamond = parseContests(ctx).find((c) => ctx.inYear(c.date) && c.medal === "diamond");
  if (diamond) {
    add(40, {
      id: "diamond_medal",
      icon: "medal",
      title: "Diamond medal",
      detail: `Top 2% in ${indefiniteArticle(diamond.cropName)} ${diamond.cropName} contest.`,
      tier: "rare",
      date: diamond.date,
    });
  }

  return list
    .sort((a, b) => RARITY_RANK[b.tier] - RARITY_RANK[a.tier] || b.strength - a.strength)
    .slice(0, 8)
    .map((m): Milestone => ({ id: m.id, icon: m.icon, title: m.title, detail: m.detail, tier: m.tier, date: m.date }));
}

function skillIcon(id: string): Milestone["icon"] {
  switch (id) {
    case "farming":
      return "wheat";
    case "mining":
      return "pickaxe";
    case "combat":
      return "sword";
    case "fishing":
      return "rod";
    case "foraging":
      return "axe";
    case "enchanting":
      return "book";
    case "alchemy":
      return "potion";
    case "taming":
      return "paw";
    case "hunting":
      return "bow";
    default:
      return "star";
  }
}

