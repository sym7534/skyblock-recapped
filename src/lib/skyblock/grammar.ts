/** English articles for item, pet and mob names in generated copy. */

// Vowel letters that start with a "y" or "w" sound take "a": a Unicorn, a One-Eyed Willie.
const CONSONANT_SOUND = /^(uni(?!de)|use|usu|uti|ura|uro|ure|eu|ewe|one\b|once)/i;
// Silent "h" takes "an": an Hour Glass.
const VOWEL_SOUND = /^(hour|honou?r|honest|heir|8|11\b|18\b)/i;

// Head nouns ending in "s" that are still singular.
const SINGULAR_S = new Set(["lens", "series", "species", "cyclops", "hades", "ares", "mars", "atlas", "midas", "chaos", "kronos"]);
const IRREGULAR_PLURALS = new Set(["teeth", "feet", "mice", "geese", "children", "people", "men", "women"]);
// Materials read naturally without an article: "Bought Enchanted Sugar".
const UNCOUNTABLE = new Set([
  "wheat", "sugar", "sand", "glass", "ice", "dirt", "gravel", "coal", "obsidian", "netherrack", "snow",
  "clay", "wool", "leather", "string", "gunpowder", "mithril", "titanium", "bread", "redstone", "lapis",
  "quartz", "sulphur", "sulfur", "dust", "silk", "news", "money", "lava", "water", "chocolate",
]);

/** "a" or "an" for the word's first sound. */
export function indefiniteArticle(word: string): "a" | "an" {
  const w = word.trim();
  if (VOWEL_SOUND.test(w)) return "an";
  if (CONSONANT_SOUND.test(w)) return "a";
  return /^[aeiou]/i.test(w) ? "an" : "a";
}

/**
 * The noun the article agrees with: the last word before any "of"/"with"-style
 * phrase, so "Aspect of the Dragons" is singular and "Spirit Boots" is plural.
 */
function headPhrase(name: string): string[] {
  const main = name.split(/\s+(?:of|with|from|in|on|for)\s+/i)[0];
  return main
    .split(/\s+/)
    .filter((word) => /[a-z]/i.test(word))
    .map((word) => word.toLowerCase().replace(/[^a-z']/g, ""));
}

// A material stays uncountable only behind processing words; "Hour Glass" is an object.
const MATERIAL_PREFIXES = new Set(["enchanted", "compacted", "refined", "raw", "polished"]);

/** True when the name reads as plural or uncountable and so takes no "a"/"an". */
export function takesNoArticle(name: string): boolean {
  const words = headPhrase(name);
  const head = words.at(-1) ?? "";
  if (!head) return false;
  if (IRREGULAR_PLURALS.has(head)) return true;
  if (UNCOUNTABLE.has(head)) return words.slice(0, -1).every((w) => MATERIAL_PREFIXES.has(w));
  if (head.endsWith("'s") || head.endsWith("'") || SINGULAR_S.has(head)) return false;
  return head.endsWith("s") && !/(ss|us|is)$/.test(head);
}

/** "a Rose Dragon", "an Elephant", "Satin Trousers". */
export function withArticle(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return trimmed;
  return takesNoArticle(trimmed) ? trimmed : `${indefiniteArticle(trimmed)} ${trimmed}`;
}
