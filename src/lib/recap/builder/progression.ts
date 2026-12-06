/** SkyBlock level, skills and collections. */
import bundledCollections from "@/data/hypixel/collections.json";
import bundledSkills from "@/data/hypixel/skills.json";
import { levelFromTotals } from "@/lib/skyblock/leveling";
import { SKILL_NAMES, titleCase } from "@/lib/skyblock/names";
import type { CollectionInfo, RecapCollections, RecapLevel, RecapSkills, SkillInfo } from "../types";
import type { BuildContext } from "./context";
import { arr, get, isObj, num, numOrNull, obj, round, str, type Obj } from "./safe";

export function buildLevel(ctx: BuildContext): RecapLevel | null {
  const xp = numOrNull(get(ctx.member, "leveling", "experience"));
  if (xp === null) return null;
  const safe = Math.max(0, Math.floor(xp));
  return { level: Math.floor(safe / 100), xp: safe, xpInLevel: safe % 100 };
}

interface SkillTable {
  id: string;
  name: string;
  maxLevel: number;
  totals: number[];
}

function parseSkillTables(raw: unknown): SkillTable[] {
  const tables: SkillTable[] = [];
  for (const [key, value] of Object.entries(obj(get(raw, "skills")))) {
    if (!isObj(value)) continue;
    const totals = arr(value.levels)
      .filter(isObj)
      .map((l) => ({ level: num(l.level), total: num(l.totalExpRequired) }))
      .sort((a, b) => a.level - b.level)
      .map((l) => l.total);
    if (totals.length === 0) continue;
    const id = key.toLowerCase();
    tables.push({
      id,
      name: str(value.name) || SKILL_NAMES[id] || titleCase(id),
      maxLevel: Math.min(totals.length, num(value.maxLevel, totals.length)),
      totals,
    });
  }
  return tables;
}

function skillTables(ctx: BuildContext): SkillTable[] {
  const fromInput = parseSkillTables(get(ctx.input, "resources", "skills"));
  return fromInput.length > 0 ? fromInput : parseSkillTables(bundledSkills);
}

const COSMETIC = new Set(["runecrafting", "social"]);

/** Per-player caps, as SkyCrypt's GetSkillLevelCaps: Jacob perks, pet sacrifices, rank for Runecrafting. */
function skillCap(ctx: BuildContext, id: string, resourceMax: number): number {
  const member = ctx.member;
  switch (id) {
    case "farming":
      return Math.min(resourceMax, 50 + num(get(member, "jacobs_contest", "perks", "farming_level_cap")));
    case "taming":
      return Math.min(resourceMax, 50 + arr(get(member, "pets_data", "pet_care", "pet_types_sacrificed")).length);
    case "runecrafting": {
      const player = get(ctx.input.hypixel, "player", "player");
      if (!isObj(player)) return resourceMax;
      const ranked = [player.newPackageRank, player.monthlyPackageRank, player.rank].some(
        (r) => typeof r === "string" && r !== "" && r !== "NONE" && r !== "NORMAL",
      );
      return ranked ? resourceMax : Math.min(resourceMax, 3);
    }
    default:
      return resourceMax;
  }
}

export function buildSkills(ctx: BuildContext): RecapSkills | null {
  const experience = get(ctx.member, "player_data", "experience");
  if (!isObj(experience)) return null;
  const list: SkillInfo[] = [];
  for (const table of skillTables(ctx)) {
    const field = `SKILL_${table.id.toUpperCase()}`;
    // No real response seen so far carries Hunting xp (not even from players with hundreds of
    // shard hunts), so a missing key means unknown, not level 0, and must not drag the average down.
    if (table.id === "hunting" && !(typeof experience[field] === "number" && Number.isFinite(experience[field]))) continue;
    // Social is shared: every member's social xp counts toward the profile's level (SkyCrypt does the same).
    const xp =
      table.id === "social"
        ? ctx.members.reduce((sum, m) => sum + Math.max(0, num(get(m, "player_data", "experience", field))), 0)
        : Math.max(0, num(experience[field]));
    const cap = skillCap(ctx, table.id, table.maxLevel);
    const info = levelFromTotals(xp, table.totals, cap);
    list.push({
      id: table.id,
      name: table.name,
      level: info.level,
      maxLevel: cap,
      xp,
      progress: round(info.progress, 4),
      maxed: info.maxed,
      cosmetic: COSMETIC.has(table.id),
    });
  }
  const counted = list.filter((s) => !s.cosmetic);
  const totalXp = counted.reduce((sum, s) => sum + s.xp, 0);
  if (counted.length === 0 || totalXp <= 0) return null;
  list.sort((a, b) => b.xp - a.xp);
  const top = list.find((s) => !s.cosmetic) ?? list[0];
  return {
    average: round(counted.reduce((sum, s) => sum + s.level, 0) / counted.length, 2),
    totalXp,
    maxedCount: counted.filter((s) => s.maxed).length,
    list,
    top,
  };
}

interface CollectionDef {
  id: string;
  name: string;
  category: string;
  tiers: number[];
  maxTier: number;
}

function parseCollectionDefs(raw: unknown): CollectionDef[] {
  const defs: CollectionDef[] = [];
  for (const [categoryKey, category] of Object.entries(obj(get(raw, "collections")))) {
    if (!isObj(category)) continue;
    const categoryName = str(category.name) || titleCase(categoryKey);
    for (const [id, item] of Object.entries(obj(category.items))) {
      if (!isObj(item)) continue;
      const tiers = arr(item.tiers)
        .filter(isObj)
        .map((t) => ({ tier: num(t.tier), amount: num(t.amountRequired) }))
        .sort((a, b) => a.tier - b.tier)
        .map((t) => t.amount);
      defs.push({
        id,
        name: str(item.name) || titleCase(id),
        category: categoryName,
        tiers,
        maxTier: Math.max(tiers.length, num(item.maxTiers)),
      });
    }
  }
  return defs;
}

export function collectionDefs(ctx: BuildContext): CollectionDef[] {
  const fromInput = parseCollectionDefs(get(ctx.input, "resources", "collections"));
  return fromInput.length > 0 ? fromInput : parseCollectionDefs(bundledCollections);
}

/** "WHEAT_9" / "INK_SACK:3_4" / "WHEAT_-1" -> best tier per collection id across all members. */
function unlockedTiers(members: Obj[]): Map<string, number> {
  const best = new Map<string, number>();
  for (const member of members) {
    for (const entry of arr(get(member, "player_data", "unlocked_coll_tiers"))) {
      if (typeof entry !== "string") continue;
      const cut = entry.lastIndexOf("_");
      if (cut <= 0) continue;
      const id = entry.slice(0, cut);
      const tier = Number(entry.slice(cut + 1));
      if (!Number.isFinite(tier)) continue;
      best.set(id, Math.max(best.get(id) ?? 0, tier));
    }
  }
  return best;
}

export function buildCollections(ctx: BuildContext): RecapCollections | null {
  const own = get(ctx.member, "collection");
  if (!isObj(own)) return null;
  const unlocked = unlockedTiers(ctx.members);
  const infos: CollectionInfo[] = [];
  for (const def of collectionDefs(ctx)) {
    const amount = Math.max(0, num(own[def.id]));
    const profileAmount = ctx.members.reduce((sum, m) => sum + Math.max(0, num(get(m, "collection", def.id))), 0);
    const fromAmount = def.tiers.filter((required) => profileAmount >= required).length;
    const tier = Math.min(def.maxTier, Math.max(fromAmount, unlocked.get(def.id) ?? 0));
    infos.push({ id: def.id, name: def.name, category: def.category, amount, tier, maxTier: def.maxTier });
  }
  if (infos.length === 0) return null;

  const categories = new Map<string, { category: string; maxed: number; total: number }>();
  for (const info of infos) {
    const entry = categories.get(info.category) ?? { category: info.category, maxed: 0, total: 0 };
    entry.total++;
    if (info.maxTier > 0 && info.tier >= info.maxTier) entry.maxed++;
    categories.set(info.category, entry);
  }

  return {
    unlockedTiers: infos.reduce((sum, c) => sum + c.tier, 0),
    totalTiers: infos.reduce((sum, c) => sum + c.maxTier, 0),
    maxedCount: infos.filter((c) => c.maxTier > 0 && c.tier >= c.maxTier).length,
    totalCollections: infos.length,
    top: infos
      .filter((c) => c.amount > 0)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5),
    byCategory: [...categories.values()],
    minionsCrafted: minionsCrafted(ctx.members),
  };
}

/** This member's own total across one collection category ("Farming"), null when collections are hidden. */
export function ownCategoryTotal(ctx: BuildContext, category: string): number | null {
  const own = get(ctx.member, "collection");
  if (!isObj(own)) return null;
  return collectionDefs(ctx)
    .filter((def) => def.category === category)
    .reduce((sum, def) => sum + Math.max(0, num(own[def.id])), 0);
}

/** Unique minion tiers are a profile-wide count, so every member's crafts are pooled. */
function minionsCrafted(members: Obj[]): number | null {
  let seen = false;
  const unique = new Set<string>();
  for (const member of members) {
    const crafted = get(member, "player_data", "crafted_generators");
    if (!Array.isArray(crafted)) continue;
    seen = true;
    for (const id of crafted) if (typeof id === "string") unique.add(id);
  }
  return seen ? unique.size : null;
}
