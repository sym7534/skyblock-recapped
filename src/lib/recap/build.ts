/**
 * Pure recap builder: raw API responses in, `RecapData` out. No I/O.
 * Field paths follow SkyCrypt-Types (Go structs with the API's JSON names),
 * Skyblocker's profile viewer models and NEU's constants; see builder/*.
 */
import { createContext } from "./builder/context";
import { buildCombat, buildCrimson, buildDungeons, buildSlayers } from "./builder/combat";
import { buildAuctions, buildWealth } from "./builder/economy";
import { buildEvents, buildMuseum, buildRift } from "./builder/events";
import { buildFarming, buildFishing, buildMining } from "./builder/gathering";
import { buildPersona, fallbackPersona } from "./builder/persona";
import { buildPets } from "./builder/pets";
import { buildMeta, buildPlayer, buildProfile, listProfilesImpl } from "./builder/profile";
import { buildCollections, buildLevel, buildSkills, ownCategoryTotal } from "./builder/progression";
import { attempt, normalizeUuid, num, str } from "./builder/safe";
import { computeProgressImpl, snapshotMetrics } from "./builder/snapshot";
import { buildFunFacts, buildMilestones, buildYearActivity } from "./builder/story";
import type {
  ProfileRef,
  RecapData,
  RecapInput,
  RecapProgress,
  RecapSnapshot,
} from "./types";

/** Every SkyBlock profile the player is a member of, selected one first. Empty when there are none. */
export function listProfiles(rawProfiles: unknown, uuid: string): ProfileRef[] {
  return attempt(() => listProfilesImpl(rawProfiles, str(uuid)), []);
}

/** Builds the full recap for `input.profileId`. Never throws on missing or odd fields. */
export function buildRecap(input: RecapInput): RecapData {
  const ctx = createContext(input);
  const meta = attempt(() => buildMeta(ctx), {
    year: ctx.year,
    generatedAt: ctx.now,
    demo: false,
    sources: { museum: false, garden: false, bingo: false, auctionHistory: false, networkPlayer: false },
    apiDisabled: { skills: false, collections: false, inventory: false, banking: false, museum: false },
  });
  const profile = attempt(() => buildProfile(ctx), {
    id: "",
    name: "Profile",
    gameMode: "normal" as const,
    selected: false,
    memberCount: 1,
    firstJoin: null,
    ageDays: null,
    joinedThisYear: false,
  });

  const sections = {
    meta,
    player: attempt(() => buildPlayer(ctx), { uuid: ctx.uuid, name: "Player", rank: null, firstLogin: null }),
    profile,
    profiles: listProfiles(ctx.input.hypixel?.profiles, ctx.uuid),
    level: attempt(() => buildLevel(ctx), null),
    skills: attempt(() => buildSkills(ctx), null),
    collections: attempt(() => buildCollections(ctx), null),
    combat: attempt(() => buildCombat(ctx), null),
    slayers: attempt(() => buildSlayers(ctx), null),
    dungeons: attempt(() => buildDungeons(ctx), null),
    mining: attempt(() => buildMining(ctx), null),
    farming: attempt(() => buildFarming(ctx), null),
    fishing: attempt(() => buildFishing(ctx), null),
    pets: attempt(() => buildPets(ctx), null),
    events: attempt(() => buildEvents(ctx), { bingo: null, spooky: null, chocolate: null, winter: null, mythological: null }),
    rift: attempt(() => buildRift(ctx), null),
    crimson: attempt(() => buildCrimson(ctx), null),
    museum: attempt(() => buildMuseum(ctx), null),
    wealth: attempt(() => buildWealth(ctx), null),
    auctions: attempt(() => buildAuctions(ctx), { lifetime: null, year: null }),
  };

  return {
    ...sections,
    yearActivity: attempt(() => buildYearActivity(ctx, sections), {
      byMonth: Array.from({ length: 12 }, () => 0),
      busiestMonth: null,
      total: 0,
      timeline: [],
    }),
    funFacts: attempt(() => buildFunFacts(sections), []),
    milestones: attempt(() => buildMilestones(ctx, sections), []),
    persona: attempt(
      () => buildPersona(sections, { farmingCollection: ownCategoryTotal(ctx, "Farming") }),
      fallbackPersona(),
    ),
    progress: null,
  };
}

/** Compact numbers worth comparing later (levels, xp, coins, kill counts...). */
export function snapshotFromRecap(recap: RecapData): RecapSnapshot {
  return {
    v: 1,
    takenAt: num(recap?.meta?.generatedAt),
    uuid: normalizeUuid(recap?.player?.uuid),
    profileId: str(recap?.profile?.id),
    metrics: attempt(() => snapshotMetrics(recap), {}),
  };
}

/** Gains between two snapshots of the same profile; null when there is nothing worth showing. */
export function computeProgress(
  baseline: RecapSnapshot,
  current: RecapSnapshot,
): RecapProgress | null {
  return attempt(() => computeProgressImpl(baseline, current), null);
}
