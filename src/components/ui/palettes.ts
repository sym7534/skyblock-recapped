/** The colour fields defined in globals.css as [data-palette="..."]. */
export const PALETTES = [
  "void",
  "lime",
  "violet",
  "gold",
  "ember",
  "aqua",
  "ocean",
  "pink",
  "cream",
  "moss",
] as const;

export type PaletteName = (typeof PALETTES)[number];

/**
 * Raw slot values, mirrored from globals.css for places that cannot read CSS
 * variables (canvas, OG images, theme-color). Keep in sync with the stylesheet.
 */
export const PALETTE_SLOTS: Record<PaletteName, { bg: string; ink: string; accent: string; accent2: string }> = {
  void: { bg: "#0d0b14", ink: "#f5f0e6", accent: "#b8ff2c", accent2: "#6a2bff" },
  lime: { bg: "#b8ff2c", ink: "#0d0b14", accent: "#6a2bff", accent2: "#ff4d8d" },
  violet: { bg: "#6a2bff", ink: "#f5f0e6", accent: "#ffc61a", accent2: "#b8ff2c" },
  gold: { bg: "#ffc61a", ink: "#1b1005", accent: "#e3173e", accent2: "#6a2bff" },
  ember: { bg: "#e3173e", ink: "#fff1dc", accent: "#ffc61a", accent2: "#0d0b14" },
  aqua: { bg: "#1fd6c1", ink: "#06231f", accent: "#ff4d8d", accent2: "#0d0b14" },
  ocean: { bg: "#1f4bff", ink: "#f5f0e6", accent: "#b8ff2c", accent2: "#ff4d8d" },
  pink: { bg: "#ff4d8d", ink: "#24061a", accent: "#ffe83d", accent2: "#1f4bff" },
  cream: { bg: "#f5f0e6", ink: "#0d0b14", accent: "#e3173e", accent2: "#6a2bff" },
  moss: { bg: "#12372a", ink: "#eaf7d0", accent: "#b8ff2c", accent2: "#ffc61a" },
};

/**
 * Palettes that read as "the same field" next to each other. Neighbouring
 * slides must come from different families so every cut is a hard contrast.
 */
export const PALETTE_FAMILY: Record<PaletteName, number> = {
  void: 0,
  moss: 0,
  violet: 1,
  ocean: 1,
  lime: 2,
  aqua: 2,
  gold: 3,
  cream: 3,
  ember: 4,
  pink: 4,
};
