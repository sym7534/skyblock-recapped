/*
 * Voxel-flavoured decoration: stair steps, dithers, pixel arcs, cubes.
 * Everything is flat squares in palette colours, drawn as SVG so it scales with
 * the container. Animation hooks are CSS classes from globals.css
 * (`blk-build`, `blk-drift`...) that move on steps(), never on smooth easing.
 */
import type { CSSProperties } from "react";
import clsx from "clsx";

/** Small deterministic PRNG (mulberry32), so decoration varies per player without hydration drift. */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a over a string, for turning a uuid into a seed. */
export function hashSeed(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

type Corner = "tl" | "tr" | "bl" | "br";

interface DecoProps {
  className?: string;
  style?: CSSProperties;
  /** Fill colour; any CSS colour. Defaults to the palette accent. */
  color?: string;
}

/**
 * A staircase of squares rising toward one corner. Columns build in one after
 * another on a stepped clock when the parent has `.is-live`.
 */
export function StairSteps({
  steps = 6,
  corner = "br",
  className,
  style,
  color = "var(--accent)",
}: DecoProps & { steps?: number; corner?: Corner }) {
  const flipX = corner === "tl" || corner === "bl";
  const flipY = corner === "tl" || corner === "tr";
  return (
    <svg
      viewBox={`0 0 ${steps} ${steps}`}
      className={clsx("block", className)}
      style={{ ...style, transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})` }}
      shapeRendering="crispEdges"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      {Array.from({ length: steps }, (_, i) => (
        <rect
          key={i}
          className="blk-rise"
          style={{ "--i": i } as CSSProperties}
          x={i}
          y={steps - (i + 1)}
          width={1}
          height={i + 1}
          fill={color}
        />
      ))}
    </svg>
  );
}

/** 4x4 Bayer matrix: ordered-dither thresholds, the classic 8-bit way to fade. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/**
 * A field of squares that thins out along one direction with an ordered dither
 * instead of a gradient.
 */
export function DitherFade({
  cols = 16,
  rows = 6,
  from = "bottom",
  className,
  style,
  color = "var(--ink)",
}: DecoProps & { cols?: number; rows?: number; from?: "top" | "bottom" | "left" | "right" }) {
  const cells: string[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const t =
        from === "bottom"
          ? (y + 0.5) / rows
          : from === "top"
            ? 1 - (y + 0.5) / rows
            : from === "right"
              ? (x + 0.5) / cols
              : 1 - (x + 0.5) / cols;
      if (t > BAYER[(y % 4) * 4 + (x % 4)]) cells.push(`M${x} ${y}h1v1h-1z`);
    }
  }
  return (
    <svg
      viewBox={`0 0 ${cols} ${rows}`}
      className={clsx("block", className)}
      style={style}
      shapeRendering="crispEdges"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={cells.join("")} fill={color} />
    </svg>
  );
}

/** A plain checkerboard strip. */
export function Checker({
  cols = 12,
  rows = 2,
  className,
  style,
  color = "var(--ink)",
}: DecoProps & { cols?: number; rows?: number }) {
  let d = "";
  for (let y = 0; y < rows; y++) for (let x = (y % 2); x < cols; x += 2) d += `M${x} ${y}h1v1h-1z`;
  return (
    <svg
      viewBox={`0 0 ${cols} ${rows}`}
      className={clsx("block", className)}
      style={style}
      shapeRendering="crispEdges"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={d} fill={color} />
    </svg>
  );
}

/**
 * A chunky ring rasterised onto a grid: a pixel-art arc. `sweep` is the
 * fraction of a full circle drawn, starting at 12 o'clock and going clockwise.
 */
export function PixelArc({
  size = 21,
  thickness = 3,
  sweep = 1,
  className,
  style,
  color = "var(--accent)",
  trackColor,
}: DecoProps & { size?: number; thickness?: number; sweep?: number; trackColor?: string }) {
  const c = size / 2;
  const outer = size / 2;
  const inner = outer - thickness;
  let on = "";
  let off = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const r = Math.hypot(dx, dy);
      if (r > outer || r < inner) continue;
      // Angle from 12 o'clock, clockwise, 0..1.
      const a = (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1;
      const cell = `M${x} ${y}h1v1h-1z`;
      if (a <= sweep) on += cell;
      else off += cell;
    }
  }
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={clsx("block", className)}
      style={style}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {trackColor && off && <path d={off} fill={trackColor} />}
      <path d={on} fill={color} />
    </svg>
  );
}

/**
 * Isometric cubes stacked in a little pyramid. Faces are three flat palette
 * colours, no shading ramps.
 */
export function CubeStack({
  layout = [[0, 0], [1, 0], [0, 1]],
  className,
  style,
  top = "var(--accent)",
  left = "var(--ink)",
  right = "var(--accent-2)",
}: {
  /** [column, height] pairs on an isometric row; height 0 is the ground. */
  layout?: [number, number][];
  className?: string;
  style?: CSSProperties;
  top?: string;
  left?: string;
  right?: string;
}) {
  // A unit cube is 2 wide and 2 tall: a 1-tall top diamond over 1-tall sides, so each level adds 1.
  const cols = Math.max(...layout.map(([x]) => x)) + 1;
  const height = Math.max(...layout.map(([, h]) => h)) + 1;
  const w = cols * 2;
  const h = height + 1;
  const sorted = [...layout].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={clsx("block", className)}
      style={style}
      aria-hidden="true"
    >
      {sorted.map(([x, z], i) => {
        const ox = x * 2;
        const oy = h - 2 - z;
        return (
          <g key={`${x}-${z}`} className="blk-drop" style={{ "--i": i } as CSSProperties}>
            <polygon points={`${ox},${oy + 0.5} ${ox + 1},${oy} ${ox + 2},${oy + 0.5} ${ox + 1},${oy + 1}`} fill={top} />
            <polygon points={`${ox},${oy + 0.5} ${ox + 1},${oy + 1} ${ox + 1},${oy + 2} ${ox},${oy + 1.5}`} fill={left} />
            <polygon
              points={`${ox + 1},${oy + 1} ${ox + 2},${oy + 0.5} ${ox + 2},${oy + 1.5} ${ox + 1},${oy + 2}`}
              fill={right}
            />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * A row of squares of varying heights, like a pixel skyline. Heights come from
 * the seed so every player gets their own silhouette.
 */
export function BlockSkyline({
  cols = 18,
  maxHeight = 5,
  seed = 1,
  className,
  style,
  color = "var(--accent)",
}: DecoProps & { cols?: number; maxHeight?: number; seed?: number }) {
  const rand = seededRandom(seed);
  let d = "";
  for (let x = 0; x < cols; x++) {
    const hgt = 1 + Math.floor(rand() * maxHeight);
    d += `M${x} ${maxHeight - hgt}h1v${hgt}h-1z`;
  }
  return (
    <svg
      viewBox={`0 0 ${cols} ${maxHeight}`}
      className={clsx("block", className)}
      style={style}
      shapeRendering="crispEdges"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={d} fill={color} />
    </svg>
  );
}
