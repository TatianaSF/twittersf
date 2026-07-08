import { getOptionalEnv } from "@/lib/env";
import { safeCompare } from "@/lib/security";

export type ReviewsAccessResult =
  | {
      ok: true;
      configured: boolean;
    }
  | {
      ok: false;
      error: string;
      status: 401 | 503;
    };

const authRealm = 'Basic realm="TwitterSF Reviews", charset="UTF-8"';

export function verifyReviewsBasicAuthHeader(header: string | null): ReviewsAccessResult {
  const username = getOptionalEnv("REVIEWS_BASIC_AUTH_USERNAME");
  const password = getOptionalEnv("REVIEWS_BASIC_AUTH_PASSWORD");

  if (!username && !password && process.env.NODE_ENV !== "production") {
    return {
      ok: true,
      configured: false,
    };
  }

  if (!username || !password) {
    return {
      ok: false,
      error: "Reviews access is not configured.",
      status: 503,
    };
  }

  if (!header?.startsWith("Basic ")) {
    return unauthorizedResult();
  }

  const credentials = decodeBasicCredentials(header.slice("Basic ".length));

  if (!credentials) {
    return unauthorizedResult();
  }

  if (!safeCompare(credentials.username, username) || !safeCompare(credentials.password, password)) {
    return unauthorizedResult();
  }

  return {
    ok: true,
    configured: true,
  };
}

export function getReviewsAuthChallengeHeaders(): HeadersInit {
  return {
    "Cache-Control": "no-store",
    "WWW-Authenticate": authRealm,
  };
}

function decodeBasicCredentials(value: string):
  | {
      username: string;
      password: string;
    }
  | null {
  let decoded: string;

  try {
    decoded = Buffer.from(value, "base64").toString("utf8");
  } catch {
    return null;
  }

  const separatorIndex = decoded.indexOf(":");

  if (separatorIndex < 0) {
    return null;
  }

  return {
    username: decoded.slice(0, separatorIndex),
    password: decoded.slice(separatorIndex + 1),
  };
}

function unauthorizedResult(): ReviewsAccessResult {
  return {
    ok: false,
    error: "Reviews access requires authentication.",
    status: 401,
  };
}
