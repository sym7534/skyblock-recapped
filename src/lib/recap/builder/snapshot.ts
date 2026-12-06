/** Flat comparable metrics, and the gains between two of them. */
import { SKILL_NAMES, SLAYER_BOSSES, titleCase } from "@/lib/skyblock/names";
import type { RecapData, RecapProgress, RecapSnapshot } from "../types";

type Format = RecapProgress["gains"][number]["format"];

export function snapshotMetrics(recap: RecapData): Record<string, number> {
  const m: Record<string, number> = {};
  const set = (id: string, value: number | null | undefined) => {
    if (typeof value === "number" && Number.isFinite(value)) m[id] = value;
  };

  set("level.xp", recap.level?.xp);
  set("level.level", recap.level?.level);
  for (const skill of recap.skills?.list ?? []) {
    set(`skill.${skill.id}`, skill.xp);
    set(`skill.${skill.id}.level`, skill.level);
  }
  set("skills.average", recap.skills?.average);
  set("collections.unlockedTiers", recap.collections?.unlockedTiers);
  set("collections.maxed", recap.collections?.maxedCount);
  set("collections.minions", recap.collections?.minionsCrafted);
  set("combat.totalKills", recap.combat?.totalKills);
  set("combat.bestiaryMilestone", recap.combat?.bestiaryMilestone);
  for (const boss of recap.slayers?.bosses ?? []) {
    set(`slayer.${boss.id}`, boss.xp);
    set(`slayer.${boss.id}.level`, boss.level);
  }
  set("slayer.totalXp", recap.slayers?.totalXp);
  set("dungeons.catacombsXp", recap.dungeons?.catacombsXp);
  set("dungeons.catacombsLevel", recap.dungeons?.catacombsLevel);
  set("dungeons.totalRuns", recap.dungeons?.totalRuns);
  set("dungeons.secrets", recap.dungeons?.secretsFound);
  set("mining.hotmLevel", recap.mining?.hotmLevel);
  if (recap.mining) {
    set("mining.powder", recap.mining.powder.mithril + recap.mining.powder.gemstone + recap.mining.powder.glacite);
  }
  set("farming.contests", recap.farming?.contests?.allTime);
  set("farming.gardenLevel", recap.farming?.garden?.level);
  set("farming.visitors", recap.farming?.garden?.visitorsServed);
  set("fishing.itemsFished", recap.fishing?.itemsFished);
  set("fishing.seaCreatures", recap.fishing?.seaCreaturesKilled);
  set("fishing.trophyFish", recap.fishing?.trophyFish?.total);
  set("pets.count", recap.pets?.count);
  set("pets.maxed", recap.pets?.maxedCount);
  set("museum.donated", recap.museum?.donatedTotal);
  set("rift.souls", recap.rift?.soulsFound);
  set("crimson.kuudra", recap.crimson?.kuudraTotal);
  set("events.chocolate", recap.events.chocolate?.allTime);
  set("wealth.total", recap.wealth?.total);
  set("wealth.magicalPower", recap.wealth?.magicalPower);
  set("wealth.fairySouls", recap.wealth?.fairySouls);
  return m;
}

interface MetricInfo {
  label: string;
  format: Format;
  /** Lower ranks first. */
  rank: number;
  /** The level metric that, when it also grew, makes this xp metric redundant. */
  levelOf?: string;
}

const FIXED: Readonly<Record<string, MetricInfo>> = {
  "level.level": { label: "SkyBlock levels", format: "level", rank: 0 },
  "level.xp": { label: "SkyBlock XP", format: "number", rank: 60, levelOf: "level.level" },
  "dungeons.catacombsLevel": { label: "Catacombs levels", format: "level", rank: 2 },
  "dungeons.catacombsXp": { label: "Catacombs XP", format: "number", rank: 61, levelOf: "dungeons.catacombsLevel" },
  "mining.hotmLevel": { label: "HOTM levels", format: "level", rank: 4 },
  "wealth.total": { label: "Coins", format: "coins", rank: 5 },
  "skills.average": { label: "Skill average", format: "number", rank: 6 },
  "wealth.magicalPower": { label: "Magical Power", format: "number", rank: 7 },
  "collections.maxed": { label: "Maxed collections", format: "number", rank: 8 },
  "farming.gardenLevel": { label: "Garden levels", format: "level", rank: 9 },
  "dungeons.totalRuns": { label: "Dungeon runs", format: "number", rank: 10 },
  "museum.donated": { label: "Museum donations", format: "number", rank: 11 },
  "pets.maxed": { label: "Maxed pets", format: "number", rank: 12 },
  "fishing.trophyFish": { label: "Trophy fish", format: "number", rank: 13 },
  "farming.contests": { label: "Jacob contests", format: "number", rank: 14 },
  "crimson.kuudra": { label: "Kuudra runs", format: "number", rank: 15 },
  "combat.bestiaryMilestone": { label: "Bestiary milestones", format: "level", rank: 16 },
  "collections.unlockedTiers": { label: "Collection tiers", format: "number", rank: 20 },
  "collections.minions": { label: "Unique minions", format: "number", rank: 21 },
  "slayer.totalXp": { label: "Slayer XP", format: "number", rank: 22 },
  "combat.totalKills": { label: "Kills", format: "number", rank: 30 },
  "dungeons.secrets": { label: "Secrets found", format: "number", rank: 31 },
  "mining.powder": { label: "Powder earned", format: "number", rank: 32 },
  "fishing.itemsFished": { label: "Items fished", format: "number", rank: 33 },
  "fishing.seaCreatures": { label: "Sea creatures killed", format: "number", rank: 34 },
  "farming.visitors": { label: "Garden visitors served", format: "number", rank: 35 },
  "events.chocolate": { label: "Chocolate", format: "number", rank: 36 },
  "pets.count": { label: "Pets", format: "number", rank: 37 },
  "rift.souls": { label: "Rift souls", format: "number", rank: 38 },
  "wealth.fairySouls": { label: "Fairy souls", format: "number", rank: 39 },
};

function metricInfo(id: string): MetricInfo | null {
  const fixed = FIXED[id];
  if (fixed) return fixed;
  const skillLevel = /^skill\.([a-z]+)\.level$/.exec(id);
  if (skillLevel) {
    return { label: `${SKILL_NAMES[skillLevel[1]] ?? titleCase(skillLevel[1])} levels`, format: "level", rank: 1 };
  }
  const skillXp = /^skill\.([a-z]+)$/.exec(id);
  if (skillXp) {
    return {
      label: `${SKILL_NAMES[skillXp[1]] ?? titleCase(skillXp[1])} XP`,
      format: "number",
      rank: 50,
      levelOf: `${id}.level`,
    };
  }
  const slayerLevel = /^slayer\.([a-z]+)\.level$/.exec(id);
  if (slayerLevel) {
    const boss = SLAYER_BOSSES.find((b) => b.id === slayerLevel[1]);
    return { label: `${boss?.short ?? titleCase(slayerLevel[1])} slayer levels`, format: "level", rank: 3 };
  }
  const slayerXp = /^slayer\.([a-z]+)$/.exec(id);
  if (slayerXp) {
    const boss = SLAYER_BOSSES.find((b) => b.id === slayerXp[1]);
    return { label: `${boss?.short ?? titleCase(slayerXp[1])} slayer XP`, format: "number", rank: 55, levelOf: `${id}.level` };
  }
  return null;
}

const DAY_MS = 86_400_000;

export function computeProgressImpl(baseline: RecapSnapshot, current: RecapSnapshot): RecapProgress | null {
  if (!baseline || !current || baseline.uuid !== current.uuid || baseline.profileId !== current.profileId) return null;
  if (!(current.takenAt > baseline.takenAt)) return null;
  const before = baseline.metrics ?? {};
  const after = current.metrics ?? {};

  const grown = new Set<string>();
  const candidates: (RecapProgress["gains"][number] & { rank: number })[] = [];
  for (const [id, to] of Object.entries(after)) {
    const from = before[id];
    if (typeof from !== "number" || typeof to !== "number" || !Number.isFinite(from) || !Number.isFinite(to)) continue;
    const delta = to - from;
    if (!(delta > 0)) continue;
    grown.add(id);
    const info = metricInfo(id);
    if (!info) continue;
    candidates.push({ id, label: info.label, from, to, delta: roundDelta(delta), format: info.format, rank: info.rank });
  }
  const gains = candidates
    .filter((c) => {
      const levelOf = metricInfo(c.id)?.levelOf;
      return !(levelOf && grown.has(levelOf));
    })
    .sort((a, b) => a.rank - b.rank || b.delta - a.delta)
    .slice(0, 6)
    .map((c) => ({ id: c.id, label: c.label, from: c.from, to: c.to, delta: c.delta, format: c.format }));
  if (gains.length === 0) return null;
  return {
    since: baseline.takenAt,
    days: Math.floor((current.takenAt - baseline.takenAt) / DAY_MS),
    gains,
  };
}

function roundDelta(delta: number): number {
  return Number.isInteger(delta) ? delta : Math.round(delta * 100) / 100;
}
