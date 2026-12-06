import clsx from "clsx";

/** Archivo at its widest: headlines. */
export const WIDE = "font-display font-black [font-variation-settings:'wdth'_125]";
/** Archivo at its narrowest: big numbers. */
export const CONDENSED = "font-display font-black [font-variation-settings:'wdth'_62]";
/** Small pixel labels. */
// font-normal: Jersey 10 has one weight, and labels often sit inside semibold copy.
export const LABEL = "font-pixel font-normal uppercase tracking-wide";

export function button(variant: "primary" | "secondary" = "primary", className?: string) {
  return clsx(
    "inline-flex h-14 shrink-0 items-center justify-center gap-3 px-7 text-base uppercase select-none",
    "transition-[transform,background-color,color] duration-150 active:translate-y-0.5",
    "focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-accent",
    WIDE,
    variant === "primary"
      ? "bg-ink text-bg hover:bg-accent hover:text-bg"
      : "border-[3px] border-current text-ink hover:bg-ink hover:text-bg",
    className,
  );
}
