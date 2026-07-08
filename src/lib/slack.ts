import { getOptionalEnv } from "@/lib/env";
import type { NormalizedXPostEvent } from "@/lib/x-events";

type SlackMessageResponse = {
  ok: boolean;
  channel?: string;
  ts?: string;
  error?: string;
};

export type SlackNotificationResult =
  | {
      status: "sent";
      channelId: string;
      messageTs: string;
    }
  | {
      status: "skipped";
      reason: "slack_unconfigured";
    };

export function hasSlackNotificationConfig(): boolean {
  return Boolean(getOptionalEnv("SLACK_BOT_TOKEN") && getOptionalEnv("SLACK_CHANNEL_ID"));
}

export async function sendSlackNotification({
  event,
  postId,
}: {
  event: NormalizedXPostEvent;
  postId: number;
}): Promise<SlackNotificationResult> {
  const token = getOptionalEnv("SLACK_BOT_TOKEN");
  const channel = getOptionalEnv("SLACK_CHANNEL_ID");

  if (!token || !channel) {
    return {
      status: "skipped",
      reason: "slack_unconfigured",
    };
  }

  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify({
      channel,
      text: `New X post from @${event.author.username}`,
      blocks: buildPostBlocks(event, postId),
      unfurl_links: false,
      unfurl_media: false,
    }),
  });

  const result = (await response.json()) as SlackMessageResponse;

  if (!response.ok || !result.ok || !result.channel || !result.ts) {
    throw new Error(`Slack chat.postMessage failed: ${result.error ?? response.statusText}`);
  }

  return {
    status: "sent",
    channelId: result.channel,
    messageTs: result.ts,
  };
}

function buildPostBlocks(event: NormalizedXPostEvent, postId: number) {
  const value = JSON.stringify({
    postId,
    xPostId: event.post.xPostId,
  });

  return [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: "New X post",
        emoji: true,
      },
    },
    {
      type: "section",
      fields: [
        {
          type: "mrkdwn",
          text: `*Author*\n${escapeMrkdwn(event.author.displayName)} (@${escapeMrkdwn(
            event.author.username,
          )})`,
        },
        {
          type: "mrkdwn",
          text: `*Published*\n${formatSlackDate(event.post.publishedAt)}`,
        },
      ],
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Original post*\n>${escapeMrkdwn(truncate(event.post.text, 2500))}`,
      },
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: "Reply generation is disabled for this MVP. Review the post in X and reply manually.",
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
          url: event.post.url,
          action_id: "open_in_x",
          value,
        },
        {
          type: "button",
          text: {
            type: "plain_text",
            text: "Done",
            emoji: true,
          },
          style: "primary",
          action_id: "mark_replied",
          value,
        },
        {
          type: "button",
          text: {
            type: "plain_text",
            text: "Skip",
            emoji: true,
          },
          style: "danger",
          action_id: "skip_post",
          value,
        },
      ],
    },
  ];
}

function escapeMrkdwn(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 1)}…`;
}

function formatSlackDate(value: string): string {
  const timestamp = Math.floor(new Date(value).getTime() / 1000);

  if (!Number.isFinite(timestamp)) {
    return value;
  }

  return `<!date^${timestamp}^{date_short_pretty} {time}|${value}>`;
}
