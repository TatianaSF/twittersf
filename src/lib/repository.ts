import { getSql, hasDatabaseUrl } from "@/lib/database";
import type { NormalizedXPostEvent } from "@/lib/x-events";

export type StoredPostResult =
  | {
      status: "inserted";
      postId: number;
      xPostId: string;
      postUrl: string;
    }
  | {
      status: "duplicate";
      postId: number;
      xPostId: string;
      postUrl: string;
    }
  | {
      status: "skipped";
      reason: "database_unconfigured";
      xPostId: string;
      postUrl: string;
    };

type IdRow = {
  id: number;
};

export async function saveIncomingPost(
  event: NormalizedXPostEvent,
  source: string,
): Promise<StoredPostResult> {
  if (!hasDatabaseUrl()) {
    return {
      status: "skipped",
      reason: "database_unconfigured",
      xPostId: event.post.xPostId,
      postUrl: event.post.url,
    };
  }

  const sql = getSql();

  const authorRows = asRows<IdRow>(await sql`
    INSERT INTO authors (
      x_user_id,
      username,
      display_name,
      subscription_status,
      updated_at
    )
    VALUES (
      ${event.author.xUserId},
      ${event.author.username},
      ${event.author.displayName},
      'pending',
      now()
    )
    ON CONFLICT (x_user_id)
    DO UPDATE SET
      username = EXCLUDED.username,
      display_name = EXCLUDED.display_name,
      updated_at = now()
    RETURNING id
  `);

  const authorId = authorRows[0].id;

  const postRows = asRows<IdRow>(await sql`
    INSERT INTO posts (
      x_post_id,
      author_id,
      post_text,
      post_url,
      published_at,
      received_at,
      processing_status,
      raw_payload,
      updated_at
    )
    VALUES (
      ${event.post.xPostId},
      ${authorId},
      ${event.post.text},
      ${event.post.url},
      ${event.post.publishedAt},
      now(),
      'received',
      ${JSON.stringify(event.rawPayload)}::jsonb,
      now()
    )
    ON CONFLICT (x_post_id)
    DO NOTHING
    RETURNING id
  `);

  if (postRows.length === 0) {
    const existingRows = asRows<IdRow>(await sql`
      SELECT id
      FROM posts
      WHERE x_post_id = ${event.post.xPostId}
      LIMIT 1
    `);
    const postId = existingRows[0].id;

    await recordPostAction(postId, "received", source, {
      duplicate: true,
      eventId: event.eventId,
    });

    return {
      status: "duplicate",
      postId,
      xPostId: event.post.xPostId,
      postUrl: event.post.url,
    };
  }

  const postId = postRows[0].id;

  await recordPostAction(postId, "received", source, {
    duplicate: false,
    eventId: event.eventId,
  });

  return {
    status: "inserted",
    postId,
    xPostId: event.post.xPostId,
    postUrl: event.post.url,
  };
}

export async function recordPostAction(
  postId: number,
  actionType: string,
  source: string,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  if (!hasDatabaseUrl()) {
    return;
  }

  const sql = getSql();

  await sql`
    INSERT INTO actions (
      post_id,
      action_type,
      source,
      metadata
    )
    VALUES (
      ${postId},
      ${actionType},
      ${source},
      ${JSON.stringify(metadata)}::jsonb
    )
  `;
}

export async function updatePostSlackDelivery({
  channelId,
  messageTs,
  postId,
}: {
  channelId: string;
  messageTs: string;
  postId: number;
}): Promise<void> {
  if (!hasDatabaseUrl()) {
    return;
  }

  const sql = getSql();

  await sql`
    UPDATE posts
    SET
      slack_channel_id = ${channelId},
      slack_message_ts = ${messageTs},
      processing_status = 'slack_notified',
      updated_at = now()
    WHERE id = ${postId}
  `;

  await recordPostAction(postId, "slack_notified", "slack", {
    channelId,
    messageTs,
  });
}

export async function markPostSkipped(postId: number, source: string): Promise<void> {
  if (!hasDatabaseUrl()) {
    return;
  }

  const sql = getSql();

  await sql`
    UPDATE posts
    SET
      processing_status = 'skipped',
      updated_at = now()
    WHERE id = ${postId}
  `;

  await recordPostAction(postId, "skipped", source);
}

function asRows<T>(value: unknown): T[] {
  return value as T[];
}
