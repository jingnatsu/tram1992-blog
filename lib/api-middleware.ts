import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { checkRateLimit, getClientIp, type RateLimitConfig, rateLimitHeaders } from "@/lib/rate-limit";

const DEFAULT_API_RATE_LIMIT: RateLimitConfig = {
  limit: 30,
  windowMs: 60_000,
  prefix: "api",
};

type InferOrUndefined<T> = T extends z.ZodType ? z.infer<T> : undefined;

export interface ApiValidationOptions<
  TBody extends z.ZodType | undefined = undefined,
  TQuery extends z.ZodType | undefined = undefined,
  TParams extends z.ZodType | undefined = undefined,
> {
  bodySchema?: TBody;
  querySchema?: TQuery;
  paramsSchema?: TParams;
  /** Pass `false` to disable per-handler rate limiting (e.g. when handled by proxy). */
  rateLimit?: RateLimitConfig | false;
}

export interface ValidatedApiContext<TBody, TQuery, TParams> {
  request: NextRequest;
  body: TBody;
  query: TQuery;
  params: TParams;
}

type RouteContext = {
  params?: Promise<Record<string, string | string[] | undefined>>;
};

function formatZodIssues(error: z.ZodError) {
  return z.flattenError(error).fieldErrors;
}

/**
 * Wraps a Next.js App Router API handler with:
 * 1. In-memory rate limiting (with `X-RateLimit-*` and `Retry-After` headers)
 * 2. Zod validation for route `params`, URL `query`, and JSON `body`
 * 3. Safe error handling
 */
export function withApiValidation<
  TBody extends z.ZodType | undefined = undefined,
  TQuery extends z.ZodType | undefined = undefined,
  TParams extends z.ZodType | undefined = undefined,
>(
  options: ApiValidationOptions<TBody, TQuery, TParams>,
  handler: (
    ctx: ValidatedApiContext<
      InferOrUndefined<TBody>,
      InferOrUndefined<TQuery>,
      InferOrUndefined<TParams>
    >,
  ) => Promise<Response> | Response,
) {
  return async (request: NextRequest, routeContext?: RouteContext): Promise<Response> => {
    let limitHeaders: Record<string, string> = {};

    if (options.rateLimit !== false) {
      const config = options.rateLimit ?? {
        ...DEFAULT_API_RATE_LIMIT,
        prefix: `api:${request.nextUrl.pathname}`,
      };
      const ip = getClientIp(request.headers);
      const rateResult = checkRateLimit(ip, config);
      limitHeaders = rateLimitHeaders(rateResult);

      if (!rateResult.allowed) {
        return NextResponse.json(
          { error: "Too many requests. Please try again later." },
          { status: 429, headers: limitHeaders },
        );
      }
    }

    let parsedParams: unknown = undefined;
    if (options.paramsSchema) {
      const rawParams = routeContext?.params ? await routeContext.params : {};
      const result = options.paramsSchema.safeParse(rawParams);
      if (!result.success) {
        return NextResponse.json(
          { error: "Invalid route parameters", fieldErrors: formatZodIssues(result.error) },
          { status: 400, headers: limitHeaders },
        );
      }
      parsedParams = result.data;
    }

    let parsedQuery: unknown = undefined;
    if (options.querySchema) {
      const rawQuery = Object.fromEntries(request.nextUrl.searchParams.entries());
      const result = options.querySchema.safeParse(rawQuery);
      if (!result.success) {
        return NextResponse.json(
          { error: "Invalid query parameters", fieldErrors: formatZodIssues(result.error) },
          { status: 400, headers: limitHeaders },
        );
      }
      parsedQuery = result.data;
    }

    let parsedBody: unknown = undefined;
    if (options.bodySchema) {
      let rawBody: unknown;
      try {
        rawBody = await request.json();
      } catch {
        return NextResponse.json(
          { error: "Invalid JSON request body" },
          { status: 400, headers: limitHeaders },
        );
      }

      const result = options.bodySchema.safeParse(rawBody);
      if (!result.success) {
        return NextResponse.json(
          { error: "Validation failed", fieldErrors: formatZodIssues(result.error) },
          { status: 400, headers: limitHeaders },
        );
      }
      parsedBody = result.data;
    }

    try {
      const response = await handler({
        request,
        body: parsedBody as InferOrUndefined<TBody>,
        query: parsedQuery as InferOrUndefined<TQuery>,
        params: parsedParams as InferOrUndefined<TParams>,
      });

      for (const [key, value] of Object.entries(limitHeaders)) {
        response.headers.set(key, value);
      }
      return response;
    } catch (error) {
      console.error(`[api] unhandled error in ${request.nextUrl.pathname}:`, error);
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500, headers: limitHeaders },
      );
    }
  };
}
