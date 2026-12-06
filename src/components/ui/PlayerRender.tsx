"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

export interface PlayerRenderProps {
  uuid: string;
  name: string;
  variant?: "body" | "head";
  /** Rendered width in CSS px, or any CSS length. The body is 2.4x as tall as it is wide. */
  size?: number | string;
  /** Pixel width requested from mc-heads. Defaults from `size` when it is a number. */
  resolution?: number;
  className?: string;
  /** Load eagerly (the hero render on the first slide). */
  priority?: boolean;
}

/** mc-heads body renders come back 240 x 576 for a width of 240. */
const BODY_RATIO = 2.4;

export function playerRenderUrl(uuid: string, variant: "body" | "head", px: number): string {
  const kind = variant === "body" ? "body" : "avatar";
  return `https://mc-heads.net/${kind}/${encodeURIComponent(uuid)}/${Math.round(px)}`;
}

export function PlayerRender({
  uuid,
  name,
  variant = "body",
  size = variant === "body" ? 160 : 32,
  resolution,
  className,
  priority = false,
}: PlayerRenderProps) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // An image that already failed before hydration never fires onError, so look once.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  const width = typeof size === "number" ? `${size}px` : size;
  const px = resolution ?? (typeof size === "number" ? Math.min(512, Math.ceil(size * 2)) : variant === "body" ? 300 : 64);
  const label = variant === "body" ? `${name}'s skin` : `${name}'s head`;

  const boxStyle = {
    width,
    aspectRatio: variant === "body" ? `1 / ${BODY_RATIO}` : "1 / 1",
  };

  if (failed) {
    return (
      <span role="img" aria-label={label} className={clsx("inline-block shrink-0", className)} style={boxStyle}>
        {variant === "body" ? <BodySilhouette /> : <HeadSilhouette />}
      </span>
    );
  }

  return (
    // Remote, per-player renders: the image optimizer adds nothing here and next.config is not ours to extend.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src={playerRenderUrl(uuid, variant, px)}
      alt={label}
      width={px}
      height={variant === "body" ? Math.round(px * BODY_RATIO) : px}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={clsx("block shrink-0 select-none", className)}
      style={{
        ...boxStyle,
        height: "auto",
        imageRendering: variant === "head" ? "pixelated" : undefined,
      }}
    />
  );
}

/* Drawn stand-ins in the current palette, shown when mc-heads is unreachable. */

const HEAD_ROWS = [
  "########",
  "########",
  "#++++++#",
  "++++++++",
  "+-#++#-+",
  "++++++++",
  "+++##+++",
  "++++++++",
];

const BODY_ROWS = [
  "....########....",
  "....########....",
  "....#++++++#....",
  "....++++++++....",
  "....+-#++#-+....",
  "....++++++++....",
  "....+++##+++....",
  "....++++++++....",
  "########++######",
  "################",
  "################",
  "################",
  "################",
  "################",
  "################",
  "################",
  "++++########++++",
  "++++########++++",
  "++++########++++",
  "++++########++++",
  "....--------....",
  "....--------....",
  "....--------....",
  "....--------....",
  "....----.----...",
  "....----.----...",
  "....----.----...",
  "....----.----...",
  "....###..###....",
  "....###..###....",
  "....####.####...",
  "....####.####...",
];

function Bitmap({ rows }: { rows: string[] }) {
  const w = rows[0].length;
  const h = rows.length;
  const cells: { x: number; y: number; ch: string }[] = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== "." && cells.push({ x, y, ch })));
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" shapeRendering="crispEdges" aria-hidden="true">
      {cells.map(({ x, y, ch }) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={1}
          height={1}
          fill={ch === "#" ? "currentColor" : ch === "+" ? "var(--accent)" : "var(--accent-2)"}
        />
      ))}
    </svg>
  );
}

function HeadSilhouette() {
  return <Bitmap rows={HEAD_ROWS} />;
}

function BodySilhouette() {
  return (
    <span className="flex h-full w-full items-end">
      <span className="block w-full" style={{ aspectRatio: "16 / 32" }}>
        <Bitmap rows={BODY_ROWS} />
      </span>
    </span>
  );
}
