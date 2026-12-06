"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMotionValueEvent } from "motion/react";
import type { PersonaId, RecapData, RecapPersona } from "@/lib/recap/types";
import type { PaletteName } from "@/components/ui/palettes";
import type { IconId } from "@/lib/recap/types";
import { fitType, Kicker, Rise, SlideBody, Stretch, u, useEntrance, useSlide } from "../kit";

export const PERSONA_ICONS: Record<PersonaId, IconId> = {
  farmer: "wheat",
  miner: "pickaxe",
  slayer: "skull",
  dungeoneer: "portal",
  angler: "fish",
  tycoon: "coin",
  collector: "chest",
  beastmaster: "paw",
  eventgoer: "ticket",
  allrounder: "star",
  newcomer: "egg",
};

export const PERSONA_PALETTES: Record<PersonaId, PaletteName> = {
  farmer: "lime",
  miner: "aqua",
  slayer: "ember",
  dungeoneer: "violet",
  angler: "ocean",
  tycoon: "gold",
  collector: "pink",
  beastmaster: "gold",
  eventgoer: "pink",
  allrounder: "cream",
  newcomer: "lime",
};

/** How long the build-up holds before the reveal, in ms. */
const BUILD_UP = 2300;

export function PersonaSlide({ recap }: { recap: RecapData }) {
  const { active, reduced, still } = useSlide();
  const [revealed, setRevealed] = useState(false);
  const persona = recap.persona;

  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(() => setRevealed(true), still ? 0 : reduced ? 600 : BUILD_UP);
    return () => {
      window.clearTimeout(t);
      setRevealed(false);
    };
  }, [active, reduced, still]);

  return revealed ? <Reveal persona={persona} /> : <BuildUp persona={persona} />;
}

function BuildUp({ persona }: { persona: RecapPersona }) {
  return (
    <SlideBody className="justify-center">
      <Kicker icon="cube">One more thing</Kicker>
      <div className="font-black" style={{ fontSize: u(11), lineHeight: 0.92, marginTop: u(4) }}>
        <div>
          <Stretch delay={0.1}>Adding</Stretch>
        </div>
        <div>
          <Stretch delay={0.3}>it all up</Stretch>
        </div>
      </div>
      <div className="flex" style={{ marginTop: u(8), gap: u(1.4) }}>
        {persona.scores.map((s, i) => (
          <span
            key={s.axis}
            className="blk-grow-y block flex-1 bg-accent"
            style={{ height: u(4 + (s.score / 100) * 22), alignSelf: "flex-end", "--i": i, "--d": "400ms", "--dur": "900ms" } as CSSProperties}
          />
        ))}
      </div>
      <div className="flex" style={{ marginTop: u(1.5), gap: u(1.4) }}>
        {persona.scores.map((s) => (
          <span key={s.axis} className="t-micro flex-1 truncate text-center">
            {s.label.slice(0, 3)}
          </span>
        ))}
      </div>
      <span className="t-label blk-blink" style={{ marginTop: u(6) }}>
        Working out who you are...
      </span>
    </SlideBody>
  );
}

function Reveal({ persona }: { persona: RecapPersona }) {
  const fit = fitType(persona.title, 86, 15, [125, 110, 90, 75, 62]);
  return (
    <SlideBody>
      <Kicker icon={PERSONA_ICONS[persona.id] ?? "star"}>Your SkyBlock persona</Kicker>
      <Rise delay={0.05} className="t-sub" style={{ marginTop: u(3) }}>
        You are
      </Rise>
      <div className="font-black text-pop" style={{ fontSize: u(fit.size), lineHeight: 0.9 }}>
        <Stretch delay={0.15} to={fit.wdth}>
          {persona.title}
        </Stretch>
      </div>
      <Rise delay={0.45} className="t-sub" style={{ marginTop: u(3) }}>
        {persona.tagline}
      </Rise>
      <Rise delay={0.6} className="mx-auto" style={{ width: u(92), marginTop: u(2) }}>
        <Radar persona={persona} />
      </Rise>
      <Rise delay={1.2} className="t-body mt-auto">
        {persona.description}
      </Rise>
      {persona.runnerUp && (
        <Rise delay={1.5} className="t-label" style={{ marginTop: u(3) }}>
          Close second: {persona.runnerUp.title}
        </Rise>
      )}
    </SlideBody>
  );
}

const R = 38;

function point(i: number, n: number, r: number) {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2;
  return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r] as const;
}

function shape(scores: number[], scale: number) {
  return scores
    .map((s, i) => point(i, scores.length, (Math.max(4, s) / 100) * R * scale))
    .map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)
    .join(" ");
}

/** Eight-axis radar on a square grid, drawn in palette colours only. */
function Radar({ persona }: { persona: RecapPersona }) {
  const scores = persona.scores.map((s) => s.score);
  const n = scores.length;
  const grow = useEntrance(0.75, 120, 13);
  const poly = useRef<SVGPolygonElement>(null);
  useMotionValueEvent(grow, "change", (v) => poly.current?.setAttribute("points", shape(scores, Math.max(0, v))));
  const top = persona.scores.reduce((best, s) => (s.score > best.score ? s : best), persona.scores[0]);
  const topText = useRef<SVGTextElement>(null);
  const topChip = useRef<SVGRectElement>(null);
  // The chip hugs the measured label; it is sized imperatively so the server markup stays identical, and re-measured once the pixel face loads.
  useEffect(() => {
    let live = true;
    const fit = () => {
      const t = topText.current;
      const r = topChip.current;
      if (!live || !t || !r) return;
      const b = t.getBBox();
      r.setAttribute("x", String(b.x - 1.4));
      r.setAttribute("y", String(b.y - 0.6));
      r.setAttribute("width", String(b.width + 2.8));
      r.setAttribute("height", String(b.height + 1.2));
    };
    fit();
    document.fonts?.ready.then(fit);
    return () => {
      live = false;
    };
  }, [top.axis]);

  return (
    <svg viewBox="-44 -4 188 108" className="block w-full" aria-hidden="true">
      {[0.25, 0.5, 0.75, 1].map((ring) => (
        <polygon
          key={ring}
          points={Array.from({ length: n }, (_, i) => point(i, n, R * ring).join(",")).join(" ")}
          fill="none"
          stroke="var(--ink)"
          strokeOpacity={ring === 1 ? 0.7 : 0.28}
          strokeWidth={ring === 1 ? 0.8 : 0.5}
          strokeDasharray={ring === 1 ? undefined : "1.5 1.5"}
        />
      ))}
      {Array.from({ length: n }, (_, i) => {
        const [x, y] = point(i, n, R);
        return <line key={i} x1={50} y1={50} x2={x} y2={y} stroke="var(--ink)" strokeOpacity={0.28} strokeWidth={0.5} />;
      })}
      <polygon ref={poly} points={shape(scores, 0)} fill="var(--accent)" stroke="var(--ink)" strokeWidth={0.9} strokeLinejoin="miter" />
      {persona.scores.map((s, i) => {
        const [x, y] = point(i, n, (Math.max(4, s.score) / 100) * R);
        return (
          <rect
            key={s.axis}
            className="blk-pop"
            x={x - 1.6}
            y={y - 1.6}
            width={3.2}
            height={3.2}
            fill="var(--ink)"
            style={{ "--i": i, "--d": "1300ms" } as CSSProperties}
          />
        );
      })}
      {persona.scores.map((s, i) => {
        const [x, y] = point(i, n, R + 9);
        const anchor = Math.abs(x - 50) < 2 ? "middle" : x < 50 ? "end" : "start";
        const isTop = s.axis === top.axis;
        return (
          <g key={s.axis}>
            {/* One weight in the pixel face, so the strongest axis reads as an inverted chip instead of bold. */}
            {isTop && <rect ref={topChip} fill="var(--ink)" width={0} height={0} />}
            <text
              ref={isTop ? topText : undefined}
              x={x}
              y={y + 1.6}
              textAnchor={anchor}
              fill={isTop ? "var(--bg)" : "var(--ink)"}
              style={{ fontFamily: "var(--font-pixel)", fontSize: 6, fontWeight: 400 }}
            >
              {s.label} {s.score}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
