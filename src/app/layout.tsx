import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import localFont from "next/font/local";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/components/site/config";
import "./globals.css";

// Display face. The width axis (62-125) is what the big kinetic headlines stretch.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

// Small pixel labels only. Jersey 10 keeps the look-alike pairs apart at label sizes
// (8/$/B, V/Y, C/O, 5/S), which matters because labels carry dates and numbers.
// It has one weight and runs narrow, so size-adjust brings it up to the size the layouts expect.
const pixel = localFont({
  src: "../../assets/fonts/jersey-10-latin-400-normal.woff2",
  variable: "--font-pixel-face",
  weight: "400",
  style: "normal",
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "size-adjust", value: "120%" }],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${SITE_NAME}: your year on Hypixel SkyBlock`, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { type: "website", siteName: SITE_NAME, title: SITE_NAME, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image", title: SITE_NAME, description: SITE_DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#0d0b14",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${pixel.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
