export const SITE_NAME = "SkyBlock Recapped";
export const SITE_DESCRIPTION =
  "Your year on Hypixel SkyBlock, recapped: type a Minecraft name and watch the story.";

/** Mirrors the server rule for names typed by visitors. */
export const NAME_PATTERN = /^[A-Za-z0-9_]{1,16}$/;

export function isValidName(value: string): boolean {
  return NAME_PATTERN.test(value);
}

/** Absolute origin for links that leave the site (share URLs, OG tags). No trailing slash. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}

export function absoluteUrl(path: string): string {
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Host shown on the share card footer, e.g. "skyblockrecapped.com". */
export function siteHost(): string {
  return siteUrl().replace(/^https?:\/\//, "");
}

export function recapPath(name: string, profile?: string): string {
  const base = `/u/${encodeURIComponent(name)}`;
  return profile ? `${base}/${encodeURIComponent(profile)}` : base;
}

export function cardPath(name: string, opts: { profile?: string; format?: "story" | "wide" } = {}): string {
  const query = new URLSearchParams();
  if (opts.profile) query.set("profile", opts.profile);
  if (opts.format && opts.format !== "story") query.set("format", opts.format);
  const qs = query.toString();
  return `/api/card/${encodeURIComponent(name)}${qs ? `?${qs}` : ""}`;
}
