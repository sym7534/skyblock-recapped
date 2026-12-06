import clsx from "clsx";
import styles from "./site.module.css";

/* Blocky decoration drawn in currentColor, so a text-* class picks the colour. */

interface ShapeProps {
  className?: string;
}

function runsToPath(cells: [number, number][]): string {
  return cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("");
}

/** A staircase rising to the right, `steps` blocks wide and tall. */
export function Stairs({ steps = 4, flip = false, className }: ShapeProps & { steps?: number; flip?: boolean }) {
  const cells: [number, number][] = [];
  for (let col = 0; col < steps; col++) {
    for (let row = steps - 1 - col; row < steps; row++) cells.push([flip ? steps - 1 - col : col, row]);
  }
  return (
    <svg viewBox={`0 0 ${steps} ${steps}`} className={className} shapeRendering="crispEdges" aria-hidden="true">
      <path d={runsToPath(cells)} fill="currentColor" />
    </svg>
  );
}

/** Checkerboard dither, `cols` x `rows` cells. */
export function Dither({ cols = 16, rows = 2, className }: ShapeProps & { cols?: number; rows?: number }) {
  const cells: [number, number][] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if ((x + y) % 2 === 0) cells.push([x, y]);
  return (
    <svg
      viewBox={`0 0 ${cols} ${rows}`}
      className={className}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d={runsToPath(cells)} fill="currentColor" />
    </svg>
  );
}

/** A chunky quarter ring of blocks, radius `r`, `thickness` blocks thick. */
export function PixelArc({ r = 10, thickness = 3, className }: ShapeProps & { r?: number; thickness?: number }) {
  const cells: [number, number][] = [];
  for (let y = 0; y < r; y++) {
    for (let x = 0; x < r; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5);
      if (d <= r && d > r - thickness) cells.push([x, r - 1 - y]);
    }
  }
  return (
    <svg viewBox={`0 0 ${r} ${r}`} className={className} shapeRendering="crispEdges" aria-hidden="true">
      <path d={runsToPath(cells)} fill="currentColor" />
    </svg>
  );
}

/** A column of blocks that stack up one by one on stepped timing, then reset. */
export function BuildingBlocks({ count = 5, className }: ShapeProps & { count?: number }) {
  return (
    <div className={clsx("flex flex-col-reverse gap-1", styles.build, className)} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="block aspect-square w-full"
          style={{ animationDelay: `${i * 0.18}s`, backgroundColor: i % 2 ? "var(--accent)" : "var(--accent-2)" }}
        />
      ))}
    </div>
  );
}
