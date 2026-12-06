import type { GameMode, Rarity } from "@/lib/recap/types";

/** CSS colour per rarity, via the tokens in globals.css. */
export const RARITY_COLORS: Record<Rarity, string> = {
  common: "var(--color-rarity-common)",
  uncommon: "var(--color-rarity-uncommon)",
  rare: "var(--color-rarity-rare)",
  epic: "var(--color-rarity-epic)",
  legendary: "var(--color-rarity-legendary)",
  mythic: "var(--color-rarity-mythic)",
  divine: "var(--color-rarity-divine)",
  special: "var(--color-rarity-special)",
};

export const RARITY_LABELS: Record<Rarity, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
  mythic: "Mythic",
  divine: "Divine",
  special: "Special",
};

/** Badge text for the non-default game modes; normal profiles get no badge. */
export const GAME_MODE_LABELS: Record<GameMode, string | null> = {
  normal: null,
  ironman: "Ironman",
  stranded: "Stranded",
  bingo: "Bingo",
};
