import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Satori needs ttf/otf/woff (not woff2). The files live in assets/fonts so they ship with the
// function bundle; next.config.ts lists them in outputFileTracingIncludes as a belt-and-braces.
const dir = join(process.cwd(), "assets", "fonts");

const [black, bold, pixel] = await Promise.all([
  readFile(join(dir, "archivo-black-latin-400-normal.woff")),
  readFile(join(dir, "archivo-latin-800-normal.woff")),
  readFile(join(dir, "jersey-10-latin-400-normal.woff")),
]);

export const CARD_FONTS = [
  { name: "Archivo Black", data: black, weight: 400 as const, style: "normal" as const },
  { name: "Archivo", data: bold, weight: 800 as const, style: "normal" as const },
  { name: "Jersey 10", data: pixel, weight: 400 as const, style: "normal" as const },
];
