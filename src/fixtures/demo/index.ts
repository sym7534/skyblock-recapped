/**
 * The built-in demo player: synthetic raw API responses for a fictional account.
 * The files beside this one double as documentation of the raw response shapes.
 */
import collectionsResource from "@/data/hypixel/collections.json";
import skillsResource from "@/data/hypixel/skills.json";
import type { RecapInput } from "@/lib/recap/types";
import { demoAuctionHistory } from "./auctions";
import { DEMO_UUID, MANGO_ID, demoProfilesResponse } from "./profiles";
import { demoBingoResponse, demoGardenResponse, demoMuseumResponse, demoPlayerResponse } from "./responses";

export const DEMO_NOW = Date.UTC(2026, 11, 6, 18, 0, 0);

/**
 * A complete, deterministic RecapInput (fixed `year` and `now`, bundled resources),
 * so the demo recap is identical on every render and needs no network.
 */
export function getDemoInput(): RecapInput {
  return {
    year: 2026,
    now: DEMO_NOW,
    demo: true,
    player: { uuid: DEMO_UUID, name: "RecappedDemo" },
    profileId: MANGO_ID,
    hypixel: {
      profiles: demoProfilesResponse,
      player: demoPlayerResponse,
      museum: demoMuseumResponse,
      garden: demoGardenResponse,
      bingo: demoBingoResponse,
    },
    resources: { skills: skillsResource, collections: collectionsResource },
    auctionHistory: demoAuctionHistory,
  };
}
