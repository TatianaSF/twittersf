import type { NextRequest } from "next/server";

import {
  getReviewsAuthChallengeHeaders,
  verifyReviewsBasicAuthHeader,
} from "@/lib/reviews-auth";

export function proxy(request: NextRequest) {
  const access = verifyReviewsBasicAuthHeader(request.headers.get("authorization"));

  if (access.ok) {
    return;
  }

  if (access.status === 503) {
    return new Response("Reviews access is not configured.", {
      headers: {
        "Cache-Control": "no-store",
      },
      status: 503,
    });
  }

  return new Response("Authentication required.", {
    headers: getReviewsAuthChallengeHeaders(),
    status: 401,
  });
}

export const config = {
  matcher: ["/reviews", "/reviews/:path*"],
};
