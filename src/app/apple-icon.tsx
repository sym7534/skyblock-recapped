/* eslint-disable @next/next/no-img-element -- Satori renders plain <img>. */
import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Same pixel art as icon.svg, with a void margin so iOS rounding does not clip the steps.
const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 20 20" shape-rendering="crispEdges"><rect x="-2" y="-2" width="20" height="20" fill="#0d0b14"/><rect width="16" height="16" fill="#b8ff2c"/><path fill="#0d0b14" d="M4 3h2v10H4zM6 5h2v6H6zM8 7h2v2H8z"/><path fill="#6a2bff" d="M12 14h4v2h-4zM14 12h2v2h-2zM11 15h1v1h-1z"/></svg>`;

export default function AppleIcon() {
  return new ImageResponse(
    <img src={`data:image/svg+xml;base64,${Buffer.from(art).toString("base64")}`} width={180} height={180} alt="" />,
    size,
  );
}
