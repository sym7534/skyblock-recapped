import type { CSSProperties } from "react";
import type { IconId } from "@/lib/recap/types";
import { ICON_BITMAPS } from "./pixel-icons";

type Layer = "#" | "+" | "-";

/**
 * Each colour layer becomes one path of horizontal runs, so an icon is at most
 * three elements however detailed the bitmap is. Built once per icon at module
 * load: the output is deterministic, so server and client markup match.
 */
function toPaths(rows: readonly string[]): Record<Layer, string> {
  const out: Record<Layer, string> = { "#": "", "+": "", "-": "" };
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x] as Layer | ".";
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      if (ch !== ".") out[ch] += `M${x} ${y}h${end - x}v1h-${end - x}z`;
      x = end;
    }
  });
  return out;
}

const PATHS = Object.fromEntries(
  Object.entries(ICON_BITMAPS).map(([id, rows]) => [id, toPaths(rows)]),
) as Record<IconId, Record<Layer, string>>;

export interface PixelIconProps {
  icon: IconId;
  /** CSS length; defaults to 1em so the icon tracks the surrounding type. */
  size?: number | string;
  className?: string;
  style?: CSSProperties;
  /** Second colour for details. Defaults to the palette accent. */
  tone?: string;
  /** Cut-out colour for shine and holes. Defaults to the palette background. */
  cutout?: string;
  /** Accessible name. Without it the icon is decorative. */
  title?: string;
}

export function PixelIcon({
  icon,
  size = "1em",
  className,
  style,
  tone = "var(--accent)",
  cutout = "var(--bg)",
  title,
}: PixelIconProps) {
  const paths = PATHS[icon] ?? PATHS.cube;
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      className={className}
      style={style}
      shapeRendering="crispEdges"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {paths["#"] && <path d={paths["#"]} fill="currentColor" />}
      {paths["+"] && <path d={paths["+"]} fill={tone} />}
      {paths["-"] && <path d={paths["-"]} fill={cutout} />}
    </svg>
  );
}
