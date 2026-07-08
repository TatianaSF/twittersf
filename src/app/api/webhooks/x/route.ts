import { getOptionalEnv, getXApiMode } from "@/lib/env";
import { hmacSha256Base64, verifyBase64Sha256Signature } from "@/lib/security";
import { processIncomingXPost } from "@/lib/workflow";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const crcToken = url.searchParams.get("crc_token");

  if (crcToken) {
    const secret = getOptionalEnv("X_WEBHOOK_SECRET");

    if (!secret) {
      return Response.json(
        {
          ok: false,
          error: "X_WEBHOOK_SECRET is required for webhook verification.",
        },
        { status: 500 },
      );
    }

    return Response.json({
      response_token: `sha256=${hmacSha256Base64(secret, crcToken)}`,
    });
  }

  return Response.json({
    ok: true,
    endpoint: "/api/webhooks/x",
    mode: getXApiMode(),
  });
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const verification = verifyWebhookRequest(request, rawBody);

  if (!verification.ok) {
    return Response.json(
      {
        ok: false,
        error: verification.error,
      },
      { status: verification.status },
    );
  }

  let payload: unknown;

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return Response.json(
      {
        ok: false,
        error: "Request body must be valid JSON.",
      },
      { status: 400 },
    );
  }

  try {
    const result = await processIncomingXPost(payload, "x-webhook");

    return Response.json(result, {
      status: result.persistence === "duplicate" ? 200 : 202,
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to process webhook payload.",
      },
      { status: 400 },
    );
  }
}

function verifyWebhookRequest(
  request: Request,
  rawBody: string,
):
  | {
      ok: true;
    }
  | {
      ok: false;
      status: number;
      error: string;
    } {
  const mode = getXApiMode();
  const secret = getOptionalEnv("X_WEBHOOK_SECRET");

  if (mode === "mock" && !secret) {
    return { ok: true };
  }

  if (!secret) {
    return {
      ok: false,
      status: 500,
      error: "X_WEBHOOK_SECRET is required outside mock mode.",
    };
  }

  const signature = request.headers.get("x-twitter-webhooks-signature");
  const valid = verifyBase64Sha256Signature({
    header: signature,
    payload: rawBody,
    secret,
  });

  if (!valid) {
    return {
      ok: false,
      status: 401,
      error: "Invalid X webhook signature.",
    };
  }

  return { ok: true };
}
