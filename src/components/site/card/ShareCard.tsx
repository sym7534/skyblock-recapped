/* eslint-disable @next/next/no-img-element -- Satori renders plain <img>, not next/image. */
import type { CSSProperties } from "react";
import type { RecapData } from "@/lib/recap/types";
import { formatCoins, formatCompact, formatInt } from "@/lib/format";

// Satori has no CSS variables, so the palette from globals.css is repeated here.
export const C = {
  void: "#0d0b14",
  bone: "#f5f0e6",
  lime: "#b8ff2c",
  violet: "#6a2bff",
  gold: "#ffc61a",
  ember: "#e3173e",
  aqua: "#1fd6c1",
  pink: "#ff4d8d",
  ocean: "#1f4bff",
} as const;

export type CardFormat = "story" | "wide";

export const CARD_SIZE: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  wide: { width: 1200, height: 630 },
};

/** mc-heads body renders are 600 x 1441. */
const BODY_RATIO = 600 / 1441;

interface Stat {
  label: string;
  value: string;
  sub?: string;
}

const GAME_MODE_LABEL: Record<RecapData["profile"]["gameMode"], string | null> = {
  normal: null,
  ironman: "Ironman",
  stranded: "Stranded",
  bingo: "Bingo",
};

/** Headline stats in priority order; only what the recap actually has. */
export function pickStats(recap: RecapData): Stat[] {
  const stats: Stat[] = [];
  if (recap.level) stats.push({ label: "SkyBlock level", value: formatInt(recap.level.level) });
  if (recap.skills) {
    stats.push({ label: "Skill average", value: recap.skills.average.toFixed(1) });
    stats.push({ label: "Top skill", value: String(recap.skills.top.level), sub: recap.skills.top.name });
  }
  if (recap.dungeons) {
    stats.push({
      label: "Catacombs",
      value: String(recap.dungeons.catacombsLevel),
      sub: recap.dungeons.highestFloor ? `Up to ${recap.dungeons.highestFloor}` : undefined,
    });
  }
  const buy = recap.auctions.year?.topPurchases[0];
  if (buy) {
    stats.push({ label: `Biggest buy of ${recap.meta.year}`, value: formatCoins(buy.price), sub: buy.itemName });
  }
  const collection = recap.collections?.top[0];
  if (collection) {
    stats.push({ label: "Top collection", value: formatCompact(collection.amount), sub: collection.name });
  }
  if (recap.slayers) {
    stats.push({ label: "Slayer bosses", value: formatInt(recap.slayers.totalKills), sub: recap.slayers.top.name });
  }
  if (recap.pets && recap.pets.count > 0) {
    stats.push({ label: "Pets", value: formatInt(recap.pets.count), sub: recap.pets.top[0]?.name });
  }
  return stats;
}

const ACCENTS = [C.lime, C.gold, C.pink, C.aqua, C.violet, C.ember];

function profileLine(recap: RecapData): string {
  const parts = [`${recap.profile.name} profile`];
  const mode = GAME_MODE_LABEL[recap.profile.gameMode];
  if (mode) parts.push(mode);
  if (recap.profile.memberCount > 1) parts.push(`${recap.profile.memberCount}-player co-op`);
  return parts.join("  /  ");
}

/** Font size that keeps a name of `length` characters inside `width` pixels. */
function fit(length: number, width: number, max: number, em = 0.8): number {
  return Math.min(max, Math.floor(width / Math.max(1, length) / em));
}

function Squares({ items }: { items: [x: number, y: number, size: number, color: string][] }) {
  return (
    <>
      {items.map(([x, y, size, color], i) => (
        <div
          key={i}
          style={{ position: "absolute", left: x, top: y, width: size, height: size, backgroundColor: color }}
        />
      ))}
    </>
  );
}

/** A staircase of squares climbing left to right from (x, bottom). */
function stairs(x: number, bottom: number, step: number, count: number, color: string) {
  const out: [number, number, number, string][] = [];
  for (let col = 0; col < count; col++) {
    for (let row = 0; row <= count - 1 - col; row++) {
      out.push([x + col * step, bottom - (row + 1) * step, step, color]);
    }
  }
  return out;
}

/** A checkerboard dither strip: alternate squares along a row, two rows deep. */
function dither(x: number, y: number, step: number, cols: number, color: string) {
  const out: [number, number, number, string][] = [];
  for (let col = 0; col < cols; col++) {
    out.push([x + col * step, y + (col % 2) * step, step, color]);
  }
  return out;
}

/** Jersey 10 runs smaller than the label sizes were designed for; Satori has no size-adjust. */
const LABEL_SCALE = 1.2;

function PixelLabel({ children, style }: { children: string; style: CSSProperties & { fontSize: number } }) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: "Jersey 10",
        fontWeight: 400,
        textTransform: "uppercase",
        lineHeight: 1,
        ...style,
        fontSize: Math.round(style.fontSize * LABEL_SCALE),
      }}
    >
      {children}
    </div>
  );
}

function StatTile({ stat, accent, size }: { stat: Stat; accent: string; size: "story" | "wide" }) {
  const big = size === "story";
  const valueSize = big ? fit(stat.value.length, 430, 80, 0.62) : fit(stat.value.length, 300, 52, 0.62);
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "50%", paddingRight: big ? 32 : 20, marginBottom: big ? 34 : 22 }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <div style={{ width: big ? 18 : 12, height: big ? 18 : 12, backgroundColor: accent, marginRight: big ? 14 : 10 }} />
        <PixelLabel style={{ fontSize: big ? 26 : 18, color: accent }}>{stat.label}</PixelLabel>
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "Archivo",
          fontWeight: 800,
          fontSize: valueSize,
          lineHeight: 1,
          marginTop: big ? 12 : 6,
          color: C.bone,
          letterSpacing: -1,
        }}
      >
        {stat.value}
      </div>
      {stat.sub ? (
        <div
          style={{
            display: "flex",
            fontFamily: "Archivo",
            fontWeight: 800,
            fontSize: big ? 30 : 18,
            marginTop: big ? 8 : 4,
            color: C.bone,
            opacity: 0.62,
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {stat.sub}
        </div>
      ) : null}
    </div>
  );
}

function Body({ src, height }: { src: string | null; height: number }) {
  if (!src) return null;
  return <img src={src} width={Math.round(height * BODY_RATIO)} height={height} alt="" />;
}

export function StoryCard({ recap, body, host }: { recap: RecapData; body: string | null; host: string }) {
  const { width, height } = CARD_SIZE.story;
  const stats = pickStats(recap).slice(0, 6);
  const name = recap.player.name;
  const fieldTop = 128;
  const fieldHeight = 820;
  const bodyHeight = 740;

  return (
    <div style={{ display: "flex", flexDirection: "column", width, height, backgroundColor: C.void, color: C.bone, position: "relative", fontFamily: "Archivo" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: fieldTop, padding: "0 72px" }}>
        <PixelLabel style={{ fontSize: 34, color: C.bone }}>SkyBlock Recapped</PixelLabel>
        <PixelLabel style={{ fontSize: 34, color: C.void, backgroundColor: C.lime, padding: "6px 18px" }}>
          {String(recap.meta.year)}
        </PixelLabel>
      </div>

      <div style={{ display: "flex", position: "relative", height: fieldHeight, backgroundColor: C.lime, overflow: "hidden" }}>
        <Squares items={dither(0, 0, 24, 45, C.void)} />
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 72, top: 92, color: C.void }}>
          <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: 250, lineHeight: 0.86, letterSpacing: -8 }}>
            {String(recap.meta.year)}
          </div>
          <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: 92, lineHeight: 1, marginTop: 18, letterSpacing: -2 }}>
            RECAPPED
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 72, bottom: 150, backgroundColor: C.void, padding: "22px 28px 26px", maxWidth: 600 }}>
          <PixelLabel style={{ fontSize: 24, color: C.lime }}>You played like</PixelLabel>
          <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: fit(recap.persona.title.length, 540, 60, 0.74), lineHeight: 1.05, marginTop: 8, color: C.bone }}>
            {recap.persona.title}
          </div>
        </div>
        <div style={{ display: "flex", position: "absolute", right: 36, bottom: 0 }}>
          <Body src={body} height={bodyHeight} />
        </div>
        <Squares items={stairs(0, fieldHeight, 40, 3, C.void)} />
        <Squares items={[[width - 80, fieldHeight - 40, 40, C.void], [width - 40, fieldHeight - 80, 40, C.void], [width - 40, fieldHeight - 40, 40, C.void]]} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", padding: "48px 72px 0", flexGrow: 1 }}>
        <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: fit(name.length, 936, 128), lineHeight: 1, letterSpacing: -2 }}>
          {name}
        </div>
        <PixelLabel style={{ fontSize: 30, color: C.lime, marginTop: 14 }}>{profileLine(recap)}</PixelLabel>
        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 48 }}>
          {stats.map((stat, i) => (
            <StatTile key={stat.label} stat={stat} accent={ACCENTS[i % ACCENTS.length]} size="story" />
          ))}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: "0 72px 64px" }}>
        <PixelLabel style={{ fontSize: 30, color: C.bone }}>{host}</PixelLabel>
        <div style={{ display: "flex" }}>
          {[C.lime, C.gold, C.pink, C.aqua].map((c, i) => (
            <div key={c} style={{ width: 24, height: 24 * (i + 1), backgroundColor: c, marginLeft: 8 }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function WideCard({ recap, body, host }: { recap: RecapData; body: string | null; host: string }) {
  const { width, height } = CARD_SIZE.wide;
  const stats = pickStats(recap).slice(0, 4);
  const name = recap.player.name;
  const fieldWidth = 400;

  return (
    <div style={{ display: "flex", width, height, backgroundColor: C.void, color: C.bone, fontFamily: "Archivo" }}>
      <div style={{ display: "flex", position: "relative", width: fieldWidth, height, backgroundColor: C.lime, overflow: "hidden" }}>
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 36, top: 34, color: C.void }}>
          <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: 112, lineHeight: 0.9, letterSpacing: -4 }}>
            {String(recap.meta.year)}
          </div>
          <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: 42, lineHeight: 1, marginTop: 8 }}>RECAPPED</div>
        </div>
        <div style={{ display: "flex", position: "absolute", right: 28, bottom: 0 }}>
          <Body src={body} height={430} />
        </div>
        <Squares items={stairs(0, height, 30, 3, C.void)} />
        <Squares items={dither(fieldWidth - 24, 0, 12, 2, C.void).concat([[fieldWidth - 12, 24, 12, C.void]])} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, padding: "40px 52px 36px 52px", width: width - fieldWidth }}>
        <PixelLabel style={{ fontSize: 22, color: C.lime }}>SkyBlock Recapped</PixelLabel>
        <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: fit(name.length, 690, 88), lineHeight: 1, marginTop: 10, letterSpacing: -1 }}>
          {name}
        </div>
        <PixelLabel style={{ fontSize: 20, color: C.bone, opacity: 0.7, marginTop: 10 }}>{profileLine(recap)}</PixelLabel>
        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 28 }}>
          {stats.map((stat, i) => (
            <StatTile key={stat.label} stat={stat} accent={ACCENTS[i % ACCENTS.length]} size="wide" />
          ))}
        </div>
        <div style={{ display: "flex", flexGrow: 1 }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", backgroundColor: C.violet, padding: "8px 16px", fontFamily: "Archivo Black", fontSize: 26 }}>
            {recap.persona.title}
          </div>
          <PixelLabel style={{ fontSize: 20, color: C.bone }}>{host}</PixelLabel>
        </div>
      </div>
    </div>
  );
}

/** Shown for the site default image and whenever a recap cannot be built. */
export function BrandCard({ format, year, host }: { format: CardFormat; year: number | null; host: string }) {
  const { width, height } = CARD_SIZE[format];
  const story = format === "story";
  const step = story ? 48 : 30;
  const fieldHeight = story ? 1080 : height;
  const fieldWidth = story ? width : 700;

  return (
    <div style={{ display: "flex", flexDirection: story ? "column" : "row", width, height, backgroundColor: C.void, color: C.bone, fontFamily: "Archivo" }}>
      <div style={{ display: "flex", position: "relative", width: fieldWidth, height: fieldHeight, backgroundColor: C.lime, overflow: "hidden" }}>
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: story ? 72 : 48, top: story ? 120 : 52, color: C.void }}>
          <PixelLabel style={{ fontSize: story ? 40 : 24 }}>{year ? `The ${year} edition` : "Year in review"}</PixelLabel>
          <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: story ? 196 : 112, lineHeight: 0.92, marginTop: story ? 36 : 18, letterSpacing: story ? -6 : -3 }}>
            SKY
          </div>
          <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: story ? 196 : 112, lineHeight: 0.92, letterSpacing: story ? -6 : -3 }}>
            BLOCK
          </div>
          <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: story ? 150 : 84, lineHeight: 0.92, marginTop: story ? 18 : 10, color: C.violet, letterSpacing: story ? -4 : -2 }}>
            RECAPPED
          </div>
        </div>
        <Squares items={stairs(fieldWidth - step * 5, fieldHeight, step, 5, C.void)} />
        <Squares items={dither(0, 0, step / 2, Math.ceil(fieldWidth / (step / 2)), C.void)} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flexGrow: 1, width: story ? width : width - fieldWidth, padding: story ? "72px" : "52px 44px" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: story ? 76 : 40, lineHeight: 1.04 }}>
            Your year on SkyBlock.
          </div>
          <div style={{ display: "flex", fontFamily: "Archivo Black", fontSize: story ? 76 : 40, lineHeight: 1.04, color: C.lime }}>
            Recapped.
          </div>
          <div style={{ display: "flex", fontFamily: "Archivo", fontWeight: 800, fontSize: story ? 34 : 20, marginTop: story ? 32 : 18, opacity: 0.7 }}>
            Type a Minecraft name. Watch the story. Share the card.
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <PixelLabel style={{ fontSize: story ? 32 : 20 }}>{host}</PixelLabel>
          <div style={{ display: "flex" }}>
            {[C.gold, C.pink, C.aqua].map((c, i) => (
              <div key={c} style={{ width: story ? 24 : 14, height: (story ? 24 : 14) * (i + 1), backgroundColor: c, marginLeft: story ? 8 : 5 }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
