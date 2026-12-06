import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/components/site/config";

export default function robots(): MetadataRoute.Robots {
  return {
    // Share cards stay crawlable: some social crawlers honour robots.txt when fetching og:image.
    rules: { userAgent: "*", allow: ["/", "/api/card/"], disallow: "/api/recap/" },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
