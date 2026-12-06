"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import clsx from "clsx";
import { BuildingBlocks, Dither, Stairs } from "./PixelShapes";
import { LABEL, WIDE } from "./styles";
import styles from "./site.module.css";

const QUIPS = [
  "Counting every last wheat.",
  "Asking Jacob how you placed.",
  "Replaying your Catacombs runs.",
  "Weighing your pets.",
  "Reading your auction receipts.",
  "Dusting off the museum.",
  "Tallying your deaths. Gently.",
  "Herding your minions.",
  "Working out your skill average.",
  "Checking your bingo card.",
  "Sorting collections by bragging rights.",
  "Knocking on Hypixel's door.",
];

const CYCLE = ["lime", "violet", "gold", "ocean", "pink", "aqua"] as const;

const noop = () => () => {};

/**
 * The loader is part of the prerendered shell, where params are unknown, so the
 * name comes from the address bar after hydration instead of from props.
 */
function useTypedName(): string | null {
  return useSyncExternalStore(
    noop,
    () => {
      const match = window.location.pathname.match(/^\/u\/([^/]+)/);
      if (!match) return null;
      try {
        return decodeURIComponent(match[1]);
      } catch {
        return match[1];
      }
    },
    () => null,
  );
}

export function RecapLoader({ label = "Building your recap", subject }: { label?: string; subject?: string }) {
  const reduce = useReducedMotion();
  const name = useTypedName();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2200);
    return () => clearInterval(id);
  }, []);

  const palette = reduce ? "violet" : CYCLE[tick % CYCLE.length];
  const quip = QUIPS[tick % QUIPS.length];

  return (
    <div
      data-palette={palette}
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-bg text-ink"
    >
      <Dither cols={48} rows={2} className="h-4 w-full shrink-0 text-ink sm:h-5" />

      <div className="flex items-center justify-between px-5 pt-5 sm:px-10 sm:pt-8">
        <p className={clsx(LABEL, "text-sm")}>
          {label}
          <span className={clsx("ml-1 inline-block h-[0.9em] w-[0.55em] translate-y-[0.1em] bg-current", styles.blink)} />
        </p>
        <BuildingBlocks count={5} className="w-4 sm:w-5" />
      </div>

      <div className="flex flex-1 flex-col justify-center px-5 sm:px-10">
        <p className={clsx(LABEL, "mb-3 text-base sm:text-lg")}>
          {name ? (
            <>
              Digging through <span className="bg-ink px-1.5 text-bg normal-case">{name}</span>&apos;s year
            </>
          ) : (
            `Digging through ${subject ?? "your"} year`
          )}
        </p>

        <motion.h1
          className={clsx(WIDE, "text-[clamp(3.25rem,15vw,13rem)] leading-[0.85] uppercase")}
          style={{ fontVariationSettings: '"wdth" var(--wdth)' }}
          initial={{ "--wdth": 62 } as never}
          animate={reduce ? ({ "--wdth": 110 } as never) : ({ "--wdth": [62, 125] } as never)}
          transition={
            reduce
              ? { duration: 0 }
              : { duration: 1.1, ease: "easeInOut", repeat: Infinity, repeatType: "mirror" }
          }
        >
          Recap
          <br />
          <span className="text-accent">ping</span>
        </motion.h1>

        <div className="mt-8 h-16 overflow-hidden sm:h-20">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={quip}
              className="font-display text-2xl leading-tight font-bold sm:text-4xl"
              initial={reduce ? { opacity: 0 } : { y: "110%" }}
              animate={reduce ? { opacity: 1 } : { y: 0 }}
              exit={reduce ? { opacity: 0 } : { y: "-110%" }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
            >
              {quip}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-end justify-between">
        <Stairs steps={5} className="h-24 w-24 text-accent-2 sm:h-36 sm:w-36" flip />
        <p className={clsx(LABEL, "mb-5 text-xs opacity-80 sm:mb-8")}>This can take a few seconds</p>
        <Stairs steps={5} className={clsx("h-24 w-24 text-accent sm:h-36 sm:w-36", styles.bob)} />
      </div>
    </div>
  );
}
