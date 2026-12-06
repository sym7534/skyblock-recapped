"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import clsx from "clsx";
import type { RecapData } from "@/lib/recap/types";
import { formatCompact } from "@/lib/format";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { PlayerRender } from "@/components/ui/PlayerRender";
import { Checker } from "@/components/ui/Blocks";
import { GAME_MODE_LABELS } from "@/components/ui/labels";
import type { IconId } from "@/lib/recap/types";
import { FitText, Rise, SlideBody, u, useSlide, useStoryActions } from "../kit";
import { PERSONA_ICONS, PERSONA_PALETTES } from "./persona";

interface CardRow {
  label: string;
  value: string;
  wide?: boolean;
}

function cardRows(recap: RecapData): CardRow[] {
  const rows: CardRow[] = [];
  if (recap.level) rows.push({ label: "SkyBlock level", value: String(recap.level.level) });
  if (recap.skills) {
    rows.push({ label: "Skill average", value: recap.skills.average.toFixed(1) });
    rows.push({ label: "Top skill", value: `${recap.skills.top.name} ${recap.skills.top.level}` });
  }
  if (recap.dungeons) rows.push({ label: "Catacombs", value: String(recap.dungeons.catacombsLevel) });
  if (recap.collections?.top[0]) rows.push({ label: "Top collection", value: recap.collections.top[0].name });
  const buy = recap.auctions.year?.topPurchases[0];
  if (buy) rows.push({ label: `Biggest buy of ${recap.meta.year}`, value: `${buy.itemName}, ${formatCompact(buy.price)} coins`, wide: true });
  return rows;
}

export function SummarySlide({ recap }: { recap: RecapData }) {
  const { active } = useSlide();
  const { replay, exitHref, shareUrl, cardUrl, profileHrefBase } = useStoryActions();
  const [status, setStatus] = useState<string | null>(null);
  const cardBlob = useRef<Promise<Blob | null> | null>(null);
  const rows = cardRows(recap);
  const persona = recap.persona;
  const year = recap.meta.year;
  const fileName = `${recap.player.name}-skyblock-recapped-${year}.png`;
  const others = recap.profiles.filter((p) => p.id !== recap.profile.id);

  // Fetch the card as soon as the slide shows, so Share can hand over a file
  // while the tap still counts as a user gesture.
  useEffect(() => {
    if (!active || !cardUrl || cardBlob.current) return;
    cardBlob.current = fetch(cardUrl)
      .then((r) => (r.ok ? r.blob() : null))
      .catch(() => null);
  }, [active, cardUrl]);

  useEffect(() => {
    if (!status) return;
    const t = window.setTimeout(() => setStatus(null), 2400);
    return () => window.clearTimeout(t);
  }, [status]);

  const title = `${recap.player.name}'s SkyBlock ${year}, recapped`;

  async function copyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus("Link copied");
    } catch {
      setStatus("Could not copy. Long-press the address bar instead.");
    }
  }

  async function share() {
    try {
      const blob = cardBlob.current ? await cardBlob.current : null;
      if (blob && typeof navigator.canShare === "function") {
        const file = new File([blob], fileName, { type: blob.type || "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title, ...(shareUrl ? { url: shareUrl } : {}) });
          return;
        }
      }
      if (typeof navigator.share === "function" && shareUrl) {
        await navigator.share({ title, url: shareUrl });
        return;
      }
      if (shareUrl) await copyLink();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (shareUrl) await copyLink();
      else setStatus("Sharing is not available here.");
    }
  }

  return (
    <SlideBody style={{ justifyContent: "safe center", paddingTop: `calc(var(--safe-top) + ${u(17)})`, paddingBottom: `calc(var(--safe-bottom) + ${u(4)})` }}>
      <Rise delay={0.05} y={10}>
        <div data-palette={PERSONA_PALETTES[persona.id] ?? "lime"} className="relative overflow-hidden bg-bg text-ink" style={{ padding: `${u(3.6)} ${u(4.2)}` }}>
          <div className="absolute bottom-0 right-0" style={{ width: u(26), height: u(6.5) }} aria-hidden="true">
            <Checker cols={8} rows={2} className="h-full w-full" color="var(--accent)" />
          </div>
          <div className="flex items-center" style={{ gap: u(3) }}>
            <PlayerRender uuid={recap.player.uuid} name={recap.player.name} variant="head" size={u(11)} resolution={64} />
            <div className="min-w-0">
              <FitText text={recap.player.name} avail={52} max={7.5} widths={[100, 80, 62]} />
              <span className="t-micro block" style={{ marginTop: u(1) }}>
                {year} Recapped · {recap.profile.name}
                {GAME_MODE_LABELS[recap.profile.gameMode] ? ` · ${GAME_MODE_LABELS[recap.profile.gameMode]}` : ""}
              </span>
            </div>
          </div>

          <div className="bg-ink text-bg" style={{ marginTop: u(3), padding: `${u(2.2)} ${u(3)}` }}>
            <span className="t-micro flex items-center" style={{ gap: u(1.2) }}>
              <PixelIcon icon={PERSONA_ICONS[persona.id] ?? "star"} size={u(3.6)} tone="var(--accent)" cutout="var(--ink)" />
              Persona
            </span>
            <FitText text={persona.title} avail={72} max={8.5} widths={[125, 100, 80, 62]} className="mt-[calc(var(--u)*1)]" />
          </div>

          <dl className="grid grid-cols-2" style={{ marginTop: u(3), columnGap: u(4), rowGap: u(2.2) }}>
            {rows.map((r, i) => (
              <div key={r.label} className={clsx("min-w-0", (r.wide || (rows.length % 2 === 1 && i === rows.length - 1)) && "col-span-2")}>
                <dt className="t-micro">{r.label}</dt>
                <dd className="truncate font-black" style={{ fontSize: u(5.4), lineHeight: 1.1, fontVariationSettings: '"wdth" 85' }}>
                  {r.value}
                </dd>
              </div>
            ))}
          </dl>
          <span className="t-micro flex items-center" style={{ marginTop: u(3), gap: u(1.2) }}>
            <PixelIcon icon="cube" size={u(3.4)} /> SkyBlock Recapped
          </span>
        </div>
      </Rise>

      <Rise delay={0.35} y={6} className="relative flex flex-col" style={{ gap: u(2), paddingTop: u(4) }}>
        {(shareUrl || cardUrl) && (
          <ActionButton primary icon="star" onClick={share}>
            Share your recap
          </ActionButton>
        )}
        {(cardUrl || shareUrl) && (
          <div className="flex" style={{ gap: u(2.2) }}>
            {cardUrl && (
              <ActionLink href={cardUrl} download={fileName} icon="chest">
                Save image
              </ActionLink>
            )}
            {shareUrl && (
              <ActionButton icon="book" onClick={copyLink}>
                Copy link
              </ActionButton>
            )}
          </div>
        )}
        <div className="flex" style={{ gap: u(2.2) }}>
          <ActionButton icon="clock" onClick={replay}>
            Replay
          </ActionButton>
          <ActionLink href={exitHref} icon="map" internal>
            Another player
          </ActionLink>
        </div>
        <p className="t-label absolute inset-x-0 top-full" role="status" aria-live="polite" style={{ marginTop: u(1.5) }}>
          {status}
        </p>
      </Rise>

      {profileHrefBase && others.length > 0 && (
        <Rise delay={0.5} as="div" className="flex flex-wrap items-center" style={{ gap: u(1.6), marginTop: u(7) }}>
          <span className="t-micro">Other profiles</span>
          {others.map((p) => (
            <Link
              key={p.id}
              href={`${profileHrefBase}/${encodeURIComponent(p.name)}`}
              className="t-micro inline-flex items-center border-2 border-current hover:bg-ink hover:text-bg"
              style={{ padding: `${u(1)} ${u(1.8)}`, gap: u(1) }}
            >
              {p.name}
              {GAME_MODE_LABELS[p.gameMode] ? ` · ${GAME_MODE_LABELS[p.gameMode]}` : ""}
              {p.level !== null ? ` · lvl ${p.level}` : ""}
            </Link>
          ))}
        </Rise>
      )}
    </SlideBody>
  );
}

const actionClass = (primary?: boolean) =>
  clsx(
    "flex flex-1 items-center justify-center font-black border-[3px] border-ink transition-colors duration-0",
    primary ? "bg-pop text-bg border-pop hover:bg-ink hover:border-ink" : "text-ink hover:bg-ink hover:text-bg",
  );

const actionStyle = {
  minHeight: u(10.4),
  gap: u(1.6),
  fontSize: u(3.8),
  fontVariationSettings: '"wdth" 100',
  padding: `0 ${u(2)}`,
  whiteSpace: "nowrap" as const,
};

// One colour on a button: the fill layer is left open and cut-outs are inked, so filled icons like the clock read as line art instead of a solid disc.
function ActionIcon({ icon }: { icon: IconId }) {
  return <PixelIcon icon={icon} size={u(4.2)} tone="transparent" cutout="currentColor" />;
}

function ActionButton({ children, icon, onClick, primary }: { children: ReactNode; icon: IconId; onClick: () => void; primary?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={actionClass(primary)} style={actionStyle}>
      <ActionIcon icon={icon} />
      {children}
    </button>
  );
}

function ActionLink({
  children,
  icon,
  href,
  download,
  internal,
}: {
  children: ReactNode;
  icon: IconId;
  href: string;
  download?: string;
  internal?: boolean;
}) {
  const content = (
    <>
      <ActionIcon icon={icon} />
      {children}
    </>
  );
  if (internal) {
    return (
      <Link href={href} className={actionClass()} style={actionStyle}>
        {content}
      </Link>
    );
  }
  return (
    <a href={href} download={download} className={actionClass()} style={actionStyle}>
      {content}
    </a>
  );
}
