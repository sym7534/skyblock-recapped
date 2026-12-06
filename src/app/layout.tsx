import type { Metadata } from "next";
import { Archivo, Pixelify_Sans } from "next/font/google";
import "./globals.css";

// Display face. The width axis (62-125) is what the big kinetic headlines stretch.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

// Small pixel labels only.
const pixelify = Pixelify_Sans({
  variable: "--font-pixelify",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "SkyBlock Recapped",
  description: "Your year on Hypixel SkyBlock, recapped.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${pixelify.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
