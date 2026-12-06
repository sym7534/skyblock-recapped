"use client";

import type { CSSProperties } from "react";
import type { RecapData } from "@/lib/recap/types";
import { formatCoins, formatDate, formatDayMonth, formatInt, MONTH_NAMES } from "@/lib/format";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { StairSteps } from "@/components/ui/Blocks";
import { RARITY_COLORS, RARITY_LABELS } from "@/components/ui/labels";
import { fitType, Headline, Kicker, Rise, SlideBody, u } from "../kit";
import { formatGain } from "../plan";

export function ByMonthSlide({ recap }: { recap: RecapData }) {
  const ya = recap.yearActivity;
  const busiest = ya.busiestMonth ?? 0;
  const max = Math.max(1, ...ya.byMonth);
  return (
    <SlideBody>
      <Kicker icon="clock">Your {recap.meta.year}, month by month</Kicker>
      <div style={{ marginTop: u(6) }}>
        <Headline lines={[MONTH_NAMES[busiest]]} max={17} className="text-pop" />
        <Rise delay={0.35} className="t-sub" style={{ marginTop: u(2) }}>
          was your month.
        </Rise>
      </div>
      <Rise delay={0.5} className="t-body" style={{ marginTop: u(4), maxWidth: u(80) }}>
        {formatInt(ya.byMonth[busiest])} of the {formatInt(ya.total)} dated moments we could find: contests, donations, purchases and personal bests.
      </Rise>

      <div className="mt-auto">
        <div className="flex items-end" style={{ height: u(62), gap: u(1.2) }}>
          {ya.byMonth.map((n, i) => {
            const peak = i === busiest;
            return (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end" style={{ gap: u(1) }}>
                {peak && (
                  <Rise delay={1.4} y={3} className="font-black tnum" style={{ fontSize: u(4.4), fontVariationSettings: '"wdth" 70' }}>
                    {n}
                  </Rise>
                )}
                <div
                  className="blk-grow-y w-full"
                  style={
                    {
                      height: `${Math.max(2, (n / max) * 100)}%`,
                      background: peak ? "var(--pop)" : "var(--ink)",
                      "--i": i,
                      "--d": "700ms",
                      "--steps": 6,
                    } as CSSProperties
                  }
                />
              </div>
            );
          })}
        </div>
        <div className="flex" style={{ gap: u(1.2), marginTop: u(1.5) }}>
          {MONTH_NAMES.map((m, i) => (
            <span key={m} className="t-micro flex flex-1 justify-center">
              {/* The pixel face has one weight, so the peak month is marked as a chip in the bar's colour. */}
              <span className={i === busiest ? "bg-pop text-bg" : undefined} style={{ padding: `0 ${u(0.8)}` }}>
                {m.charAt(0)}
              </span>
            </span>
          ))}
        </div>
      </div>
    </SlideBody>
  );
}

export function MomentsSlide({ recap }: { recap: RecapData }) {
  const items = recap.yearActivity.timeline.slice(0, 8);
  const dense = items.length > 6;
  return (
    <SlideBody>
      <Kicker icon="map">Moments of {recap.meta.year}</Kicker>
      <div style={{ marginTop: u(3) }}>
        <Headline lines={["Your year", "in moments"]} max={10.5} />
      </div>
      <ol className="relative mt-auto flex flex-col" style={{ gap: u(dense ? 2.4 : 3.6) }}>
        {/* The spine: a column of squares that builds down on a stepped clock. */}
        <span
          className="blk-grow-y absolute"
          style={
            {
              left: u(3.6),
              top: u(2),
              bottom: u(2),
              width: u(1.4),
              background: "var(--accent)",
              transformOrigin: "50% 0",
              "--dur": "1200ms",
              "--steps": 12,
              "--d": "300ms",
            } as CSSProperties
          }
        />
        {items.map((m, i) => (
          <Rise as="li" key={`${m.date}-${i}`} delay={0.5 + i * 0.55} x={8} y={0} className="relative grid items-start" style={{ gridTemplateColumns: `${u(8.6)} 1fr`, gap: u(3) }}>
            <span className="flex items-center justify-center bg-pop text-bg" style={{ width: u(8.6), height: u(8.6) }}>
              {/* Body in the slide colour, fill in ink, cut-outs in the tile colour: three distinct layers, so coin and clock stay apart. */}
              <PixelIcon icon={m.icon} size={u(5.6)} tone="var(--ink)" cutout="var(--pop)" />
            </span>
            <span className="min-w-0">
              <span className="t-micro block">{formatDayMonth(m.date)}</span>
              <span className="block font-black" style={{ fontSize: u(dense ? 4.4 : 5), lineHeight: 1.05, marginTop: u(0.6), fontVariationSettings: '"wdth" 95' }}>
                {m.title}
              </span>
              {m.detail && (
                <span className="t-small block" style={{ marginTop: u(0.4) }}>
                  {m.detail}
                </span>
              )}
            </span>
          </Rise>
        ))}
      </ol>
    </SlideBody>
  );
}

export function FunFactsSlide({ recap }: { recap: RecapData }) {
  const facts = recap.funFacts.slice(0, 6);
  return (
    <SlideBody>
      <Kicker icon="star">Fun facts</Kicker>
      <div style={{ marginTop: u(3) }}>
        <Headline lines={["For the", "record"]} max={12} />
      </div>
      <ul className="mt-auto flex flex-col" style={{ gap: u(facts.length > 4 ? 3.2 : 4.5) }}>
        {facts.map((f, i) => {
          const value =
            typeof f.value === "number" ? (f.format === "coins" ? formatCoins(f.value) : formatInt(f.value)) : f.value;
          const fit = fitType(value, 70, 9, [100, 80, 62]);
          return (
            <Rise as="li" key={f.id} delay={0.4 + i * 0.4} y={6} className="grid items-start" style={{ gridTemplateColumns: `${u(10)} 1fr`, gap: u(3) }}>
              <PixelIcon icon={f.icon} size={u(10)} tone="var(--accent-2)" />
              <span className="min-w-0">
                <span className="t-small block">{f.label}</span>
                <span
                  className="block whitespace-nowrap font-black tnum"
                  style={{ fontSize: u(fit.size), lineHeight: 1, marginTop: u(0.6), fontVariationSettings: `"wdth" ${fit.wdth}` }}
                >
                  {value}
                </span>
                {f.note && (
                  <span className="t-micro block" style={{ marginTop: u(0.8) }}>
                    {f.note}
                  </span>
                )}
              </span>
            </Rise>
          );
        })}
      </ul>
    </SlideBody>
  );
}

export function MilestonesSlide({ recap }: { recap: RecapData }) {
  const list = recap.milestones.slice(0, 8);
  return (
    <SlideBody>
      <Kicker icon="trophy">Milestones, so far</Kicker>
      <div style={{ marginTop: u(3) }}>
        <Headline lines={["The trophy", "wall"]} max={11} />
      </div>
      <ul className="mt-auto grid grid-cols-2" style={{ gap: u(2.4) }}>
        {list.map((m, i) => (
          <li
            key={m.id}
            className="blk-pop flex flex-col text-[#0d0b14]"
            style={
              {
                background: RARITY_COLORS[m.tier],
                padding: u(2.6),
                gap: u(1),
                minHeight: u(list.length > 6 ? 26 : 30),
                "--i": i,
                "--d": "500ms",
              } as CSSProperties
            }
          >
            <span className="flex items-start justify-between">
              {/* The common tile is cream itself, so its fill steps down to a grey to stay a separate layer. */}
              <PixelIcon icon={m.icon} size={u(8)} tone={m.tier === "common" ? "#9b9488" : "#f5f0e6"} cutout={RARITY_COLORS[m.tier]} />
              <span className="t-micro">{RARITY_LABELS[m.tier]}</span>
            </span>
            <span className="font-black" style={{ fontSize: u(4.4), lineHeight: 1.02, marginTop: "auto", fontVariationSettings: '"wdth" 90' }}>
              {m.title}
            </span>
            <span className="t-micro">
              {m.detail}
              {m.date ? ` ${formatDayMonth(m.date)}.` : ""}
            </span>
          </li>
        ))}
      </ul>
    </SlideBody>
  );
}

export function ProgressSlide({ recap }: { recap: RecapData }) {
  const pg = recap.progress!;
  return (
    <>
      <div className="absolute right-0 top-0" style={{ width: u(30), height: u(30), marginTop: u(16) }}>
        <StairSteps steps={5} corner="tr" className="h-full w-full" color="var(--accent)" />
      </div>
      <SlideBody>
        <Kicker icon="clock">Since {formatDate(pg.since)}</Kicker>
        <div style={{ marginTop: u(4) }}>
          <Headline lines={["Look how", "far you", "came"]} max={11} avail={70} />
        </div>
        <Rise delay={0.4} className="t-body" style={{ marginTop: u(3) }}>
          Exact gains over the last {formatInt(pg.days)} days.
        </Rise>
        <ul className="mt-auto flex flex-col" style={{ gap: u(4) }}>
          {pg.gains.map((g, i) => {
            const plus = `+${formatGain(g.delta, g.format)}`;
            const fit = fitType(plus, 50, 10, [100, 80, 62]);
            return (
              <Rise as="li" key={g.id} delay={0.6 + i * 0.35} y={5}>
                <div className="flex items-end justify-between" style={{ gap: u(3) }}>
                  <span className="font-black tnum text-pop whitespace-nowrap" style={{ fontSize: u(fit.size), lineHeight: 0.9, fontVariationSettings: `"wdth" ${fit.wdth}` }}>
                    {plus}
                  </span>
                  <span className="t-small text-right">{g.label}</span>
                </div>
                <div className="flex w-full" style={{ height: u(2.6), marginTop: u(1.6), background: "color-mix(in srgb, var(--ink) 16%, transparent)" }}>
                  <span className="block h-full bg-ink" style={{ width: `${(g.from / Math.max(1, g.to)) * 100}%` }} />
                  <span
                    className="blk-grow-x block h-full"
                    style={{ width: `${(g.delta / Math.max(1, g.to)) * 100}%`, background: "var(--accent)", "--i": i * 2, "--d": "800ms" } as CSSProperties}
                  />
                </div>
                <span className="t-micro block tnum" style={{ marginTop: u(1) }}>
                  {formatGain(g.from, g.format)} to {formatGain(g.to, g.format)}
                </span>
              </Rise>
            );
          })}
        </ul>
        <Rise delay={2} className="t-micro" style={{ marginTop: u(3) }}>
          Compared with a saved snapshot of this profile.
        </Rise>
      </SlideBody>
    </>
  );
}
