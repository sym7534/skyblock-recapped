import Link from "next/link";
import { Stairs } from "./PixelShapes";
import { SITE_NAME } from "./config";

export function SiteFooter() {
  return (
    <footer data-palette="void" className="relative bg-bg text-ink">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 pt-14 pb-20 sm:px-8 md:flex-row md:items-end md:justify-between">
        <div className="max-w-md">
          <Link
            href="/"
            className="font-display text-3xl leading-none font-black uppercase"
            style={{ fontVariationSettings: '"wdth" 125' }}
          >
            {SITE_NAME}
          </Link>
          <p className="mt-4 text-sm leading-relaxed opacity-70">
            Not affiliated with or endorsed by Hypixel, Mojang or Microsoft.
          </p>
          <p className="mt-2 text-sm leading-relaxed opacity-70">
            Data from the Hypixel Public API. Auction history from{" "}
            <a href="https://sky.coflnet.com" className="underline underline-offset-4 hover:text-accent" rel="noopener">
              Coflnet
            </a>
            . Skin renders from{" "}
            <a href="https://mc-heads.net" className="underline underline-offset-4 hover:text-accent" rel="noopener">
              mc-heads.net
            </a>
            .
          </p>
        </div>
        <nav aria-label="Footer" className="flex gap-6 font-pixel text-sm font-normal uppercase">
          <Link href="/demo" className="hover:text-accent">
            Watch the demo
          </Link>
          <Link href="/about" className="hover:text-accent">
            About
          </Link>
        </nav>
      </div>
      <Stairs steps={4} className="absolute right-0 bottom-0 h-10 w-10 text-accent-2" />
    </footer>
  );
}
