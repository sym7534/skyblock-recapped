"use client";

import type { ReactNode } from "react";
import type { RecapData } from "@/lib/recap/types";
import type { SlideId } from "../plan";
import { IntroSlide, JourneySlide, LevelSlide, SkillsSlide, TopSkillSlide } from "./opening";
import { CollectionsSlide, CombatSlide, DungeonsSlide, NemesisSlide, SlayersSlide } from "./combat";
import { BeyondSlide, EventsSlide, FarmingSlide, FishingSlide, MiningSlide, MuseumSlide, PetsSlide } from "./world";
import { AuctionsSlide, PurchasesSlide, WealthSlide } from "./economy";
import { ByMonthSlide, FunFactsSlide, MilestonesSlide, MomentsSlide, ProgressSlide } from "./year";
import { PersonaSlide } from "./persona";
import { SummarySlide } from "./summary";

const SLIDES: Record<SlideId, (props: { recap: RecapData }) => ReactNode> = {
  intro: IntroSlide,
  journey: JourneySlide,
  level: LevelSlide,
  skills: SkillsSlide,
  "top-skill": TopSkillSlide,
  collections: CollectionsSlide,
  combat: CombatSlide,
  nemesis: NemesisSlide,
  slayers: SlayersSlide,
  dungeons: DungeonsSlide,
  mining: MiningSlide,
  farming: FarmingSlide,
  fishing: FishingSlide,
  pets: PetsSlide,
  events: EventsSlide,
  beyond: BeyondSlide,
  museum: MuseumSlide,
  wealth: WealthSlide,
  purchases: PurchasesSlide,
  auctions: AuctionsSlide,
  "by-month": ByMonthSlide,
  moments: MomentsSlide,
  "fun-facts": FunFactsSlide,
  milestones: MilestonesSlide,
  progress: ProgressSlide,
  persona: PersonaSlide,
  summary: SummarySlide,
};

export function SlideContent({ id, recap }: { id: SlideId; recap: RecapData }) {
  const Comp = SLIDES[id];
  return <Comp recap={recap} />;
}
