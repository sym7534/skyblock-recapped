import { renderBrandCard } from "@/components/site/card/render";
import { CARD_SIZE } from "@/components/site/card/ShareCard";
import { recapYear } from "@/components/site/data";

export const alt = "SkyBlock Recapped: your year on Hypixel SkyBlock, recapped.";
export const size = CARD_SIZE.wide;
export const contentType = "image/png";

export default async function Image() {
  return renderBrandCard("wide", await recapYear());
}
