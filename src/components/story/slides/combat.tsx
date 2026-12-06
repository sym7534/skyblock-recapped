"use client";

import type { CSSProperties } from "react";
import type { RecapData } from "@/lib/recap/types";
import { formatCompact, formatInt, formatRunTime } from "@/lib/format";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { Checker, StairSteps } from "@/components/ui/Blocks";
import { FitText, Headline, Hero, Kicker, Rise, Scope, SlideBody, Stat, StepBar, u } from "../kit";
import { cap } from "../plan";

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"];
export const roman = (n: number) => ROMAN[n] ?? String(n);

export function CollectionsSlide({ recap }: { recap: RecapData }) {
  const c = recap.collections!;
  return (
    <SlideBody>
      <Kicker icon="chest">Collections, all-time</Kicker>
      <div style={{ marginTop: u(4) }}>
        <Headline lines={["Most", "collected"]} max={12} />
      </div>

      <ol className="flex flex-col" style={{ marginTop: u(7), gap: u(3.4) }}>
        {c.top.map((item, i) => {
          const lead = i === 0;
          return (
            <Rise
              as="li"
              key={item.id}
              delay={0.55 + i * 0.45}
              x={-10}
              y={0}
              className={lead ? "bg-ink text-bg" : ""}
              style={{ padding: lead ? `${u(3)} ${u(3)}` : `0 ${u(3)}` }}
            >
              <div className="grid items-center" style={{ gridTemplateColumns: `${u(9)} 1fr auto`, gap: u(2.5) }}>
                <span className="font-black tnum" style={{ fontSize: u(lead ? 12 : 9), lineHeight: 0.9, fontVariationSettings: '"wdth" 62' }}>
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-black" style={{ fontSize: u(lead ? 6.6 : 5.6), lineHeight: 1, fontVariationSettings: '"wdth" 100' }}>
                    {item.name}
                  </span>
                  <span className="t-micro block" style={{ marginTop: u(0.8) }}>
                    {item.category} · tier {roman(item.tier)}
                    {item.tier >= item.maxTier ? ", maxed" : ""}
                  </span>
                </span>
                <span className="font-black tnum" style={{ fontSize: u(lead ? 8 : 6.2), fontVariationSettings: '"wdth" 80' }}>
                  {formatCompact(item.amount)}
                </span>
              </div>
            </Rise>
          );
        })}
      </ol>

      <div className="mt-auto grid grid-cols-2" style={{ gap: u(4) }}>
        <Stat value={c.maxedCount} label={`of ${c.totalCollections} collections maxed`} delay={2.9} />
        {c.minionsCrafted !== null && <Stat value={c.minionsCrafted} label="unique minions crafted" delay={3.05} />}
      </div>
    </SlideBody>
  );
}

export function CombatSlide({ recap }: { recap: RecapData }) {
  const cb = recap.combat!;
  const max = Math.max(1, ...cb.topKills.map((k) => k.count));
  return (
    <>
      <div className="absolute right-0" style={{ width: u(44), height: u(44), top: "34%" }}>
        <StairSteps steps={6} corner="br" className="h-full w-full" color="var(--accent-2)" />
      </div>
      <SlideBody>
        <Kicker icon="sword">Combat, all-time</Kicker>
        <div style={{ marginTop: u(10) }}>
          <Hero value={cb.totalKills} max={34} />
        </div>
        <Rise delay={0.4} className="t-sub" style={{ marginTop: u(3) }}>
          mobs slain so far.
        </Rise>

        <div className="mt-auto">
          <Rise delay={0.6} className="t-label" style={{ marginBottom: u(3) }}>
            Most hunted
          </Rise>
          <ul className="flex flex-col" style={{ gap: u(3) }}>
            {cb.topKills.map((k, i) => (
              <Rise as="li" key={k.id} delay={0.75 + i * 0.18} y={4}>
                <div className="flex items-baseline justify-between" style={{ marginBottom: u(1) }}>
                  <span className="t-small">{k.name}</span>
                  <span className="font-black tnum" style={{ fontSize: u(4.4), fontVariationSettings: '"wdth" 80' }}>
                    {formatInt(k.count)}
                  </span>
                </div>
                <StepBar value={k.count / max} index={i} delay={900} height={2.4} color="var(--accent)" />
              </Rise>
            ))}
          </ul>
          {cb.bestiaryMilestone !== null && (
            <Rise delay={1.8} className="t-label" style={{ marginTop: u(4) }}>
              Bestiary milestone {cb.bestiaryMilestone}
            </Rise>
          )}
        </div>
      </SlideBody>
    </>
  );
}

export function NemesisSlide({ recap }: { recap: RecapData }) {
  const cb = recap.combat!;
  const [nemesis, ...rest] = cb.topDeaths;
  return (
    <>
      <div className="absolute" style={{ right: u(5), top: u(22) }}>
        <Rise delay={0.2} y={-8}>
          <PixelIcon icon="skull" size={u(30)} className="blk-bob text-ink" tone="var(--accent)" />
        </Rise>
      </div>
      <SlideBody>
        <Kicker icon="heart">Deaths, all-time</Kicker>
        <div style={{ marginTop: u(14) }}>
          <Headline lines={["You died"]} max={10} />
          <Hero value={cb.totalDeaths} max={50} avail={86} delay={0.3} />
          <Rise delay={0.55} className="t-sub" style={{ marginTop: u(2) }}>
            times. So far.
          </Rise>
        </div>

        <div className="mt-auto">
          <Rise delay={0.9} className="t-label">
            Your nemesis
          </Rise>
          <Rise delay={1.05} y={6} className="bg-accent text-bg" style={{ marginTop: u(2), padding: `${u(3)} ${u(4)}` }}>
            <FitText text={nemesis.name} avail={78} max={12} />
            <span className="t-body block" style={{ marginTop: u(1.5) }}>
              got you {formatInt(nemesis.count)} times.
            </span>
          </Rise>
          {rest.length > 0 && (
            <Rise delay={1.4} className="t-small flex flex-wrap" style={{ marginTop: u(3), columnGap: u(4), rowGap: u(1) }}>
              <span className="t-label">Runners-up</span>
              {rest.map((d) => (
                <span key={d.id}>
                  {d.name} <span className="tnum">{formatInt(d.count)}</span>
                </span>
              ))}
            </Rise>
          )}
        </div>
      </SlideBody>
    </>
  );
}

export function SlayersSlide({ recap }: { recap: RecapData }) {
  const sl = recap.slayers!;
  return (
    <SlideBody>
      <Kicker icon="flame">Slayers, all-time</Kicker>
      <div style={{ marginTop: u(5) }}>
        <Hero value={sl.totalKills} max={40} />
        <Rise delay={0.4} className="t-sub" style={{ marginTop: u(2) }}>
          slayer bosses down.
        </Rise>
      </div>

      <ul className="mt-auto flex flex-col" style={{ gap: u(3.2) }}>
        {sl.bosses.map((b, i) => (
          <Rise as="li" key={b.id} delay={0.6 + i * 0.16} y={4}>
            <div className="flex items-baseline justify-between" style={{ gap: u(2) }}>
              <span className="t-small truncate">{b.name}</span>
              <span className="t-micro shrink-0 tnum">
                {formatInt(b.kills)} kills{b.highestTier > 0 ? ` · best T${b.highestTier}` : ""}
              </span>
            </div>
            <div className="flex items-center" style={{ marginTop: u(1.2), gap: u(1) }}>
              {Array.from({ length: b.maxLevel }, (_, k) => (
                <span
                  key={k}
                  className="blk-pop block"
                  style={
                    {
                      width: u(5.2),
                      height: u(3.4),
                      background: k < b.level ? "var(--ink)" : "color-mix(in srgb, var(--ink) 18%, transparent)",
                      "--i": i * 2 + k * 0.5,
                      "--d": "800ms",
                    } as CSSProperties
                  }
                />
              ))}
              <span className="font-black tnum" style={{ marginLeft: u(1.5), fontSize: u(4.2), fontVariationSettings: '"wdth" 80' }}>
                {roman(b.level)}
              </span>
            </div>
          </Rise>
        ))}
      </ul>
    </SlideBody>
  );
}

export function DungeonsSlide({ recap }: { recap: RecapData }) {
  const d = recap.dungeons!;
  const year = recap.meta.year;
  const fav = d.favoriteFloor;
  const max = Math.max(1, ...d.floors.map((f) => f.completions));
  const fastest = fav ? (fav.fastestSPlusMs ?? fav.fastestMs) : null;
  return (
    <>
      <div className="absolute inset-x-0" style={{ top: u(16), height: u(4) }}>
        <Checker cols={25} rows={1} className="h-full w-full" color="var(--accent)" />
      </div>
      <SlideBody>
        <Kicker icon="portal">The Catacombs</Kicker>
        <div className="flex items-end justify-between" style={{ marginTop: u(4) }}>
          <div>
            <Hero value={d.catacombsLevel} max={40} avail={42} />
            <Rise delay={0.3} className="t-label" style={{ marginTop: u(1.5) }}>
              Catacombs level
            </Rise>
          </div>
          {d.selectedClass && (
            <Rise delay={0.45} className="text-right">
              <span className="t-label block">Main class</span>
              <span className="t-title block font-black" style={{ fontVariationSettings: '"wdth" 110' }}>
                {cap(d.selectedClass)}
              </span>
              <span className="t-micro block" style={{ marginTop: u(1) }}>
                class average {d.classAverage}
              </span>
            </Rise>
          )}
        </div>

        <div className="grid grid-cols-3" style={{ marginTop: u(7), gap: u(3) }}>
          <Stat value={d.totalRuns} label="runs, all-time" delay={0.6} size={8} />
          {d.secretsFound !== null && <Stat value={d.secretsFound} format="compact" label="secrets found" delay={0.7} size={8} />}
          {d.personalBestsThisYear > 0 && (
            <Stat value={d.personalBestsThisYear} label={<>personal bests <Scope>{year}</Scope></>} delay={0.8} size={8} />
          )}
        </div>

        {d.floors.length > 0 && (
          <div className="mt-auto">
            <div className="flex items-end" style={{ height: u(30), gap: u(1) }}>
              {d.floors.map((f, i) => {
                const isFav = fav?.floor === f.floor;
                return (
                  <div key={f.floor} className="flex h-full flex-1 flex-col justify-end">
                    {d.highestFloor === f.floor && (
                      <PixelIcon icon="crown" size="100%" className="text-accent" tone="var(--ink)" />
                    )}
                    <div
                      className="blk-grow-y w-full"
                      style={
                        {
                          height: `${Math.max(4, Math.sqrt(f.completions / max) * 100)}%`,
                          background: isFav ? "var(--pop)" : "var(--ink)",
                          "--i": i,
                          "--d": "900ms",
                        } as CSSProperties
                      }
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex" style={{ gap: u(1), marginTop: u(1.2) }}>
              {d.floors.map((f) => (
                <span key={f.floor} className="t-micro flex-1 text-center">
                  {f.floor}
                </span>
              ))}
            </div>
            <Rise delay={1.6} className="t-body" style={{ marginTop: u(4) }}>
              {fav && (
                <>
                  Favourite floor <b>{fav.floor}</b>, {formatInt(fav.completions)} clears
                  {fastest ? `, fastest ${fav.fastestSPlusMs ? "S+ " : ""}in ${formatRunTime(fastest)}` : ""}.{" "}
                </>
              )}
              {d.highestFloor && d.highestFloor !== fav?.floor && <>Hardest cleared: <b>{d.highestFloor}</b>.</>}
            </Rise>
          </div>
        )}
      </SlideBody>
    </>
  );
}
