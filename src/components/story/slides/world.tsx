"use client";

import type { CSSProperties, ReactNode } from "react";
import type { IconId, MedalCounts, RecapData } from "@/lib/recap/types";
import { formatCoins, formatCompact, formatDayMonth, formatInt, formatOrdinal } from "@/lib/format";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { Checker, CubeStack, DitherFade, StairSteps } from "@/components/ui/Blocks";
import { RARITY_COLORS, RARITY_LABELS } from "@/components/ui/labels";
import { FitText, Headline, Hero, Kicker, Rise, Scope, SlideBody, Stat, StepBar, u, useSlide } from "../kit";
import { cap, eventEntries, hasCrimson, hasRift } from "../plan";
import { CountUp } from "@/components/ui/CountUp";

export function MiningSlide({ recap }: { recap: RecapData }) {
  const m = recap.mining!;
  const powders = [
    { id: "mithril", label: "Mithril", value: m.powder.mithril, color: "var(--ink)" },
    { id: "gemstone", label: "Gemstone", value: m.powder.gemstone, color: "var(--accent)" },
    { id: "glacite", label: "Glacite", value: m.powder.glacite, color: "var(--accent-2)" },
  ].filter((p) => p.value > 0);
  const maxPowder = Math.max(1, ...powders.map((p) => p.value));
  const extras = [
    { label: "nucleus runs", value: m.nucleusRuns },
    { label: "mineshafts entered", value: m.mineshaftsEntered },
    { label: "corpses looted", value: m.corpsesLooted },
    { label: "fossils donated", value: m.fossilsDonated },
  ].filter((x): x is { label: string; value: number } => x.value !== null && x.value > 0);

  return (
    <>
      <div className="absolute" style={{ right: u(5), top: u(22), width: u(30) }}>
        <CubeStack layout={[[0, 0], [1, 0], [1, 1]]} className="w-full" top="var(--accent)" left="var(--ink)" right="var(--accent-2)" />
      </div>
      <SlideBody>
        <Kicker icon="pickaxe">Mining, all-time</Kicker>
        {m.hotmLevel !== null && (
          <div style={{ marginTop: u(5) }}>
            <Hero value={m.hotmLevel} max={46} avail={50} />
            <Rise delay={0.35} className="t-sub" style={{ marginTop: u(2), maxWidth: u(56) }}>
              Heart of the Mountain
            </Rise>
          </div>
        )}

        <div className="flex flex-col" style={{ marginTop: u(9), gap: u(3.5) }}>
          <Rise delay={0.5} className="t-label">
            Powder earned, lifetime
          </Rise>
          {powders.map((p, i) => (
            <Rise key={p.id} delay={0.6 + i * 0.15} y={4}>
              <div className="flex items-baseline justify-between" style={{ marginBottom: u(1.2) }}>
                <span className="t-small">{p.label}</span>
                <span className="font-black tnum" style={{ fontSize: u(6), fontVariationSettings: '"wdth" 80' }}>
                  {formatCompact(p.value)}
                </span>
              </div>
              <StepBar value={p.value / maxPowder} index={i} delay={800} height={4} color={p.color} />
            </Rise>
          ))}
        </div>

        {extras.length > 0 && (
          <div className="mt-auto grid grid-cols-2" style={{ gap: u(4) }}>
            {extras.slice(0, 4).map((x, i) => (
              <Stat key={x.label} value={x.value} label={x.label} delay={1.2 + i * 0.1} size={8} />
            ))}
          </div>
        )}
      </SlideBody>
    </>
  );
}

const MEDAL_COLORS: Record<keyof MedalCounts, string> = {
  diamond: "#55ffff",
  platinum: "#d8d4ff",
  gold: "#ffc61a",
  silver: "#c9c9c9",
  bronze: "#d0803c",
};
const MEDAL_ORDER: (keyof MedalCounts)[] = ["diamond", "platinum", "gold", "silver", "bronze"];

export function FarmingSlide({ recap }: { recap: RecapData }) {
  const f = recap.farming!;
  const c = f.contests && f.contests.thisYear > 0 ? f.contests : null;
  const g = f.garden;
  const year = recap.meta.year;

  return (
    <>
      <div className="absolute inset-x-0 bottom-0" style={{ height: u(10) }}>
        <Checker cols={25} rows={2} className="blk-drift h-full" style={{ width: "200%", "--dur": "12s", "--steps": 25 } as CSSProperties} color="var(--accent-2)" />
      </div>
      <SlideBody style={{ paddingBottom: `calc(var(--safe-bottom) + ${u(15)})` }}>
        {c ? (
          <>
            <Kicker icon="wheat">Jacob&apos;s contests, {year}</Kicker>
            <div style={{ marginTop: u(4) }}>
              <Hero value={c.thisYear} max={40} />
              <Rise delay={0.35} className="t-sub" style={{ marginTop: u(2) }}>
                contests this year.
              </Rise>
            </div>
            <div className="flex" style={{ marginTop: u(6), gap: u(2) }}>
              {MEDAL_ORDER.map((medal, i) => (
                <Rise key={medal} delay={0.55 + i * 0.12} y={6} className="flex flex-1 flex-col items-center" style={{ gap: u(1) }}>
                  <PixelIcon icon="medal" size={u(11)} className="text-ink" tone={MEDAL_COLORS[medal]} />
                  <span className="font-black tnum" style={{ fontSize: u(5.6), fontVariationSettings: '"wdth" 80' }}>
                    {c.medalsThisYear[medal]}
                  </span>
                  <span className="t-micro">{cap(medal)}</span>
                </Rise>
              ))}
            </div>
            {c.bestThisYear && (
              <Rise delay={1.3} y={6} className="bg-ink text-bg" style={{ marginTop: u(6), padding: `${u(3)} ${u(3.5)}` }}>
                <span className="t-label block">Best contest of {year}</span>
                <span className="block font-black tnum" style={{ fontSize: u(8), lineHeight: 1, marginTop: u(1.5), fontVariationSettings: '"wdth" 90' }}>
                  {formatInt(c.bestThisYear.collected)}
                </span>
                <span className="t-small block" style={{ marginTop: u(1) }}>
                  {c.bestThisYear.cropName} on {formatDayMonth(c.bestThisYear.date)}
                  {c.bestThisYear.position && c.bestThisYear.participants
                    ? `, ${formatOrdinal(c.bestThisYear.position)} of ${formatInt(c.bestThisYear.participants)}`
                    : ""}
                </span>
              </Rise>
            )}
            {g && (
              <Rise delay={1.6} className="t-body mt-auto">
                Garden level {g.level}, {formatInt(g.visitorsServed)} visitors served all-time.
                {c.favoriteCropThisYear ? ` Your go-to crop this year: ${c.favoriteCropThisYear.cropName}.` : ""}
              </Rise>
            )}
          </>
        ) : (
          g && (
            <>
              <Kicker icon="wheat">The Garden, all-time</Kicker>
              <div style={{ marginTop: u(6) }}>
                <Hero value={g.level} max={50} avail={50} />
                <Rise delay={0.35} className="t-sub" style={{ marginTop: u(2) }}>
                  Garden level
                </Rise>
              </div>
              <div className="grid grid-cols-2" style={{ marginTop: u(8), gap: u(5) }}>
                <Stat value={g.visitorsServed} label="visitors served" delay={0.5} />
                <Stat value={g.uniqueVisitors} label="different visitors" delay={0.6} />
                <Stat value={g.plotsUnlocked} label="plots unlocked" delay={0.7} />
                {g.copper !== null && <Stat value={g.copper} format="compact" label="copper" delay={0.8} />}
              </div>
              {g.topCrops[0] && (
                <Rise delay={1} className="t-body mt-auto">
                  Top garden crop: {g.topCrops[0].cropName}, {formatCompact(g.topCrops[0].amount)} harvested.
                </Rise>
              )}
            </>
          )
        )}
      </SlideBody>
    </>
  );
}

const TROPHY_COLORS = { bronze: "#d0803c", silver: "#c9c9c9", gold: "#ffc61a", diamond: "#55ffff" } as const;

export function FishingSlide({ recap }: { recap: RecapData }) {
  const f = recap.fishing!;
  const t = f.trophyFish;
  const tiers = t ? (["bronze", "silver", "gold", "diamond"] as const) : [];
  const maxTier = t ? Math.max(1, ...tiers.map((k) => t.byTier[k])) : 1;
  return (
    <>
      <SlideBody>
        <Kicker icon="rod">Fishing, all-time</Kicker>
        <div style={{ marginTop: u(5) }}>
          <Hero value={f.itemsFished} max={36} />
          <Rise delay={0.35} className="t-sub" style={{ marginTop: u(2) }}>
            things reeled in so far.
          </Rise>
        </div>
        <div className="grid grid-cols-2" style={{ marginTop: u(9), gap: u(4) }}>
          <Stat value={f.seaCreaturesKilled} label="sea creatures fought" delay={0.6} />
          <Stat value={f.treasuresFished} label="treasures found" delay={0.7} />
        </div>
        <div className="overflow-hidden" style={{ height: u(5), margin: `${u(8)} ${u(-7)} 0` }} aria-hidden="true">
          <Checker cols={50} rows={2} className="blk-drift h-full" style={{ width: "200%", "--dur": "8s", "--steps": 16 } as CSSProperties} color="var(--accent)" />
        </div>
        {t && (
          <div className="mt-auto">
            <Rise delay={0.9} className="flex items-baseline justify-between">
              <span className="t-label">Trophy fish</span>
              <span className="t-label tnum">
                {t.uniqueCaught} of {t.totalSpecies} species
              </span>
            </Rise>
            <Rise delay={1} className="font-black tnum" style={{ fontSize: u(9), marginTop: u(1), fontVariationSettings: '"wdth" 90' }}>
              {formatInt(t.total)}
            </Rise>
            <div className="flex flex-col" style={{ marginTop: u(3), gap: u(1.8) }}>
              {tiers.map((tier, i) => (
                <div key={tier} className="grid items-center" style={{ gridTemplateColumns: `${u(17)} 1fr ${u(14)}`, gap: u(2) }}>
                  <span className="t-micro">{cap(tier)}</span>
                  <StepBar value={Math.sqrt(t.byTier[tier] / maxTier)} index={i} delay={1100} height={3} color={TROPHY_COLORS[tier]} />
                  <span className="t-small text-right tnum">{formatInt(t.byTier[tier])}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </SlideBody>
    </>
  );
}

export function PetsSlide({ recap }: { recap: RecapData }) {
  const p = recap.pets!;
  return (
    <SlideBody>
      <Kicker icon="paw">Pets, all-time</Kicker>
      <div className="flex items-end justify-between" style={{ marginTop: u(4) }}>
        <div>
          <Hero value={p.count} max={40} avail={44} />
          <Rise delay={0.3} className="t-sub" style={{ marginTop: u(2) }}>
            pets
          </Rise>
        </div>
        <Rise delay={0.45} className="t-small text-right">
          {p.uniqueTypes} kinds
          <br />
          {p.maxedCount} at max level
        </Rise>
      </div>

      <div className="mt-auto flex flex-col" style={{ gap: u(2.5) }}>
        <Rise delay={0.6} className="t-label">
          Your top three
        </Rise>
        {p.top.map((pet, i) => (
          <Rise
            key={pet.type}
            delay={0.75 + i * 0.35}
            x={12}
            y={0}
            className="grid items-center bg-ink text-bg"
            style={{ gridTemplateColumns: `${u(4)} 1fr auto`, gap: u(3), padding: `${u(2.6)} ${u(3)}` }}
          >
            <span className="block self-stretch" style={{ background: RARITY_COLORS[pet.rarity] }} />
            <span className="min-w-0">
              <span className="block truncate font-black" style={{ fontSize: u(5.4), lineHeight: 1, fontVariationSettings: '"wdth" 100' }}>
                {pet.name}
              </span>
              <span className="t-micro block" style={{ marginTop: u(1), color: RARITY_COLORS[pet.rarity] }}>
                {RARITY_LABELS[pet.rarity]}
                {pet.active ? " · out with you now" : ""}
              </span>
            </span>
            <span className="text-right">
              <span className="t-micro block">Lvl</span>
              <span className="block font-black tnum" style={{ fontSize: u(8), lineHeight: 0.9, fontVariationSettings: '"wdth" 70' }}>
                {pet.level}
              </span>
            </span>
          </Rise>
        ))}
      </div>
    </SlideBody>
  );
}

interface EventTile {
  id: string;
  icon: IconId;
  value: number;
  compact?: boolean;
  label: string;
  scope: string;
}

export function EventsSlide({ recap }: { recap: RecapData }) {
  const { active, reduced, still } = useSlide();
  const e = recap.events;
  const year = String(recap.meta.year);
  const tiles: EventTile[] = eventEntries(recap).map((k): EventTile => {
    switch (k) {
      case "bingo":
        return { id: k, icon: "ticket", value: e.bingo!.pointsThisYear, label: `Bingo points across ${e.bingo!.eventsThisYear} events`, scope: year };
      case "spooky":
        return { id: k, icon: "candy", value: e.spooky!.candyThisYear, label: "Spooky Festival candy", scope: year };
      case "chocolate":
        return {
          id: k,
          icon: "egg",
          value: e.chocolate!.allTime,
          compact: true,
          label: `chocolate, ${e.chocolate!.uniqueRabbits} of ${e.chocolate!.totalRabbits} rabbits found`,
          scope: "all-time",
        };
      case "winter":
        return { id: k, icon: "snowflake", value: e.winter!.giftsGiven, label: "Winter gifts given", scope: "all-time" };
      case "mythological":
        return { id: k, icon: "map", value: e.mythological!.burrowsDug, label: "Diana burrows dug", scope: "all-time" };
    }
  });
  const [lead, ...rest] = tiles;

  return (
    <SlideBody>
      <Kicker icon="star">Events</Kicker>
      <div style={{ marginTop: u(4) }}>
        <Headline lines={["You showed", "up for it"]} max={11} />
      </div>
      <Rise delay={0.4} y={6} className="bg-ink text-bg" style={{ marginTop: u(6), padding: `${u(3.5)} ${u(4)}` }}>
        <div className="flex items-center justify-between">
          <PixelIcon icon={lead.icon} size={u(10)} tone="var(--accent)" cutout="var(--ink)" className="text-bg" />
          <span className="t-micro bg-bg text-ink" style={{ padding: `calc(${u(0.6)} + 0.05em) ${u(1.4)} calc(${u(0.6)} - 0.05em)` }}>
            {lead.scope}
          </span>
        </div>
        <span className="block font-black tnum" style={{ fontSize: u(15), lineHeight: 0.9, marginTop: u(2), fontVariationSettings: '"wdth" 80' }}>
          <CountUp value={lead.value} format={lead.compact ? "compact" : "int"} active={active} instant={reduced || still} delay={400} />
        </span>
        <span className="t-small block" style={{ marginTop: u(1.5) }}>
          {lead.label}
        </span>
      </Rise>
      <ul className="mt-auto flex flex-col" style={{ gap: u(3) }}>
        {rest.map((t, i) => (
          <Rise as="li" key={t.id} delay={0.8 + i * 0.25} x={-8} y={0} className="grid items-center" style={{ gridTemplateColumns: `${u(9)} 1fr auto`, gap: u(3) }}>
            <PixelIcon icon={t.icon} size={u(9)} tone="var(--accent)" />
            <span className="min-w-0">
              <span className="block font-black tnum" style={{ fontSize: u(7), lineHeight: 1, fontVariationSettings: '"wdth" 80' }}>
                {t.compact ? formatCompact(t.value) : formatInt(t.value)}
              </span>
              <span className="t-small block">{t.label}</span>
            </span>
            <Scope>{t.scope}</Scope>
          </Rise>
        ))}
      </ul>
    </SlideBody>
  );
}

function Panel({ children, delay }: { children: ReactNode; delay: number }) {
  return (
    <Rise delay={delay} y={6} className="flex flex-col" style={{ gap: u(2.5) }}>
      {children}
    </Rise>
  );
}

export function BeyondSlide({ recap }: { recap: RecapData }) {
  const c = hasCrimson(recap) ? recap.crimson : null;
  const r = hasRift(recap) ? recap.rift : null;
  const year = recap.meta.year;
  const maxK = c ? Math.max(1, ...c.kuudra.map((k) => k.completions)) : 1;
  return (
    <>
      <div className="absolute left-0 right-0" style={{ top: "56%", height: u(8) }}>
        <StairSteps steps={12} corner="bl" className="h-full w-full" color="var(--accent-2)" />
      </div>
      <SlideBody>
        <Headline lines={["Off the", "map"]} max={12} />
        {c && (
          <div style={{ marginTop: u(6) }}>
            <Panel delay={0.3}>
              <span className="t-label flex items-center" style={{ gap: u(1.5) }}>
                <PixelIcon icon="flame" size={u(5)} /> Crimson Isle, all-time
              </span>
              {c.faction && (
                <span className="font-black text-pop" style={{ fontSize: u(9), lineHeight: 0.95, fontVariationSettings: '"wdth" 120' }}>
                  {c.faction === "mages" ? "Mage" : "Barbarian"} loyal
                </span>
              )}
              {c.kuudraTotal > 0 && (
                <>
                  <span className="t-small">
                    {formatInt(c.kuudraTotal)} Kuudra runs{c.highestKuudra ? `, up to ${c.highestKuudra}` : ""}
                  </span>
                  <div className="flex items-end" style={{ height: u(12), gap: u(1.2) }}>
                    {c.kuudra.map((k, i) => (
                      <div key={k.id} className="flex h-full flex-1 flex-col justify-end">
                        <div
                          className="blk-grow-y w-full bg-ink"
                          style={{ height: `${Math.max(8, (k.completions / maxK) * 100)}%`, "--i": i, "--d": "700ms" } as CSSProperties}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex" style={{ gap: u(1.2) }}>
                    {c.kuudra.map((k) => (
                      <span key={k.id} className="t-micro flex-1 truncate text-center">
                        {k.name}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </Panel>
          </div>
        )}
        {r && (
          <div className="mt-auto">
            <Panel delay={0.8}>
              <span className="t-label flex items-center" style={{ gap: u(1.5) }}>
                <PixelIcon icon="portal" size={u(5)} /> The Rift
              </span>
              <div className="grid grid-cols-2" style={{ gap: u(4) }}>
                <Stat value={r.soulsFound} label="Enigma souls, all-time" delay={0.9} size={8} />
                <Stat value={r.visits} label="visits, all-time" delay={1} size={8} />
                <Stat value={r.motesLifetime} format="compact" label="motes, lifetime" delay={1.1} size={8} />
                <Stat
                  value={r.timecharms}
                  label={
                    <>
                      timecharms{r.timecharmsThisYear > 0 ? <>, {r.timecharmsThisYear} in <Scope>{year}</Scope></> : ""}
                    </>
                  }
                  delay={1.2}
                  size={8}
                />
              </div>
            </Panel>
          </div>
        )}
      </SlideBody>
    </>
  );
}

export function MuseumSlide({ recap }: { recap: RecapData }) {
  const m = recap.museum!;
  const year = recap.meta.year;
  const thisYear = m.donatedThisYear > 0;
  return (
    <>
      <div className="absolute inset-x-0 bottom-0" style={{ height: u(16) }}>
        <DitherFade cols={25} rows={4} className="h-full w-full" color="var(--accent)" />
      </div>
      <SlideBody style={{ paddingBottom: `calc(var(--safe-bottom) + ${u(18)})` }}>
        <Kicker icon="museum">Museum</Kicker>
        <div style={{ marginTop: u(5) }}>
          <Hero value={thisYear ? m.donatedThisYear : m.donatedTotal} max={44} />
          <Rise delay={0.35} className="t-sub" style={{ marginTop: u(2) }}>
            {thisYear ? `donations in ${year}.` : "items donated so far."}
          </Rise>
        </div>
        <Rise delay={0.55} className="t-body" style={{ marginTop: u(4) }}>
          {thisYear ? `${formatInt(m.donatedTotal)} in total. ` : ""}Appraised at{" "}
          <b className="font-black">{formatCoins(m.value)}</b>.
        </Rise>
        {m.recentThisYear.length > 0 && (
          <div className="mt-auto">
            <Rise delay={0.8} className="t-label" style={{ marginBottom: u(2.5) }}>
              Fresh on the shelves
            </Rise>
            <ul className="flex flex-col" style={{ gap: u(2) }}>
              {m.recentThisYear.map((d, i) => (
                <Rise as="li" key={d.id} delay={0.95 + i * 0.2} x={-8} y={0} className="flex items-baseline justify-between border-b-2 border-current" style={{ paddingBottom: u(1.5) }}>
                  <FitText text={d.name} avail={58} max={6} widths={[100, 80, 62]} />
                  <span className="t-label shrink-0">{formatDayMonth(d.date)}</span>
                </Rise>
              ))}
            </ul>
          </div>
        )}
      </SlideBody>
    </>
  );
}
