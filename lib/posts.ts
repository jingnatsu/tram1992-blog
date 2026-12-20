import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { type Post, type PostMeta, postMetaSchema, postSchema, slugSchema } from "@/lib/schemas/post";

export type { Post, PostMeta };

/**
 * Posts are written in the tram-1992-bo back office ("Dev blog") and served by
 * its public API. Cached functions revalidate on the "minutes" profile (60s)
 * or immediately when the "posts" tag is invalidated.
 */

function apiUrl(path: string) {
  const base = process.env.BLOG_API_URL?.replace(/\/$/, "");
  if (!base) return null;
  return `${base}/api/dev-posts${path}`;
}

/** Validates one item from the API; returns null (and logs) for malformed data. */
function toPostMeta(value: unknown): PostMeta | null {
  const parsed = postMetaSchema.safeParse(value);
  if (!parsed.success) {
    const slug = typeof value === "object" && value !== null && "slug" in value ? value.slug : undefined;
    console.warn("[posts] skipping malformed post from API:", slug);
    return null;
  }
  return parsed.data;
}

async function fetchJson(path: string): Promise<unknown> {
  const url = apiUrl(path);
  if (!url) {
    console.warn("[posts] BLOG_API_URL is not set; the blog will be empty.");
    return null;
  }

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    // Keep the site up if the back office is unreachable.
    console.error(`[posts] failed to fetch ${url}:`, error);
    return null;
  }
}

/** All published posts (without content), newest first. */
export async function getAllPosts(): Promise<PostMeta[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");

  const data = await fetchJson("");
  if (!Array.isArray(data)) return [];

  return data
    .map(toPostMeta)
    .filter((post): post is PostMeta => post !== null)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function getLatestPosts(count = 3): Promise<PostMeta[]> {
  return (await getAllPosts()).slice(0, count);
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");

  if (!slugSchema.safeParse(slug).success) return null;

  const data = await fetchJson(`/${slug}`);
  const parsed = postSchema.safeParse(data);
  if (!parsed.success) return null;

  return parsed.data;
}
