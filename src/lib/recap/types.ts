/**
 * The contract between the data layer and the UI.
 *
 * The server turns raw Hypixel / Coflnet responses into one `RecapData` object.
 * Everything the story, the share card and the OG image show comes from it.
 *
 * Rules:
 *  - Timestamps are epoch milliseconds (UTC).
 *  - A section is `null` when the data is missing (API setting disabled, never
 *    touched that part of the game, upstream failed). The UI skips those slides.
 *  - "ThisYear" fields cover [Jan 1 00:00 UTC, Jan 1 next year) of `meta.year`
 *    and only exist where the source data carries real dates. Everything else
 *    is lifetime-to-date. Never estimate a yearly number from a lifetime one.
 *  - Numbers are raw (not formatted). Names are display-ready.
 */

export type GameMode = "normal" | "ironman" | "stranded" | "bingo";

export type Rarity =
  | "common"
  | "uncommon"
  | "rare"
  | "epic"
  | "legendary"
  | "mythic"
  | "divine"
  | "special";

/** Icons the UI draws as original pixel art. */
export type IconId =
  | "sword"
  | "bow"
  | "shield"
  | "skull"
  | "heart"
  | "pickaxe"
  | "gem"
  | "hoe"
  | "wheat"
  | "rod"
  | "fish"
  | "axe"
  | "paw"
  | "egg"
  | "coin"
  | "chest"
  | "crown"
  | "trophy"
  | "medal"
  | "star"
  | "flame"
  | "snowflake"
  | "candy"
  | "potion"
  | "book"
  | "portal"
  | "clock"
  | "map"
  | "wing"
  | "ticket"
  | "cube"
  | "museum";

export interface RecapMeta {
  /** The year being recapped, e.g. 2026. */
  year: number;
  generatedAt: number;
  /** True for the built-in demo player (synthetic data, no API calls). */
  demo: boolean;
  /** Which upstream sources contributed. */
  sources: {
    museum: boolean;
    garden: boolean;
    bingo: boolean;
    /** Coflnet auction history. */
    auctionHistory: boolean;
    /** Hypixel network player record (rank, first login). */
    networkPlayer: boolean;
  };
  /** In-game API settings the player has switched off. */
  apiDisabled: {
    skills: boolean;
    collections: boolean;
    inventory: boolean;
    banking: boolean;
    museum: boolean;
  };
}

export interface RecapPlayer {
  /** Undashed, lowercase. */
  uuid: string;
  /** Correctly cased in-game name. */
  name: string;
  /** Hypixel network rank, when the player record was available. */
  rank: { label: string; color: string; plusColor: string | null } | null;
  /** First login to the Hypixel network. */
  firstLogin: number | null;
}

export interface RecapProfile {
  id: string;
  /** Cute name: "Apple", "Mango"... */
  name: string;
  gameMode: GameMode;
  selected: boolean;
  /** Members currently in the profile (1 = solo). */
  memberCount: number;
  /** When this player joined this profile. */
  firstJoin: number | null;
  /** Whole days between firstJoin and generatedAt. */
  ageDays: number | null;
  /** firstJoin falls inside the recap year. */
  joinedThisYear: boolean;
}

export interface ProfileRef {
  id: string;
  name: string;
  gameMode: GameMode;
  selected: boolean;
  /** SkyBlock level, when readable. */
  level: number | null;
}

export interface RecapLevel {
  /** SkyBlock level (xp / 100, floored). */
  level: number;
  xp: number;
  /** 0..99 progress inside the current level. */
  xpInLevel: number;
}

export interface SkillInfo {
  /** Lowercase id: "farming", "mining", "combat", "foraging", "fishing", "enchanting", "alchemy", "taming", "carpentry", "hunting", "runecrafting", "social". */
  id: string;
  name: string;
  level: number;
  /** Cap that applies to this player (e.g. Farming 50 + unlocked cap levels). */
  maxLevel: number;
  xp: number;
  /** 0..1 toward the next level (1 when maxed). */
  progress: number;
  maxed: boolean;
  /** Runecrafting and Social do not count toward the skill average. */
  cosmetic: boolean;
}

export interface RecapSkills {
  /** Skill average over non-cosmetic skills, using whole levels. */
  average: number;
  totalXp: number;
  maxedCount: number;
  /** Sorted by xp, highest first. */
  list: SkillInfo[];
  /** Highest-xp non-cosmetic skill. */
  top: SkillInfo;
}

export interface CollectionInfo {
  /** Hypixel collection id, e.g. "WHEAT", "INK_SACK:3". */
  id: string;
  name: string;
  /** "Farming", "Mining", "Combat", "Foraging", "Fishing", "Rift"... */
  category: string;
  /** This player's own contribution. */
  amount: number;
  /** Tier unlocked on the profile (co-op counts together). */
  tier: number;
  maxTier: number;
}

export interface RecapCollections {
  unlockedTiers: number;
  totalTiers: number;
  maxedCount: number;
  totalCollections: number;
  /** Top 5 by this player's own amount. */
  top: CollectionInfo[];
  byCategory: { category: string; maxed: number; total: number }[];
  /** Unique minion tiers crafted. */
  minionsCrafted: number | null;
}

export interface CountEntry {
  id: string;
  name: string;
  count: number;
}

export interface RecapCombat {
  totalKills: number;
  totalDeaths: number;
  /** Top 5 mobs by kills. */
  topKills: CountEntry[];
  /** Top 3 causes of death. */
  topDeaths: CountEntry[];
  highestCrit: number | null;
  /** Bestiary milestone level, when available. */
  bestiaryMilestone: number | null;
}

export interface SlayerBoss {
  /** "zombie" | "spider" | "wolf" | "enderman" | "blaze" | "vampire". */
  id: string;
  /** "Revenant Horror", "Tarantula Broodfather"... */
  name: string;
  level: number;
  maxLevel: number;
  xp: number;
  /** Bosses slain across all tiers. */
  kills: number;
  /** Highest tier ever killed (1-5), 0 if none. */
  highestTier: number;
}

export interface RecapSlayers {
  totalXp: number;
  totalKills: number;
  /** Sorted by xp, highest first. Only bosses with xp > 0. */
  bosses: SlayerBoss[];
  top: SlayerBoss;
}

export interface DungeonFloor {
  /** "E", "F1".."F7", "M1".."M7". */
  floor: string;
  completions: number;
  /** Fastest S+ clear in ms, if any. */
  fastestSPlusMs: number | null;
  /** Fastest clear of any grade in ms, if any. */
  fastestMs: number | null;
}

export interface RecapDungeons {
  catacombsLevel: number;
  catacombsXp: number;
  /** 0..1 toward the next Catacombs level. */
  progress: number;
  /** "healer" | "mage" | "berserk" | "archer" | "tank". */
  selectedClass: string | null;
  classes: { id: string; name: string; level: number; xp: number }[];
  classAverage: number;
  /** Completions across every floor, normal and master. */
  totalRuns: number;
  /** Only floors with at least one completion, in play order. */
  floors: DungeonFloor[];
  /** Most-completed floor. */
  favoriteFloor: DungeonFloor | null;
  /** Hardest floor completed, e.g. "M7". */
  highestFloor: string | null;
  secretsFound: number | null;
  /** Personal-best runs recorded during the recap year. */
  personalBestsThisYear: number;
}

export interface RecapMining {
  /** Heart of the Mountain level. */
  hotmLevel: number | null;
  /** Lifetime powder: available plus spent on the selected tree loadout. */
  powder: { mithril: number; gemstone: number; glacite: number };
  /** Crystal Nucleus runs completed. */
  nucleusRuns: number | null;
  mineshaftsEntered: number | null;
  corpsesLooted: number | null;
  fossilsDonated: number | null;
}

export type MedalCounts = {
  diamond: number;
  platinum: number;
  gold: number;
  silver: number;
  bronze: number;
};

export interface ContestResult {
  /** Hypixel crop id, e.g. "WHEAT". */
  crop: string;
  cropName: string;
  collected: number;
  /** Real-world time the contest ran. */
  date: number;
  /** 1-based placement, when claimed. */
  position: number | null;
  participants: number | null;
  medal: keyof MedalCounts | null;
}

export interface RecapFarming {
  /** Jacob's Farming Contests. Dated, so "this year" is exact. */
  contests: {
    thisYear: number;
    allTime: number;
    medalsThisYear: MedalCounts;
    /** Highest single-contest collection this year. */
    bestThisYear: ContestResult | null;
    /** Crop entered most often this year. */
    favoriteCropThisYear: { crop: string; cropName: string; count: number } | null;
    /** Lifetime personal bests per crop, highest first. */
    personalBests: { crop: string; cropName: string; collected: number }[];
  } | null;
  garden: {
    level: number;
    plotsUnlocked: number;
    visitorsServed: number;
    uniqueVisitors: number;
    /** Top crops harvested on the garden, highest first (max 5). */
    topCrops: { crop: string; cropName: string; amount: number }[];
    copper: number | null;
  } | null;
}

export interface RecapFishing {
  itemsFished: number;
  treasuresFished: number;
  seaCreaturesKilled: number;
  trophyFish: {
    total: number;
    byTier: { bronze: number; silver: number; gold: number; diamond: number };
    /** Distinct species caught. */
    uniqueCaught: number;
    totalSpecies: number;
  } | null;
}

export interface PetInfo {
  /** "GOLDEN_DRAGON". */
  type: string;
  /** "Golden Dragon". */
  name: string;
  rarity: Rarity;
  level: number;
  maxLevel: number;
  xp: number;
  active: boolean;
}

export interface RecapPets {
  count: number;
  uniqueTypes: number;
  /** Top 3 by xp. */
  top: PetInfo[];
  active: PetInfo | null;
  totalXp: number;
  /** Pets at their max level. */
  maxedCount: number;
}

export interface RecapEvents {
  /** Bingo is dated by event, so "this year" is exact. */
  bingo: {
    eventsThisYear: number;
    pointsThisYear: number;
    goalsThisYear: number;
    eventsAllTime: number;
    /** Best event of the year by points. */
    bestThisYear: { name: string; points: number; goals: number } | null;
  } | null;
  /** Spooky Festival candy is recorded per festival, so "this year" is exact. */
  spooky: {
    candyThisYear: number;
    festivalsThisYear: number;
    candyAllTime: number;
  } | null;
  /** Hoppity's chocolate factory. */
  chocolate: {
    allTime: number;
    prestige: number;
    uniqueRabbits: number;
    totalRabbits: number;
  } | null;
  winter: { giftsGiven: number; giftsReceived: number } | null;
  /** Diana's Mythological Ritual. */
  mythological: { burrowsDug: number; kills: number } | null;
}

export interface RecapRift {
  soulsFound: number;
  timecharms: number;
  timecharmsThisYear: number;
  motesLifetime: number;
  visits: number;
}

export interface RecapCrimson {
  faction: "mages" | "barbarians" | null;
  mageReputation: number;
  barbarianReputation: number;
  /** Kuudra completions by tier, lowest first. Only tiers with completions. */
  kuudra: { id: string; name: string; completions: number }[];
  kuudraTotal: number;
  highestKuudra: string | null;
  dojoPoints: number | null;
}

export interface RecapMuseum {
  donatedThisYear: number;
  donatedTotal: number;
  /** Museum appraisal value in coins. */
  value: number;
  /** A few donations from this year, newest first (max 5). */
  recentThisYear: { id: string; name: string; date: number }[];
}

export interface RecapWealth {
  purse: number;
  /** Co-op bank balance. null when the banking API is off. */
  bank: number | null;
  personalBank: number | null;
  /** purse + bank + personalBank, counting nulls as 0. */
  total: number;
  magicalPower: number | null;
  fairySouls: number | null;
}

export interface AuctionEntry {
  auctionId: string;
  itemName: string;
  /** SkyBlock item tag, e.g. "HYPERION", "PET_GRIFFIN". */
  tag: string;
  price: number;
  date: number;
  rarity: Rarity | null;
}

export interface RecapAuctions {
  /** Lifetime totals from the Hypixel profile. */
  lifetime: {
    spent: number;
    earned: number;
    bids: number;
    won: number;
    highestBid: number;
    created: number;
    sold: number;
    fees: number;
  } | null;
  /** Dated auction history for the recap year (Coflnet). null when unavailable. */
  year: {
    /** False when the player traded more than we page through; totals are then lower bounds. */
    complete: boolean;
    purchases: number;
    totalSpent: number;
    /** True top purchases of the year by price, highest first (max 5). */
    topPurchases: AuctionEntry[];
    /** Item bought most often (by count), when it repeats. */
    mostBought: { itemName: string; tag: string; count: number } | null;
    /** Month (0-11) with the most purchases. */
    busiestMonth: { month: number; purchases: number; spent: number } | null;
    sales: number;
    totalEarned: number;
    /** Top sales of the year by price, highest first (max 3). */
    topSales: AuctionEntry[];
  } | null;
}

export interface FunFact {
  id: string;
  icon: IconId;
  /** Short lead-in, e.g. "Highest critical hit". */
  label: string;
  value: number | string;
  format: "number" | "coins" | "text";
  /** Optional one-line quip. */
  note: string | null;
}

export interface Milestone {
  id: string;
  icon: IconId;
  /** "Catacombs 50". */
  title: string;
  /** "Reached the Catacombs level cap." */
  detail: string;
  /** How rare the feat is; drives the badge colour. */
  tier: Rarity;
  /** When it happened, if the source records it. */
  date: number | null;
}

export type PersonaId =
  | "farmer"
  | "miner"
  | "slayer"
  | "dungeoneer"
  | "angler"
  | "tycoon"
  | "collector"
  | "beastmaster"
  | "eventgoer"
  | "allrounder"
  | "newcomer";

export type PersonaAxis =
  | "farming"
  | "mining"
  | "combat"
  | "fishing"
  | "dungeons"
  | "economy"
  | "collecting"
  | "events";

export interface RecapPersona {
  id: PersonaId;
  /** "The Harvester". */
  title: string;
  /** One short line under the title. */
  tagline: string;
  /** Two or three sentences, second person. */
  description: string;
  /** One score per axis, 0..100, always all eight axes in a fixed order. */
  scores: { axis: PersonaAxis; label: string; score: number }[];
  runnerUp: { id: PersonaId; title: string } | null;
}

export interface TimelineMoment {
  date: number;
  icon: IconId;
  title: string;
  detail: string | null;
}

export interface RecapYearActivity {
  /** Dated moments per month of the recap year, index 0 = January. */
  byMonth: number[];
  /** Month (0-11) with the most dated moments, null when there are none. */
  busiestMonth: number | null;
  /** How many dated moments we found in the year. */
  total: number;
  /** Up to 8 highlights from the year, oldest first. */
  timeline: TimelineMoment[];
}

/** Exact gains since an earlier snapshot of the same profile (optional feature). */
export interface RecapProgress {
  since: number;
  days: number;
  /** Positive gains only, most notable first (max 6). */
  gains: {
    id: string;
    label: string;
    from: number;
    to: number;
    delta: number;
    format: "number" | "coins" | "level";
  }[];
}

export interface RecapData {
  meta: RecapMeta;
  player: RecapPlayer;
  profile: RecapProfile;
  /** Every SkyBlock profile of the player, for the profile switcher. */
  profiles: ProfileRef[];
  level: RecapLevel | null;
  skills: RecapSkills | null;
  collections: RecapCollections | null;
  combat: RecapCombat | null;
  slayers: RecapSlayers | null;
  dungeons: RecapDungeons | null;
  mining: RecapMining | null;
  farming: RecapFarming | null;
  fishing: RecapFishing | null;
  pets: RecapPets | null;
  events: RecapEvents;
  rift: RecapRift | null;
  crimson: RecapCrimson | null;
  museum: RecapMuseum | null;
  wealth: RecapWealth | null;
  auctions: RecapAuctions;
  yearActivity: RecapYearActivity;
  /** 0-8 entries. */
  funFacts: FunFact[];
  /** 0-8 entries, most impressive first. */
  milestones: Milestone[];
  persona: RecapPersona;
  progress: RecapProgress | null;
}

/* ------------------------------------------------------------------ */
/* Server-side plumbing types                                          */
/* ------------------------------------------------------------------ */

export type RecapErrorCode =
  /** HYPIXEL_API_KEY is not set. */
  | "missing_api_key"
  /** Hypixel rejected the key (HTTP 403). */
  | "invalid_api_key"
  /** Not a valid Minecraft name or UUID. */
  | "invalid_name"
  /** No Minecraft account with that name. */
  | "player_not_found"
  /** The account has never played SkyBlock. */
  | "no_profiles"
  /** The requested profile does not exist for this player. */
  | "profile_not_found"
  /** Our Hypixel key is throttled; see retryAfterSeconds. */
  | "rate_limited"
  /** Hypixel is down, slow or in maintenance. */
  | "hypixel_unavailable"
  | "unknown";

export interface RecapError {
  code: RecapErrorCode;
  /** Safe to show to visitors. Never contains the API key. */
  message: string;
  retryAfterSeconds?: number;
  /** Resolved name, when we got that far. */
  playerName?: string;
  /** Cute names of the player's profiles, for profile_not_found. */
  profileNames?: string[];
}

export type RecapResult =
  | { ok: true; recap: RecapData }
  | { ok: false; error: RecapError };

/** One auction from Coflnet's history, normalised. */
export interface AuctionHistoryEntry {
  auctionId: string;
  itemName: string;
  tag: string;
  /** Winning bid in coins. */
  price: number;
  /** Auction end, epoch ms. */
  end: number;
  bin: boolean;
}

export interface AuctionHistory {
  /** Auctions the player won that ended inside the recap year, newest first. */
  purchases: AuctionHistoryEntry[];
  /** False when paging stopped at the cap before reaching the start of the year. */
  purchasesComplete: boolean;
  /** The true highest-priced purchases of the year (price-filtered queries), highest first. */
  topPurchases: AuctionHistoryEntry[];
  /** The player's own auctions that sold inside the recap year, newest first. */
  sales: AuctionHistoryEntry[];
  salesComplete: boolean;
}

/** Everything the pure builder needs. Raw responses are passed through untouched. */
export interface RecapInput {
  year: number;
  now: number;
  demo: boolean;
  player: { uuid: string; name: string };
  /** Id of the profile to recap (from `listProfiles`). */
  profileId: string;
  hypixel: {
    /** Raw /v2/skyblock/profiles response. */
    profiles: unknown;
    /** Raw /v2/player response, or null. */
    player: unknown | null;
    /** Raw /v2/skyblock/museum response for profileId, or null. */
    museum: unknown | null;
    /** Raw /v2/skyblock/garden response for profileId, or null. */
    garden: unknown | null;
    /** Raw /v2/skyblock/bingo response, or null. */
    bingo: unknown | null;
  };
  resources: {
    /** Raw /v2/resources/skyblock/skills response. */
    skills: unknown;
    /** Raw /v2/resources/skyblock/collections response. */
    collections: unknown;
  };
  auctionHistory: AuctionHistory | null;
}

/** Compact, comparable numbers saved per profile so later recaps can show exact gains. */
export interface RecapSnapshot {
  v: 1;
  takenAt: number;
  uuid: string;
  profileId: string;
  /** Flat metric id -> value, e.g. "level.xp", "skill.farming", "wealth.total". */
  metrics: Record<string, number>;
}
