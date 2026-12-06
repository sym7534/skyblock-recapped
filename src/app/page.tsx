import Link from "next/link";
import clsx from "clsx";
import { isApiKeyConfigured } from "@/lib/recap/get-recap";
import type { IconId } from "@/lib/recap/types";
import type { PaletteName } from "@/components/ui/palettes";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { CardStack } from "@/components/site/CardStack";
import { recapYear } from "@/components/site/data";
import { KineticHeadline } from "@/components/site/KineticHeadline";
import { NameForm } from "@/components/site/NameForm";
import { Dither, PixelArc, Stairs } from "@/components/site/PixelShapes";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { button, CONDENSED, LABEL, WIDE } from "@/components/site/styles";
import styles from "@/components/site/site.module.css";

const TICKER = ["Skills", "Dungeons", "Slayers", "Jacob's contests", "Auctions", "Museum", "Bingo", "Pets", "Collections", "Your persona"];

export default async function Home() {
  const year = await recapYear();
  const live = isApiKeyConfigured();

  const inside: { palette: PaletteName; icon: IconId; title: string; body: string }[] = [
    { palette: "lime", icon: "star", title: "Levels and skills", body: "Your SkyBlock level, skill average and the skill you sank the most into." },
    { palette: "ember", icon: "sword", title: "Dungeons and slayers", body: "Catacombs level, favourite floor, hardest clear and every boss slain." },
    { palette: "aqua", icon: "wheat", title: "Jacob's contests", body: `Every contest you entered in ${year} and the medals you took home.` },
    { palette: "gold", icon: "coin", title: "The auction house", body: `Your biggest buys and sales of ${year}, from dated auction history.` },
    { palette: "pink", icon: "museum", title: "Museum and events", body: `What you donated in ${year}, plus Bingo and Spooky Festival runs.` },
    { palette: "ocean", icon: "crown", title: "Your persona", body: "One title that sums up how you play." },
  ];

  return (
    <>
      <main className="flex flex-col">
        {/* Hero */}
        <section data-palette="lime" className="relative overflow-hidden bg-bg text-ink">
          <Dither cols={48} rows={2} className="h-4 w-full text-ink sm:h-5" />
          <SiteHeader />
          <div className="relative z-10 mx-auto max-w-7xl px-5 pt-6 pb-20 sm:px-8 sm:pt-10 lg:pb-28">
            <p className={clsx(LABEL, "mb-5 inline-flex bg-ink px-2 py-1 text-sm text-bg")}>The {year} edition</p>
            <KineticHeadline
              lines={[
                { text: `Your ${year}`, em: 8.2 },
                { text: "on SkyBlock.", em: 11.2 },
                { text: "Recapped.", em: 8.3 },
              ]}
              className="leading-[0.88] [--measure:calc(100vw-2.5rem)] sm:[--measure:calc(100vw-4rem)] xl:[--measure:76rem]"
            />

            <div className="mt-12 grid items-start gap-14 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-10">
              <div className="max-w-xl">
                <p className="mb-8 text-lg leading-snug font-semibold sm:text-xl">
                  Type a Minecraft name. Get a story of your SkyBlock year, slide by slide, and a card made for posting.
                </p>
                <NameForm />
                {live ? null : (
                  <div data-palette="void" className="mt-2 flex gap-3 bg-bg p-4 text-ink">
                    <PixelIcon icon="clock" size="1.5rem" className="mt-0.5 shrink-0" />
                    <p className="text-sm leading-snug">
                      <span className={clsx(LABEL, "block text-xs text-accent")}>Heads up</span>
                      Live lookups are waiting on Hypixel API approval, so names will not load just yet. The demo works
                      right now.
                    </p>
                  </div>
                )}
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <Link href="/demo" className={button("secondary")}>
                    Watch the demo
                  </Link>
                  <span className={clsx(LABEL, "text-xs opacity-70")}>No login. Nothing to install.</span>
                </div>
              </div>
              <CardStack />
            </div>
          </div>
          <Stairs steps={6} className={clsx("absolute right-0 bottom-0 h-32 w-32 text-accent-2 sm:h-48 sm:w-48")} />
        </section>

        {/* Ticker */}
        <div data-palette="void" className="overflow-hidden bg-bg py-4 text-ink" aria-hidden="true">
          <div className={clsx("flex w-max gap-8 whitespace-nowrap", styles.marquee)}>
            {[...TICKER, ...TICKER].map((word, i) => (
              <span key={i} className={clsx(LABEL, "flex items-center gap-8 text-lg")}>
                {word}
                <span className="inline-block h-3 w-3 bg-accent" />
              </span>
            ))}
          </div>
        </div>

        {/* What you get */}
        <section data-palette="violet" className="relative overflow-hidden bg-bg text-ink">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <p className={clsx(LABEL, "mb-4 text-sm text-accent")}>What&apos;s inside</p>
            <h2 className={clsx(WIDE, "max-w-4xl text-[clamp(2.2rem,6vw,5rem)] leading-[0.9] uppercase")}>
              A whole story about you.
            </h2>
            <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {inside.map((item) => (
                <li key={item.title} data-palette={item.palette} className="flex flex-col gap-6 bg-bg p-6 text-ink">
                  <PixelIcon icon={item.icon} size="2.75rem" />
                  <div>
                    <h3 className={clsx(WIDE, "text-2xl leading-none uppercase")}>{item.title}</h3>
                    <p className="mt-2 leading-snug font-medium">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-8 max-w-2xl text-sm leading-relaxed opacity-80">
              Only things Hypixel dates count toward {year}. Lifetime totals are shown as lifetime, never passed off as a
              year.
            </p>
          </div>
          <PixelArc r={14} thickness={4} className={clsx("absolute -top-4 -right-4 h-48 w-48 text-accent-2 sm:h-72 sm:w-72", styles.bob)} />
        </section>

        {/* How it works */}
        <section data-palette="gold" className="relative overflow-hidden bg-bg text-ink">
          <div className="mx-auto max-w-7xl px-5 pt-20 pb-36 sm:px-8 sm:pb-48 lg:pt-28">
            <p className={clsx(LABEL, "mb-4 text-sm")}>How it works</p>
            <h2 className={clsx(WIDE, "text-[clamp(2.2rem,6vw,5rem)] leading-[0.9] uppercase")}>Three steps.</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {[
                ["Type your name", "Any Java Edition name. No login, no mod, nothing to install."],
                ["We read your public profile", "From the Hypixel API, plus auction history from Coflnet. Takes a few seconds."],
                ["Watch, then share", "Tap through your story, then grab a card made for posting."],
              ].map(([title, body], i) => (
                <li key={title} className="border-t-[3px] border-ink pt-5">
                  <span className={clsx(CONDENSED, "block text-[7rem] leading-[0.8] text-accent")}>{i + 1}</span>
                  <h3 className={clsx(WIDE, "mt-4 text-2xl leading-none uppercase")}>{title}</h3>
                  <p className="mt-2 leading-snug font-medium">{body}</p>
                </li>
              ))}
            </ol>
            <div className="mt-14 flex flex-wrap gap-3">
              <Link href="/demo" className={button("primary")}>
                Watch the demo
              </Link>
              <Link href="/about" className={button("secondary")}>
                Where the data comes from
              </Link>
            </div>
          </div>
          <Stairs steps={5} flip className="absolute bottom-0 left-0 h-24 w-24 text-accent-2 sm:h-32 sm:w-32" />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
