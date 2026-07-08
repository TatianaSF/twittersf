import { getOptionalEnv } from "@/lib/env";
import { safeCompare } from "@/lib/security";
import { processIncomingXPost } from "@/lib/workflow";

export const runtime = "nodejs";

const fixture = {
  type: "post.create",
  event_id: "mock-event-001",
  post: {
    id: "1932817394012345678",
    text: "Shipping a small, compliant Slack review loop for new X posts. The MVP should notify humans, not auto-reply.",
    created_at: "2026-07-07T18:00:00.000Z",
    author: {
      id: "2244994945",
      username: "twittersf",
      name: "TwitterSF Demo",
    },
  },
};

export async function GET() {
  return Response.json({
    ok: true,
    fixture,
  });
}

export async function POST(request: Request) {
  const guard = verifyProductionMockGuard(request);

  if (!guard.ok) {
    return Response.json(
      {
        ok: false,
        error: guard.error,
      },
      { status: guard.status },
    );
  }

  let payload: unknown = fixture;
  const rawBody = await request.text();

  if (rawBody.trim().length > 0) {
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
  }

  try {
    const result = await processIncomingXPost(payload, "mock-x-webhook");
    return Response.json(result, { status: 202 });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to process mock payload.",
      },
      { status: 400 },
    );
  }
}

function verifyProductionMockGuard(
  request: Request,
):
  | {
      ok: true;
    }
  | {
      ok: false;
      status: number;
      error: string;
    } {
  if (process.env.NODE_ENV !== "production") {
    return { ok: true };
  }

  const secret = getOptionalEnv("MOCK_WEBHOOK_SECRET");

  if (!secret) {
    return {
      ok: false,
      status: 404,
      error: "Mock webhook is disabled in production.",
    };
  }

  const provided = request.headers.get("x-mock-webhook-secret");

  if (!provided || !safeCompare(provided, secret)) {
    return {
      ok: false,
      status: 401,
      error: "Invalid mock webhook secret.",
    };
  }

  return { ok: true };
}
