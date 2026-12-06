import type { ReactNode } from "react";
import clsx from "clsx";
import type { PaletteName } from "@/components/ui/palettes";
import { Dither, PixelArc, Stairs } from "./PixelShapes";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { LABEL, WIDE } from "./styles";
import styles from "./site.module.css";

export interface ErrorScreenProps {
  palette: PaletteName;
  /** Small pixel label above the headline. */
  label: string;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}

/** Full-bleed designed state for anything that is not the story: errors, 404, waiting on the key. */
export function ErrorScreen({ palette, label, title, children, actions }: ErrorScreenProps) {
  return (
    <>
      <main data-palette={palette} className="relative flex min-h-svh flex-col overflow-hidden bg-bg text-ink">
        <Dither cols={48} rows={2} className="h-4 w-full shrink-0 text-ink sm:h-5" />
        <SiteHeader />
        <section className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 pt-6 pb-10 sm:px-8 sm:pb-14">
          <p className={clsx(LABEL, "mb-4 inline-flex w-fit bg-ink px-2 py-1 text-sm text-bg")}>{label}</p>
          <h1 className={clsx(WIDE, "max-w-5xl text-[clamp(2rem,8.6vw,7rem)] [overflow-wrap:anywhere] leading-[0.9] uppercase text-balance")}>
            {title}
          </h1>
          {children ? <div className="mt-6 max-w-2xl text-lg leading-snug font-semibold sm:text-xl">{children}</div> : null}
          {actions ? <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{actions}</div> : null}
        </section>
        {/* Decoration lives in its own band below the content, so it can never sit on a button. */}
        <div aria-hidden="true" className="pointer-events-none relative h-28 shrink-0 sm:h-40">
          <Stairs steps={6} className="absolute bottom-0 left-0 h-28 w-28 text-accent-2 sm:h-40 sm:w-40" flip />
          <PixelArc r={12} thickness={4} className={clsx("absolute right-0 bottom-0 h-28 w-28 text-accent sm:h-40 sm:w-40", styles.bob)} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
