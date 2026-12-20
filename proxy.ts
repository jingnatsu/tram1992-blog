import { type NextRequest, NextResponse } from "next/server";

import { checkRateLimit, getClientIp, rateLimitHeaders } from "@/lib/rate-limit";

const API_PROXY_RATE_LIMIT = {
  limit: 60,
  windowMs: 60_000,
  prefix: "proxy:api",
};

/**
 * Next.js 16 Proxy: enforces baseline IP rate limiting for all `/api/*` routes.
 */
export function proxy(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const result = checkRateLimit(ip, API_PROXY_RATE_LIMIT);
  const headers = rateLimitHeaders(result);

  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers },
    );
  }

  const response = NextResponse.next();
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
