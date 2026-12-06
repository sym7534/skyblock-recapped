import type { ReactNode } from "react";
import type { IconId } from "@/lib/recap/types";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { PALETTES, type PaletteName } from "@/components/ui/palettes";
import { ICON_BITMAPS } from "@/components/ui/pixel-icons";

const ids = Object.keys(ICON_BITMAPS) as IconId[];

/*
 * The coloured-tile treatments used by the slides, repeated here so each one
 * can be checked against every icon: a layer that matches its neighbour
 * collapses the icon into a blob.
 */
const TREATMENTS: { name: string; palette: PaletteName; tile: string; render: (id: IconId) => ReactNode }[] = [
  ...(["violet", "ocean"] as const).map((p) => ({
    name: `moments tile (${p})`,
    palette: p,
    tile: "bg-pop text-bg",
    render: (id: IconId) => <PixelIcon icon={id} size={48} tone="var(--ink)" cutout="var(--pop)" />,
  })),
  ...(["pink", "cream", "violet"] as const).map((p) => ({
    name: `events lead tile (${p})`,
    palette: p,
    tile: "bg-ink",
    render: (id: IconId) => <PixelIcon icon={id} size={48} tone="var(--accent)" cutout="var(--ink)" className="text-bg" />,
  })),
  {
    name: "milestone tile (common)",
    palette: "void",
    tile: "bg-rarity-common text-[#0d0b14]",
    render: (id: IconId) => <PixelIcon icon={id} size={48} tone="#9b9488" cutout="var(--color-rarity-common)" />,
  },
  {
    name: "milestone tile (legendary)",
    palette: "void",
    tile: "bg-rarity-legendary text-[#0d0b14]",
    render: (id: IconId) => <PixelIcon icon={id} size={48} tone="#f5f0e6" cutout="var(--color-rarity-legendary)" />,
  },
  {
    name: "summary button (one colour)",
    palette: "void",
    tile: "bg-bg text-ink",
    render: (id: IconId) => <PixelIcon icon={id} size={48} tone="transparent" cutout="currentColor" />,
  },
];

/** Every icon on every palette, then in each tile treatment, for checking the pixel art by eye. */
export function IconSheet() {
  return (
    <main className="flex flex-col">
      {PALETTES.map((p) => (
        <section key={p} data-palette={p} className="bg-bg p-4 text-ink">
          <h2 className="font-pixel mb-2 text-sm">{p}</h2>
          <div className="flex flex-wrap gap-3">
            {ids.map((id) => (
              <figure key={id} className="flex w-20 flex-col items-center gap-1">
                <PixelIcon icon={id} size={64} />
                <figcaption className="font-pixel text-xs">{id}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
      {TREATMENTS.map((t) => (
        <section key={t.name} data-palette={t.palette} className="bg-bg p-4 text-ink">
          <h2 className="font-pixel mb-2 text-sm">{t.name}</h2>
          <div className="flex flex-wrap gap-3">
            {ids.map((id) => (
              <figure key={id} className="flex w-20 flex-col items-center gap-1">
                <span className={`flex h-16 w-16 items-center justify-center ${t.tile}`}>{t.render(id)}</span>
                <figcaption className="font-pixel text-xs">{id}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
