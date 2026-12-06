import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/components/site/config";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/demo", "/about"].map((path) => ({ url: absoluteUrl(path) }));
}
