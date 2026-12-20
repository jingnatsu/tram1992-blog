import { cacheLife, cacheTag } from "next/cache";

import { Interests } from "@/components/home/interests";
import { Intro } from "@/components/home/intro";
import { LatestPosts } from "@/components/home/latest-posts";
import { Reveal } from "@/components/home/reveal";
import { Skills } from "@/components/home/skills";
import { Socials } from "@/components/home/socials";
import { Timeline } from "@/components/home/timeline";
import { JsonLd } from "@/components/json-ld";
import { siteConfig } from "@/data/site";
import { timeline } from "@/data/timeline";
import { getLatestPosts } from "@/lib/posts";

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: siteConfig.name,
  jobTitle: siteConfig.role,
  description: siteConfig.description,
  ...(siteConfig.avatar && { image: `${siteConfig.url}${siteConfig.avatar}` }),
  email: `mailto:${siteConfig.email}`,
  url: siteConfig.url,
  address: { "@type": "PostalAddress", addressCountry: "VN" },
  sameAs: siteConfig.socials.map((social) => social.href),
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteConfig.name,
  description: siteConfig.description,
  url: siteConfig.url,
  inLanguage: "en",
  author: { "@type": "Person", name: siteConfig.name, url: siteConfig.url },
};

export default async function HomePage() {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");

  const latestPosts = await getLatestPosts(3);

  return (
    <div className="flex flex-col gap-16 py-8 sm:py-12">
      <JsonLd data={personJsonLd} />
      <JsonLd data={websiteJsonLd} />
      <Intro />
      {/* Everything below the intro slides in as it scrolls into view, so nothing half-peeks above the fold. */}
      <Reveal>
        <Interests />
      </Reveal>
      <Reveal>
        <Skills />
      </Reveal>
      <Reveal>
        <Timeline items={timeline} />
      </Reveal>
      <Reveal>
        <LatestPosts posts={latestPosts} />
      </Reveal>
      <Reveal>
        <Socials />
      </Reveal>
    </div>
  );
}
