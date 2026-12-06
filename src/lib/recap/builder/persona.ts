/** Scores eight play-style axes and names the persona. */
import type { PersonaAxis, PersonaId, RecapData, RecapPersona } from "../types";
import { round } from "./safe";

type Sections = Omit<RecapData, "yearActivity" | "funFacts" | "milestones" | "persona" | "progress">;

export const AXES: readonly { axis: PersonaAxis; label: string }[] = [
  { axis: "farming", label: "Farming" },
  { axis: "mining", label: "Mining" },
  { axis: "combat", label: "Combat" },
  { axis: "fishing", label: "Fishing" },
  { axis: "dungeons", label: "Dungeons" },
  { axis: "economy", label: "Economy" },
  { axis: "collecting", label: "Collecting" },
  { axis: "events", label: "Events" },
];

const PERSONAS: Readonly<Record<PersonaId, { title: string; tagline: string; description: string }>> = {
  farmer: {
    title: "The Harvester",
    tagline: "The fields answer to you.",
    description:
      "You put more of yourself into the soil than anywhere else. Contests, visitors, plot after plot: when the Garden calls, you show up with a hoe in hand.",
  },
  miner: {
    title: "The Deep Delver",
    tagline: "Happiest a few hundred blocks down.",
    description:
      "Daylight is optional for you. Powder, gemstones and one more commission: you know the tunnels better than the hub.",
  },
  slayer: {
    title: "The Boss Hunter",
    tagline: "If it has a health bar, it has a problem.",
    description:
      "You measure progress in kills and slayer xp. Bosses spawn, bosses fall, and you are already queueing the next one.",
  },
  angler: {
    title: "The Patient Angler",
    tagline: "Cast, wait, reel, repeat.",
    description:
      "Where others see water, you see loot. Sea creatures, treasure and trophy fish all came to you because you kept the line in.",
  },
  dungeoneer: {
    title: "The Catacomb Crawler",
    tagline: "Secrets found, floors cleared, again.",
    description:
      "The Catacombs are your second home. You know the rooms, you know the bosses, and you keep going back for one more run.",
  },
  tycoon: {
    title: "The Auction Baron",
    tagline: "You set prices, you don't chase them.",
    description:
      "Coins move when you move. Between the bank, the purse and the Auction House, your real skill is knowing what things are worth.",
  },
  collector: {
    title: "The Completionist",
    tagline: "If it can be collected, it is on your list.",
    description:
      "Collections, museum slots, accessories: you like a full set. Somewhere there is a checklist, and you are working through it.",
  },
  beastmaster: {
    title: "The Beast Tamer",
    tagline: "Never adventuring alone.",
    description:
      "Your pet menu is a small zoo, and most of it is levelled. Whatever you are doing, there is a companion hovering at your shoulder.",
  },
  eventgoer: {
    title: "The Festival Regular",
    tagline: "Every event, front row.",
    description:
      "Bingo cards, candy, chocolate and griffin burrows: when SkyBlock throws a party, you are there early and leave late.",
  },
  allrounder: {
    title: "The Jack of All Trades",
    tagline: "A bit of everything, done properly.",
    description:
      "No single grind owns you. You farm, mine, fight and fish in about equal measure, and it shows across the whole profile.",
  },
  newcomer: {
    title: "The Fresh Islander",
    tagline: "The adventure is just getting started.",
    description:
      "Your island is young and the map is still mostly unexplored. Every level from here is a new first, so enjoy them.",
  },
};

/** 63 at the anchor, 95 at three times it: the anchor is "very high for an end-game player". */
function sat(value: number, anchor: number): number {
  if (!(value > 0) || anchor <= 0) return 0;
  return 100 * (1 - Math.exp(-value / anchor));
}

function lin(value: number, max: number): number {
  if (!(value > 0) || max <= 0) return 0;
  return Math.min(100, (100 * value) / max);
}

/** Weighted mean over the components whose data exists (null = unknown, not zero). */
function blend(parts: [number | null, number][]): number {
  let total = 0;
  let weight = 0;
  for (const [score, w] of parts) {
    if (score === null) continue;
    total += score * w;
    weight += w;
  }
  return weight > 0 ? total / weight : 0;
}

function skillLevel(s: Sections, id: string): number | null {
  if (!s.skills) return null;
  return s.skills.list.find((sk) => sk.id === id)?.level ?? 0;
}

function scale(value: number | null, fn: (v: number) => number): number | null {
  return value === null ? null : fn(value);
}

interface AxisScores {
  scores: Record<PersonaAxis, number>;
  petsDriveCollecting: boolean;
}

/** Raw inputs the sections do not carry. */
export interface PersonaExtras {
  /** This member's own total across Farming collections, null when collections are hidden. */
  farmingCollection: number | null;
}

/*
 * Anchors are "very high for an end-game player" (score 63 there, 95 at three times it),
 * so maxed players still separate by how far past the usual end game they went.
 */
export function scoreAxes(s: Sections, extras: PersonaExtras): AxisScores {
  const gardenKnown = s.meta.sources.garden;
  const museumKnown = s.meta.sources.museum && !s.meta.apiDisabled.museum;
  const powder = s.mining ? s.mining.powder.mithril + s.mining.powder.gemstone + s.mining.powder.glacite : 0;
  const gardenCrops = (s.farming?.garden?.topCrops ?? []).reduce((sum, c) => sum + c.amount, 0);
  const collections = s.collections;
  const petsPart = blend([
    [sat(s.pets?.uniqueTypes ?? 0, 40), 0.5],
    [sat(s.pets?.maxedCount ?? 0, 15), 0.5],
  ]);
  const collectingParts: [number | null, number][] = [
    [collections ? lin(collections.maxedCount, collections.totalCollections) : null, 0.3],
    [museumKnown ? sat(s.museum?.donatedTotal ?? 0, 400) : null, 0.2],
    [s.wealth ? lin(s.wealth.magicalPower ?? 0, 1800) : null, 0.25],
    [petsPart, 0.25],
  ];
  const otherCollecting = Math.max(...collectingParts.slice(0, 3).map(([v]) => v ?? 0));

  const scores: Record<PersonaAxis, number> = {
    farming: blend([
      [scale(skillLevel(s, "farming"), (v) => lin(v, 60)), 0.2],
      [sat(s.farming?.contests?.allTime ?? 0, 1000), 0.2],
      [gardenKnown ? lin(s.farming?.garden?.level ?? 0, 15) : null, 0.1],
      [gardenKnown ? sat(gardenCrops, 5_000_000_000) : null, 0.25],
      [scale(extras.farmingCollection, (v) => sat(v, 500_000_000)), 0.25],
    ]),
    mining: blend([
      [scale(skillLevel(s, "mining"), (v) => lin(v, 60)), 0.2],
      [lin(s.mining?.hotmLevel ?? 0, 10), 0.2],
      [sat(powder, 60_000_000), 0.4],
      [sat(s.mining?.nucleusRuns ?? 0, 300), 0.2],
    ]),
    combat: blend([
      [scale(skillLevel(s, "combat"), (v) => lin(v, 60)), 0.2],
      [sat(s.slayers?.totalXp ?? 0, 6_000_000), 0.45],
      [sat(s.combat?.totalKills ?? 0, 5_000_000), 0.35],
    ]),
    fishing: blend([
      [scale(skillLevel(s, "fishing"), (v) => lin(v, 50)), 0.2],
      [sat(s.fishing?.itemsFished ?? 0, 500_000), 0.3],
      [sat(s.fishing?.trophyFish?.total ?? 0, 10_000), 0.25],
      [sat(s.fishing?.seaCreaturesKilled ?? 0, 100_000), 0.25],
    ]),
    dungeons: blend([
      [lin(s.dungeons?.catacombsLevel ?? 0, 50), 0.4],
      [sat(s.dungeons?.totalRuns ?? 0, 5000), 0.4],
      [sat(s.dungeons?.secretsFound ?? 0, 100_000), 0.2],
    ]),
    economy: blend([
      [s.wealth ? sat(s.wealth.total, 20_000_000_000) : null, 0.4],
      [s.auctions.lifetime ? sat(s.auctions.lifetime.spent + s.auctions.lifetime.earned, 100_000_000_000) : null, 0.3],
      [s.auctions.year ? sat(s.auctions.year.totalSpent + s.auctions.year.totalEarned, 20_000_000_000) : null, 0.3],
    ]),
    collecting: blend(collectingParts),
    events: blend([
      [s.meta.sources.bingo ? sat(s.events.bingo?.eventsAllTime ?? 0, 30) : null, 0.25],
      [sat(s.events.spooky?.candyAllTime ?? 0, 100_000), 0.25],
      [s.events.chocolate ? lin(s.events.chocolate.uniqueRabbits, s.events.chocolate.totalRabbits) : 0, 0.25],
      [sat(s.events.mythological?.burrowsDug ?? 0, 30_000), 0.25],
    ]),
  };
  return { scores, petsDriveCollecting: petsPart > otherCollecting };
}

function personaFor(axis: PersonaAxis, petsDriveCollecting: boolean): PersonaId {
  switch (axis) {
    case "farming":
      return "farmer";
    case "mining":
      return "miner";
    case "combat":
      return "slayer";
    case "fishing":
      return "angler";
    case "dungeons":
      return "dungeoneer";
    case "economy":
      return "tycoon";
    case "collecting":
      return petsDriveCollecting ? "beastmaster" : "collector";
    case "events":
      return "eventgoer";
  }
}

export function buildPersona(s: Sections, extras: PersonaExtras): RecapPersona {
  const { scores, petsDriveCollecting } = scoreAxes(s, extras);
  const list = AXES.map(({ axis, label }) => ({ axis, label, score: Math.round(round(scores[axis], 2)) }));
  const ranked = [...list].sort((a, b) => b.score - a.score);
  const [first, second, third] = ranked;
  const level = s.level?.level ?? null;
  const ageDays = s.profile.ageDays;

  const isNewcomer =
    (level !== null && level < 25) ||
    (ageDays !== null && ageDays < 30 && (level === null || level < 60)) ||
    first.score < 20;
  const isAllrounder = !isNewcomer && first.score - third.score <= 5;

  const topPersona = personaFor(first.axis, petsDriveCollecting);
  let id: PersonaId;
  let runnerUpId: PersonaId | null;
  if (isNewcomer) {
    id = "newcomer";
    runnerUpId = first.score >= 10 ? topPersona : null;
  } else if (isAllrounder) {
    id = "allrounder";
    runnerUpId = topPersona;
  } else {
    id = topPersona;
    runnerUpId = personaFor(second.axis, petsDriveCollecting);
    if (runnerUpId === id) runnerUpId = personaFor(third.axis, petsDriveCollecting);
  }
  const copy = PERSONAS[id];
  return {
    id,
    title: copy.title,
    tagline: copy.tagline,
    description: copy.description,
    scores: list,
    runnerUp: runnerUpId ? { id: runnerUpId, title: PERSONAS[runnerUpId].title } : null,
  };
}

export function fallbackPersona(): RecapPersona {
  const copy = PERSONAS.newcomer;
  return {
    id: "newcomer",
    title: copy.title,
    tagline: copy.tagline,
    description: copy.description,
    scores: AXES.map(({ axis, label }) => ({ axis, label, score: 0 })),
    runnerUp: null,
  };
}
