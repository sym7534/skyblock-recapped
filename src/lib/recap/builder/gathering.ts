/** Mining, farming (Jacob contests, Garden) and fishing. */
import { parseContestKey } from "@/lib/skyblock/calendar";
import { GARDEN_STEPS, HOTM_STEPS, levelFromSteps } from "@/lib/skyblock/leveling";
import { TROPHY_FISH_IDS, cropName } from "@/lib/skyblock/names";
import type { ContestResult, MedalCounts, RecapFarming, RecapFishing, RecapMining } from "../types";
import type { BuildContext } from "./context";
import { arr, get, isObj, num, numOrNull, numericEntries, obj, str } from "./safe";

/** The HOTM tree loadout in use (1 to 5); anything else means the first. */
function miningLoadout(member: unknown): number {
  const slot = get(member, "skill_tree", "selected_skill_tree_slot", "mining");
  return typeof slot === "number" && Number.isInteger(slot) && slot >= 1 && slot <= 5 ? slot : 1;
}

/**
 * Lifetime powder: what is left to spend plus what the selected loadout has spent.
 * `powder_<kind>_total` is ignored because it only mirrors the available amount,
 * and the spent counter is kept per loadout (`powder_spent_<kind>`, then `_2` to `_5`).
 */
export function powderTotal(member: unknown, kind: "mithril" | "gemstone" | "glacite"): number {
  const core = get(member, "mining_core");
  const loadout = miningLoadout(member);
  const available = num(get(core, `powder_${kind}`));
  const spent = num(get(core, loadout === 1 ? `powder_spent_${kind}` : `powder_spent_${kind}_${loadout}`));
  return Math.max(0, available) + Math.max(0, spent);
}

export function buildMining(ctx: BuildContext): RecapMining | null {
  const member = ctx.member;
  const core = get(member, "mining_core");
  // HOTM xp moved to skill_tree.experience.mining in 2025; mining_core.experience is the older home.
  const hotmXp = numOrNull(get(member, "skill_tree", "experience", "mining")) ?? numOrNull(get(core, "experience"));
  const powder = {
    mithril: powderTotal(member, "mithril"),
    gemstone: powderTotal(member, "gemstone"),
    glacite: powderTotal(member, "glacite"),
  };
  const crystals = get(core, "crystals");
  const nucleusRuns = isObj(crystals)
    ? Object.values(crystals).reduce<number>((best, c) => Math.max(best, num(get(c, "total_placed"))), 0)
    : null;
  const glacite = get(member, "glacite_player_data");
  const mineshafts = numOrNull(get(glacite, "mineshafts_entered"));
  const corpsesRaw = get(glacite, "corpses_looted");
  const corpses = isObj(corpsesRaw) ? numericEntries(corpsesRaw).reduce((s, [, v]) => s + v, 0) : null;
  const fossilsRaw = get(glacite, "fossils_donated");
  const fossils = Array.isArray(fossilsRaw) ? fossilsRaw.length : null;

  const hasAnything =
    (hotmXp !== null && hotmXp > 0) ||
    powder.mithril + powder.gemstone + powder.glacite > 0 ||
    (nucleusRuns ?? 0) > 0 ||
    (mineshafts ?? 0) > 0;
  if (!hasAnything) return null;
  return {
    hotmLevel: hotmXp === null ? null : levelFromSteps(hotmXp, HOTM_STEPS).level,
    powder,
    nucleusRuns,
    mineshaftsEntered: mineshafts,
    corpsesLooted: corpses,
    fossilsDonated: fossils,
  };
}

const MEDALS: readonly (keyof MedalCounts)[] = ["diamond", "platinum", "gold", "silver", "bronze"];

/**
 * Prefers claimed_medal; otherwise the Jacob brackets (top 2/5/10/30/60%) as SkyCrypt's getMedalType.
 * claimed_medal wins because a mayor perk can widen the brackets (1291st of 3646 claimed silver).
 * claimed_position counts from zero, so 0 is first place.
 */
export function medalOf(position: number | null, participants: number | null, claimed: string): keyof MedalCounts | null {
  const named = MEDALS.find((m) => m === claimed.toLowerCase());
  if (named) return named;
  if (position === null || participants === null || participants <= 0) return null;
  const brackets: [keyof MedalCounts, number][] = [
    ["diamond", 0.02],
    ["platinum", 0.05],
    ["gold", 0.1],
    ["silver", 0.3],
    ["bronze", 0.6],
  ];
  for (const [medal, share] of brackets) if (position <= Math.floor(participants * share)) return medal;
  return null;
}

export function parseContests(ctx: BuildContext): ContestResult[] {
  const results: ContestResult[] = [];
  for (const [key, raw] of Object.entries(obj(get(ctx.member, "jacobs_contest", "contests")))) {
    const parsed = parseContestKey(key);
    if (!parsed || !isObj(raw)) continue;
    // Entries under 100 crops are the contest UI touching the key, not a real entry (SkyCrypt skips them too).
    const collected = num(raw.collected);
    if (collected < 100) continue;
    const position = numOrNull(raw.claimed_position);
    const participants = numOrNull(raw.claimed_participants);
    results.push({
      crop: parsed.crop,
      cropName: cropName(parsed.crop),
      collected,
      date: parsed.time,
      position: position === null ? null : position + 1,
      participants,
      medal: medalOf(position, participants, str(raw.claimed_medal)),
    });
  }
  return results.sort((a, b) => a.date - b.date);
}

function buildContests(ctx: BuildContext): RecapFarming["contests"] {
  const all = parseContests(ctx);
  const personalBests = numericEntries(get(ctx.member, "jacobs_contest", "personal_bests"))
    .filter(([, v]) => v > 0)
    .map(([crop, collected]) => ({ crop, cropName: cropName(crop), collected }))
    .sort((a, b) => b.collected - a.collected);
  if (all.length === 0 && personalBests.length === 0) return null;

  const thisYear = all.filter((c) => ctx.inYear(c.date));
  const medalsThisYear: MedalCounts = { diamond: 0, platinum: 0, gold: 0, silver: 0, bronze: 0 };
  const perCrop = new Map<string, number>();
  for (const contest of thisYear) {
    if (contest.medal) medalsThisYear[contest.medal]++;
    perCrop.set(contest.crop, (perCrop.get(contest.crop) ?? 0) + 1);
  }
  const best = thisYear.reduce<ContestResult | null>((b, c) => (b === null || c.collected > b.collected ? c : b), null);
  let favorite: { crop: string; cropName: string; count: number } | null = null;
  for (const [crop, count] of perCrop) {
    if (!favorite || count > favorite.count) favorite = { crop, cropName: cropName(crop), count };
  }
  return {
    thisYear: thisYear.length,
    allTime: all.length,
    medalsThisYear,
    bestThisYear: best,
    favoriteCropThisYear: favorite,
    personalBests,
  };
}

function buildGarden(ctx: BuildContext): RecapFarming["garden"] {
  const garden = get(ctx.input.hypixel, "garden", "garden");
  if (!isObj(garden)) return null;
  const xp = num(garden.garden_experience);
  const copper = numOrNull(get(ctx.member, "garden_player_data", "copper"));
  return {
    level: levelFromSteps(xp, GARDEN_STEPS).level,
    plotsUnlocked: arr(garden.unlocked_plots_ids).length,
    visitorsServed: Math.max(0, num(get(garden, "commission_data", "total_completed"))),
    uniqueVisitors: Math.max(0, num(get(garden, "commission_data", "unique_npcs_served"))),
    topCrops: numericEntries(garden.resources_collected)
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([crop, amount]) => ({ crop, cropName: cropName(crop), amount: Math.round(amount) })),
    copper,
  };
}

export function buildFarming(ctx: BuildContext): RecapFarming | null {
  const contests = buildContests(ctx);
  const garden = buildGarden(ctx);
  if (!contests && !garden) return null;
  return { contests, garden };
}

function buildTrophyFish(ctx: BuildContext): RecapFishing["trophyFish"] {
  const raw = get(ctx.member, "trophy_fish");
  if (!isObj(raw)) return null;
  const byTier = { bronze: 0, silver: 0, gold: 0, diamond: 0 };
  let unique = 0;
  for (const id of TROPHY_FISH_IDS) {
    const key = id.toLowerCase();
    let caught = num(raw[key]);
    for (const tier of ["bronze", "silver", "gold", "diamond"] as const) {
      const count = Math.max(0, num(raw[`${key}_${tier}`]));
      byTier[tier] += count;
      caught = Math.max(caught, count);
    }
    if (caught > 0) unique++;
  }
  const tierSum = byTier.bronze + byTier.silver + byTier.gold + byTier.diamond;
  const total = Math.max(num(raw.total_caught), tierSum);
  if (total <= 0) return null;
  return { total, byTier, uniqueCaught: unique, totalSpecies: TROPHY_FISH_IDS.length };
}

export function buildFishing(ctx: BuildContext): RecapFishing | null {
  const stats = get(ctx.member, "player_stats");
  const itemsFished = Math.max(0, num(get(stats, "items_fished", "total")));
  const treasures = Math.max(0, num(get(stats, "items_fished", "treasure")));
  const seaCreatures = Math.max(
    0,
    num(get(stats, "sea_creature_kills"), num(get(stats, "pets", "milestone", "sea_creatures_killed"))),
  );
  const trophyFish = buildTrophyFish(ctx);
  if (itemsFished <= 0 && seaCreatures <= 0 && !trophyFish) return null;
  return { itemsFished, treasuresFished: treasures, seaCreaturesKilled: seaCreatures, trophyFish };
}
