/** Combat, slayers, dungeons and the Crimson Isle. */
import { CATACOMBS_CAP, CATACOMBS_STEPS, SLAYER_TOTALS, levelFromSteps, levelFromTotals } from "@/lib/skyblock/leveling";
import { DUNGEON_CLASSES, KUUDRA_TIERS, SLAYER_BOSSES, mobName, normalizeMobId } from "@/lib/skyblock/names";
import type {
  CountEntry,
  DungeonFloor,
  RecapCombat,
  RecapCrimson,
  RecapDungeons,
  RecapSlayers,
  SlayerBoss,
} from "../types";
import type { BuildContext } from "./context";
import { arr, get, isObj, num, numOrNull, numericEntries, obj, round, str } from "./safe";

/**
 * Merges level variants ("zealot_enderman_55" and "zealot_enderman") under one id,
 * but keeps suffixed ids that name a different mob ("pond_squid_2").
 */
function countsByMob(raw: unknown): CountEntry[] {
  const merged = new Map<string, number>();
  for (const [key, value] of numericEntries(raw)) {
    if (key === "total" || value <= 0) continue;
    const id = normalizeMobId(key);
    merged.set(id, (merged.get(id) ?? 0) + value);
  }
  return [...merged.entries()]
    .map(([id, count]) => ({ id, name: mobName(id), count }))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
}

export function buildCombat(ctx: BuildContext): RecapCombat | null {
  const stats = get(ctx.member, "player_stats");
  // player_stats.kills mixes suffixed and plain ids for the same mob (zealot_enderman_55 next to
  // minos_hunter), hence the merge; bestiary.kills is the fallback when it is missing.
  const killsRaw = isObj(get(stats, "kills")) ? get(stats, "kills") : get(ctx.member, "bestiary", "kills");
  const deathsRaw = isObj(get(stats, "deaths")) ? get(stats, "deaths") : get(ctx.member, "bestiary", "deaths");
  const kills = countsByMob(killsRaw);
  const deaths = countsByMob(deathsRaw);
  const sum = (list: CountEntry[]) => list.reduce((s, e) => s + e.count, 0);
  const totalKills = Math.max(num(get(killsRaw, "total")), sum(kills));
  const totalDeaths = Math.max(num(get(deathsRaw, "total")), sum(deaths));
  if (totalKills <= 0 && totalDeaths <= 0) return null;
  const crit = num(get(stats, "highest_critical_damage"));
  return {
    totalKills,
    totalDeaths,
    topKills: kills.slice(0, 5),
    // "unknown" counts toward the total but cannot be a nemesis anyone can name.
    topDeaths: deaths.filter((d) => d.id !== "unknown").slice(0, 3),
    highestCrit: crit > 0 ? Math.round(crit) : null,
    bestiaryMilestone: numOrNull(get(ctx.member, "bestiary", "milestone", "last_claimed_milestone")),
  };
}

export function buildSlayers(ctx: BuildContext): RecapSlayers | null {
  const bosses: SlayerBoss[] = [];
  for (const boss of SLAYER_BOSSES) {
    const raw = obj(get(ctx.member, "slayer", "slayer_bosses", boss.id));
    const xp = Math.max(0, num(raw.xp));
    if (xp <= 0) continue;
    const totals = SLAYER_TOTALS[boss.id];
    const info = levelFromTotals(xp, totals);
    let kills = 0;
    let highestTier = 0;
    for (let tier = 0; tier <= 4; tier++) {
      const count = Math.max(0, num(raw[`boss_kills_tier_${tier}`]));
      kills += count;
      if (count > 0) highestTier = tier + 1;
    }
    bosses.push({ id: boss.id, name: boss.name, level: info.level, maxLevel: totals.length, xp, kills, highestTier });
  }
  if (bosses.length === 0) return null;
  bosses.sort((a, b) => b.xp - a.xp);
  return {
    totalXp: bosses.reduce((s, b) => s + b.xp, 0),
    totalKills: bosses.reduce((s, b) => s + b.kills, 0),
    bosses,
    top: bosses[0],
  };
}

const FLOOR_ORDER = ["E", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "M1", "M2", "M3", "M4", "M5", "M6", "M7"];

export function floorLabel(type: "catacombs" | "master_catacombs", tier: string): string | null {
  const n = Number(tier);
  if (!Number.isInteger(n) || n < 0 || n > 7) return null;
  if (type === "master_catacombs") return n === 0 ? null : `M${n}`;
  return n === 0 ? "E" : `F${n}`;
}

export function floorRank(floor: string): number {
  return FLOOR_ORDER.indexOf(floor);
}

export interface DatedRun {
  floor: string;
  time: number;
  elapsedMs: number;
  score: number;
}

/** Every best_runs entry with a real timestamp, both dungeon types. */
export function datedBestRuns(ctx: BuildContext): DatedRun[] {
  const runs: DatedRun[] = [];
  for (const type of ["catacombs", "master_catacombs"] as const) {
    for (const [tier, list] of Object.entries(obj(get(ctx.member, "dungeons", "dungeon_types", type, "best_runs")))) {
      const floor = floorLabel(type, tier);
      if (!floor) continue;
      for (const run of arr(list)) {
        if (!isObj(run)) continue;
        const time = num(run.timestamp);
        if (time <= 0) continue;
        const score =
          num(run.score_exploration) + num(run.score_speed) + num(run.score_skill) + num(run.score_bonus);
        runs.push({ floor, time, elapsedMs: num(run.elapsed_time), score });
      }
    }
  }
  return runs;
}

export function gradeOf(score: number): string {
  if (score >= 300) return "S+";
  if (score >= 270) return "S";
  if (score >= 230) return "A";
  if (score >= 160) return "B";
  if (score >= 100) return "C";
  return "D";
}

export function buildDungeons(ctx: BuildContext): RecapDungeons | null {
  const dungeons = get(ctx.member, "dungeons");
  const types = obj(get(dungeons, "dungeon_types"));
  const catacombsXp = Math.max(0, num(get(types, "catacombs", "experience")));

  const floors: DungeonFloor[] = [];
  for (const type of ["catacombs", "master_catacombs"] as const) {
    const data = obj(types[type]);
    for (const [tier, count] of numericEntries(data.tier_completions)) {
      const floor = floorLabel(type, tier);
      if (!floor || count <= 0) continue;
      const fastest = num(get(data, "fastest_time", tier));
      const fastestSPlus = num(get(data, "fastest_time_s_plus", tier));
      floors.push({
        floor,
        completions: Math.round(count),
        fastestSPlusMs: fastestSPlus > 0 ? fastestSPlus : null,
        fastestMs: fastest > 0 ? fastest : null,
      });
    }
  }
  floors.sort((a, b) => floorRank(a.floor) - floorRank(b.floor));
  if (catacombsXp <= 0 && floors.length === 0) return null;

  const level = levelFromSteps(catacombsXp, CATACOMBS_STEPS, CATACOMBS_CAP);
  const classes = DUNGEON_CLASSES.map((c) => {
    const xp = Math.max(0, num(get(dungeons, "player_classes", c.id, "experience")));
    return { id: c.id, name: c.name, level: levelFromSteps(xp, CATACOMBS_STEPS, CATACOMBS_CAP).level, xp };
  }).sort((a, b) => b.xp - a.xp);
  const selected = str(get(dungeons, "selected_dungeon_class")).toLowerCase();
  const favorite = floors.reduce<DungeonFloor | null>(
    (best, f) => (best === null || f.completions > best.completions ? f : best),
    null,
  );
  const highest = floors.reduce<string | null>(
    (best, f) => (best === null || floorRank(f.floor) > floorRank(best) ? f.floor : best),
    null,
  );
  const secrets = numOrNull(get(dungeons, "secrets"));

  return {
    catacombsLevel: level.level,
    catacombsXp,
    progress: round(level.progress, 4),
    selectedClass: DUNGEON_CLASSES.some((c) => c.id === selected) ? selected : null,
    classes,
    classAverage: round(classes.reduce((s, c) => s + c.level, 0) / classes.length, 2),
    totalRuns: floors.reduce((s, f) => s + f.completions, 0),
    floors,
    favoriteFloor: favorite,
    highestFloor: highest,
    secretsFound: secrets === null ? null : Math.max(0, Math.round(secrets)),
    personalBestsThisYear: datedBestRuns(ctx).filter((r) => ctx.inYear(r.time)).length,
  };
}

export function buildCrimson(ctx: BuildContext): RecapCrimson | null {
  const data = get(ctx.member, "nether_island_player_data");
  if (!isObj(data)) return null;
  const factionRaw = str(data.selected_faction).toLowerCase();
  const faction = factionRaw === "mages" || factionRaw === "barbarians" ? factionRaw : null;
  const kuudra = KUUDRA_TIERS.map((t) => ({
    id: t.id,
    name: t.name,
    completions: Math.max(0, Math.round(num(get(data, "kuudra_completed_tiers", t.id)))),
  })).filter((t) => t.completions > 0);
  const dojo = numericEntries(data.dojo).filter(([key]) => key.startsWith("dojo_points_"));
  const mageReputation = Math.round(num(data.mages_reputation));
  const barbarianReputation = Math.round(num(data.barbarians_reputation));
  if (!faction && kuudra.length === 0 && mageReputation === 0 && barbarianReputation === 0 && dojo.length === 0) {
    return null;
  }
  return {
    faction,
    mageReputation,
    barbarianReputation,
    kuudra,
    kuudraTotal: kuudra.reduce((s, t) => s + t.completions, 0),
    highestKuudra: kuudra.length > 0 ? kuudra[kuudra.length - 1].name : null,
    dojoPoints: dojo.length > 0 ? dojo.reduce((s, [, v]) => s + v, 0) : null,
  };
}
