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
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
    return await res.json();
  } catch (error) {
    // During `next build`, a throw inside `"use cache"` aborts page prerendering.
    // Fall back to empty data at build time; at runtime, rethrow so Next.js keeps
    // the last known good cached entry if background revalidation fails.
    if (process.env.NEXT_PHASE === "phase-production-build") {
      console.error(`[posts] failed to fetch ${url} during build:`, error);
      return null;
    }
    throw error;
  }
}

async function fetchAllPostsCached(): Promise<PostMeta[]> {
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

async function fetchPostBySlugCached(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");

  const data = await fetchJson(`/${slug}`);
  const parsed = postSchema.safeParse(data);
  if (!parsed.success) return null;

  return parsed.data;
}

/** All published posts (without content), newest first. */
export async function getAllPosts(): Promise<PostMeta[]> {
  try {
    return await fetchAllPostsCached();
  } catch (error) {
    // Keep the site up if the back office is unreachable and no cached entry exists.
    console.error("[posts] failed to fetch all posts:", error);
    return [];
  }
}

export async function getLatestPosts(count = 3): Promise<PostMeta[]> {
  return (await getAllPosts()).slice(0, count);
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  if (!slugSchema.safeParse(slug).success) return null;

  try {
    return await fetchPostBySlugCached(slug);
  } catch (error) {
    // Keep the site up if the back office is unreachable and no cached entry exists.
    console.error(`[posts] failed to fetch post "${slug}":`, error);
    return null;
  }
}
