import { getOptionalEnv } from "@/lib/env";
import { markPostManuallyReplied, markPostSkipped, recordPostAction } from "@/lib/repository";
import { verifySlackSignature } from "@/lib/security";
import {
  buildRepliedSlackMessage,
  buildSkippedSlackMessage,
  buildSlackActionMetadata,
  getPrimarySlackAction,
  parseSlackActionValue,
  parseSlackInteractionPayload,
  postSlackResponseUrl,
} from "@/lib/slack-interactions";

export const runtime = "nodejs";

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

  const parsedPayload = parseSlackInteractionPayload(rawBody);

  if (!parsedPayload.ok) {
    return Response.json(
      {
        ok: false,
        error: parsedPayload.error,
      },
      { status: 400 },
    );
  }

  const payload = parsedPayload.value;

  if (payload.type !== "block_actions") {
    return slackEphemeral("This Slack interaction type is not supported yet.");
  }

  const action = getPrimarySlackAction(payload);

  if (!action?.action_id) {
    return slackEphemeral("No supported action was found.");
  }

  const parsedActionValue = parseSlackActionValue(action.value);

  if (!parsedActionValue.ok) {
    return slackEphemeral(parsedActionValue.error);
  }

  const actionValue = parsedActionValue.value;
  const metadata = buildSlackActionMetadata({
    actionId: action.action_id,
    actionValue,
    payload,
  });

  if (action.action_id === "skip_post") {
    const result = await markPostSkipped({
      metadata,
      postId: actionValue.postId,
      source: "slack-interaction",
    });

    if (result.status === "skipped") {
      return slackEphemeral("Database is not configured, so this post could not be skipped.");
    }

    if (result.status === "not_found") {
      return slackEphemeral("This post was not found in the review database.");
    }

    if (payload.response_url) {
      const responseUrlResult = await postSlackResponseUrl({
        responseUrl: payload.response_url,
        body: buildSkippedSlackMessage({
          payload,
          postId: result.postId,
          postUrl: result.postUrl,
          xPostId: result.xPostId,
        }),
      });

      if (responseUrlResult.status === "failed") {
        await recordPostAction(result.postId, "slack_message_update_failed", "slack-interaction", {
          error: responseUrlResult.error,
          sourceAction: "skip_post",
        });

        return slackEphemeral(
          "Skipped. The database was updated, but Slack could not update the original message.",
        );
      }
    }

    return slackEphemeral("Skipped. Nothing will be published to X automatically.");
  }

  if (action.action_id === "mark_replied") {
    const result = await markPostManuallyReplied({
      metadata,
      postId: actionValue.postId,
      source: "slack-interaction",
    });

    if (result.status === "skipped") {
      return slackEphemeral("Database is not configured, so this post could not be marked done.");
    }

    if (result.status === "not_found") {
      return slackEphemeral("This post was not found in the review database.");
    }

    if (payload.response_url) {
      const responseUrlResult = await postSlackResponseUrl({
        responseUrl: payload.response_url,
        body: buildRepliedSlackMessage({
          payload,
          postId: result.postId,
          postUrl: result.postUrl,
          xPostId: result.xPostId,
        }),
      });

      if (responseUrlResult.status === "failed") {
        await recordPostAction(result.postId, "slack_message_update_failed", "slack-interaction", {
          error: responseUrlResult.error,
          sourceAction: "mark_replied",
        });

        return slackEphemeral(
          "Done. The database was updated, but Slack could not update the original message.",
        );
      }
    }

    return slackEphemeral("Done. Manual reply recorded.");
  }

  if (action.action_id === "open_in_x") {
    await recordPostAction(actionValue.postId, "opened_in_x", "slack-interaction", metadata);

    return slackEphemeral("Recorded open-in-X action.");
  }

  return slackEphemeral("Action received, but no handler is implemented yet.");
}

function slackEphemeral(text: string) {
  return Response.json({
    response_type: "ephemeral",
    text,
  });
}
