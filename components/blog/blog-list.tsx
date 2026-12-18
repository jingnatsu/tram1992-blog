"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

import { BlogCard } from "@/components/blog/blog-card";
import type { PostMeta } from "@/lib/posts";
import { cn } from "@/lib/utils";

interface TagCount {
  /** Lowercased key used for matching and in the URL. */
  key: string;
  label: string;
  count: number;
}

/** Unique tags (case-insensitive), most used first, then alphabetical. */
function collectTags(posts: PostMeta[]): TagCount[] {
  const tags = new Map<string, TagCount>();
  for (const post of posts) {
    for (const tag of new Set(post.tags.map((t) => t.trim()).filter(Boolean))) {
      const key = tag.toLowerCase();
      const entry = tags.get(key);
      if (entry) entry.count += 1;
      else tags.set(key, { key, label: tag, count: 1 });
    }
  }
  return [...tags.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

function PostList({ posts }: { posts: PostMeta[] }) {
  return (
    <ul className="space-y-4">
      {posts.map((post) => (
        <li key={post.slug}>
          <BlogCard post={post} />
        </li>
      ))}
    </ul>
  );
}

function FilterChip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-sm border border-dotted border-border px-2 text-sm leading-6 transition-colors outline-none hover:bg-card-hover focus-visible:ring-3 focus-visible:ring-ring/50",
        pressed ? "bg-highlight-alt text-foreground" : "text-muted-foreground"
      )}
    >
      {children}
    </button>
  );
}

/** Post list with tag filter chips. The active tag lives in `?tag=` so filtered views can be shared. */
export function BlogList({ posts }: { posts: PostMeta[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tags = collectTags(posts);
  const requested = searchParams.get("tag")?.toLowerCase() ?? null;
  // Ignore unknown tags in the URL instead of showing an empty list.
  const active = tags.some((t) => t.key === requested) ? requested : null;
  const visible = active ? posts.filter((p) => p.tags.some((t) => t.trim().toLowerCase() === active)) : posts;

  function select(key: string | null) {
    const params = new URLSearchParams(searchParams);
    if (key) params.set("tag", key);
    else params.delete("tag");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <div className="space-y-5">
      {tags.length > 1 && (
        <fieldset className="flex flex-wrap gap-1.5">
          <legend className="sr-only">Filter by tag</legend>
          <FilterChip pressed={active === null} onClick={() => select(null)}>
            All <span className="opacity-60">{posts.length}</span>
          </FilterChip>
          {tags.map((tag) => (
            <FilterChip key={tag.key} pressed={active === tag.key} onClick={() => select(tag.key)}>
              #{tag.label} <span className="opacity-60">{tag.count}</span>
            </FilterChip>
          ))}
        </fieldset>
      )}

      <p className="sr-only" aria-live="polite">
        {active ? `${visible.length} articles tagged ${active}` : `${posts.length} articles`}
      </p>

      <PostList posts={visible} />
    </div>
  );
}

/** Rendered before search params are available (static HTML): the full, unfiltered list. */
export function BlogListFallback({ posts }: { posts: PostMeta[] }) {
  return <PostList posts={posts} />;
}
