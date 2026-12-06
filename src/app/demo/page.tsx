import { Suspense } from "react";
import type { Metadata } from "next";
import { Story } from "@/components/story/Story";
import { getDemoRecap } from "@/lib/recap/get-recap";
import { absoluteUrl, cardPath, SITE_NAME } from "@/components/site/config";
import { RecapLoader } from "@/components/site/RecapLoader";
import { parseSlide } from "@/components/site/RecapRoute";

const title = "Watch the demo";
const description = "A full SkyBlock Recapped story for a demo player. No name needed.";
const image = { url: cardPath("demo", { format: "wide" }), width: 1200, height: 630 };

export const metadata: Metadata = {
  title,
  description,
  openGraph: { siteName: SITE_NAME, title: `${title} | ${SITE_NAME}`, description, images: [image] },
  twitter: { card: "summary_large_image", title: `${title} | ${SITE_NAME}`, description, images: [image] },
};

export default function DemoPage({ searchParams }: PageProps<"/demo">) {
  return (
    <Suspense fallback={<RecapLoader label="Loading the demo" subject="the demo player's" />}>
      <DemoStory searchParams={searchParams} />
    </Suspense>
  );
}

async function DemoStory({ searchParams }: Pick<PageProps<"/demo">, "searchParams">) {
  // The recap is cached; only ?slide= is read per request.
  const [recap, query] = await Promise.all([getDemoRecap(), searchParams]);
  return (
    <Story
      recap={recap}
      exitHref="/"
      shareUrl={absoluteUrl("/demo")}
      cardUrl={cardPath("demo")}
      initialSlide={parseSlide(query)}
    />
  );
}
