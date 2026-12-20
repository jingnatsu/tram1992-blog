import "server-only";

import { headers } from "next/headers";
import { z } from "zod";

import { checkRateLimit, getClientIp, type RateLimitConfig } from "@/lib/rate-limit";

const DEFAULT_ACTION_RATE_LIMIT: RateLimitConfig = {
  limit: 20,
  windowMs: 60_000,
};

export type ActionErrorCode = "RATE_LIMITED" | "VALIDATION_ERROR" | "INTERNAL_ERROR";

export type ActionResult<TOutput> =
  | { ok: true; data: TOutput }
  | {
      ok: false;
      code: ActionErrorCode;
      error: string;
      fieldErrors?: Record<string, string[] | undefined>;
    };

export interface ValidatedActionOptions<TSchema extends z.ZodType> {
  /** Unique action identifier used for rate-limit buckets and error logs. */
  name: string;
  schema: TSchema;
  rateLimit?: RateLimitConfig | false;
}

/**
 * Wraps a Next.js Server Action with rate limiting and Zod input validation.
 */
export function createValidatedAction<TSchema extends z.ZodType, TOutput>(
  options: ValidatedActionOptions<TSchema>,
  handler: (input: z.infer<TSchema>) => Promise<TOutput>,
): (rawInput: z.input<TSchema>) => Promise<ActionResult<TOutput>> {
  return async (rawInput: z.input<TSchema>): Promise<ActionResult<TOutput>> => {
    if (options.rateLimit !== false) {
      const requestHeaders = await headers();
      const ip = getClientIp(requestHeaders);
      const config = options.rateLimit ?? {
        ...DEFAULT_ACTION_RATE_LIMIT,
        prefix: `action:${options.name}`,
      };
      const rateResult = checkRateLimit(ip, config);

      if (!rateResult.allowed) {
        return {
          ok: false,
          code: "RATE_LIMITED",
          error: `Too many requests. Please retry in ${rateResult.retryAfterSeconds}s.`,
        };
      }
    }

    const parsed = options.schema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        error: "Invalid input",
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
      };
    }

    try {
      const data = await handler(parsed.data);
      return { ok: true, data };
    } catch (error) {
      console.error(`[action:${options.name}] unhandled error:`, error);
      return {
        ok: false,
        code: "INTERNAL_ERROR",
        error: "Something went wrong. Please try again.",
      };
    }
  };
}
