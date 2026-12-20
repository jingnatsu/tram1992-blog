import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";

import { siteConfig } from "@/data/site";
import { getAllPosts } from "@/lib/posts";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");

  const posts = await getAllPosts();
  // Newest edit across all posts: the listing and home page change whenever any post does.
  const latestPostDate = posts.map((post) => post.updatedAt).sort().at(-1);

  return [
    { url: siteConfig.url, lastModified: latestPostDate, changeFrequency: "monthly", priority: 1 },
    {
      url: `${siteConfig.url}/blogs`,
      lastModified: latestPostDate,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...posts.map((post) => ({
      url: `${siteConfig.url}/blogs/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
