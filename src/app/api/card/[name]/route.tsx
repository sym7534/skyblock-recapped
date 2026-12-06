import type { NextRequest } from "next/server";
import { getDemoRecap, getRecap } from "@/lib/recap/get-recap";
import type { RecapData } from "@/lib/recap/types";
import { recapYear } from "@/components/site/data";
import { renderBrandCard, renderRecapCard } from "@/components/site/card/render";
import type { CardFormat } from "@/components/site/card/ShareCard";

const CACHE_DEMO = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";
const CACHE_RECAP = "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400";
// Short, so a card that failed during an outage or before the key is live heals quickly.
const CACHE_FALLBACK = "public, max-age=60, s-maxage=300";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/card/[name]">) {
  const { name } = await ctx.params;
  const query = request.nextUrl.searchParams;
  const format: CardFormat = query.get("format") === "wide" ? "wide" : "story";
  const profile = query.get("profile")?.trim() || undefined;
  const isDemo = name.toLowerCase() === "demo";

  let recap: RecapData | null = null;
  try {
    if (isDemo) {
      recap = await getDemoRecap();
    } else {
      const result = await getRecap(name, profile);
      if (result.ok) recap = result.recap;
    }
    if (recap) {
      return await renderRecapCard(recap, format, { "Cache-Control": isDemo ? CACHE_DEMO : CACHE_RECAP });
    }
  } catch (error) {
    // A shared link must never show a broken image; log and fall through to the branded card.
    console.error("[card] render failed", error);
  }

  let year: number | null = recap?.meta.year ?? null;
  if (year === null) {
    try {
      year = await recapYear();
    } catch {
      year = null;
    }
  }
  return renderBrandCard(format, year, { "Cache-Control": CACHE_FALLBACK });
}
