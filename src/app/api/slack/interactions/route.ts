import { getOptionalEnv } from "@/lib/env";
import { markPostSkipped, recordPostAction } from "@/lib/repository";
import { verifySlackSignature } from "@/lib/security";

export const runtime = "nodejs";

type SlackInteractionPayload = {
  type?: string;
  user?: {
    id?: string;
    username?: string;
    name?: string;
  };
  actions?: Array<{
    action_id?: string;
    value?: string;
  }>;
};

type ActionValue = {
  postId?: number;
  xPostId?: string;
};

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signingSecret = getOptionalEnv("SLACK_SIGNING_SECRET");

  if (!signingSecret) {
    return Response.json(
      {
        ok: false,
        error: "SLACK_SIGNING_SECRET is required for Slack interactions.",
      },
      { status: 500 },
    );
  }

  const validSignature = verifySlackSignature({
    rawBody,
    signingSecret,
    signature: request.headers.get("x-slack-signature"),
    timestamp: request.headers.get("x-slack-request-timestamp"),
  });

  if (!validSignature) {
    return Response.json(
      {
        ok: false,
        error: "Invalid Slack signature.",
      },
      { status: 401 },
    );
  }

  const payload = parseSlackPayload(rawBody);
  const action = payload.actions?.[0];
  const actionValue = parseActionValue(action?.value);

  if (!action?.action_id || !actionValue.postId) {
    return Response.json({
      response_type: "ephemeral",
      text: "No supported action was found.",
    });
  }

  if (action.action_id === "skip_post") {
    await markPostSkipped(actionValue.postId, "slack-interaction");

    return Response.json({
      response_type: "ephemeral",
      text: "Skipped. Nothing will be published to X automatically.",
    });
  }

  if (action.action_id === "open_in_x") {
    await recordPostAction(actionValue.postId, "opened_in_x", "slack-interaction", {
      xPostId: actionValue.xPostId,
      slackUserId: payload.user?.id,
    });

    return Response.json({
      response_type: "ephemeral",
      text: "Recorded open-in-X action.",
    });
  }

  return Response.json({
    response_type: "ephemeral",
    text: "Action received, but no handler is implemented yet.",
  });
}

function parseSlackPayload(rawBody: string): SlackInteractionPayload {
  const params = new URLSearchParams(rawBody);
  const payload = params.get("payload");

  if (!payload) {
    throw new Error("Slack interaction payload is missing.");
  }

  return JSON.parse(payload) as SlackInteractionPayload;
}

function parseActionValue(value: string | undefined): ActionValue {
  if (!value) {
    return {};
  }

  try {
    return JSON.parse(value) as ActionValue;
  } catch {
    return {};
  }
}
