/** Pets: levels from the NEU pet tables, rarity after a Tier Boost. */
import { PET_RARITIES, petLevel } from "@/lib/skyblock/leveling";
import { petName, rarityFromTier } from "@/lib/skyblock/names";
import type { PetInfo, RecapPets } from "../types";
import type { BuildContext } from "./context";
import { arr, get, isObj, num, str } from "./safe";

/** A Tier Boost raises the rarity by one, and the pet levels on that rarity's curve. */
function effectiveTier(tier: string, heldItem: string): string {
  const upper = tier.toUpperCase();
  if (heldItem !== "PET_ITEM_TIER_BOOST") return upper;
  const index = PET_RARITIES.indexOf(upper as (typeof PET_RARITIES)[number]);
  return index >= 0 && index < PET_RARITIES.length - 1 ? PET_RARITIES[index + 1] : upper;
}

export function parsePets(ctx: BuildContext): PetInfo[] {
  const pets: PetInfo[] = [];
  for (const raw of arr(get(ctx.member, "pets_data", "pets"))) {
    if (!isObj(raw)) continue;
    const type = str(raw.type).toUpperCase();
    if (!type) continue;
    const tier = effectiveTier(str(raw.tier, "COMMON"), str(raw.heldItem));
    const xp = Math.max(0, num(raw.exp));
    const level = petLevel(type, tier, xp);
    pets.push({
      type,
      name: petName(type),
      rarity: rarityFromTier(tier) ?? "common",
      level: level.level,
      maxLevel: level.maxLevel,
      xp,
      active: raw.active === true,
    });
  }
  return pets;
}

export function buildPets(ctx: BuildContext): RecapPets | null {
  const pets = parsePets(ctx);
  if (pets.length === 0) return null;
  const byXp = [...pets].sort((a, b) => b.xp - a.xp);
  return {
    count: pets.length,
    uniqueTypes: new Set(pets.map((p) => p.type)).size,
    top: byXp.slice(0, 3),
    active: pets.find((p) => p.active) ?? null,
    totalXp: pets.reduce((s, p) => s + p.xp, 0),
    maxedCount: pets.filter((p) => p.level >= p.maxLevel).length,
  };
}
