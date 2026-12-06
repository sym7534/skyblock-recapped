"use client";

import { motion, useReducedMotion } from "motion/react";
import clsx from "clsx";

const SPRING = { type: "spring", stiffness: 170, damping: 18, mass: 0.9 } as const;

export interface HeadlineLine {
  text: string;
  /** Width of the line in em at full width (wdth 125), with a little slack. Sizes the line to fill the measure. */
  em: number;
}

/**
 * Poster-style headline: every line is sized to span the column at full width.
 * Lines spring from condensed to full width, then the last one keeps breathing
 * along the width axis. The column width comes from --measure on the h1.
 */
export function KineticHeadline({ lines, className }: { lines: HeadlineLine[]; className?: string }) {
  const reduce = useReducedMotion();
  const last = lines.length - 1;

  return (
    <h1 className={clsx("font-display font-black uppercase", className)}>
      {lines.map((line, i) => (
        <motion.span
          key={line.text}
          className={clsx("block whitespace-nowrap", i === last && "text-accent")}
          style={{ fontVariationSettings: '"wdth" var(--wdth)', fontSize: `calc(var(--measure) / ${line.em})` }}
          // Condensed before hydration: still legible if scripts are slow.
          initial={reduce ? false : ({ "--wdth": 62 } as never)}
          animate={(reduce || i !== last ? { "--wdth": 125 } : { "--wdth": [62, 125, 125, 96, 125] }) as never}
          transition={
            reduce
              ? { duration: 0 }
              : i !== last
                ? { ...SPRING, delay: 0.08 + i * 0.12 }
                : {
                    "--wdth": {
                      duration: 5,
                      times: [0, 0.12, 0.7, 0.85, 1],
                      ease: "easeInOut",
                      delay: 0.08 + i * 0.12,
                      repeat: Infinity,
                      repeatDelay: 1,
                    },
                  }
          }
        >
          {line.text}
        </motion.span>
      ))}
    </h1>
  );
}
