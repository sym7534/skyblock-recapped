import "server-only";
import { ImageResponse } from "next/og";
import type { RecapData } from "@/lib/recap/types";
import { siteHost } from "../config";
import { CARD_FONTS } from "./fonts";
import { BrandCard, CARD_SIZE, StoryCard, WideCard, type CardFormat } from "./ShareCard";

/**
 * Fetches the skin render up front so a slow or missing mc-heads response
 * drops the picture instead of failing the whole card.
 */
async function loadBody(uuid: string): Promise<string | null> {
  try {
    const res = await fetch(`https://mc-heads.net/body/${encodeURIComponent(uuid)}/600`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    return `data:image/png;base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function renderRecapCard(recap: RecapData, format: CardFormat, headers: HeadersInit) {
  const body = await loadBody(recap.player.uuid);
  const host = siteHost();
  const element =
    format === "wide" ? (
      <WideCard recap={recap} body={body} host={host} />
    ) : (
      <StoryCard recap={recap} body={body} host={host} />
    );
  return settle(new ImageResponse(element, { ...CARD_SIZE[format], fonts: CARD_FONTS }), headers);
}

/**
 * ImageResponse renders lazily while the body streams, so a Satori error would
 * surface after the 200 is sent. Rendering to bytes here lets callers catch it.
 */
async function settle(image: ImageResponse, headers: HeadersInit): Promise<Response> {
  const png = await image.arrayBuffer();
  const out = new Headers(headers);
  out.set("Content-Type", "image/png");
  return new Response(png, { status: 200, headers: out });
}

export function renderBrandCard(format: CardFormat, year: number | null, headers?: HeadersInit) {
  return new ImageResponse(<BrandCard format={format} year={year} host={siteHost()} />, {
    ...CARD_SIZE[format],
    fonts: CARD_FONTS,
    headers,
  });
}