import type { NextRequest } from "next/server";
import { getDemoRecap, getRecap } from "@/lib/recap/get-recap";
import type { RecapErrorCode, RecapResult } from "@/lib/recap/types";

const STATUS: Record<RecapErrorCode, number> = {
  invalid_name: 400,
  player_not_found: 404,
  no_profiles: 404,
  profile_not_found: 404,
  rate_limited: 429,
  // Our configuration, not the visitor's request: report the service as unavailable.
  missing_api_key: 503,
  invalid_api_key: 503,
  hypixel_unavailable: 503,
  unknown: 500,
};

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Hypixel's policy forbids proxying the Public API to third parties, and nothing in the app
 * calls this route, so production keeps it off unless the operator opts in.
 */
function debugApiEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.RECAP_DEBUG_API === "1";
}

export async function GET(request: NextRequest, ctx: RouteContext<"/api/recap/[name]">) {
  // Awaiting params first keeps the env check at request time, never in a build-time prerender.
  const { name } = await ctx.params;
  if (!debugApiEnabled()) {
    return Response.json({ ok: false, error: { code: "unknown", message: "Not found." } }, { status: 404, headers: NO_STORE });
  }

  const profile = request.nextUrl.searchParams.get("profile")?.trim() || undefined;

  let result: RecapResult;
  try {
    result = name.toLowerCase() === "demo" ? { ok: true, recap: await getDemoRecap() } : await getRecap(name, profile);
  } catch (error) {
    console.error("[api/recap] unexpected failure", error);
    result = { ok: false, error: { code: "unknown", message: "Something went wrong building this recap." } };
  }

  // A debug endpoint should never sit in a CDN.
  if (result.ok) return Response.json(result, { headers: NO_STORE });

  const headers: Record<string, string> = { ...NO_STORE };
  if (result.error.code === "rate_limited" && result.error.retryAfterSeconds) {
    headers["Retry-After"] = String(Math.ceil(result.error.retryAfterSeconds));
  }
  return Response.json(result, { status: STATUS[result.error.code] ?? 500, headers });
}
