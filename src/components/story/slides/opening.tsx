"use client";

import type { CSSProperties } from "react";
import type { IconId, RecapData } from "@/lib/recap/types";
import { formatCompact, formatDate, formatInt } from "@/lib/format";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { PlayerRender } from "@/components/ui/PlayerRender";
import { CubeStack, PixelArc, StairSteps, DitherFade } from "@/components/ui/Blocks";
import { GAME_MODE_LABELS } from "@/components/ui/labels";
import { FitText, Headline, Hero, Kicker, Rise, Scope, SlideBody, StepBar, u, useSlide } from "../kit";
import { nonCosmeticSkills } from "../plan";

export const SKILL_ICONS: Record<string, IconId> = {
  farming: "hoe",
  mining: "pickaxe",
  combat: "sword",
  foraging: "axe",
  fishing: "rod",
  enchanting: "book",
  alchemy: "potion",
  taming: "paw",
  carpentry: "cube",
  hunting: "bow",
  runecrafting: "portal",
  social: "heart",
};

export function IntroSlide({ recap }: { recap: RecapData }) {
  const { seed } = useSlide();
  const badge = GAME_MODE_LABELS[recap.profile.gameMode];
  const flip = seed % 2 === 0;
  return (
    <>
      {/* Decoration first so type always paints over it. */}
      <div className="absolute" style={{ right: u(-14), bottom: u(30), width: u(80) }}>
        <PixelArc size={23} thickness={3} sweep={0.75} className="blk-turn" style={{ "--dur": "16s", "--steps": 12 } as CSSProperties} color="var(--accent-2)" />
      </div>
      <div className="absolute bottom-0 left-0" style={{ width: u(100), height: u(22) }}>
        <StairSteps steps={10} corner={flip ? "bl" : "br"} className="h-full w-full" color="var(--accent-2)" />
      </div>
      <SlideBody>
        <Kicker icon="cube">Your SkyBlock year, recapped</Kicker>
        <div style={{ marginTop: u(5) }}>
          <FitText text={String(recap.meta.year)} avail={86} max={36} widths={[125]} className="text-accent" style={{ lineHeight: 0.8 }} />
        </div>
        <Headline lines={["Recapped"]} max={15} delay={0.25} className="text-ink" />

        <div className="relative mt-auto flex items-end justify-between" style={{ gap: u(3) }}>
          <div className="flex min-w-0 flex-col" style={{ gap: u(2), paddingBottom: u(16) }}>
            <Rise delay={0.55} y={6}>
              <FitText text={recap.player.name} avail={50} max={9} widths={[100, 80, 62]} />
            </Rise>
            <Rise delay={0.7} y={4} className="t-label">
              on {recap.profile.name}
            </Rise>
            {badge && (
              <Rise delay={0.8} y={4}>
                <span className="t-label inline-flex items-center bg-accent text-bg" style={{ gap: u(1.4), padding: `${u(1)} ${u(2)}` }}>
                  <PixelIcon icon={recap.profile.gameMode === "bingo" ? "ticket" : "shield"} size={u(4.4)} tone="var(--bg)" cutout="var(--accent)" />
                  {/* Jersey 10 sits high in its line box; this centres its caps on the icon. */}
                  <span className="relative" style={{ top: "0.05em" }}>
                    {badge}
                  </span>
                </span>
              </Rise>
            )}
          </div>
          <Rise delay={0.35} y={14} className="shrink-0">
            <PlayerRender uuid={recap.player.uuid} name={recap.player.name} variant="body" size={u(36)} resolution={360} priority />
          </Rise>
        </div>
      </SlideBody>
    </>
  );
}

/** Months between two UTC timestamps, as [year, month] cells. */
function monthCells(from: number, to: number): { year: number; month: number }[] {
  const a = new Date(from);
  const b = new Date(to);
  const cells: { year: number; month: number }[] = [];
  let y = a.getUTCFullYear();
  let m = a.getUTCMonth();
  while (y < b.getUTCFullYear() || (y === b.getUTCFullYear() && m <= b.getUTCMonth())) {
    cells.push({ year: y, month: m });
    m++;
    if (m === 12) {
      m = 0;
      y++;
    }
  }
  return cells;
}

export function JourneySlide({ recap }: { recap: RecapData }) {
  const p = recap.profile;
  const days = p.ageDays ?? 0;
  const cells = p.firstJoin ? monthCells(p.firstJoin, recap.meta.generatedAt) : [];
  const years = [...new Set(cells.map((c) => c.year))].slice(-7);
  const filled = new Set(cells.map((c) => `${c.year}-${c.month}`));
  const coop = p.memberCount > 1 ? `A co-op of ${p.memberCount}.` : "Solo the whole way.";

  return (
    <SlideBody>
      <Kicker icon="clock">{p.joinedThisYear ? "New this year" : "Your journey"}</Kicker>
      <div style={{ marginTop: u(5) }}>
        <Headline lines={["Day"]} max={13} />
        <Hero value={days} max={44} delay={0.2} />
        <Headline lines={[`on ${p.name}`]} max={11} delay={0.45} />
      </div>
      <Rise delay={0.7} className="t-body" style={{ marginTop: u(5), maxWidth: u(78) }}>
        {p.joinedThisYear
          ? `You joined ${p.name}${p.firstJoin ? ` on ${formatDate(p.firstJoin)}` : ""}. Welcome to the grind. ${coop}`
          : `${p.firstJoin ? `You first set foot here on ${formatDate(p.firstJoin)}. ` : ""}${coop}`}
      </Rise>

      {years.length > 0 && (
        <div className="mt-auto flex flex-col" style={{ gap: u(1.2) }} aria-hidden="true">
          {years.map((year, row) => (
            <div key={year} className="flex items-center" style={{ gap: u(1.2) }}>
              <span className="t-micro tnum shrink-0" style={{ width: u(11) }}>
                {year}
              </span>
              {Array.from({ length: 12 }, (_, m) => (
                <span
                  key={m}
                  className="blk-pop block"
                  style={
                    {
                      width: u(5),
                      height: u(5),
                      background: filled.has(`${year}-${m}`) ? "var(--pop)" : "color-mix(in srgb, var(--ink) 18%, transparent)",
                      "--i": row * 3 + Math.floor(m / 4),
                      "--d": "600ms",
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          ))}
          <span className="t-micro" style={{ marginTop: u(1) }}>
            Each block is a month on {p.name}
          </span>
        </div>
      )}
    </SlideBody>
  );
}

export function LevelSlide({ recap }: { recap: RecapData }) {
  const l = recap.level!;
  const segments = 10;
  const lit = Math.floor((l.xpInLevel / 100) * segments);
  return (
    <>
      <div className="absolute" style={{ right: u(6), bottom: u(8), width: u(34) }}>
        <CubeStack layout={[[0, 0], [1, 0], [2, 0], [1, 1], [2, 1], [2, 2]]} className="w-full" top="var(--accent-2)" left="var(--ink)" right="var(--accent)" />
      </div>
      <SlideBody>
        <Kicker icon="star">SkyBlock level</Kicker>
        <div style={{ marginTop: u(8) }}>
          <Hero value={l.level} max={62} />
        </div>
        <Rise delay={0.5} className="t-sub" style={{ marginTop: u(4) }}>
          Level {formatInt(l.level)}, and counting.
        </Rise>
        <Rise delay={0.65} className="flex" style={{ marginTop: u(6), gap: u(1.2) }}>
          {Array.from({ length: segments }, (_, i) => (
            <span
              key={i}
              className="blk-pop block flex-1"
              style={
                {
                  height: u(5),
                  background: i < lit ? "var(--accent)" : "color-mix(in srgb, var(--ink) 16%, transparent)",
                  "--i": i,
                  "--d": "900ms",
                } as CSSProperties
              }
            />
          ))}
        </Rise>
        <Rise delay={0.8} className="t-label" style={{ marginTop: u(2) }}>
          {l.xpInLevel}/100 XP to level {formatInt(l.level + 1)}
        </Rise>
        <Rise delay={0.95} className="t-body" style={{ marginTop: u(6), maxWidth: u(50) }}>
          {formatInt(l.xp)} SkyBlock XP earned, all-time.
        </Rise>
      </SlideBody>
    </>
  );
}

export function SkillsSlide({ recap }: { recap: RecapData }) {
  const s = recap.skills!;
  const list = nonCosmeticSkills(recap);
  return (
    <SlideBody>
      <Kicker icon="book">Skills, all-time</Kicker>
      <div className="flex items-end justify-between" style={{ marginTop: u(4), gap: u(4) }}>
        <div>
          <Hero value={s.average} format="decimal1" max={46} avail={62} />
          <Rise delay={0.3} className="t-label" style={{ marginTop: u(1.5) }}>
            skill average
          </Rise>
        </div>
        <Rise delay={0.4} className="text-right">
          <span className="block font-black tnum" style={{ fontSize: u(14), lineHeight: 0.9, fontVariationSettings: '"wdth" 100' }}>
            {s.maxedCount}
          </span>
          <span className="t-label">maxed</span>
        </Rise>
      </div>

      <ul className="mt-auto flex flex-col" style={{ gap: u(2) }}>
        {list.map((skill, i) => (
          <li key={skill.id} className="grid items-center" style={{ gridTemplateColumns: `${u(25)} 1fr ${u(9)}`, gap: u(2.4) }}>
            <span className="t-small flex items-center truncate" style={{ gap: u(1.2) }}>
              <PixelIcon icon={SKILL_ICONS[skill.id] ?? "star"} size={u(4)} tone="var(--pop)" />
              {skill.name}
            </span>
            <StepBar value={skill.level / Math.max(1, skill.maxLevel)} index={i} delay={500} height={3.2} color={skill.maxed ? "var(--pop)" : "var(--ink)"} />
            <span className="text-right font-black tnum" style={{ fontSize: u(4.4), fontVariationSettings: '"wdth" 80' }}>
              {skill.level}
            </span>
          </li>
        ))}
      </ul>
      <Rise delay={1.4} className="t-micro" style={{ marginTop: u(3) }}>
        Bars show level against each skill&apos;s cap. Bright bars are maxed.
      </Rise>
    </SlideBody>
  );
}

export function TopSkillSlide({ recap }: { recap: RecapData }) {
  const top = recap.skills!.top;
  const runnerUp = nonCosmeticSkills(recap).find((s) => s.id !== top.id);
  return (
    <>
      <div className="absolute inset-x-0 bottom-0" style={{ height: u(26) }}>
        <DitherFade cols={25} rows={7} from="bottom" className="h-full w-full" color="var(--accent)" />
      </div>
      <SlideBody style={{ paddingBottom: `calc(var(--safe-bottom) + ${u(30)})` }}>
        <Kicker icon="crown">Your top skill</Kicker>
        <div className="flex flex-1 items-center justify-center">
          <Rise delay={0.1} y={10} className="blk-bob">
            <PixelIcon icon={SKILL_ICONS[top.id] ?? "star"} size={u(54)} tone="var(--accent)" />
          </Rise>
        </div>
        <div>
          <Headline lines={[top.name]} max={17} delay={0.3} className="text-pop" />
          <Rise delay={0.55} className="flex items-baseline" style={{ marginTop: u(4), gap: u(2) }}>
            <span className="t-title font-black" style={{ fontVariationSettings: '"wdth" 110' }}>
              Level {top.level}
            </span>
            <span className="t-label">of {top.maxLevel}</span>
            {top.maxed && <Scope>Maxed</Scope>}
          </Rise>
          <Rise delay={0.75} className="t-body" style={{ marginTop: u(4), maxWidth: u(78) }}>
            {formatCompact(top.xp)} XP, all-time.
            {runnerUp && runnerUp.xp > 0
              ? top.xp / runnerUp.xp >= 1.2
                ? ` That's ${(top.xp / runnerUp.xp).toFixed(1)}x your next best, ${runnerUp.name}.`
                : ` Just ahead of ${runnerUp.name}.`
              : ""}
          </Rise>
        </div>
      </SlideBody>
    </>
  );
}

