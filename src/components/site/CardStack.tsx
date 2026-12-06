import type { CSSProperties } from "react";
import clsx from "clsx";
import { PixelIcon } from "@/components/ui/PixelIcon";
import type { PaletteName } from "@/components/ui/palettes";
import { sampleRecap } from "@/lib/recap/sample";
import { formatCompact, formatInt } from "@/lib/format";
import type { IconId } from "@/lib/recap/types";
import { Stairs } from "./PixelShapes";
import { CONDENSED, LABEL } from "./styles";

interface MiniCard {
  palette: PaletteName;
  icon: IconId;
  label: string;
  value: string;
  sub: string;
  /** Text rather than a number: set smaller. */
  long?: boolean;
}

function cards(): MiniCard[] {
  const r = sampleRecap;
  const year = r.meta.year;
  const contests = r.farming?.contests;
  const buy = r.auctions.year?.topPurchases[0];
  return [
    { palette: "lime", icon: "star", label: "SkyBlock level", value: formatInt(r.level?.level ?? 0), sub: "and counting" },
    {
      palette: "violet",
      icon: "wheat",
      label: `Jacob contests in ${year}`,
      value: formatInt(contests?.thisYear ?? 0),
      sub: `${contests?.medalsThisYear.diamond ?? 0} diamond medals`,
    },
    { palette: "gold", icon: "crown", label: "You played like", value: r.persona.title, sub: r.persona.tagline, long: true },
    {
      palette: "ember",
      icon: "coin",
      label: `Biggest buy of ${year}`,
      value: formatCompact(buy?.price ?? 0),
      sub: buy?.itemName ?? "",
    },
    {
      palette: "ocean",
      icon: "museum",
      label: `Donated in ${year}`,
      value: formatInt(r.museum?.donatedThisYear ?? 0),
      sub: "museum items",
    },
  ];
}

/** A fanned hand of mini story slides, built from the sample recap. Spreads on hover. */
export function CardStack({ className }: { className?: string }) {
  const list = cards();
  const mid = (list.length - 1) / 2;

  return (
    <div
      className={clsx(
        "group relative mx-auto h-[19rem] w-full max-w-3xl [--spread:2.9rem] sm:h-[24rem] sm:[--spread:6.5rem]",
        "hover:[--spread:3.4rem] sm:hover:[--spread:7.25rem]",
        className,
      )}
      aria-label="Sample slides from the demo recap"
      role="img"
    >
      {list.map((card, i) => {
        const offset = i - mid;
        const style = {
          transform: `translateX(calc(${offset} * var(--spread))) translateY(${Math.abs(offset) * 14}px) rotate(${offset * 7}deg)`,
          zIndex: 10 - Math.abs(Math.round(offset)),
        } as CSSProperties;
        return (
          <div
            key={card.label}
            data-palette={card.palette}
            style={style}
            className={clsx(
              "absolute inset-x-0 top-0 mx-auto flex aspect-[9/16] w-36 flex-col overflow-hidden bg-bg p-3 text-ink sm:w-48 sm:p-4",
              "origin-bottom transition-transform duration-300 ease-out",
            )}
          >
            <div className="flex items-center justify-between">
              <PixelIcon icon={card.icon} size="1.75rem" />
              <span className={clsx(LABEL, "text-[0.6rem] opacity-70")}>Demo</span>
            </div>
            <p className={clsx(LABEL, "mt-auto text-[0.65rem] leading-tight sm:text-xs")}>{card.label}</p>
            <p
              className={clsx(
                CONDENSED,
                "leading-[0.9] uppercase",
                card.long ? "mt-1 text-3xl sm:text-4xl" : "text-6xl sm:text-7xl",
              )}
            >
              {card.value}
            </p>
            <p className="mt-1 line-clamp-2 text-xs font-semibold opacity-80 sm:text-sm">{card.sub}</p>
            <Stairs steps={3} className="absolute top-0 right-0 h-6 w-6 rotate-90 text-accent sm:h-8 sm:w-8" />
          </div>
        );
      })}
    </div>
  );
}
