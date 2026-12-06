import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import type { PaletteName } from "@/components/ui/palettes";
import { isSnapshotStoreConfigured } from "@/lib/snapshots/store";
import { recapYear } from "@/components/site/data";
import { Dither, Stairs } from "@/components/site/PixelShapes";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { button, LABEL, WIDE } from "@/components/site/styles";

export const metadata: Metadata = {
  title: "About",
  description: "What SkyBlock Recapped is, where its data comes from, and how to hide yours.",
};

function Block({ palette, label, title, children }: { palette: PaletteName; label: string; title: string; children: ReactNode }) {
  return (
    <section data-palette={palette} className="bg-bg text-ink">
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-16 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:py-24">
        <div>
          <p className={clsx(LABEL, "mb-3 text-sm text-accent")}>{label}</p>
          <h2 className={clsx(WIDE, "text-[clamp(2rem,5vw,3.75rem)] leading-[0.92] uppercase")}>{title}</h2>
        </div>
        <div className="max-w-2xl space-y-4 text-lg leading-relaxed font-medium [&_a]:underline [&_a]:underline-offset-4">
          {children}
        </div>
      </div>
    </section>
  );
}

export default async function AboutPage() {
  const year = await recapYear();
  // Describes what this deployment actually stores (env is fixed per deploy, so the prerender is accurate).
  const snapshots = isSnapshotStoreConfigured();

  return (
    <>
      <main>
        <section data-palette="void" className="relative overflow-hidden bg-bg text-ink">
          <Dither cols={48} rows={2} className="h-4 w-full text-accent sm:h-5" />
          <SiteHeader />
          <div className="relative z-10 mx-auto max-w-7xl px-5 pt-10 pb-24 sm:px-8 lg:pb-32">
            <p className={clsx(LABEL, "mb-4 text-sm text-accent")}>About</p>
            <h1 className={clsx(WIDE, "max-w-5xl text-[clamp(2rem,8.6vw,7rem)] [overflow-wrap:anywhere] leading-[0.88] uppercase")}>
              A year in review for your island.
            </h1>
            <p className="mt-8 max-w-2xl text-xl leading-snug font-semibold">
              SkyBlock Recapped turns a player&apos;s public Hypixel SkyBlock data into a short story of animated slides,
              then a card you can post. It is a fan project.
            </p>
          </div>
          <Stairs steps={6} className="absolute right-0 bottom-0 h-32 w-32 text-accent-2 sm:h-44 sm:w-44" />
        </section>

        <Block palette="lime" label="Sources" title="Where the data comes from">
          <p>
            Profiles, skills, collections, dungeons, slayers, the museum, the garden and Bingo come from the official
            Hypixel Public API, read on the server with our own key.
          </p>
          <p>
            Your auction history for the year comes from <a href="https://sky.coflnet.com">Coflnet</a>, which records
            every auction on the house. Name lookups go through Mojang. Skin renders come from{" "}
            <a href="https://mc-heads.net">mc-heads.net</a>.
          </p>
        </Block>

        <Block palette="violet" label="Honesty" title={`What "${year}" means`}>
          <p>
            Hypixel mostly reports lifetime totals: your skill XP, kills and collections since day one. Those are shown
            as lifetime numbers and never dressed up as a yearly score.
          </p>
          <p>
            Only things that carry real dates count toward {year}: Jacob&apos;s contests, Bingo events, Spooky Festivals,
            museum donations, dated personal bests and your auction history. The year runs from January 1 to December 31
            UTC.
          </p>
          <p>The API does not expose playtime, so we never guess at it.</p>
        </Block>

        <Block palette="gold" label="Storage" title="What we keep">
          {snapshots ? (
            <>
              <p>
                A recap is built when you ask for it and held in a cache for a few hours so repeat visits are fast and we
                stay inside Hypixel&apos;s request limits.
              </p>
              <p>
                This site also saves a handful of numbers per profile (levels, XP, coins and similar) from recaps people
                ask for, so a later recap of the same profile can show exact gains. No accounts, no tracking cookies.
              </p>
            </>
          ) : (
            <p>
              Nothing. A recap is built when you ask for it and held in a cache for a few hours so repeat visits are fast
              and we stay inside Hypixel&apos;s request limits. No accounts, no tracking cookies.
            </p>
          )}
        </Block>

        <Block palette="ember" label="Privacy" title="Hide your data">
          <p>
            Everything here is already public through the Hypixel API. To hide parts of it, open your SkyBlock Menu in
            game, go to Settings, then API Settings, and switch off what you want private: skills, collections,
            inventories, banking or the museum.
          </p>
          <p>Those slides then drop out of your recap. A recap you already opened can take up to a few hours to catch up.</p>
        </Block>

        <Block palette="cream" label="The fine print" title="Not official">
          <p>Not affiliated with or endorsed by Hypixel, Mojang or Microsoft. Minecraft is a trademark of Mojang.</p>
          <div className="flex flex-wrap gap-3 pt-4">
            <Link href="/" className={button("primary")}>
              Get your recap
            </Link>
            <Link href="/demo" className={button("secondary")}>
              Watch the demo
            </Link>
          </div>
        </Block>
      </main>
      <SiteFooter />
    </>
  );
}
