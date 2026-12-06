import { describe, expect, it } from "vitest";
import { mobName, normalizeMobId } from "./names";

describe("mob ids and names", () => {
  it("keeps an id that has its own name", () => {
    expect(normalizeMobId("pond_squid_2")).toBe("pond_squid_2");
    expect(mobName("pond_squid_2")).toBe("Plhlegblast");
    expect(mobName("POND_SQUID_2")).toBe("Plhlegblast");
  });

  it("strips level suffixes from everything else", () => {
    expect(normalizeMobId("zealot_enderman_55")).toBe("zealot_enderman");
    expect(mobName("zealot_enderman_55")).toBe("Zealot");
    expect(normalizeMobId("watcher_summon_undead_1")).toBe("watcher_summon_undead");
    expect(mobName("goblin_golem_150")).toBe("Goblin Golem");
    expect(mobName("pond_squid_3")).toBe("Squid");
  });

  it("names barn animals without the farming_ prefix", () => {
    expect(mobName("farming_cow")).toBe("Cow");
    expect(mobName("farming_pig")).toBe("Pig");
    expect(mobName("farming_chicken")).toBe("Chicken");
    expect(mobName("farming_sheep")).toBe("Sheep");
    expect(mobName("farming_rabbit")).toBe("Rabbit");
    expect(mobName("farming_mooshroom_cow_3")).toBe("Mooshroom Cow");
    expect(mobName("farming_")).toBe("Farming");
  });

  it("does not read inherited object keys as names", () => {
    expect(mobName("constructor")).toBe("Constructor");
    expect(mobName("__proto__")).toBeTypeOf("string");
  });
});
