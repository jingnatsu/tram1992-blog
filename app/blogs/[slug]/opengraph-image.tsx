import { siteConfig } from "@/data/site";
import { formatDate } from "@/lib/format-date";
import { ogImageContentType, ogImageSize, renderOgImage } from "@/lib/og-image";
import { getAllPosts, getPostBySlug } from "@/lib/posts";

export const alt = `Article on ${siteConfig.name}'s blog`;
export const size = ogImageSize;
export const contentType = ogImageContentType;

export async function generateStaticParams() {
  const posts = await getAllPosts();
  return posts.length > 0 ? posts.map(({ slug }) => ({ slug })) : [{ slug: "_" }];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getPostBySlug((await params).slug);

  return renderOgImage({
    eyebrow: post ? `Article · ${formatDate(post.date)}` : "Article",
    title: post?.title ?? "Article",
    description: post?.excerpt,
  });
}
