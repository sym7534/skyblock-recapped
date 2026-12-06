import { Suspense } from "react";
import type { Metadata } from "next";
import { Story } from "@/components/story/Story";
import { buildSlides, resolveSlideIndex } from "@/components/story/plan";
import { sampleRecap } from "@/lib/recap/sample";
import { IconSheet } from "./IconSheet";
import { sparseRecap } from "./sparse";

export const metadata: Metadata = {
  title: "Story preview",
  robots: { index: false, follow: false },
};

type Search = Record<string, string | string[] | undefined>;

/**
 * Dev preview of the story on the hand-written sample.
 *   ?slide=<index | slide id>  open on a slide
 *   ?autoplay=0                hold still (visual QA)
 *   ?variant=sparse            a brand-new profile
 *   ?card=<url>&share=<url>    show the summary's image / link actions
 *   ?switcher=1                show the profile switcher
 *   ?icons=1                   the pixel icon sheet
 */
export default function PreviewPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={null}>
      <PreviewStory searchParams={searchParams} />
    </Suspense>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function PreviewStory({ searchParams }: { searchParams: Promise<Search> }) {
  const q = await searchParams;
  if (one(q.icons) === "1") return <IconSheet />;

  const recap = one(q.variant) === "sparse" ? sparseRecap : sampleRecap;
  const initialSlide = resolveSlideIndex(buildSlides(recap), one(q.slide));
  const autoPlay = one(q.autoplay) !== "0";

  return (
    <Story
      // A new query should restart the story, not keep the old position.
      key={`${one(q.variant)}:${initialSlide}:${autoPlay}`}
      recap={recap}
      initialSlide={initialSlide}
      autoPlay={autoPlay}
      exitHref="/"
      shareUrl={one(q.share)}
      cardUrl={one(q.card)}
      profileHrefBase={one(q.switcher) === "1" ? "/preview/profile" : undefined}
    />
  );
}
