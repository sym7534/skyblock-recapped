// Refreshes the bundled Hypixel resource snapshots in src/data/hypixel.
// These endpoints need no API key. Run with: npm run sync:resources
import { mkdir, writeFile } from "node:fs/promises";

const BASE = "https://api.hypixel.net/v2/resources/skyblock";
const OUT = new URL("../src/data/hypixel/", import.meta.url);

async function get(path) {
  const res = await fetch(`${BASE}/${path}`, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  const json = await res.json();
  if (!json.success) throw new Error(`${path}: success=false`);
  return json;
}

async function save(name, data) {
  await writeFile(new URL(name, OUT), `${JSON.stringify(data)}\n`);
  console.log(`wrote ${name}`);
}

await mkdir(OUT, { recursive: true });
const [skills, collections, items] = await Promise.all([
  get("skills"),
  get("collections"),
  get("items"),
]);

// Same shape as the live response, minus the long "unlocks" / "description" text.
await save("skills.json", {
  success: true,
  lastUpdated: skills.lastUpdated,
  version: skills.version,
  skills: Object.fromEntries(
    Object.entries(skills.skills).map(([id, s]) => [
      id,
      {
        name: s.name,
        maxLevel: s.maxLevel,
        levels: s.levels.map((l) => ({ level: l.level, totalExpRequired: l.totalExpRequired })),
      },
    ]),
  ),
});

await save("collections.json", {
  success: true,
  lastUpdated: collections.lastUpdated,
  version: collections.version,
  collections: Object.fromEntries(
    Object.entries(collections.collections).map(([id, c]) => [
      id,
      {
        name: c.name,
        items: Object.fromEntries(
          Object.entries(c.items).map(([itemId, item]) => [
            itemId,
            {
              name: item.name,
              maxTiers: item.maxTiers,
              tiers: item.tiers.map((t) => ({ tier: t.tier, amountRequired: t.amountRequired })),
            },
          ]),
        ),
      },
    ]),
  ),
});

// Compact item lookup: id -> [display name, tier or null].
await save(
  "items.json",
  Object.fromEntries(
    items.items
      .slice()
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((item) => [item.id, [item.name, item.tier ?? null]]),
  ),
);
