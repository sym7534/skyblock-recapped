import Link from "next/link";
import clsx from "clsx";
import { LABEL } from "./styles";

export function SiteHeader({ className }: { className?: string }) {
  return (
    <header className={clsx("flex items-center justify-between gap-4 px-5 py-5 sm:px-8", className)}>
      <Link href="/" className="flex items-center gap-2.5" aria-label="SkyBlock Recapped home">
        <Logo className="h-7 w-7" />
        <span className={clsx(LABEL, "text-sm")}>SkyBlock Recapped</span>
      </Link>
      <nav aria-label="Main" className={clsx(LABEL, "flex gap-5 text-sm")}>
        <Link href="/demo" className="hover:underline hover:underline-offset-4">
          Demo
        </Link>
        <Link href="/about" className="hover:underline hover:underline-offset-4">
          About
        </Link>
      </nav>
    </header>
  );
}

/** The app icon, drawn in the current palette. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect width="16" height="16" fill="currentColor" />
      <path fill="var(--bg)" d="M4 3h2v10H4zM6 5h2v6H6zM8 7h2v2H8z" />
      <path fill="var(--accent)" d="M12 14h4v2h-4zM14 12h2v2h-2zM11 15h1v1h-1z" />
    </svg>
  );
}
