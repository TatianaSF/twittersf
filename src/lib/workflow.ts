import { saveIncomingPost, updatePostSlackDelivery } from "@/lib/repository";
import { sendSlackNotification } from "@/lib/slack";
import { normalizeXPostEvent } from "@/lib/x-events";

export type ProcessIncomingPostResult = {
  ok: boolean;
  eventType?: "post.create";
  xPostId?: string;
  postUrl?: string;
  persistence:
    | "inserted"
    | "duplicate"
    | "skipped_database_unconfigured"
    | "failed";
  slack: "sent" | "skipped_duplicate" | "skipped_database_unconfigured" | "skipped_unconfigured" | "failed";
  message?: string;
};

export async function processIncomingXPost(
  payload: unknown,
  source: string,
): Promise<ProcessIncomingPostResult> {
  const event = normalizeXPostEvent(payload);
  const stored = await saveIncomingPost(event, source);

  if (stored.status === "skipped") {
    return {
      ok: true,
      eventType: event.eventType,
      xPostId: event.post.xPostId,
      postUrl: event.post.url,
      persistence: "skipped_database_unconfigured",
      slack: "skipped_database_unconfigured",
      message: "DATABASE_URL is not configured, so the event was not persisted or sent to Slack.",
    };
  }

  if (stored.status === "duplicate") {
    return {
      ok: true,
      eventType: event.eventType,
      xPostId: stored.xPostId,
      postUrl: stored.postUrl,
      persistence: "duplicate",
      slack: "skipped_duplicate",
      message: "Duplicate post event ignored.",
    };
  }

  const slackResult = await sendSlackNotification({
    event,
    postId: stored.postId,
  });

  if (slackResult.status === "sent") {
    await updatePostSlackDelivery({
      channelId: slackResult.channelId,
      messageTs: slackResult.messageTs,
      postId: stored.postId,
    });

    return {
      ok: true,
      eventType: event.eventType,
      xPostId: stored.xPostId,
      postUrl: stored.postUrl,
      persistence: "inserted",
      slack: "sent",
    };
  }

  return {
    ok: true,
    eventType: event.eventType,
    xPostId: stored.xPostId,
    postUrl: stored.postUrl,
    persistence: "inserted",
    slack: "skipped_unconfigured",
    message: "Slack notification config is incomplete.",
  };
}
