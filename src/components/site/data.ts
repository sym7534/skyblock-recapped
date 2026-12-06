import "server-only";
import { cache } from "react";
import { cacheLife } from "next/cache";
import { getRecap, getRecapYear } from "@/lib/recap/get-recap";

// generateMetadata and the page both ask for the same recap; one Hypixel round per request.
export const loadRecap = cache((name: string, profile?: string) => getRecap(name, profile));

// getRecapYear reads the clock, which a prerendered page may only do inside a cache scope.
export async function recapYear(): Promise<number> {
  "use cache";
  cacheLife("hours");
  return getRecapYear();
}
