"use client";

import type { CSSProperties } from "react";
import type { RecapData } from "@/lib/recap/types";
import { formatCoins, formatCompact, formatDayMonth, formatInt, MONTH_NAMES } from "@/lib/format";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { CubeStack, PixelArc } from "@/components/ui/Blocks";
import { RARITY_COLORS } from "@/components/ui/labels";
import { FitText, Headline, Hero, Kicker, Rise, Scope, SlideBody, Stat, StepBar, u } from "../kit";

export function WealthSlide({ recap }: { recap: RecapData }) {
  const w = recap.wealth!;
  const parts = [
    { id: "purse", label: "Purse", value: w.purse, color: "var(--ink)" },
    { id: "bank", label: "Co-op bank", value: w.bank ?? 0, color: "var(--accent-2)" },
    { id: "personal", label: "Personal bank", value: w.personalBank ?? 0, color: "var(--accent)" },
  ].filter((p) => p.value > 0);
  const total = Math.max(1, parts.reduce((a, p) => a + p.value, 0));
  return (
    <>
      <div className="absolute" style={{ right: u(4), top: u(19), width: u(36) }}>
        <CubeStack layout={[[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [0, 2]]} className="w-full" top="var(--accent)" left="var(--ink)" right="var(--accent-2)" />
      </div>
      <SlideBody>
        <Kicker icon="coin">Wealth, right now</Kicker>
        <Rise delay={0.1} className="t-sub" style={{ marginTop: u(24) }}>
          You&apos;re sitting on
        </Rise>
        <div style={{ marginTop: u(2) }}>
          <Hero value={w.total} format="compact" max={50} delay={0.25} />
        </div>
        <Rise delay={0.45} className="t-title font-black" style={{ fontVariationSettings: '"wdth" 125' }}>
          coins
        </Rise>

        {parts.length > 1 && (
          <div style={{ marginTop: u(8) }}>
            <div className="flex w-full" style={{ height: u(7), gap: u(0.8) }}>
              {parts.map((p, i) => (
                <div
                  key={p.id}
                  className="blk-grow-x h-full"
                  style={{ width: `${Math.max(2, (p.value / total) * 100)}%`, background: p.color, "--i": i * 3, "--d": "700ms" } as CSSProperties}
                />
              ))}
            </div>
            <div className="flex flex-col" style={{ marginTop: u(2.5), gap: u(1.2) }}>
              {parts.map((p, i) => (
                <Rise key={p.id} delay={0.9 + i * 0.12} y={3} className="flex items-center justify-between">
                  <span className="t-small flex items-center" style={{ gap: u(1.6) }}>
                    <span className="inline-block" style={{ width: u(3), height: u(3), background: p.color, outline: "2px solid var(--ink)" }} />
                    {p.label}
                  </span>
                  <span className="t-small tnum">{formatCoins(p.value)}</span>
                </Rise>
              ))}
            </div>
          </div>
        )}

        <div className="mt-auto grid grid-cols-2" style={{ gap: u(4) }}>
          {w.magicalPower !== null && <Stat value={w.magicalPower} label="magical power" delay={1.3} size={8} />}
          {w.fairySouls !== null && <Stat value={w.fairySouls} label="fairy souls found" delay={1.4} size={8} />}
        </div>
        <Rise delay={1.6} className="t-micro" style={{ marginTop: u(3) }}>
          A snapshot of today, not a yearly total.
        </Rise>
      </SlideBody>
    </>
  );
}

export function PurchasesSlide({ recap }: { recap: RecapData }) {
  const y = recap.auctions.year!;
  const year = recap.meta.year;
  const atLeast = y.complete ? "" : "at least ";
  const [first, ...rest] = y.topPurchases;
  return (
    <SlideBody>
      <Kicker icon="coin">Auction House, {year}</Kicker>
      <div className="flex items-end justify-between" style={{ marginTop: u(3) }}>
        <Headline lines={["Biggest", "buys"]} max={12} avail={60} />
        <Rise delay={0.3}>
          <Scope>{year}</Scope>
        </Rise>
      </div>

      <Rise delay={0.6} y={8} className="bg-pop text-bg" style={{ marginTop: u(5), padding: `${u(3)} ${u(3.5)}` }}>
        <div className="flex items-center justify-between">
          <span className="t-label">No. 1</span>
          <span className="t-label">{formatDayMonth(first.date)}</span>
        </div>
        <FitText text={first.itemName} avail={79} max={8} widths={[110, 90, 70, 62]} className="mt-[calc(var(--u)*1.5)]" />
        <span className="block font-black tnum" style={{ fontSize: u(12), lineHeight: 0.9, marginTop: u(1.5), fontVariationSettings: '"wdth" 80' }}>
          {formatCompact(first.price)}
          <span className="t-sub" style={{ marginLeft: u(1.5) }}>
            coins
          </span>
        </span>
      </Rise>

      <ol className="flex flex-col" style={{ marginTop: u(3), gap: u(2) }}>
        {rest.map((p, i) => (
          <Rise
            as="li"
            key={p.auctionId}
            delay={1.3 + i * 0.5}
            x={10}
            y={0}
            className="grid items-center"
            style={{ gridTemplateColumns: `${u(6)} ${u(2.2)} 1fr auto`, gap: u(2.2) }}
          >
            <span className="font-black tnum" style={{ fontSize: u(6), fontVariationSettings: '"wdth" 62' }}>
              {i + 2}
            </span>
            <span className="block self-stretch" style={{ background: p.rarity ? RARITY_COLORS[p.rarity] : "var(--ink)" }} />
            <span className="min-w-0">
              <span className="t-small block truncate">{p.itemName}</span>
              <span className="t-micro block">{formatDayMonth(p.date)}</span>
            </span>
            <span className="font-black tnum" style={{ fontSize: u(5.2), fontVariationSettings: '"wdth" 80' }}>
              {formatCompact(p.price)}
            </span>
          </Rise>
        ))}
      </ol>

      <Rise delay={1.4 + rest.length * 0.5} className="mt-auto border-t-2 border-current" style={{ paddingTop: u(3) }}>
        <p className="t-body">
          {atLeast ? "At least " : ""}
          <b className="font-black">{formatCoins(y.totalSpent)}</b> across {formatInt(y.purchases)}
          {atLeast ? "+" : ""} purchases this year.
        </p>
        <p className="t-small" style={{ marginTop: u(1.5) }}>
          {y.mostBought ? `Most bought: ${y.mostBought.itemName}, ${y.mostBought.count} times. ` : ""}
          {y.busiestMonth ? `Busiest month: ${MONTH_NAMES[y.busiestMonth.month]}.` : ""}
        </p>
      </Rise>
    </SlideBody>
  );
}

export function AuctionsSlide({ recap }: { recap: RecapData }) {
  const a = recap.auctions.lifetime!;
  const max = Math.max(1, a.spent, a.earned);
  return (
    <>
      <div className="absolute" style={{ right: u(-10), top: u(30), width: u(56) }}>
        <PixelArc size={19} thickness={3} sweep={0.6} color="var(--accent-2)" className="blk-turn" style={{ "--dur": "20s", "--steps": 10 } as CSSProperties} />
      </div>
      <SlideBody>
        <Kicker icon="coin">Auction House, all-time</Kicker>
        <Rise delay={0.1} className="t-sub" style={{ marginTop: u(10) }}>
          You&apos;ve spent
        </Rise>
        <Hero value={a.spent} format="compact" max={48} delay={0.2} />
        <Rise delay={0.4} className="t-sub">
          coins on {formatInt(a.won)} wins.
        </Rise>
        <div className="flex flex-col" style={{ marginTop: u(10), gap: u(3) }}>
          {[
            { label: "Spent", value: a.spent, color: "var(--pop)" },
            { label: "Earned", value: a.earned, color: "var(--ink)" },
          ].map((row, i) => (
            <Rise key={row.label} delay={0.6 + i * 0.15} y={3}>
              <div className="flex items-baseline justify-between" style={{ marginBottom: u(1) }}>
                <span className="t-small">{row.label}</span>
                <span className="t-small tnum">{formatCoins(row.value)}</span>
              </div>
              <StepBar value={row.value / max} index={i} delay={800} height={4} color={row.color} />
            </Rise>
          ))}
        </div>
        <div className="mt-auto grid grid-cols-2" style={{ gap: u(4) }}>
          <Stat value={a.highestBid} format="compact" label="biggest bid you placed" delay={1.1} size={8} />
          <Stat value={a.sold} label="of your auctions sold" delay={1.2} size={8} />
        </div>
        <Rise delay={1.4} className="t-micro flex items-center" style={{ marginTop: u(3), gap: u(1.5) }}>
          <PixelIcon icon="clock" size={u(3.4)} /> Dated history for {recap.meta.year} was not available, so these are lifetime totals.
        </Rise>
      </SlideBody>
    </>
  );
}
