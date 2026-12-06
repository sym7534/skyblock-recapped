/** Profile list, recapped profile, player identity and meta. */
import type { ProfileRef, RecapMeta, RecapPlayer, RecapProfile } from "../types";
import {
  activeMembers,
  gameModeOf,
  isInactiveMember,
  memberOf,
  profileIdOf,
  rawProfiles,
  type BuildContext,
} from "./context";
import { get, has, isObj, normalizeUuid, numOrNull, obj, str, type Obj } from "./safe";

const DAY_MS = 86_400_000;

export function skyblockLevelOf(member: Obj | null): number | null {
  const xp = numOrNull(get(member, "leveling", "experience"));
  return xp === null ? null : Math.floor(Math.max(0, xp) / 100);
}

/** Selected profile first, then highest SkyBlock level, then name. */
export function listProfilesImpl(raw: unknown, uuidInput: string): ProfileRef[] {
  const uuid = normalizeUuid(uuidInput);
  const refs: ProfileRef[] = [];
  for (const profile of rawProfiles(raw)) {
    const member = memberOf(profile, uuid);
    if (!member || isInactiveMember(member)) continue;
    const id = profileIdOf(profile);
    if (!id) continue;
    refs.push({
      id,
      name: str(profile.cute_name, "Profile"),
      gameMode: gameModeOf(profile),
      selected: profile.selected === true,
      level: skyblockLevelOf(member),
    });
  }
  return refs.sort(
    (a, b) =>
      Number(b.selected) - Number(a.selected) ||
      (b.level ?? -1) - (a.level ?? -1) ||
      a.name.localeCompare(b.name),
  );
}

export function buildProfile(ctx: BuildContext): RecapProfile {
  const profile = ctx.profile;
  const firstJoin = numOrNull(get(ctx.member, "profile", "first_join"));
  const validJoin = firstJoin !== null && firstJoin > 0 ? firstJoin : null;
  return {
    id: profile ? profileIdOf(profile) : str(ctx.input.profileId),
    name: profile ? str(profile.cute_name, "Profile") : "Profile",
    gameMode: profile ? gameModeOf(profile) : "normal",
    selected: profile?.selected === true,
    memberCount: Math.max(1, profile ? activeMembers(profile).length : 1),
    firstJoin: validJoin,
    ageDays: validJoin === null ? null : Math.max(0, Math.floor((ctx.now - validJoin) / DAY_MS)),
    joinedThisYear: ctx.inYear(validJoin),
  };
}

const COLOR_HEX: Readonly<Record<string, string>> = {
  BLACK: "#000000",
  DARK_BLUE: "#0000AA",
  DARK_GREEN: "#00AA00",
  DARK_AQUA: "#00AAAA",
  DARK_RED: "#AA0000",
  DARK_PURPLE: "#AA00AA",
  GOLD: "#FFAA00",
  GRAY: "#AAAAAA",
  DARK_GRAY: "#555555",
  BLUE: "#5555FF",
  GREEN: "#55FF55",
  AQUA: "#55FFFF",
  RED: "#FF5555",
  LIGHT_PURPLE: "#FF55FF",
  YELLOW: "#FFFF55",
  WHITE: "#FFFFFF",
};

const RANKS: Readonly<Record<string, { label: string; color: string; plus: string | null }>> = {
  OWNER: { label: "OWNER", color: "#FF5555", plus: null },
  ADMIN: { label: "ADMIN", color: "#FF5555", plus: null },
  GAME_MASTER: { label: "GM", color: "#00AA00", plus: null },
  YOUTUBER: { label: "YOUTUBE", color: "#FF5555", plus: null },
  SUPERSTAR: { label: "MVP++", color: "#FFAA00", plus: "#FF5555" },
  MVP_PLUS: { label: "MVP+", color: "#55FFFF", plus: "#FF5555" },
  MVP: { label: "MVP", color: "#55FFFF", plus: null },
  VIP_PLUS: { label: "VIP+", color: "#55FF55", plus: "#FFAA00" },
  VIP: { label: "VIP", color: "#55FF55", plus: null },
};

/** Standard Hypixel rank derivation (staff rank, then monthly, then package). */
export function rankOf(player: Obj): RecapPlayer["rank"] {
  const usable = (v: unknown) => {
    const s = str(v);
    return s && s !== "NONE" && s !== "NORMAL" ? s : "";
  };
  const key =
    usable(player.rank) || usable(player.monthlyPackageRank) || usable(player.newPackageRank) || usable(player.packageRank);
  const rank = RANKS[key];
  if (!rank) return null;
  const color = key === "SUPERSTAR" ? (COLOR_HEX[str(player.monthlyRankColor)] ?? rank.color) : rank.color;
  const plusColor =
    rank.plus && (key === "SUPERSTAR" || key === "MVP_PLUS")
      ? (COLOR_HEX[str(player.rankPlusColor)] ?? rank.plus)
      : rank.plus;
  return { label: rank.label, color, plusColor };
}

export function networkPlayerOf(ctx: BuildContext): Obj | null {
  const player = get(ctx.input.hypixel, "player", "player");
  return isObj(player) ? player : null;
}

export function buildPlayer(ctx: BuildContext): RecapPlayer {
  const player = networkPlayerOf(ctx);
  // Mojang's name is current; Hypixel's displayname lags behind name changes.
  const mojangName = str(get(ctx.input, "player", "name")).trim();
  const firstLogin = numOrNull(player?.firstLogin);
  return {
    uuid: ctx.uuid,
    name: mojangName || str(player?.displayname).trim() || "Player",
    rank: player ? rankOf(player) : null,
    firstLogin: firstLogin !== null && firstLogin > 0 ? firstLogin : null,
  };
}

export function museumMemberOf(ctx: BuildContext): Obj | null {
  for (const [key, value] of Object.entries(obj(get(ctx.input.hypixel, "museum", "members")))) {
    if (normalizeUuid(key) === ctx.uuid && isObj(value)) return value;
  }
  return null;
}

export function buildMeta(ctx: BuildContext): RecapMeta {
  const hypixel = obj(ctx.input.hypixel);
  const member = ctx.member;
  const museumRaw = isObj(hypixel.museum) ? hypixel.museum : null;
  return {
    year: ctx.year,
    generatedAt: ctx.now,
    demo: ctx.input.demo === true,
    sources: {
      museum: museumRaw !== null,
      garden: isObj(get(hypixel, "garden", "garden")),
      bingo: Array.isArray(get(hypixel, "bingo", "events")),
      auctionHistory: isObj(ctx.input.auctionHistory),
      networkPlayer: networkPlayerOf(ctx) !== null,
    },
    apiDisabled: {
      skills: member !== null && !isObj(get(member, "player_data", "experience")),
      collections: member !== null && !isObj(member.collection),
      inventory: member !== null && !has(member, "inventory"),
      banking: ctx.profile !== null && !isObj(ctx.profile.banking),
      museum: museumRaw !== null && museumMemberOf(ctx) === null,
    },
  };
}
