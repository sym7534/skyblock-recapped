/** Resolves the recapped profile and member out of the raw input once, for every section. */
import type { GameMode, RecapInput } from "../types";
import { arr, get, isObj, normalizeUuid, num, obj, str, type Obj } from "./safe";

export interface BuildContext {
  input: RecapInput;
  year: number;
  now: number;
  /** [yearStart, yearEnd) in epoch ms, UTC. */
  yearStart: number;
  yearEnd: number;
  uuid: string;
  profile: Obj | null;
  /** This player's member object, null when the profile or the player is missing. */
  member: Obj | null;
  /** Current members (self included): no one who left, no pending invites. */
  members: Obj[];
  inYear(ms: number | null | undefined): boolean;
}

export function rawProfiles(raw: unknown): Obj[] {
  return arr(get(raw, "profiles")).filter(isObj);
}

export function memberOf(profile: Obj, uuid: string): Obj | null {
  for (const [key, value] of Object.entries(obj(profile.members))) {
    if (normalizeUuid(key) === uuid && isObj(value)) return value;
  }
  return null;
}

/** Left the co-op (deletion notice) or never accepted the invite. */
export function isInactiveMember(member: Obj): boolean {
  if (get(member, "profile", "deletion_notice") !== undefined && get(member, "profile", "deletion_notice") !== null) {
    return true;
  }
  return get(member, "profile", "coop_invitation", "confirmed") === false;
}

export function activeMembers(profile: Obj): Obj[] {
  return Object.values(obj(profile.members)).filter(isObj).filter((m) => !isInactiveMember(m));
}

export function gameModeOf(profile: Obj): GameMode {
  switch (str(profile.game_mode).toLowerCase()) {
    case "ironman":
      return "ironman";
    case "island":
      return "stranded";
    case "bingo":
      return "bingo";
    default:
      return "normal";
  }
}

export function profileIdOf(profile: Obj): string {
  return str(profile.profile_id);
}

function sameId(a: string, b: string): boolean {
  return a !== "" && normalizeUuid(a) === normalizeUuid(b);
}

/** The requested profile; if it is gone, the selected one, then the first one the player is in. */
export function pickProfile(raw: unknown, uuid: string, profileId: string): Obj | null {
  const all = rawProfiles(raw).filter((p) => memberOf(p, uuid) !== null);
  return (
    all.find((p) => sameId(profileIdOf(p), profileId)) ??
    all.find((p) => p.selected === true) ??
    all[0] ??
    null
  );
}

export function createContext(input: RecapInput): BuildContext {
  const safeInput = obj(input) as unknown as RecapInput;
  const now = num(safeInput.now, Date.now());
  const year = Math.trunc(num(safeInput.year, new Date(now).getUTCFullYear()));
  const yearStart = Date.UTC(year, 0, 1);
  const yearEnd = Date.UTC(year + 1, 0, 1);
  const uuid = normalizeUuid(get(safeInput, "player", "uuid"));
  const profile = pickProfile(get(safeInput, "hypixel", "profiles"), uuid, str(get(safeInput, "profileId")));
  const member = profile ? memberOf(profile, uuid) : null;
  const members = profile ? activeMembers(profile) : [];
  if (member && !members.includes(member)) members.unshift(member);
  return {
    input: safeInput,
    year,
    now,
    yearStart,
    yearEnd,
    uuid,
    profile,
    member,
    members,
    inYear: (ms) => typeof ms === "number" && Number.isFinite(ms) && ms >= yearStart && ms < yearEnd,
  };
}
