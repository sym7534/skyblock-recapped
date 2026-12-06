import { describe, expect, it } from "vitest";
import collectionsResource from "@/data/hypixel/collections.json";
import skillsResource from "@/data/hypixel/skills.json";
import { skyblockDateAt } from "@/lib/skyblock/calendar";
import { buildRecap } from "../build";
import type { RecapData } from "../types";
import { medalOf, powderTotal } from "./gathering";

const UUID = "0123456789abcdef0123456789abcdef";

/** A one-member profile in the API's shape, with `member` as the player's member object. */
function recapFor(member: Record<string, unknown>): RecapData {
  return buildRecap({
    year: 2026,
    now: Date.UTC(2026, 11, 6, 18),
    demo: false,
    player: { uuid: UUID, name: "Tester" },
    profileId: "p1",
    hypixel: {
      profiles: { success: true, profiles: [{ profile_id: "p1", cute_name: "Lime", selected: true, members: { [UUID]: member } }] },
      player: null,
      museum: null,
      garden: null,
      bingo: null,
    },
    resources: { skills: skillsResource, collections: collectionsResource },
    auctionHistory: null,
  });
}

describe("powderTotal", () => {
  const core = { powder_mithril: 72_878, powder_mithril_total: 72_878, powder_spent_mithril: 669_570, powder_spent_mithril_2: 1_000 };

  it("adds what is left to what loadout 1 spent", () => {
    expect(powderTotal({ mining_core: core }, "mithril")).toBe(742_448);
    expect(powderTotal({ mining_core: core, skill_tree: { selected_skill_tree_slot: { mining: 1 } } }, "mithril")).toBe(742_448);
  });

  it("reads the suffixed spent counter for another loadout", () => {
    expect(powderTotal({ mining_core: core, skill_tree: { selected_skill_tree_slot: { mining: 2 } } }, "mithril")).toBe(73_878);
    expect(powderTotal({ mining_core: core, skill_tree: { selected_skill_tree_slot: { mining: 3 } } }, "mithril")).toBe(72_878);
  });

  it("falls back to loadout 1 for a missing or bogus slot", () => {
    for (const mining of [0, 9, "2", 1.5, null]) {
      expect(powderTotal({ mining_core: core, skill_tree: { selected_skill_tree_slot: { mining } } }, "mithril")).toBe(742_448);
    }
    expect(powderTotal({ mining_core: core, skill_tree: "x" }, "mithril")).toBe(742_448);
  });

  it("ignores the _total field", () => {
    expect(powderTotal({ mining_core: { ...core, powder_mithril_total: 99_000_000 } }, "mithril")).toBe(742_448);
    expect(powderTotal({ mining_core: { powder_mithril_total: 5_000 } }, "mithril")).toBe(0);
  });

  it("never goes negative", () => {
    expect(powderTotal({ mining_core: { powder_gemstone: -50, powder_spent_gemstone: 20 } }, "gemstone")).toBe(20);
    expect(powderTotal({}, "glacite")).toBe(0);
  });

  it("feeds the mining section", () => {
    const r = recapFor({ mining_core: core });
    expect(r.mining?.powder).toEqual({ mithril: 742_448, gemstone: 0, glacite: 0 });
  });
});

describe("Hunting skill", () => {
  const experience = { SKILL_FARMING: 55_172_425, SKILL_MINING: 0, SKILL_COMBAT: 1_000 };
  const counted = (r: RecapData) => r.skills!.list.filter((s) => !s.cosmetic);

  it("is left out of the list and the average when the API does not send it", () => {
    const r = recapFor({ player_data: { experience } });
    expect(r.skills!.list.map((s) => s.id)).not.toContain("hunting");
    const levels = counted(r).map((s) => s.level);
    expect(r.skills!.average).toBe(Math.round((levels.reduce((a, b) => a + b, 0) / levels.length) * 100) / 100);
    expect(r.skills!.totalXp).toBe(55_173_425);
  });

  it("is listed and counted when the key is present, even at 0", () => {
    const without = recapFor({ player_data: { experience } });
    const withZero = recapFor({ player_data: { experience: { ...experience, SKILL_HUNTING: 0 } } });
    expect(withZero.skills!.list.find((s) => s.id === "hunting")).toMatchObject({ level: 0, xp: 0 });
    expect(counted(withZero)).toHaveLength(counted(without).length + 1);
    expect(withZero.skills!.average).toBeLessThan(without.skills!.average);
  });

  it("keeps listing other skills with no key at level 0", () => {
    const r = recapFor({ player_data: { experience: { SKILL_FARMING: 1_000 } } });
    expect(r.skills!.list.find((s) => s.id === "fishing")).toMatchObject({ level: 0, xp: 0 });
  });
});

describe("kill and death names", () => {
  it("keeps ids that name a different mob and merges level variants", () => {
    const r = recapFor({
      player_stats: {
        kills: { total: 39, pond_squid: 10, pond_squid_2: 3, zealot_enderman: 5, zealot_enderman_55: 7, farming_cow: 2, minos_hunter: 12 },
        deaths: { farming_pig: 1 },
      },
    });
    const kills = Object.fromEntries(r.combat!.topKills.map((k) => [k.id, k]));
    expect(kills.zealot_enderman).toEqual({ id: "zealot_enderman", name: "Zealot", count: 12 });
    expect(kills.pond_squid).toEqual({ id: "pond_squid", name: "Squid", count: 10 });
    expect(r.combat!.topKills.map((k) => k.id)).not.toContain("zealot_enderman_55");
    expect(r.combat!.topDeaths[0]).toEqual({ id: "farming_pig", name: "Pig", count: 1 });
    expect(r.combat!.totalKills).toBe(39);
  });

  it("counts unknown deaths in the total but never as the nemesis", () => {
    const r = recapFor({ player_stats: { deaths: { unknown: 1_022, fall: 300, maxor: 120, void: 40, lava: 5 } } });
    expect(r.combat!.totalDeaths).toBe(1_487);
    expect(r.combat!.topDeaths.map((d) => d.id)).toEqual(["fall", "maxor", "void"]);
    expect(r.funFacts.find((f) => f.id === "deaths")?.note ?? "").not.toContain("Unknown");
  });

  it("names Plhlegblast from its own id", () => {
    const r = recapFor({ player_stats: { kills: { pond_squid: 1, pond_squid_2: 3 } } });
    expect(r.combat!.topKills[0]).toEqual({ id: "pond_squid_2", name: "Plhlegblast", count: 3 });
  });
});

describe("Spooky Festival timeline entry", () => {
  const festival = skyblockDateAt(Date.UTC(2026, 5, 1)).year - 1;
  const haulEntry = (candy: number) =>
    recapFor({ player_stats: { candy_collected: { total: candy, [`spooky_festival_${festival}`]: { total: candy } } } })
      .yearActivity.timeline.find((t) => t.title === "Best Spooky Festival haul");

  it("needs at least 25 candy", () => {
    expect(haulEntry(2)).toBeUndefined();
    expect(haulEntry(24)).toBeUndefined();
    expect(haulEntry(25)?.detail).toBe("25 candy");
  });
});

describe("chocolate factory rabbits", () => {
  it("counts only rabbit entries with a positive number", () => {
    const r = recapFor({
      events: {
        easter: {
          total_chocolate: 1_000_000,
          chocolate_level: 2,
          rabbits: {
            bob: 1,
            jim: 3,
            never_found: 0,
            stringy: "2",
            collected_eggs: { breakfast: 1, lunch: 1 },
            collected_locations: { hub: ["a", "b"] },
            selected_faction: 1,
            faction_level: 4,
          },
        },
      },
    });
    expect(r.events.chocolate).toMatchObject({ allTime: 1_000_000, prestige: 2, uniqueRabbits: 2 });
  });
});

describe("Jacob contest medals", () => {
  it("trusts claimed_medal over the plain brackets", () => {
    expect(medalOf(1_291, 3_646, "silver")).toBe("silver");
    expect(medalOf(1_291, 3_646, "")).toBe("bronze");
  });

  it("handles claimed and unclaimed contests side by side", () => {
    const sb = skyblockDateAt(Date.UTC(2026, 5, 1));
    const r = recapFor({
      jacobs_contest: {
        contests: {
          [`${sb.year - 1}:1_5:WHEAT`]: { collected: 500_000, claimed_rewards: true, claimed_position: 1_291, claimed_participants: 3_646, claimed_medal: "silver" },
          [`${sb.year - 1}:2_5:CARROT_ITEM`]: { collected: 900_000 },
        },
      },
    });
    const contests = r.farming!.contests!;
    expect(contests.thisYear).toBe(2);
    expect(contests.medalsThisYear).toEqual({ diamond: 0, platinum: 0, gold: 0, silver: 1, bronze: 0 });
    expect(contests.bestThisYear).toMatchObject({ crop: "CARROT_ITEM", collected: 900_000, position: null, participants: null, medal: null });
  });
});
