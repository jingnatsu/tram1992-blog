import { z } from "zod";

function isLowerAlphaNumeric(value: string) {
  return (
    value.length > 0 &&
    [...value].every((char) => (char >= "a" && char <= "z") || (char >= "0" && char <= "9"))
  );
}

export const slugSchema = z
  .string()
  .refine(
    (value) => value.split("-").every(isLowerAlphaNumeric),
    "Slug must contain lowercase alphanumeric segments separated by hyphens",
  );

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

export const postMetaSchema = z
  .object({
    slug: slugSchema,
    title: z.string(),
    date: isoDateSchema,
    updatedAt: z.unknown().optional(),
    excerpt: z.unknown().optional(),
    tags: z.unknown().optional(),
    readingTimeMinutes: z.unknown().optional(),
  })
  .transform((raw) => ({
    slug: raw.slug,
    title: raw.title,
    date: raw.date,
    // The publish date is editable in the back office, so an edit can predate it;
    // never report a modified date earlier than the published one.
    updatedAt:
      typeof raw.updatedAt === "string" && Date.parse(raw.updatedAt) >= Date.parse(raw.date)
        ? raw.updatedAt
        : raw.date,
    excerpt: typeof raw.excerpt === "string" ? raw.excerpt : "",
    tags: Array.isArray(raw.tags) ? raw.tags.filter((tag): tag is string => typeof tag === "string") : [],
    readingTimeMinutes:
      typeof raw.readingTimeMinutes === "number" && raw.readingTimeMinutes > 0
        ? raw.readingTimeMinutes
        : 1,
  }));

export const postSchema = postMetaSchema.and(
  z.object({
    content: z.string(),
  }),
);

export const revalidatePostsSchema = z.object({
  slug: slugSchema.optional(),
});

export type PostMeta = z.infer<typeof postMetaSchema>;
export type Post = z.infer<typeof postSchema>;
