import { createHmac, timingSafeEqual } from "node:crypto";

export function hmacSha256Base64(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64");
}

export function hmacSha256Hex(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function safeCompare(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyBase64Sha256Signature({
  header,
  payload,
  secret,
}: {
  header: string | null;
  payload: string;
  secret: string;
}): boolean {
  if (!header) {
    return false;
  }

  const expected = `sha256=${hmacSha256Base64(secret, payload)}`;
  return safeCompare(header, expected);
}

export function verifySlackSignature({
  rawBody,
  signature,
  signingSecret,
  timestamp,
  toleranceSeconds = 300,
}: {
  rawBody: string;
  signature: string | null;
  signingSecret: string;
  timestamp: string | null;
  toleranceSeconds?: number;
}): boolean {
  if (!signature || !timestamp) {
    return false;
  }

  const requestTime = Number(timestamp);

  if (!Number.isFinite(requestTime)) {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);

  if (Math.abs(now - requestTime) > toleranceSeconds) {
    return false;
  }

  const baseString = `v0:${timestamp}:${rawBody}`;
  const expected = `v0=${hmacSha256Hex(signingSecret, baseString)}`;
  return safeCompare(signature, expected);
}
