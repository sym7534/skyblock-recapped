"use client";

/**
 * The full-screen story player: one 9:16 stage, a slide at a time, tap / swipe
 * / keys to move, auto-advance driven by the progress bar's own animation.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import type { RecapData } from "@/lib/recap/types";
import { PlayerRender } from "@/components/ui/PlayerRender";
import { hashSeed } from "@/components/ui/Blocks";
import { buildSlides } from "./plan";
import { SlideContext, StoryActionsContext, u } from "./kit";
import { SlideContent } from "./slides";

export interface StoryProps {
  recap: RecapData;
  /** Where the close button goes. Defaults to "/". */
  exitHref?: string;
  /** Absolute URL of this recap, for the share / copy-link actions. */
  shareUrl?: string;
  /** URL of the PNG summary card (9:16), for the download / share-image actions. */
  cardUrl?: string;
  /**
   * Base path for switching profile: the switcher links to `${profileHrefBase}/${profile.name}`.
   * Omit to hide the switcher (demo).
   */
  profileHrefBase?: string;
  /** Slide index to open on (clamped). Used by deep links and visual QA. Defaults to 0. */
  initialSlide?: number;
  /** Auto-advance through slides. Defaults to true. */
  autoPlay?: boolean;
}

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** False on the server and during hydration, then the real preference. */
function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

function subscribeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function useTabHidden() {
  return useSyncExternalStore(
    subscribeVisibility,
    () => document.hidden,
    () => false,
  );
}

/** Pointer travel (px) that turns a tap into a swipe. */
const SWIPE = 40;
/** Press length (ms) that turns a tap into hold-to-pause. */
const HOLD = 220;

export function Story({
  recap,
  exitHref = "/",
  shareUrl,
  cardUrl,
  profileHrefBase,
  initialSlide = 0,
  autoPlay = true,
}: StoryProps) {
  const slides = useMemo(() => buildSlides(recap), [recap]);
  const count = slides.length;
  const clamp = useCallback((i: number) => Math.max(0, Math.min(count - 1, Math.floor(i) || 0)), [count]);

  const [index, setIndex] = useState(() => clamp(initialSlide));
  // Bumped on every navigation; part of the active slide's key so it replays from the top.
  const [visit, setVisit] = useState(0);
  const [direction, setDirection] = useState<"next" | "prev" | null>(null);
  // null until the visitor presses play/pause; until then autoPlay and the motion preference decide.
  const [choice, setChoice] = useState<boolean | null>(null);
  const [held, setHeld] = useState(false);

  const reduced = usePrefersReducedMotion();
  const tabHidden = useTabHidden();
  const router = useRouter();
  const seed = useMemo(() => hashSeed(recap.player.uuid), [recap.player.uuid]);

  const playing = choice ?? (autoPlay && !reduced);
  const running = playing && !held && !tabHidden;

  const current = slides[index];

  const goTo = useCallback(
    (target: number, dir?: "next" | "prev") => {
      const next = clamp(target);
      setDirection(dir ?? (next >= index ? "next" : "prev"));
      setIndex(next);
      setVisit((v) => v + 1);
    },
    [clamp, index],
  );
  const next = useCallback(() => {
    if (index < count - 1) goTo(index + 1, "next");
  }, [count, goTo, index]);
  const prev = useCallback(() => goTo(index - 1, "prev"), [goTo, index]);
  const togglePlay = useCallback(() => setChoice(!playing), [playing]);
  const replay = useCallback(() => goTo(0, "prev"), [goTo]);

  // Keyboard: arrows move, Space pauses, Escape leaves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      // A key event aimed at the window itself has no element to inspect.
      const onControl = e.target instanceof Element && !!e.target.closest("button, a, input, textarea, select");
      if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      } else if ((e.key === " " || e.key === "Spacebar") && !onControl) {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "Escape") {
        router.push(exitHref);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, togglePlay, router, exitHref]);

  // The story owns the viewport while it is open.
  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, []);

  /* Tap zones, hold-to-pause and swipes, all from one pointer stream. */
  const stageRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number; held: boolean; timer: number } | null>(null);

  const endPress = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
    setHeld(false);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("a, button, [data-no-tap]")) return;
    const timer = window.setTimeout(() => {
      if (press.current) {
        press.current.held = true;
        setHeld(true);
      }
    }, HOLD);
    press.current = { x: e.clientX, y: e.clientY, held: false, timer };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = press.current;
    // Moving means a swipe is starting, not a hold.
    if (p && !p.held && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) window.clearTimeout(p.timer);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p) return;
    const wasHeld = p.held;
    endPress();
    if (wasHeld) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next();
      else prev();
      return;
    }
    if (Math.abs(dy) > SWIPE) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    if ((e.clientX - rect.left) / rect.width < 0.3) prev();
    else next();
  };

  const visible = [index - 1, index, index + 1].filter((i) => i >= 0 && i < count);
  const actions = useMemo(
    () => ({ replay, exitHref, shareUrl, cardUrl, profileHrefBase }),
    [replay, exitHref, shareUrl, cardUrl, profileHrefBase],
  );

  return (
    <div className="story-root" data-palette={current.palette}>
      <button
        type="button"
        className="story-side story-side-prev"
        onClick={prev}
        disabled={index === 0}
        aria-label="Previous slide"
      >
        <Chevron dir="left" />
      </button>

      <div
        ref={stageRef}
        className="story-stage"
        data-palette={current.palette}
        role="region"
        aria-roledescription="story"
        aria-label={`${recap.player.name}'s ${recap.meta.year} SkyBlock Recapped`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={endPress}
        onContextMenu={(e) => e.preventDefault()}
        style={{ touchAction: "none" }}
      >
        <StoryActionsContext.Provider value={actions}>
          {visible.map((i) => {
            const slide = slides[i];
            const isActive = i === index;
            return (
              <section
                key={isActive ? `${slide.id}:${visit}` : `${slide.id}:idle`}
                data-palette={slide.palette}
                className={clsx(
                  "absolute inset-0 overflow-hidden bg-bg text-ink",
                  isActive ? ["is-live z-10", tabHidden ? "is-still" : direction && `slide-enter-${direction}`] : "invisible",
                )}
                aria-hidden={isActive ? undefined : true}
                inert={!isActive}
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${count}: ${slide.title}`}
              >
                <SlideContext.Provider value={{ active: isActive, reduced, still: tabHidden, seed }}>
                  <p className="sr-only">{slide.text}</p>
                  <div className="absolute inset-0" aria-hidden={slide.id === "summary" ? undefined : true}>
                    <SlideContent id={slide.id} recap={recap} />
                  </div>
                </SlideContext.Provider>
              </section>
            );
          })}
        </StoryActionsContext.Provider>

        {/* Chrome */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20"
          style={{ paddingTop: `calc(var(--safe-top) + ${u(3)})`, paddingLeft: u(3.5), paddingRight: u(3.5) }}
        >
          <div className="flex" style={{ gap: u(0.9) }} aria-hidden="true">
            {slides.map((s, i) => (
              <span
                key={s.id}
                className="relative block flex-1 overflow-hidden"
                style={{ height: u(1.1), background: "color-mix(in srgb, var(--ink) 30%, transparent)" }}
              >
                {i < index && <span className="absolute inset-0 bg-ink" />}
                {i === index &&
                  (s.duration === null ? (
                    <span className="absolute inset-0 bg-ink" />
                  ) : (
                    <span
                      key={`${index}:${visit}`}
                      className="seg-fill absolute inset-0 bg-ink"
                      style={{ "--dur": `${s.duration}ms`, animationPlayState: running ? "running" : "paused" } as CSSProperties}
                      onAnimationEnd={next}
                    />
                  ))}
              </span>
            ))}
          </div>

          <div className="flex items-center" style={{ marginTop: u(2.6), gap: u(2.4) }}>
            <PlayerRender uuid={recap.player.uuid} name={recap.player.name} variant="head" size={u(7.5)} resolution={48} />
            <div className="min-w-0 flex-1 leading-none">
              <span className="block truncate font-black" style={{ fontSize: u(3.8), fontVariationSettings: '"wdth" 100' }}>
                {recap.player.name}
              </span>
              <span className="t-micro block truncate" style={{ marginTop: u(0.6) }}>
                {current.title}
              </span>
            </div>
            <button
              type="button"
              onClick={togglePlay}
              className="pointer-events-auto grid place-items-center hover:bg-ink hover:text-bg"
              style={{ width: u(10), height: u(10) }}
              aria-label={playing ? "Pause story" : "Play story"}
              aria-pressed={!playing}
            >
              {running ? <Glyph rows={PAUSE} /> : <Glyph rows={PLAY} />}
            </button>
            <Link
              href={exitHref}
              className="pointer-events-auto grid place-items-center hover:bg-ink hover:text-bg"
              style={{ width: u(10), height: u(10) }}
              aria-label="Close story"
            >
              <Glyph rows={CLOSE} />
            </Link>
          </div>
        </div>
      </div>

      <button
        type="button"
        className="story-side story-side-next"
        onClick={next}
        disabled={index === count - 1}
        aria-label="Next slide"
      >
        <Chevron dir="right" />
      </button>

      <p className="sr-only" aria-live="polite">
        Slide {index + 1} of {count}: {current.title}
      </p>
    </div>
  );
}

/* Chrome glyphs, drawn on a 7x7 grid like the rest of the pixel art. */

const PAUSE = ["##...##", "##...##", "##...##", "##...##", "##...##", "##...##", "##...##"];
const PLAY = ["##.....", "####...", "######.", "#######", "######.", "####...", "##....."];
const CLOSE = ["##...##", "###.###", ".#####.", "..###..", ".#####.", "###.###", "##...##"];

function Glyph({ rows }: { rows: string[] }) {
  let d = "";
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch === "#" && (d += `M${x} ${y}h1v1h-1z`)));
  return (
    <svg viewBox="0 0 7 7" width={u(4.2)} height={u(4.2)} shapeRendering="crispEdges" aria-hidden="true">
      <path d={d} fill="currentColor" />
    </svg>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  const rows = [".##..", "..##.", "...##", "..##.", ".##.."];
  const d = rows
    .map((row, y) => [...row].map((ch, x) => (ch === "#" ? `M${x} ${y}h1v1h-1z` : "")).join(""))
    .join("");
  return (
    <svg viewBox="0 0 5 5" width="22" height="22" shapeRendering="crispEdges" aria-hidden="true" style={{ transform: dir === "left" ? "scaleX(-1)" : undefined }}>
      <path d={d} fill="currentColor" />
    </svg>
  );
}
