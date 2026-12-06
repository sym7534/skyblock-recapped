/**
 * Which slides a recap gets, in what order, on which palette, for how long,
 * and what each one says in plain text. Pure and JSX-free so server code (the
 * preview route, OG images) can call it too.
 */
import type { RecapData, SkillInfo } from "@/lib/recap/types";
import { formatCoins, formatCompact, formatDate, formatInt, MONTH_NAMES } from "@/lib/format";
import { PALETTE_FAMILY, type PaletteName } from "@/components/ui/palettes";

export type SlideId =
  | "intro"
  | "journey"
  | "level"
  | "skills"
  | "top-skill"
  | "collections"
  | "combat"
  | "nemesis"
  | "slayers"
  | "dungeons"
  | "mining"
  | "farming"
  | "fishing"
  | "pets"
  | "events"
  | "beyond"
  | "museum"
  | "wealth"
  | "purchases"
  | "auctions"
  | "by-month"
  | "moments"
  | "fun-facts"
  | "milestones"
  | "progress"
  | "persona"
  | "summary";

export interface SlidePlan {
  id: SlideId;
  palette: PaletteName;
  /** Auto-advance time in ms; null never advances (the summary). */
  duration: number | null;
  /** Short name, for the live region and progress labels. */
  title: string;
  /** Everything the slide shows, as sentences, for assistive tech. */
  text: string;
}

const BASE = 7000;
const DENSE = 9500;

/** Home palettes per skill, so the spotlight sits in its chapter's colour. */
const SKILL_PALETTE: Record<string, PaletteName> = {
  farming: "moss",
  mining: "aqua",
  combat: "ember",
  fishing: "ocean",
  foraging: "lime",
  enchanting: "violet",
  alchemy: "pink",
  taming: "gold",
  carpentry: "cream",
  hunting: "moss",
};

export function eventEntries(recap: RecapData) {
  const e = recap.events;
  const out: ("bingo" | "spooky" | "chocolate" | "winter" | "mythological")[] = [];
  if (e.bingo && e.bingo.eventsThisYear > 0) out.push("bingo");
  if (e.spooky && e.spooky.candyThisYear > 0) out.push("spooky");
  if (e.chocolate && e.chocolate.allTime > 0) out.push("chocolate");
  if (e.winter && e.winter.giftsGiven + e.winter.giftsReceived > 0) out.push("winter");
  if (e.mythological && e.mythological.burrowsDug > 0) out.push("mythological");
  return out;
}

export function hasCrimson(recap: RecapData): boolean {
  const c = recap.crimson;
  return !!c && (c.kuudraTotal > 0 || c.faction !== null || (c.dojoPoints ?? 0) > 0);
}

export function hasRift(recap: RecapData): boolean {
  const r = recap.rift;
  return !!r && (r.visits > 0 || r.soulsFound > 0);
}

export function nonCosmeticSkills(recap: RecapData): SkillInfo[] {
  return recap.skills?.list.filter((s) => !s.cosmetic) ?? [];
}

const yearOf = (recap: RecapData) => recap.meta.year;

type Draft = Omit<SlidePlan, "palette"> & { palettes: PaletteName[] };

/** Decides which slides exist. Order is fixed; thin sections are dropped or folded into a neighbour. */
export function buildSlides(recap: RecapData): SlidePlan[] {
  const year = yearOf(recap);
  const p = recap.profile;
  const name = recap.player.name;
  const drafts: Draft[] = [];
  const add = (d: Draft) => drafts.push(d);

  add({
    id: "intro",
    palettes: ["void"],
    duration: 5500,
    title: `${year} Recapped`,
    text: `${name}'s ${year} SkyBlock Recapped, on the ${p.name} profile${p.gameMode !== "normal" ? ` (${p.gameMode})` : ""}.`,
  });

  if (p.ageDays !== null || p.firstJoin !== null) {
    const coop = p.memberCount > 1 ? ` You share it with ${p.memberCount - 1} co-op ${p.memberCount - 1 === 1 ? "partner" : "partners"}.` : " You play it solo.";
    const text = p.joinedThisYear
      ? `New this year: you joined ${p.name}${p.firstJoin ? ` on ${formatDate(p.firstJoin)}` : ""}, ${formatInt(p.ageDays ?? 0)} days ago.${coop}`
      : `Day ${formatInt(p.ageDays ?? 0)} on ${p.name}.${p.firstJoin ? ` You first joined on ${formatDate(p.firstJoin)}.` : ""}${coop}`;
    add({ id: "journey", palettes: ["violet", "ocean"], duration: BASE, title: "Your journey", text });
  }

  if (recap.level && recap.level.level >= 1) {
    const l = recap.level;
    add({
      id: "level",
      palettes: ["lime", "gold"],
      duration: BASE,
      title: "SkyBlock level",
      text: `SkyBlock level ${formatInt(l.level)}, with ${l.xpInLevel} of 100 XP toward the next. ${formatInt(l.xp)} XP earned all-time.`,
    });
  }

  const skills = nonCosmeticSkills(recap);
  if (recap.skills && skills.some((s) => s.level > 0)) {
    const s = recap.skills;
    add({
      id: "skills",
      palettes: ["ocean", "cream", "violet"],
      duration: DENSE,
      title: "Skills",
      text: `Skill average ${s.average.toFixed(1)}, ${s.maxedCount} skills maxed. ${skills.map((k) => `${k.name} ${k.level}`).join(", ")}.`,
    });
    // A spotlight on a low skill is a weak slide; the skills slide already names it.
    if (s.top.level >= 10) {
      add({
        id: "top-skill",
        palettes: [SKILL_PALETTE[s.top.id] ?? "cream", "cream", "gold"],
        duration: BASE,
        title: `Top skill: ${s.top.name}`,
        text: `Your top skill is ${s.top.name}, level ${s.top.level} of ${s.top.maxLevel}, with ${formatCompact(s.top.xp)} XP all-time.${s.top.maxed ? " Maxed out." : ""}`,
      });
    }
  }

  const col = recap.collections;
  if (col && col.top.length >= 3 && col.top[0].amount > 0) {
    add({
      id: "collections",
      palettes: ["gold", "pink", "cream"],
      duration: DENSE,
      title: "Top collections",
      text: `Your top collections, all-time: ${col.top.map((c, i) => `${i + 1}. ${c.name}, ${formatInt(c.amount)}`).join("; ")}. ${col.maxedCount} of ${col.totalCollections} collections maxed.${col.minionsCrafted ? ` ${formatInt(col.minionsCrafted)} unique minions crafted.` : ""}`,
    });
  }

  const cb = recap.combat;
  const showNemesis = !!cb && cb.totalDeaths >= 10 && cb.topDeaths.length > 0;
  if (cb && cb.totalKills >= 100 && cb.topKills.length > 0) {
    add({
      id: "combat",
      palettes: ["ember", "void"],
      duration: BASE,
      title: "Combat",
      text: `${formatInt(cb.totalKills)} kills all-time. Most hunted: ${cb.topKills.map((k) => `${k.name} (${formatInt(k.count)})`).join(", ")}.${!showNemesis && cb.totalDeaths > 0 ? ` You died ${formatInt(cb.totalDeaths)} times.` : ""}`,
    });
  }
  if (cb && showNemesis) {
    add({
      id: "nemesis",
      palettes: ["void", "cream"],
      duration: BASE,
      title: "Your nemesis",
      text: `You died ${formatInt(cb.totalDeaths)} times so far. Your nemesis is ${cb.topDeaths[0].name}, with ${formatInt(cb.topDeaths[0].count)} of those.${cb.topDeaths.length > 1 ? ` Then ${cb.topDeaths.slice(1).map((d) => `${d.name} (${formatInt(d.count)})`).join(", ")}.` : ""}`,
    });
  }

  const sl = recap.slayers;
  if (sl && sl.totalKills > 0 && sl.bosses.length > 0) {
    add({
      id: "slayers",
      palettes: ["pink", "violet", "gold"],
      duration: BASE,
      title: "Slayers",
      text: `${formatInt(sl.totalKills)} slayer bosses slain all-time. ${sl.bosses.map((b) => `${b.name} level ${b.level}, ${formatInt(b.kills)} kills`).join("; ")}.`,
    });
  }

  const dg = recap.dungeons;
  if (dg && (dg.totalRuns > 0 || dg.catacombsLevel > 0)) {
    const fav = dg.favoriteFloor;
    add({
      id: "dungeons",
      palettes: ["violet", "void"],
      duration: DENSE,
      title: "Dungeons",
      text: `Catacombs level ${dg.catacombsLevel}. ${formatInt(dg.totalRuns)} runs all-time.${dg.selectedClass ? ` Main class: ${cap(dg.selectedClass)}.` : ""}${fav ? ` Favourite floor ${fav.floor} with ${formatInt(fav.completions)} clears.` : ""}${dg.highestFloor ? ` Hardest floor cleared: ${dg.highestFloor}.` : ""}${dg.personalBestsThisYear > 0 ? ` ${dg.personalBestsThisYear} personal bests in ${year}.` : ""}`,
    });
  }

  const mn = recap.mining;
  if (mn && ((mn.hotmLevel ?? 0) >= 2 || mn.powder.mithril + mn.powder.gemstone + mn.powder.glacite >= 10_000)) {
    add({
      id: "mining",
      palettes: ["aqua", "ocean"],
      duration: BASE,
      title: "Mining",
      text: `${mn.hotmLevel ? `Heart of the Mountain ${mn.hotmLevel}. ` : ""}Lifetime powder: ${formatCompact(mn.powder.mithril)} mithril, ${formatCompact(mn.powder.gemstone)} gemstone, ${formatCompact(mn.powder.glacite)} glacite.${mn.nucleusRuns ? ` ${formatInt(mn.nucleusRuns)} nucleus runs.` : ""}${mn.mineshaftsEntered ? ` ${formatInt(mn.mineshaftsEntered)} mineshafts entered.` : ""}`,
    });
  }

  const fm = recap.farming;
  if (fm && ((fm.contests && fm.contests.thisYear > 0) || (fm.garden && fm.garden.level >= 2))) {
    const c = fm.contests;
    const g = fm.garden;
    const parts: string[] = [];
    if (c && c.thisYear > 0) {
      const m = c.medalsThisYear;
      parts.push(`${formatInt(c.thisYear)} Jacob's contests in ${year}, with ${m.diamond} diamond, ${m.platinum} platinum, ${m.gold} gold, ${m.silver} silver and ${m.bronze} bronze medals.`);
      if (c.bestThisYear) parts.push(`Best contest: ${formatInt(c.bestThisYear.collected)} ${c.bestThisYear.cropName} on ${formatDate(c.bestThisYear.date)}.`);
    }
    if (g) parts.push(`Garden level ${g.level}, ${formatInt(g.visitorsServed)} visitors served all-time.`);
    add({ id: "farming", palettes: ["moss", "lime"], duration: DENSE, title: "Farming", text: parts.join(" ") });
  }

  const fs = recap.fishing;
  if (fs && (fs.itemsFished >= 50 || fs.seaCreaturesKilled >= 10)) {
    add({
      id: "fishing",
      palettes: ["ocean", "aqua"],
      duration: BASE,
      title: "Fishing",
      text: `${formatInt(fs.itemsFished)} items fished all-time, ${formatInt(fs.seaCreaturesKilled)} sea creatures, ${formatInt(fs.treasuresFished)} treasures.${fs.trophyFish ? ` ${formatInt(fs.trophyFish.total)} trophy fish, ${fs.trophyFish.uniqueCaught} of ${fs.trophyFish.totalSpecies} species.` : ""}`,
    });
  }

  const pt = recap.pets;
  if (pt && pt.count >= 2 && pt.top.length > 0) {
    add({
      id: "pets",
      palettes: ["gold", "pink", "lime"],
      duration: BASE,
      title: "Pets",
      text: `${pt.count} pets, ${pt.uniqueTypes} different kinds, ${pt.maxedCount} at max level. Top pets: ${pt.top.map((x) => `${x.name} level ${x.level}`).join(", ")}.${pt.active ? ` Active: ${pt.active.name}.` : ""}`,
    });
  }

  const ev = eventEntries(recap);
  if (ev.length > 0) {
    const e = recap.events;
    const lines = ev.map((k) => {
      switch (k) {
        case "bingo":
          return `${e.bingo!.eventsThisYear} Bingo events in ${year}, ${formatInt(e.bingo!.pointsThisYear)} points.`;
        case "spooky":
          return `${formatInt(e.spooky!.candyThisYear)} Spooky Festival candy in ${year}.`;
        case "chocolate":
          return `${formatCompact(e.chocolate!.allTime)} chocolate all-time, ${e.chocolate!.uniqueRabbits} of ${e.chocolate!.totalRabbits} rabbits.`;
        case "winter":
          return `${formatInt(e.winter!.giftsGiven)} gifts given all-time.`;
        case "mythological":
          return `${formatInt(e.mythological!.burrowsDug)} burrows dug all-time.`;
      }
    });
    add({ id: "events", palettes: ["pink", "cream", "violet"], duration: ev.length > 2 ? DENSE : BASE, title: "Events", text: lines.join(" ") });
  }

  if (hasCrimson(recap) || hasRift(recap)) {
    const parts: string[] = [];
    const c = recap.crimson;
    const r = recap.rift;
    if (c && hasCrimson(recap)) parts.push(`Crimson Isle${c.faction ? `, ${cap(c.faction)} faction` : ""}: ${formatInt(c.kuudraTotal)} Kuudra runs${c.highestKuudra ? `, up to ${c.highestKuudra}` : ""}.`);
    if (r && hasRift(recap)) parts.push(`The Rift: ${r.soulsFound} Enigma souls, ${r.timecharms} timecharms (${r.timecharmsThisYear} in ${year}), ${formatInt(r.visits)} visits.`);
    add({ id: "beyond", palettes: ["ember", "void"], duration: BASE, title: "Beyond the hub", text: parts.join(" ") });
  }

  const ms = recap.museum;
  if (ms && ms.donatedTotal > 0) {
    add({
      id: "museum",
      palettes: ["aqua", "cream"],
      duration: BASE,
      title: "Museum",
      text: `${formatInt(ms.donatedThisYear)} museum donations in ${year}, ${formatInt(ms.donatedTotal)} in total. Appraised at ${formatCoins(ms.value)}.${ms.recentThisYear.length ? ` Recent: ${ms.recentThisYear.map((d) => d.name).join(", ")}.` : ""}`,
    });
  }

  const w = recap.wealth;
  if (w && (w.total > 0 || (w.magicalPower ?? 0) > 0)) {
    add({
      id: "wealth",
      palettes: ["gold", "lime"],
      duration: BASE,
      title: "Wealth",
      text: `Right now you hold ${formatCoins(w.total)}: ${formatCoins(w.purse)} in your purse${w.bank !== null ? `, ${formatCoins(w.bank)} in the bank` : ""}.${w.magicalPower ? ` Magical power ${formatInt(w.magicalPower)}.` : ""}${w.fairySouls ? ` ${w.fairySouls} fairy souls.` : ""}`,
    });
  }

  const ay = recap.auctions.year;
  const al = recap.auctions.lifetime;
  if (ay && ay.topPurchases.length > 0) {
    const atLeast = ay.complete ? "" : "at least ";
    add({
      id: "purchases",
      palettes: ["void", "ember"],
      duration: 10_500,
      title: `Biggest buys of ${year}`,
      text: `Your biggest auction buys of ${year}: ${ay.topPurchases.map((x, i) => `${i + 1}. ${x.itemName}, ${formatCoins(x.price)} on ${formatDate(x.date)}`).join("; ")}. ${atLeast}${formatInt(ay.purchases)} purchases, ${atLeast}${formatCoins(ay.totalSpent)} spent.${ay.mostBought ? ` Most bought: ${ay.mostBought.itemName}, ${ay.mostBought.count} times.` : ""}${ay.busiestMonth ? ` Busiest month: ${MONTH_NAMES[ay.busiestMonth.month]}.` : ""}`,
    });
  } else if (al && (al.won > 0 || al.sold > 0)) {
    add({
      id: "auctions",
      palettes: ["void", "ember"],
      duration: BASE,
      title: "Auction House, all-time",
      text: `On the Auction House, all-time: ${formatCoins(al.spent)} spent on ${formatInt(al.won)} wins, ${formatCoins(al.earned)} earned from ${formatInt(al.sold)} sales. Biggest bid: ${formatCoins(al.highestBid)}.`,
    });
  }

  const ya = recap.yearActivity;
  if (ya.total >= 5 && ya.busiestMonth !== null) {
    add({
      id: "by-month",
      palettes: ["lime", "aqua"],
      duration: BASE,
      title: `Your ${year} by month`,
      text: `${formatInt(ya.total)} dated moments we could find in ${year}. ${MONTH_NAMES[ya.busiestMonth]} was the busiest, with ${ya.byMonth[ya.busiestMonth]}. By month: ${ya.byMonth.map((n, i) => `${MONTH_NAMES[i]} ${n}`).join(", ")}.`,
    });
  }
  if (ya.timeline.length >= 2) {
    add({
      id: "moments",
      palettes: ["violet", "ocean"],
      duration: 10_000,
      title: `Moments of ${year}`,
      text: ya.timeline.map((m) => `${formatDate(m.date)}: ${m.title}${m.detail ? `, ${m.detail}` : ""}.`).join(" "),
    });
  }

  if (recap.funFacts.length >= 3) {
    add({
      id: "fun-facts",
      palettes: ["pink", "gold"],
      duration: DENSE,
      title: "Fun facts",
      text: recap.funFacts
        .map((f) => `${f.label}: ${typeof f.value === "number" ? (f.format === "coins" ? formatCoins(f.value) : formatInt(f.value)) : f.value}.${f.note ? ` ${f.note}` : ""}`)
        .join(" "),
    });
  }

  if (recap.milestones.length >= 2) {
    add({
      id: "milestones",
      palettes: ["void", "moss"],
      duration: 8500,
      title: "Milestones",
      text: `Milestones so far: ${recap.milestones.map((m) => `${m.title} (${m.tier}): ${m.detail}`).join(" ")}`,
    });
  }

  const pg = recap.progress;
  if (pg && pg.gains.length > 0) {
    add({
      id: "progress",
      palettes: ["aqua", "lime"],
      duration: BASE,
      title: "Since last time",
      text: `In the ${pg.days} days since ${formatDate(pg.since)}: ${pg.gains.map((g) => `${g.label} up ${formatGain(g.delta, g.format)}, from ${formatGain(g.from, g.format)} to ${formatGain(g.to, g.format)}`).join("; ")}.`,
    });
  }

  const ps = recap.persona;
  add({
    id: "persona",
    palettes: ["violet", "ember", "ocean"],
    duration: 11_000,
    title: ps.title,
    text: `Your SkyBlock persona: ${ps.title}. ${ps.tagline} ${ps.description} Scores: ${ps.scores.map((s) => `${s.label} ${s.score}`).join(", ")}.${ps.runnerUp ? ` Runner-up: ${ps.runnerUp.title}.` : ""}`,
  });

  add({
    id: "summary",
    palettes: ["void"],
    duration: null,
    title: "Your recap",
    text: summaryText(recap),
  });

  return assignPalettes(drafts);
}

/** First preferred palette that is not in the previous slide's family, so every cut is a hard contrast. */
function assignPalettes(drafts: Draft[]): SlidePlan[] {
  const out: SlidePlan[] = [];
  const fallback: PaletteName[] = ["cream", "violet", "gold", "aqua", "ember", "void", "lime", "ocean", "pink", "moss"];
  drafts.forEach((d, i) => {
    const prev = out[i - 1]?.palette;
    // The summary is fixed on void, so the slide before it must not be void-family.
    const next = drafts[i + 1]?.id === "summary" ? ("void" as PaletteName) : undefined;
    const ok = (pal: PaletteName) =>
      (!prev || PALETTE_FAMILY[pal] !== PALETTE_FAMILY[prev]) && (!next || PALETTE_FAMILY[pal] !== PALETTE_FAMILY[next]);
    const palette = d.palettes.find(ok) ?? fallback.find(ok) ?? d.palettes[0];
    out.push({ id: d.id, duration: d.duration, title: d.title, text: d.text, palette });
  });
  return out;
}

export function formatGain(value: number, format: "number" | "coins" | "level"): string {
  if (format === "coins") return formatCoins(value);
  if (format === "level") return formatInt(value);
  return value >= 100_000 ? formatCompact(value) : formatInt(value);
}

export function summaryText(recap: RecapData): string {
  const parts = [`${recap.player.name}, ${recap.meta.year} on ${recap.profile.name}.`];
  if (recap.level) parts.push(`Level ${recap.level.level}.`);
  if (recap.skills) parts.push(`Skill average ${recap.skills.average.toFixed(1)}, top skill ${recap.skills.top.name} ${recap.skills.top.level}.`);
  if (recap.dungeons) parts.push(`Catacombs ${recap.dungeons.catacombsLevel}.`);
  if (recap.collections?.top[0]) parts.push(`Top collection ${recap.collections.top[0].name}.`);
  parts.push(`Persona: ${recap.persona.title}.`);
  const top = recap.auctions.year?.topPurchases[0];
  if (top) parts.push(`Biggest purchase: ${top.itemName} for ${formatCoins(top.price)}.`);
  return parts.join(" ");
}

export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** `?slide=` accepts an index or a slide id. Unknown values open the first slide. */
export function resolveSlideIndex(slides: SlidePlan[], value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const asNumber = typeof value === "number" ? value : /^\d+$/.test(value) ? Number(value) : NaN;
  if (Number.isFinite(asNumber)) return Math.max(0, Math.min(slides.length - 1, asNumber));
  const i = slides.findIndex((s) => s.id === value);
  return i === -1 ? 0 : i;
}

