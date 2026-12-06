/** Display names for SkyBlock ids. */
import itemsJson from "@/data/hypixel/items.json";
import type { Rarity } from "@/lib/recap/types";

const ITEMS = itemsJson as unknown as Record<string, [string, string | null] | undefined>;

const SMALL_WORDS = new Set(["of", "the", "and", "a", "in", "on", "to"]);

/** "zealot_enderman" -> "Zealot Enderman", "ASPECT_OF_THE_END" -> "Aspect of the End". */
export function titleCase(id: string): string {
  return id
    .replace(/[_\s]+/g, " ")
    .trim()
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((word, i) => (i > 0 && SMALL_WORDS.has(word) ? word : word[0].toUpperCase() + word.slice(1)))
    .join(" ");
}

/** Strips Minecraft section-sign colour and format codes ("§6§lHyperion" -> "Hyperion"). */
export function stripColorCodes(text: string): string {
  return text.replace(/§./g, "").replace(/\s+/g, " ").trim();
}

export function itemName(id: string): string {
  const entry = ITEMS[id];
  return entry ? stripColorCodes(entry[0]) : titleCase(id.replace(/:\d+$/, ""));
}

export function isKnownItem(id: string): boolean {
  return ITEMS[id] !== undefined;
}

export function rarityFromTier(tier: string | null | undefined): Rarity | null {
  switch ((tier ?? "").toUpperCase()) {
    case "COMMON":
      return "common";
    case "UNCOMMON":
      return "uncommon";
    case "RARE":
      return "rare";
    case "EPIC":
      return "epic";
    case "LEGENDARY":
      return "legendary";
    case "MYTHIC":
      return "mythic";
    case "DIVINE":
    case "SUPREME":
      return "divine";
    case "SPECIAL":
    case "VERY_SPECIAL":
    case "ULTIMATE":
      return "special";
    default:
      return null;
  }
}

/** Rarity of a known item tag from the bundled item list, null otherwise. */
export function itemRarity(id: string): Rarity | null {
  const entry = ITEMS[id];
  return entry ? rarityFromTier(entry[1]) : null;
}

export const RARITY_RANK: Readonly<Record<Rarity, number>> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  mythic: 5,
  divine: 6,
  special: 7,
};

export const SKILL_NAMES: Readonly<Record<string, string>> = {
  farming: "Farming",
  mining: "Mining",
  combat: "Combat",
  foraging: "Foraging",
  fishing: "Fishing",
  enchanting: "Enchanting",
  alchemy: "Alchemy",
  taming: "Taming",
  carpentry: "Carpentry",
  hunting: "Hunting",
  runecrafting: "Runecrafting",
  social: "Social",
};

export const SLAYER_BOSSES: readonly { id: string; name: string; short: string }[] = [
  { id: "zombie", name: "Revenant Horror", short: "Revenant" },
  { id: "spider", name: "Tarantula Broodfather", short: "Tarantula" },
  { id: "wolf", name: "Sven Packmaster", short: "Sven" },
  { id: "enderman", name: "Voidgloom Seraph", short: "Voidgloom" },
  { id: "blaze", name: "Inferno Demonlord", short: "Inferno" },
  { id: "vampire", name: "Riftstalker Bloodfiend", short: "Riftstalker" },
];

export const DUNGEON_CLASSES: readonly { id: string; name: string }[] = [
  { id: "healer", name: "Healer" },
  { id: "mage", name: "Mage" },
  { id: "berserk", name: "Berserk" },
  { id: "archer", name: "Archer" },
  { id: "tank", name: "Tank" },
];

export const KUUDRA_TIERS: readonly { id: string; name: string }[] = [
  { id: "none", name: "Basic" },
  { id: "hot", name: "Hot" },
  { id: "burning", name: "Burning" },
  { id: "fiery", name: "Fiery" },
  { id: "infernal", name: "Infernal" },
];

/** Jacob contest crops (EliteFarmers' Crop enum), with the in-game crop names. */
export const CROP_NAMES: Readonly<Record<string, string>> = {
  WHEAT: "Wheat",
  CARROT_ITEM: "Carrot",
  POTATO_ITEM: "Potato",
  MELON: "Melon",
  PUMPKIN: "Pumpkin",
  SUGAR_CANE: "Sugar Cane",
  "INK_SACK:3": "Cocoa Beans",
  CACTUS: "Cactus",
  MUSHROOM_COLLECTION: "Mushroom",
  NETHER_STALK: "Nether Wart",
  DOUBLE_PLANT: "Sunflower",
  MOONFLOWER: "Moonflower",
  WILD_ROSE: "Wild Rose",
  SEEDS: "Seeds",
};

export function cropName(id: string): string {
  return CROP_NAMES[id] ?? CROP_NAMES[id.toUpperCase()] ?? itemName(id);
}

/** player_stats kill/death ids whose plain title-casing reads wrong (SkyCrypt's MOB_NAMES plus a few). */
const MOB_NAMES: Readonly<Record<string, string>> = {
  zealot_enderman: "Zealot",
  unburried_zombie: "Crypt Ghoul",
  invisible_creeper: "Sneaky Creeper",
  generator_ghast: "Minion Ghast",
  generator_magma_cube: "Minion Magma Cube",
  generator_slime: "Minion Slime",
  brood_mother_spider: "Brood Mother",
  obsidian_wither: "Obsidian Defender",
  sadan_statue: "Terracotta",
  diamond_guy: "Angry Archaeologist",
  tentaclees: "Fels",
  master_diamond_guy: "Master Angry Archaeologist",
  master_sadan_statue: "Master Terracotta",
  master_tentaclees: "Master Fels",
  maxor: "Necron",
  pig_rider: "Taurus",
  chicken_deep: "Rider of the Deep",
  guardian_emperor: "The Loch Emperor",
  zombie_miner: "Abyssal Miner",
  small_mithril_grubber: "Mithril Grubber",
  pond_squid: "Squid",
  pond_squid_2: "Plhlegblast",
  revenant_horror: "Revenant Horror",
  tarantula_broodfather: "Tarantula Broodfather",
  sven_packmaster: "Sven Packmaster",
  voidgloom_seraph: "Voidgloom Seraph",
  inferno_demonlord: "Inferno Demonlord",
  vampire_boss: "Riftstalker Bloodfiend",
  fall: "Falling",
  void: "The Void",
  suffocation: "Suffocation",
  drowning: "Drowning",
  lava: "Lava",
  fire: "Fire",
  starvation: "Starvation",
  dragon_minion: "Dragon Minion",
  crypt_lurker: "Crypt Lurker",
  watcher_summon_undead: "Watcher's Undead",
  dungeon_respawning_skeleton: "Respawning Skeleton",
  corrupted_protector: "Endstone Protector",
  caverns_ghost: "Ghost",
  ghost: "Ghost",
};

/**
 * Strips the level suffix kill and death keys carry ("zealot_enderman_55" -> "zealot_enderman"),
 * except for ids that are a different mob with their own name ("pond_squid_2" is Plhlegblast).
 */
export function normalizeMobId(id: string): string {
  const lower = id.toLowerCase();
  return Object.hasOwn(MOB_NAMES, lower) ? lower : lower.replace(/_\d+$/, "");
}

export function mobName(id: string): string {
  const key = normalizeMobId(id);
  if (Object.hasOwn(MOB_NAMES, key)) return MOB_NAMES[key];
  // Barn animals arrive as farming_cow, farming_sheep...; the prefix is not part of the name.
  return titleCase(key.replace(/^farming_(?=.)/, ""));
}

/** pets.json "id_to_display_name", the one pet whose id is not its name. */
export function petName(type: string): string {
  if (type === "TYRANNOSAURUS") return "T-Rex";
  return titleCase(type);
}

/** Trophy fish species ids (NEU constants/trophyfish.json). */
export const TROPHY_FISH_IDS: readonly string[] = [
  "SULPHUR_SKITTER",
  "OBFUSCATED_FISH_1",
  "OBFUSCATED_FISH_2",
  "OBFUSCATED_FISH_3",
  "GUSHER",
  "BLOBFISH",
  "STEAMING_HOT_FLOUNDER",
  "SLUGFISH",
  "FLYFISH",
  "LAVA_HORSE",
  "MANA_RAY",
  "VOLCANIC_STONEFISH",
  "VANILLE",
  "SKELETON_FISH",
  "MOLDFIN",
  "SOUL_FISH",
  "KARATE_FISH",
  "GOLDEN_FISH",
];

/** Rabbits in NEU constants/hoppity.json across all rarities. */
export const TOTAL_RABBITS = 577;
