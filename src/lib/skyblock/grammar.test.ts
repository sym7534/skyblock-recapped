import { describe, expect, it } from "vitest";
import { indefiniteArticle, takesNoArticle, withArticle } from "./grammar";

describe("withArticle", () => {
  it.each([
    ["Rose Dragon", "a Rose Dragon"],
    ["Elephant", "an Elephant"],
    ["Dark Claymore", "a Dark Claymore"],
    ["Ender Dragon", "an Ender Dragon"],
    ["Hyperion", "a Hyperion"],
    ["Aspect of the End", "an Aspect of the End"],
    ["Aspect of the Dragons", "an Aspect of the Dragons"],
    ["Necron's Chestplate", "a Necron's Chestplate"],
    ["Midas' Sword", "a Midas' Sword"],
    ["Recombobulator 3000", "a Recombobulator 3000"],
    ["Octopus", "an Octopus"],
    ["Bag of Coins", "a Bag of Coins"],
    ["Unicorn", "a Unicorn"],
    ["Ultimate Wise Book", "an Ultimate Wise Book"],
    ["Undead Sword", "an Undead Sword"],
    ["Hour Glass", "an Hour Glass"],
    ["Glacite Jewel", "a Glacite Jewel"],
    ["Shadow Assassin Chestplate", "a Shadow Assassin Chestplate"],
  ])("%s -> %s", (name, expected) => {
    expect(withArticle(name)).toBe(expected);
  });

  it.each([
    "Satin Trousers",
    "Spirit Boots",
    "Necron's Leggings",
    "Shadow Assassin Boots",
    "Farmer Boots",
    "Gloves",
    "Cocoa Beans",
    "Wolf Teeth",
    "Enchanted Sugar",
    "Glass",
  ])("drops the article for %s", (name) => {
    expect(takesNoArticle(name)).toBe(true);
    expect(withArticle(name)).toBe(name);
  });

  it("leaves empty names alone", () => {
    expect(withArticle("")).toBe("");
    expect(withArticle("   ")).toBe("");
  });
});

describe("indefiniteArticle", () => {
  it("goes by sound, not spelling", () => {
    expect(indefiniteArticle("Eye")).toBe("an");
    expect(indefiniteArticle("Euphoria")).toBe("a");
    expect(indefiniteArticle("One")).toBe("a");
    expect(indefiniteArticle("Unidentified")).toBe("an");
    expect(indefiniteArticle("Nether Wart")).toBe("a");
    expect(indefiniteArticle("8")).toBe("an");
  });
});
