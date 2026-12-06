"use client";

/**
 * The full-screen story player.
 * STUB - replaced by the story implementation. Props are the contract.
 */
import type { RecapData } from "@/lib/recap/types";

export interface StoryProps {
  recap: RecapData;
  /** Where the close button goes. Defaults to "/". */
  exitHref?: string;
  /** Absolute URL of this recap, for the share / copy-link actions. */
  shareUrl?: string;
  /** URL of the PNG summary card (9:16), for the download / share-image actions. */
  cardUrl?: string;
  /**
   * Base path for switching profile: the switcher links to `${profileHrefBase}/${profile.name}`.
   * Omit to hide the switcher (demo).
   */
  profileHrefBase?: string;
  /** Slide index to open on (clamped). Used by deep links and visual QA. Defaults to 0. */
  initialSlide?: number;
  /** Auto-advance through slides. Defaults to true. */
  autoPlay?: boolean;
}

export function Story({ recap }: StoryProps) {
  return <pre>{JSON.stringify(recap.player, null, 2)}</pre>;
}
