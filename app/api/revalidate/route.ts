import { timingSafeEqual } from "node:crypto";

import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

import { withApiValidation } from "@/lib/api-middleware";
import { revalidatePostsSchema } from "@/lib/schemas/post";

function isAuthorized(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader?.startsWith("Bearer ")) return false;
  const token = authHeader.slice("Bearer ".length);
  const tokenBuf = Buffer.from(token);
  const secretBuf = Buffer.from(expectedSecret);
  if (tokenBuf.length !== secretBuf.length) return false;
  return timingSafeEqual(tokenBuf, secretBuf);
}

/**
 * On-demand ISR revalidation endpoint for blog posts.
 * Validates body with Zod (`revalidatePostsSchema`) and enforces rate limiting.
 */
export const POST = withApiValidation(
  {
    bodySchema: revalidatePostsSchema,
    rateLimit: { limit: 10, windowMs: 60_000, prefix: "api:revalidate" },
  },
  ({ request, body }) => {
    const secret = process.env.REVALIDATE_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: "Revalidation is not configured" },
        { status: 503 },
      );
    }

    if (!isAuthorized(request.headers.get("authorization"), secret)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    revalidateTag("posts", "max");
    if (body.slug) {
      revalidatePath(`/blogs/${body.slug}`);
    }

    return NextResponse.json({
      revalidated: true,
      slug: body.slug ?? null,
    });
  },
);
