/** Events (Bingo, Spooky, Hoppity, Winter, Diana), the Rift and the Museum. */
import { bingoEvent, spookyFestivalTime } from "@/lib/skyblock/calendar";
import { TOTAL_RABBITS, itemName, titleCase } from "@/lib/skyblock/names";
import type { RecapEvents, RecapMuseum, RecapRift } from "../types";
import type { BuildContext } from "./context";
import { museumMemberOf } from "./profile";
import { arr, get, isObj, num, numericEntries, obj, str } from "./safe";

export interface BingoEntry {
  id: number;
  name: string;
  start: number;
  points: number;
  goals: number;
}

export function parseBingo(ctx: BuildContext): BingoEntry[] | null {
  const events = get(ctx.input.hypixel, "bingo", "events");
  if (!Array.isArray(events)) return null;
  const out: BingoEntry[] = [];
  for (const raw of events) {
    if (!isObj(raw)) continue;
    const id = num(raw.key, Number.NaN);
    if (!Number.isInteger(id) || id < 0) continue;
    const event = bingoEvent(id);
    out.push({
      id,
      name: event.name,
      start: event.start,
      points: Math.max(0, num(raw.points)),
      goals: arr(raw.completed_goals).length,
    });
  }
  return out;
}

function buildBingo(ctx: BuildContext): RecapEvents["bingo"] {
  const all = parseBingo(ctx);
  if (!all || all.length === 0) return null;
  const year = all.filter((e) => ctx.inYear(e.start));
  const best = year.reduce<BingoEntry | null>((b, e) => (b === null || e.points > b.points ? e : b), null);
  return {
    eventsThisYear: year.length,
    pointsThisYear: year.reduce((s, e) => s + e.points, 0),
    goalsThisYear: year.reduce((s, e) => s + e.goals, 0),
    eventsAllTime: all.length,
    bestThisYear: best ? { name: best.name, points: best.points, goals: best.goals } : null,
  };
}

export interface SpookyFestival {
  festival: number;
  time: number;
  candy: number;
}

function candyIn(raw: unknown): number {
  const total = num(get(raw, "total"));
  return Math.max(total, num(get(raw, "green_candy")) + num(get(raw, "purple_candy")));
}

export function parseSpookyFestivals(ctx: BuildContext): SpookyFestival[] {
  const out: SpookyFestival[] = [];
  for (const [key, raw] of Object.entries(obj(get(ctx.member, "player_stats", "candy_collected")))) {
    const match = /^spooky_festival_(\d+)$/.exec(key);
    if (!match || !isObj(raw)) continue;
    const festival = Number(match[1]);
    const candy = candyIn(raw);
    if (candy > 0) out.push({ festival, time: spookyFestivalTime(festival), candy });
  }
  return out.sort((a, b) => a.time - b.time);
}

function buildSpooky(ctx: BuildContext): RecapEvents["spooky"] {
  const raw = get(ctx.member, "player_stats", "candy_collected");
  if (!isObj(raw)) return null;
  const festivals = parseSpookyFestivals(ctx);
  const year = festivals.filter((f) => ctx.inYear(f.time));
  const allTime = Math.max(candyIn(raw), festivals.reduce((s, f) => s + f.candy, 0));
  if (allTime <= 0) return null;
  return {
    candyThisYear: year.reduce((s, f) => s + f.candy, 0),
    festivalsThisYear: year.length,
    candyAllTime: allTime,
  };
}

/** events.easter.rabbits mixes rabbit name -> count with these bookkeeping entries. */
const NOT_RABBITS = new Set(["collected_eggs", "collected_locations", "selected_faction", "faction_level"]);

function buildChocolate(ctx: BuildContext): RecapEvents["chocolate"] {
  const easter = get(ctx.member, "events", "easter");
  if (!isObj(easter)) return null;
  const rabbits = Object.entries(obj(easter.rabbits)).filter(
    ([key, value]) => !NOT_RABBITS.has(key) && typeof value === "number" && Number.isFinite(value) && value > 0,
  ).length;
  const allTime = Math.max(0, num(easter.total_chocolate));
  if (allTime <= 0 && rabbits === 0) return null;
  return {
    allTime,
    prestige: Math.max(1, num(easter.chocolate_level, 1)),
    uniqueRabbits: rabbits,
    totalRabbits: TOTAL_RABBITS,
  };
}

function buildWinter(ctx: BuildContext): RecapEvents["winter"] {
  const given = Math.max(0, num(get(ctx.member, "player_stats", "gifts", "total_given")));
  const received = Math.max(0, num(get(ctx.member, "player_stats", "gifts", "total_received")));
  return given > 0 || received > 0 ? { giftsGiven: given, giftsReceived: received } : null;
}

function burrowCount(raw: unknown): number {
  const total = num(get(raw, "total"), Number.NaN);
  if (!Number.isNaN(total)) return Math.max(0, total);
  return numericEntries(raw).reduce((s, [, v]) => s + Math.max(0, v), 0);
}

function buildMythological(ctx: BuildContext): RecapEvents["mythological"] {
  const mythos = get(ctx.member, "player_stats", "mythos");
  if (!isObj(mythos)) return null;
  const burrows =
    burrowCount(mythos.burrows_dug_next) + burrowCount(mythos.burrows_dug_combat) + burrowCount(mythos.burrows_dug_treasure);
  const kills = Math.max(0, num(mythos.kills));
  return burrows > 0 || kills > 0 ? { burrowsDug: burrows, kills } : null;
}

export function buildEvents(ctx: BuildContext): RecapEvents {
  const safe = <T>(build: () => T): T | null => {
    try {
      return build();
    } catch {
      return null;
    }
  };
  return {
    bingo: safe(() => buildBingo(ctx)),
    spooky: safe(() => buildSpooky(ctx)),
    chocolate: safe(() => buildChocolate(ctx)),
    winter: safe(() => buildWinter(ctx)),
    mythological: safe(() => buildMythological(ctx)),
  };
}

export interface Timecharm {
  type: string;
  name: string;
  time: number;
}

export function parseTimecharms(ctx: BuildContext): Timecharm[] {
  return arr(get(ctx.member, "rift", "gallery", "secured_trophies"))
    .filter(isObj)
    .map((t) => ({ type: str(t.type), name: titleCase(str(t.type, "timecharm")), time: num(t.timestamp) }));
}

export function buildRift(ctx: BuildContext): RecapRift | null {
  const souls = arr(get(ctx.member, "rift", "enigma", "found_souls")).length;
  const charms = parseTimecharms(ctx);
  const motes = Math.max(0, num(get(ctx.member, "player_stats", "rift", "lifetime_motes_earned")));
  const visits = Math.max(0, num(get(ctx.member, "player_stats", "rift", "visits")));
  if (souls === 0 && charms.length === 0 && motes <= 0 && visits <= 0) return null;
  return {
    soulsFound: souls,
    timecharms: charms.length,
    timecharmsThisYear: charms.filter((c) => ctx.inYear(c.time)).length,
    motesLifetime: motes,
    visits,
  };
}

export interface MuseumDonation {
  id: string;
  name: string;
  date: number;
}

/** Donations with a real donated_time; specials have no id, so they only count. */
export function parseMuseum(ctx: BuildContext): { items: MuseumDonation[]; specialDates: number[] } | null {
  const member = museumMemberOf(ctx);
  if (!member) return null;
  const items: MuseumDonation[] = [];
  for (const [id, raw] of Object.entries(obj(member.items))) {
    if (!isObj(raw)) continue;
    items.push({ id, name: itemName(id), date: num(raw.donated_time) });
  }
  const specialDates = arr(member.special)
    .filter(isObj)
    .map((s) => num(s.donated_time));
  return { items, specialDates };
}

export function buildMuseum(ctx: BuildContext): RecapMuseum | null {
  const parsed = parseMuseum(ctx);
  if (!parsed) return null;
  const total = parsed.items.length + parsed.specialDates.length;
  if (total === 0) return null;
  const itemsThisYear = parsed.items.filter((i) => ctx.inYear(i.date));
  const specialsThisYear = parsed.specialDates.filter((d) => ctx.inYear(d)).length;
  return {
    donatedThisYear: itemsThisYear.length + specialsThisYear,
    donatedTotal: total,
    value: Math.max(0, num(get(museumMemberOf(ctx), "value"))),
    recentThisYear: [...itemsThisYear].sort((a, b) => b.date - a.date).slice(0, 5),
  };
}
