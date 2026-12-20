import rehypeShiki from "@shikijs/rehype";
import type { MDXComponents } from "mdx/types";
import { cacheLife, cacheTag } from "next/cache";
import { MDXRemote } from "next-mdx-remote/rsc";
import Link from "next/link";
import type { ComponentProps } from "react";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";

const SAFE_EXTERNAL_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);
const SCHEME_PREFIX_RE = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;
const DUMMY_BASE = "https://example.invalid";

function classifyHref(href: string): "hash" | "relative" | "external" | "unsafe" {
  const trimmed = href.trim();
  if (!trimmed) return "unsafe";
  if (trimmed.startsWith("#")) return "hash";

  if (!trimmed.startsWith("//") && !SCHEME_PREFIX_RE.test(trimmed)) {
    try {
      const resolved = new URL(trimmed, DUMMY_BASE);
      return resolved.origin === DUMMY_BASE ? "relative" : "unsafe";
    } catch {
      return "unsafe";
    }
  }

  try {
    const parsed = new URL(trimmed, DUMMY_BASE);
    return SAFE_EXTERNAL_PROTOCOLS.has(parsed.protocol) ? "external" : "unsafe";
  } catch {
    return "unsafe";
  }
}

function MdxLink({ href = "", children, ...props }: ComponentProps<"a">) {
  const kind = classifyHref(href);

  if (kind === "relative") {
    return (
      <Link href={href} {...props}>
        {children}
      </Link>
    );
  }
  if (kind === "hash") {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }
  if (kind === "unsafe") {
    return <span>{children}</span>;
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

const components: MDXComponents = {
  a: MdxLink,
};

export async function MdxContent({ source }: { source: string }) {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");

  return (
    <MDXRemote
      source={source}
      components={components}
      options={{
        mdxOptions: {
          // Posts come from the back office as plain Markdown: parse as "md" so
          // characters like "<" or "{" in prose can't break the page like MDX would.
          format: "md",
          // GFM adds tables, strikethrough, task lists and autolinks.
          remarkPlugins: [remarkGfm],
          rehypePlugins: [
            rehypeSlug,
            [
              rehypeShiki,
              { themes: { light: "github-light", dark: "github-dark" } },
            ],
          ],
        },
      }}
    />
  );
}
