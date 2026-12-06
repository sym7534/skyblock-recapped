import "server-only";
import type { Metadata } from "next";
import { Story } from "@/components/story/Story";
import type { RecapError } from "@/lib/recap/types";
import { absoluteUrl, cardPath, recapPath, SITE_NAME } from "./config";
import { loadRecap, recapYear } from "./data";
import { RecapErrorState } from "./RecapErrorState";

type SearchParams = Record<string, string | string[] | undefined>;

/** `?slide=3` deep links (and visual QA) open the story on that slide. */
export function parseSlide(searchParams: SearchParams): number | undefined {
  const raw = Array.isArray(searchParams.slide) ? searchParams.slide[0] : searchParams.slide;
  if (raw === undefined) return undefined;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export async function RecapScreen({ name, profile, slide }: { name: string; profile?: string; slide?: number }) {
  const typedName = decode(name);
  const typedProfile = profile === undefined ? undefined : decode(profile);
  const result = await loadRecap(typedName, typedProfile);

  if (!result.ok) {
    return <RecapErrorState error={result.error} typedName={typedName} profile={typedProfile} />;
  }

  const { recap } = result;
  const player = recap.player.name;
  // Shared links keep the profile only when the visitor picked one; otherwise they follow the selected profile.
  const sharePath = typedProfile ? recapPath(player, recap.profile.name) : recapPath(player);

  return (
    <Story
      recap={recap}
      exitHref="/"
      shareUrl={absoluteUrl(sharePath)}
      cardUrl={cardPath(player, { profile: recap.profile.name })}
      profileHrefBase={`/u/${encodeURIComponent(player)}`}
      initialSlide={slide}
    />
  );
}

const ERROR_TITLES: Partial<Record<RecapError["code"], string>> = {
  invalid_name: "Invalid name",
  player_not_found: "Player not found",
  no_profiles: "No SkyBlock profiles",
  profile_not_found: "Profile not found",
};

export async function recapMetadata(name: string, profile?: string): Promise<Metadata> {
  const typedName = decode(name);
  const typedProfile = profile === undefined ? undefined : decode(profile);
  const result = await loadRecap(typedName, typedProfile);

  if (!result.ok && ERROR_TITLES[result.error.code]) {
    return { title: ERROR_TITLES[result.error.code], robots: { index: false } };
  }

  const player = result.ok ? result.recap.player.name : (result.error.playerName ?? typedName);
  const year = result.ok ? result.recap.meta.year : await recapYear();
  const profileName = result.ok ? result.recap.profile.name : typedProfile;
  const title = `${player}'s ${year} SkyBlock Recapped`;
  const description = `${player}'s year on Hypixel SkyBlock${profileName ? ` (${profileName} profile)` : ""}, recapped. Tap through the story, then make your own.`;
  const image = {
    url: cardPath(player, { profile: profileName, format: "wide" }),
    width: 1200,
    height: 630,
    alt: title,
  };
  const url = typedProfile ? recapPath(player, profileName) : recapPath(player);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { type: "profile", siteName: SITE_NAME, title, description, url, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
