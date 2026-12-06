"use client";

/*
 * Building blocks every slide uses. Type moves on springs (motion); blocks
 * move on steps() (CSS classes in globals.css). Everything reads the slide
 * context, so it sits still while the slide is a hidden neighbour and plays
 * from the top each time the slide becomes active.
 */
import { createContext, useContext, useEffect, type CSSProperties, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform, type Transition } from "motion/react";
import clsx from "clsx";
import type { IconId } from "@/lib/recap/types";
import { CountUp, type CountFormat, formatCount } from "@/components/ui/CountUp";
import { PixelIcon } from "@/components/ui/PixelIcon";

export interface SlideState {
  active: boolean;
  reduced: boolean;
  /**
   * Show every element in its final state at once. Set while the page is
   * hidden: frames do not run there, and nobody is watching an entrance.
   */
  still: boolean;
  /** Per-player seed for decorative variation. */
  seed: number;
}

export const SlideContext = createContext<SlideState>({ active: true, reduced: false, still: false, seed: 1 });

export const useSlide = () => useContext(SlideContext);

/** Stage units: 1u is 1% of the stage width. */
export const u = (n: number) => `calc(var(--u) * ${n})`;

const FADE: Transition = { duration: 0.35, ease: "easeOut" };

/** Slide-relative delay in seconds. */
type Delay = { delay?: number };

/**
 * 0 -> 1 progress that springs in when the slide is active and snaps back to
 * 0 when it is not. Driving transforms from one number lets offsets stay in
 * stage units (calc with --u), which motion cannot interpolate directly.
 */
export function useEntrance(delay = 0, stiffness = 240, damping = 22) {
  const { active, reduced, still } = useSlide();
  const progress = useMotionValue(0);
  useEffect(() => {
    if (!active) {
      progress.jump(0);
      return;
    }
    if (still) {
      progress.jump(1);
      return;
    }
    const controls = reduced
      ? animate(progress, 1, { ...FADE, delay })
      : animate(progress, 1, { type: "spring", stiffness, damping, delay });
    return () => controls.stop();
  }, [active, reduced, still, delay, stiffness, damping, progress]);
  return progress;
}

/**
 * Rises into place on a spring. With reduced motion it only fades.
 */
export function Rise({
  children,
  delay = 0,
  className,
  style,
  y = 8,
  x = 0,
  as = "div",
}: Delay & {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Travel in stage units. */
  y?: number;
  x?: number;
  as?: "div" | "span" | "li" | "p";
}) {
  const { reduced } = useSlide();
  const progress = useEntrance(delay);
  const opacity = useTransform(progress, (v) => Math.min(1, Math.max(0, v * 2.5)));
  const transform = useTransform(progress, (v) =>
    reduced || (x === 0 && y === 0) ? "none" : `translate(${u(x * (1 - v))}, ${u(y * (1 - v))})`,
  );
  const Comp = motion[as];
  return (
    <Comp className={className} style={{ ...style, opacity, transform }}>
      {children}
    </Comp>
  );
}

/**
 * Kinetic type: the word enters squeezed to Archivo's narrowest width and
 * springs out to its widest. Keep each Stretch on one line (nowrap) so the
 * growth reads as a stretch, not a reflow.
 */
export function Stretch({
  children,
  delay = 0,
  from = 62,
  to = 125,
  className,
  style,
}: Delay & { children: ReactNode; from?: number; to?: number; className?: string; style?: CSSProperties }) {
  const { active, reduced, still } = useSlide();
  const width = useMotionValue(from);
  const opacity = useMotionValue(0);
  const settings = useTransform(width, (v) => `"wdth" ${Math.max(62, Math.min(125, v)).toFixed(1)}`);

  useEffect(() => {
    if (!active) {
      width.jump(from);
      opacity.jump(0);
      return;
    }
    if (still) {
      width.jump(to);
      opacity.jump(1);
      return;
    }
    if (reduced) {
      width.jump(to);
      const fade = animate(opacity, 1, { ...FADE, delay });
      return () => fade.stop();
    }
    const grow = animate(width, to, { type: "spring", stiffness: 110, damping: 15, delay });
    const show = animate(opacity, 1, { duration: 0.12, delay });
    return () => {
      grow.stop();
      show.stop();
    };
  }, [active, reduced, still, delay, from, to, width, opacity]);

  return (
    <motion.span
      className={clsx("inline-block whitespace-nowrap", className)}
      style={{ ...style, fontVariationSettings: settings, opacity }}
    >
      {children}
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */
/* Fitting type to the stage                                           */
/* ------------------------------------------------------------------ */

/** Advance widths of Archivo 900 at wdth 100, in em, measured in the browser. */
function emWidth(text: string): number {
  let w = 0;
  for (const ch of text) {
    if (ch >= "0" && ch <= "9") w += 0.667;
    else if (ch === "," || ch === "." || ch === ":") w += 0.3;
    else if (ch === " " || ch === "'") w += 0.26;
    else if (ch === "M" || ch === "W") w += 0.99;
    else if (ch === "I") w += 0.38;
    else if (ch >= "A" && ch <= "Z") w += 0.77;
    else if (ch === "m" || ch === "w") w += 0.95;
    else if (ch === "i" || ch === "j" || ch === "l") w += 0.33;
    else if (ch === "r" || ch === "t" || ch === "f") w += 0.45;
    else if (ch === "+" || ch === "-") w += 0.55;
    else w += 0.64;
  }
  // A little slack so rounding and kerning never push a line over the edge.
  return w * 1.04;
}

/** How much wider (or narrower) the face sets at a given wdth, relative to 100. Measured. */
function widthFactor(wdth: number): number {
  const pts: [number, number][] = [
    [62, 0.65],
    [80, 0.815],
    [100, 1],
    [125, 1.2],
  ];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    if (wdth <= x1) return y0 + ((Math.max(wdth, x0) - x0) / (x1 - x0)) * (y1 - y0);
  }
  return 1.2;
}

/**
 * Picks the widest setting that lets `text` fit `avail` stage units at `max`
 * size; past the narrowest width it shrinks the size instead. Pure, so server
 * and client agree.
 */
export function fitType(text: string, avail: number, max: number, widths: number[] = [125, 100, 80, 62], give = 0.8) {
  const em = emWidth(text);
  // Each width may shrink the size a little (to `give` of max) before the next, narrower width is tried.
  for (const wdth of widths) {
    const size = Math.min(max, avail / (em * widthFactor(wdth)));
    if (size >= max * give) return { size, wdth };
  }
  const wdth = widths[widths.length - 1];
  return { size: Math.min(max, avail / (em * widthFactor(wdth))), wdth };
}

/**
 * A hero number: the largest thing on the slide. Counts up, then holds. Sized
 * from the final text so it never overflows mid-count.
 */
export function Hero({
  value,
  format = "int",
  avail = 86,
  max = 40,
  delay = 0.15,
  className,
  style,
  widths,
}: Delay & {
  value: number;
  format?: CountFormat;
  /** Width available, in stage units. */
  avail?: number;
  /** Largest size, in stage units. */
  max?: number;
  className?: string;
  style?: CSSProperties;
  widths?: number[];
}) {
  const { active, reduced, still } = useSlide();
  const final = formatCount(value, format);
  const fit = fitType(final, avail, max, widths);
  return (
    <Rise delay={delay} y={4}>
      <span
        className={clsx("block whitespace-nowrap font-black tnum text-pop", className)}
        style={{
          fontSize: u(fit.size),
          lineHeight: 0.84,
          fontVariationSettings: `"wdth" ${fit.wdth}`,
          letterSpacing: "-0.02em",
          ...style,
        }}
      >
        <CountUp value={value} format={format} active={active} instant={reduced || still} delay={delay * 1000} duration={1500} />
      </span>
    </Rise>
  );
}

/** Big static text fitted to width (names, titles). */
export function FitText({
  text,
  avail = 86,
  max = 14,
  widths,
  className,
  style,
}: {
  text: string;
  avail?: number;
  max?: number;
  widths?: number[];
  className?: string;
  style?: CSSProperties;
}) {
  const fit = fitType(text, avail, max, widths);
  return (
    <span
      className={clsx("block whitespace-nowrap font-black", className)}
      style={{ fontSize: u(fit.size), lineHeight: 0.9, fontVariationSettings: `"wdth" ${fit.wdth}`, ...style }}
    >
      {text}
    </span>
  );
}

/** A headline line that stretches in, fitted so its widest state still fits. */
export function Headline({
  lines,
  avail = 86,
  max = 11.5,
  delay = 0,
  stagger = 0.12,
  className,
  lineClassName,
}: Delay & {
  lines: string[];
  avail?: number;
  max?: number;
  stagger?: number;
  className?: string;
  lineClassName?: (i: number) => string | undefined;
}) {
  // One size for every line so the block reads as one headline.
  const size = Math.min(...lines.map((l) => fitType(l, avail, max, [125]).size));
  return (
    <div className={clsx("font-black", className)} style={{ fontSize: u(size), lineHeight: 0.9, letterSpacing: "-0.01em" }}>
      {lines.map((line, i) => (
        <div key={i}>
          <Stretch delay={delay + i * stagger} className={lineClassName?.(i)}>
            {line}
          </Stretch>
        </div>
      ))}
    </div>
  );
}

/** Small pixel label, optionally with an icon. Sentence case, never tracked out. */
export function Kicker({
  children,
  icon,
  delay = 0,
  className,
}: Delay & { children: ReactNode; icon?: IconId; className?: string }) {
  return (
    <Rise delay={delay} y={3} className={clsx("t-label flex items-center", className)} style={{ gap: u(1.6) }}>
      {icon && <PixelIcon icon={icon} size={u(5)} />}
      <span>{children}</span>
    </Rise>
  );
}

/**
 * A scope tag: the honest label saying whether a number is this year or
 * lifetime. Printed as an inverted block.
 */
export function Scope({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={clsx("t-micro inline-block bg-ink text-bg", className)}
      // Jersey 10's line box sits about 0.1em above its caps, so the padding leans down to centre the ink.
      style={{ padding: `calc(${u(0.6)} + 0.05em) ${u(1.4)} calc(${u(0.6)} - 0.05em)`, verticalAlign: "middle" }}
    >
      {children}
    </span>
  );
}

/**
 * The slide body: clears the chrome on top and the safe areas, then lays out
 * top to bottom. Children decide spacing with flex.
 */
export function SlideBody({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={clsx("absolute inset-0 flex flex-col", className)}
      style={{
        // Stages taller than 9:16 (phones) give part of the extra height back as margin, so
        // the composition stays together instead of splitting to the edges.
        paddingTop: `calc(var(--safe-top) + ${u(21)} + max(0px, (100cqh - ${u(177.8)}) * 0.3))`,
        paddingBottom: `calc(var(--safe-bottom) + ${u(7)} + max(0px, (100cqh - ${u(177.8)}) * 0.2))`,
        paddingLeft: u(7),
        paddingRight: u(7),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** A horizontal bar that grows on a stepped clock. `value` is 0..1. */
export function StepBar({
  value,
  index = 0,
  delay = 300,
  height = 2.6,
  color = "var(--pop)",
  track = true,
  className,
}: {
  value: number;
  index?: number;
  /** ms before the first bar starts. */
  delay?: number;
  height?: number;
  color?: string;
  track?: boolean;
  className?: string;
}) {
  return (
    <div
      className={clsx("relative w-full", className)}
      style={{ height: u(height), background: track ? "color-mix(in srgb, var(--ink) 16%, transparent)" : undefined }}
    >
      <div
        className="blk-grow-x absolute inset-y-0 left-0"
        style={
          {
            width: `${Math.max(0, Math.min(1, value)) * 100}%`,
            background: color,
            "--i": index,
            "--d": `${delay}ms`,
            "--steps": 8,
          } as CSSProperties
        }
      />
    </div>
  );
}

/** A labelled stat in a compact tile. */
export function Stat({
  value,
  label,
  format = "int",
  delay = 0,
  className,
  size = 9,
}: Delay & { value: number; label: ReactNode; format?: CountFormat; className?: string; size?: number }) {
  const { active, reduced, still } = useSlide();
  const text = formatCount(value, format);
  const fit = fitType(text, 38, size, [100, 80, 62]);
  return (
    <Rise delay={delay} y={5} className={clsx("flex flex-col", className)} style={{ gap: u(1) }}>
      <span
        className="whitespace-nowrap font-black tnum"
        style={{ fontSize: u(fit.size), lineHeight: 0.9, fontVariationSettings: `"wdth" ${fit.wdth}` }}
      >
        <CountUp value={value} format={format} active={active} instant={reduced || still} delay={delay * 1000} duration={1200} />
      </span>
      <span className="t-small">{label}</span>
    </Rise>
  );
}

/** What the summary slide needs from the player around it. */
export interface StoryActions {
  replay: () => void;
  exitHref: string;
  shareUrl?: string;
  cardUrl?: string;
  profileHrefBase?: string;
}

export const StoryActionsContext = createContext<StoryActions>({ replay: () => {}, exitHref: "/" });

export const useStoryActions = () => useContext(StoryActionsContext);
