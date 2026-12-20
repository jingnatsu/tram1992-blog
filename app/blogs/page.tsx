import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { Suspense } from "react";

import { BlogList, BlogListFallback } from "@/components/blog/blog-list";
import { HourglassHero } from "@/components/hourglass-quote";
import { JsonLd } from "@/components/json-ld";
import { siteConfig } from "@/data/site";
import { getAllPosts } from "@/lib/posts";

import { blogDescription } from "./description";

const description = blogDescription;
const blogUrl = `${siteConfig.url}/blogs`;

export const metadata: Metadata = {
  title: "Articles",
  description,
  alternates: { canonical: "/blogs" },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: siteConfig.name,
    url: "/blogs",
    title: "Articles",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Articles",
    description,
  },
};

export default async function BlogsPage() {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");

  const posts = await getAllPosts();

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${blogUrl}#blog`,
    name: `${siteConfig.name}'s blog`,
    description,
    url: blogUrl,
    inLanguage: "en",
    author: { "@type": "Person", name: siteConfig.name, url: siteConfig.url },
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt,
      url: `${blogUrl}/${post.slug}`,
      datePublished: post.date,
      dateModified: post.updatedAt,
      keywords: post.tags.join(", "),
    })),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
      { "@type": "ListItem", position: 2, name: "Articles", item: blogUrl },
    ],
  };

  return (
    <div className="space-y-6 pt-2 pb-8 sm:pt-4 sm:pb-12">
      <JsonLd data={blogJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <HourglassHero />

      <header className="space-y-2">
        <h1 className="text-5xl">
          Articles <span aria-hidden="true">✍️</span>
        </h1>
        <p className="text-base text-muted-foreground">
          Things I learned the hard way, written down so you don&apos;t have to: <mark>React</mark>, Next.js,{" "}
          <mark className="alt">TypeScript</mark>, JavaScript quirks and the tools around them.
        </p>
      </header>

      {posts.length > 0 ? (
        // useSearchParams (for ?tag=) needs a Suspense boundary to keep the page static.
        <Suspense fallback={<BlogListFallback posts={posts} />}>
          <BlogList posts={posts} />
        </Suspense>
      ) : (
        <p className="text-muted-foreground">No articles yet. Check back soon.</p>
      )}
    </div>
  );
}
