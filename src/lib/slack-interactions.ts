import { z } from "zod";

const slackUserSchema = z
  .object({
    id: z.string().optional(),
    username: z.string().optional(),
    name: z.string().optional(),
  })
  .passthrough();

const slackChannelSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().optional(),
  })
  .passthrough();

const slackMessageSchema = z
  .object({
    ts: z.string().optional(),
    text: z.string().optional(),
  })
  .passthrough();

const slackContainerSchema = z
  .object({
    channel_id: z.string().optional(),
    message_ts: z.string().optional(),
  })
  .passthrough();

const slackActionSchema = z
  .object({
    action_id: z.string().optional(),
    value: z.string().optional(),
  })
  .passthrough();

const slackInteractionPayloadSchema = z
  .object({
    type: z.string().optional(),
    response_url: z.string().url().optional(),
    user: slackUserSchema.optional(),
    channel: slackChannelSchema.optional(),
    message: slackMessageSchema.optional(),
    container: slackContainerSchema.optional(),
    actions: z.array(slackActionSchema).optional(),
  })
  .passthrough();

const actionValueSchema = z
  .object({
    postId: z.coerce.number().int().positive(),
    xPostId: z.string().optional(),
  })
  .passthrough();

export type SlackInteractionPayload = z.infer<typeof slackInteractionPayloadSchema>;
export type SlackInteractionAction = z.infer<typeof slackActionSchema>;
export type SlackActionValue = z.infer<typeof actionValueSchema>;

type ParseResult<T> =
  | {
      ok: true;
      value: T;
    }
  | {
      ok: false;
      error: string;
    };

type SlackMessageResponse = {
  replace_original?: boolean;
  response_type?: "ephemeral" | "in_channel";
  text: string;
  blocks?: Array<Record<string, unknown>>;
};

export function parseSlackInteractionPayload(rawBody: string): ParseResult<SlackInteractionPayload> {
  const params = new URLSearchParams(rawBody);
  const payloadValue = params.get("payload");

  if (!payloadValue) {
    return {
      ok: false,
      error: "Slack interaction payload is missing.",
    };
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(payloadValue);
  } catch {
    return {
      ok: false,
      error: "Slack interaction payload must be valid JSON.",
    };
  }

  const result = slackInteractionPayloadSchema.safeParse(parsed);

  if (!result.success) {
    return {
      ok: false,
      error: "Slack interaction payload shape is not supported.",
    };
  }

  return {
    ok: true,
    value: result.data,
  };
}

export function getPrimarySlackAction(
  payload: SlackInteractionPayload,
): SlackInteractionAction | null {
  return payload.actions?.[0] ?? null;
}

export function parseSlackActionValue(value: string | undefined): ParseResult<SlackActionValue> {
  if (!value) {
    return {
      ok: false,
      error: "Slack action value is missing.",
    };
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(value);
  } catch {
    return {
      ok: false,
      error: "Slack action value must be valid JSON.",
    };
  }

  const result = actionValueSchema.safeParse(parsed);

  if (!result.success) {
    return {
      ok: false,
      error: "Slack action value does not include a valid post id.",
    };
  }

  return {
    ok: true,
    value: result.data,
  };
}

export function buildSlackActionMetadata({
  actionId,
  actionValue,
  payload,
}: {
  actionId: string;
  actionValue: SlackActionValue;
  payload: SlackInteractionPayload;
}) {
  return {
    actionId,
    xPostId: actionValue.xPostId,
    slackUserId: payload.user?.id,
    slackUsername: payload.user?.username ?? payload.user?.name,
    slackChannelId: payload.channel?.id ?? payload.container?.channel_id,
    slackMessageTs: payload.message?.ts ?? payload.container?.message_ts,
  };
}

export function buildSkippedSlackMessage({
  postId,
  postUrl,
  xPostId,
  payload,
}: {
  postId: number;
  postUrl: string;
  xPostId: string;
  payload: SlackInteractionPayload;
}): SlackMessageResponse {
  const skippedBy = payload.user?.id
    ? `<@${payload.user.id}>`
    : payload.user?.username
      ? `@${escapeMrkdwn(payload.user.username)}`
      : "a reviewer";
  const actionValue = JSON.stringify({
    postId,
    xPostId,
  });

  return {
    replace_original: true,
    text: `X post skipped by ${payload.user?.username ?? payload.user?.id ?? "reviewer"}`,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: "X post skipped",
          emoji: true,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Status*\nSkipped by ${skippedBy}. Nothing will be published to X automatically.`,
        },
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `Internal post ID: \`${postId}\` | X post ID: \`${escapeMrkdwn(xPostId)}\``,
          },
        ],
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: {
              type: "plain_text",
              text: "Open in X",
              emoji: true,
            },
            url: postUrl,
            action_id: "open_in_x",
            value: actionValue,
          },
        ],
      },
    ],
  };
}

export function buildRepliedSlackMessage({
  postId,
  postUrl,
  xPostId,
  payload,
}: {
  postId: number;
  postUrl: string;
  xPostId: string;
  payload: SlackInteractionPayload;
}): SlackMessageResponse {
  const repliedBy = payload.user?.id
    ? `<@${payload.user.id}>`
    : payload.user?.username
      ? `@${escapeMrkdwn(payload.user.username)}`
      : "a reviewer";
  const actionValue = JSON.stringify({
    postId,
    xPostId,
  });

  return {
    replace_original: true,
    text: `X post marked replied by ${payload.user?.username ?? payload.user?.id ?? "reviewer"}`,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: "X post reviewed",
          emoji: true,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Status*\nManual reply recorded by ${repliedBy}. Nothing was published automatically by TwitterSF.`,
        },
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `Internal post ID: \`${postId}\` | X post ID: \`${escapeMrkdwn(xPostId)}\``,
          },
        ],
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: {
              type: "plain_text",
              text: "Open in X",
              emoji: true,
            },
            url: postUrl,
            action_id: "open_in_x",
            value: actionValue,
          },
        ],
      },
    ],
  };
}

export async function postSlackResponseUrl({
  body,
  responseUrl,
}: {
  body: SlackMessageResponse;
  responseUrl: string;
}): Promise<
  | {
      status: "sent";
    }
  | {
      status: "failed";
      error: string;
    }
> {
  try {
    const response = await fetch(responseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      return {
        status: "failed",
        error: `Slack response_url returned HTTP ${response.status}.`,
      };
    }

    return {
      status: "sent",
    };
  } catch (error) {
    return {
      status: "failed",
      error: error instanceof Error ? error.message : "Slack response_url request failed.",
    };
  }
}

function escapeMrkdwn(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
