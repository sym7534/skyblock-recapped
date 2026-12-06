"use client";

import { useCallback, useEffect, useRef } from "react";
import { formatCoins, formatCompact, formatInt } from "@/lib/format";

export type CountFormat = "int" | "compact" | "coins" | "decimal1" | ((value: number) => string);

export function formatCount(value: number, format: CountFormat): string {
  if (typeof format === "function") return format(value);
  switch (format) {
    case "compact":
      return formatCompact(value);
    case "coins":
      return formatCoins(value);
    case "decimal1":
      return value.toFixed(1);
    default:
      return formatInt(value);
  }
}

export interface CountUpProps {
  value: number;
  format?: CountFormat;
  /** Counting starts when this turns true, and snaps back to `from` when it turns false. */
  active?: boolean;
  /** Skip the count and show the final value. */
  instant?: boolean;
  from?: number;
  /** ms */
  duration?: number;
  /** ms */
  delay?: number;
  className?: string;
}

/** Fast start, long settle: the last digits tick slowly so the final number lands. */
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * A number that counts up to its value. The animated text is hidden from
 * assistive tech; a static copy of the final value is read instead.
 */
export function CountUp({
  value,
  format = "int",
  active = true,
  instant = false,
  from = 0,
  duration = 1400,
  delay = 0,
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  // Integers stay integers while counting so "1,234" never flashes "1,233.7".
  const show = useCallback(
    (n: number) => {
      const shown = Number.isInteger(value) && format !== "decimal1" ? Math.round(n) : n;
      if (ref.current) ref.current.textContent = formatCount(shown, format);
    },
    [value, format],
  );

  // Writes straight to the text node each frame instead of re-rendering React.
  useEffect(() => {
    if (!active) {
      show(from);
      return;
    }
    if (instant) {
      show(value);
      return;
    }
    let raf = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, Math.max(0, (now - start - delay) / duration));
      show(from + (value - from) * easeOutExpo(t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, instant, value, from, duration, delay, show]);

  return (
    <span className={className}>
      <span ref={ref} aria-hidden="true">
        {formatCount(instant ? value : from, format)}
      </span>
      <span className="sr-only">{formatCount(value, format)}</span>
    </span>
  );
}
