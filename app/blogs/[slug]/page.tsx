import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { MdxContent } from "@/components/blog/mdx-content";
import { PostTags } from "@/components/blog/post-tags";
import { TableOfContents } from "@/components/blog/table-of-contents";
import { JsonLd } from "@/components/json-ld";
import { siteConfig } from "@/data/site";
import { formatDate } from "@/lib/format-date";
import { getAllPosts, getPostBySlug } from "@/lib/posts";
import { extractToc } from "@/lib/toc";

interface PostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const posts = await getAllPosts();
  return posts.length > 0 ? posts.map(({ slug }) => ({ slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const post = await getPostBySlug((await params).slug);
  if (!post) return {};

  const url = `/blogs/${post.slug}`;
  return {
    title: post.title,
    description: post.excerpt,
    keywords: post.tags,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      locale: "en_US",
      url,
      siteName: siteConfig.name,
      title: post.title,
      description: post.excerpt,
      publishedTime: post.date,
      modifiedTime: post.updatedAt,
      authors: [siteConfig.name],
      tags: post.tags,
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.excerpt },
  };
}

function PostPageFallback() {
  return (
    <div className="pt-2 pb-8 sm:pt-4 sm:pb-12">
      <div className="space-y-4">
        <div className="h-5 w-24 rounded-sm bg-muted motion-safe:animate-pulse" />
        <div className="h-12 w-3/4 rounded-sm bg-muted motion-safe:animate-pulse" />
        <div className="h-4 w-40 rounded-sm bg-muted motion-safe:animate-pulse" />
      </div>
    </div>
  );
}

export default function PostPage({ params }: PostPageProps) {
  return (
    <Suspense fallback={<PostPageFallback />}>
      <PostArticle params={params} />
    </Suspense>
  );
}

async function PostArticle({ params }: PostPageProps) {
  const post = await getPostBySlug((await params).slug);
  if (!post) notFound();

  const headings = extractToc(post.content);
  const postUrl = `${siteConfig.url}/blogs/${post.slug}`;
  const postJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.updatedAt,
    inLanguage: "en",
    keywords: post.tags.join(", "),
    url: postUrl,
    mainEntityOfPage: { "@type": "WebPage", "@id": postUrl },
    image: `${postUrl}/opengraph-image`,
    author: { "@type": "Person", name: siteConfig.name, url: siteConfig.url },
    publisher: { "@type": "Person", name: siteConfig.name, url: siteConfig.url },
    isPartOf: { "@type": "Blog", "@id": `${siteConfig.url}/blogs#blog` },
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
      { "@type": "ListItem", position: 2, name: "Articles", item: `${siteConfig.url}/blogs` },
      { "@type": "ListItem", position: 3, name: post.title, item: postUrl },
    ],
  };

  return (
    <div
      className="pt-2 pb-8 sm:pt-4 sm:pb-12 lg:wide-breakout lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-16"
    >
      <JsonLd data={postJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <article className="min-w-0">
        <header className="space-y-3 border-b-2 border-dotted border-border pb-6">
          <Link
            href="/blogs"
            className="hl-link plain inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            All articles
          </Link>
          <h1 className="text-4xl leading-tight text-pretty sm:text-5xl">
            {post.title}
          </h1>
          <div className="flex items-center gap-2 text-muted-foreground">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span aria-hidden="true">·</span>
            <span>{post.readingTimeMinutes} min read</span>
          </div>
          <PostTags tags={post.tags} />
        </header>

        <TableOfContents headings={headings} variant="inline" className="mt-8 lg:hidden" />

        <div className="prose prose-2xl mt-8 max-w-none prose-p:text-justify prose-p:hyphens-auto prose-li:text-justify prose-li:hyphens-auto prose-code:hyphens-none prose-headings:scroll-mt-8 prose-headings:font-display prose-headings:font-normal prose-h2:text-4xl prose-h3:text-3xl prose-a:decoration-wavy prose-a:decoration-brand/60 prose-a:underline-offset-6 prose-a:hover:bg-highlight prose-strong:bg-highlight-alt/70 prose-strong:px-1 prose-code:rounded-sm prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:text-[0.85em] prose-code:font-normal prose-code:before:content-none prose-code:after:content-none prose-pre:border-2 prose-pre:border-dotted prose-pre:border-border prose-pre:text-base prose-pre:leading-7 [&_pre_code]:bg-transparent [&_pre_code]:p-0">
          <MdxContent source={post.content} />
        </div>
      </article>

      <aside className="hidden lg:block">
        <TableOfContents headings={headings} variant="sidebar" />
      </aside>
    </div>
  );
}
