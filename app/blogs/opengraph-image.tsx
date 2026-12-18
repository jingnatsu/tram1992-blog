import { siteConfig } from "@/data/site";
import { ogImageContentType, ogImageSize, renderOgImage } from "@/lib/og-image";

import { blogDescription } from "./description";

export const alt = `Articles by ${siteConfig.name}`;
export const size = ogImageSize;
export const contentType = ogImageContentType;

export default function Image() {
  return renderOgImage({
    eyebrow: "Blog",
    title: "Articles",
    description: blogDescription,
  });
}
