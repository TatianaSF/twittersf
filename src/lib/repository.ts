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

type PostActionMetadata = Record<string, unknown>;

type PostSummaryRow = {
  id: number;
  x_post_id: string;
  post_url: string;
};

type CountRow = {
  total_posts: string | number;
  waiting_review: string | number;
  replied_posts: string | number;
  skipped_posts: string | number;
  slack_notified: string | number;
  total_actions: string | number;
};

type ReviewPostRow = {
  id: string | number;
  x_post_id: string;
  post_text: string;
  post_url: string;
  processing_status: string;
  published_at: string | Date;
  received_at: string | Date;
  updated_at: string | Date;
  slack_channel_id: string | null;
  slack_message_ts: string | null;
  username: string;
  display_name: string | null;
};

type ReviewActionRow = {
  id: string | number;
  post_id: string | number | null;
  action_type: string;
  source: string;
  metadata: Record<string, unknown>;
  created_at: string | Date;
};

export type ReviewStatusFilter = "all" | "received" | "slack_notified" | "replied" | "skipped";

export type ReviewDashboardPost = {
  id: number;
  xPostId: string;
  text: string;
  postUrl: string;
  processingStatus: string;
  publishedAt: string;
  receivedAt: string;
  updatedAt: string;
  slackChannelId: string | null;
  slackMessageTs: string | null;
  author: {
    username: string;
    displayName: string;
  };
};

export type ReviewDashboardAction = {
  id: number;
  postId: number | null;
  actionType: string;
  source: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type ReviewDashboardData =
  | {
      status: "ready";
      filter: ReviewStatusFilter;
      counts: {
        totalPosts: number;
        waitingReview: number;
        repliedPosts: number;
        skippedPosts: number;
        slackNotified: number;
        totalActions: number;
      };
      posts: ReviewDashboardPost[];
      actions: ReviewDashboardAction[];
    }
  | {
      status: "database_unconfigured";
      filter: ReviewStatusFilter;
      counts: {
        totalPosts: 0;
        waitingReview: 0;
        repliedPosts: 0;
        skippedPosts: 0;
        slackNotified: 0;
        totalActions: 0;
      };
      posts: [];
      actions: [];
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
  metadata: PostActionMetadata = {},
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

export type MarkPostSkippedResult =
  | {
      status: "updated";
      postId: number;
      xPostId: string;
      postUrl: string;
    }
  | {
      status: "not_found";
      postId: number;
    }
  | {
      status: "skipped";
      reason: "database_unconfigured";
      postId: number;
    };

export async function markPostSkipped({
  metadata = {},
  postId,
  source,
}: {
  metadata?: PostActionMetadata;
  postId: number;
  source: string;
}): Promise<MarkPostSkippedResult> {
  if (!hasDatabaseUrl()) {
    return {
      status: "skipped",
      reason: "database_unconfigured",
      postId,
    };
  }

  const sql = getSql();

  const rows = asRows<PostSummaryRow>(await sql`
    UPDATE posts
    SET
      processing_status = 'skipped',
      updated_at = now()
    WHERE id = ${postId}
    RETURNING id, x_post_id, post_url
  `);

  if (rows.length === 0) {
    return {
      status: "not_found",
      postId,
    };
  }

  const row = rows[0];

  await recordPostAction(postId, "skipped", source, metadata);

  return {
    status: "updated",
    postId: row.id,
    xPostId: row.x_post_id,
    postUrl: row.post_url,
  };
}

export type MarkPostManuallyRepliedResult =
  | {
      status: "updated";
      postId: number;
      xPostId: string;
      postUrl: string;
    }
  | {
      status: "not_found";
      postId: number;
    }
  | {
      status: "skipped";
      reason: "database_unconfigured";
      postId: number;
    };

export async function markPostManuallyReplied({
  metadata = {},
  postId,
  source,
}: {
  metadata?: PostActionMetadata;
  postId: number;
  source: string;
}): Promise<MarkPostManuallyRepliedResult> {
  if (!hasDatabaseUrl()) {
    return {
      status: "skipped",
      reason: "database_unconfigured",
      postId,
    };
  }

  const sql = getSql();

  const rows = asRows<PostSummaryRow>(await sql`
    UPDATE posts
    SET
      processing_status = 'replied',
      updated_at = now()
    WHERE id = ${postId}
    RETURNING id, x_post_id, post_url
  `);

  if (rows.length === 0) {
    return {
      status: "not_found",
      postId,
    };
  }

  const row = rows[0];

  await recordPostAction(postId, "manually_replied", source, metadata);

  return {
    status: "updated",
    postId: row.id,
    xPostId: row.x_post_id,
    postUrl: row.post_url,
  };
}

export async function getReviewDashboardData({
  filter = "all",
  limit = 30,
}: {
  filter?: ReviewStatusFilter;
  limit?: number;
} = {}): Promise<ReviewDashboardData> {
  if (!hasDatabaseUrl()) {
    return {
      status: "database_unconfigured",
      filter,
      counts: {
        totalPosts: 0,
        waitingReview: 0,
        repliedPosts: 0,
        skippedPosts: 0,
        slackNotified: 0,
        totalActions: 0,
      },
      posts: [],
      actions: [],
    };
  }

  const sql = getSql();
  const normalizedLimit = Math.min(Math.max(limit, 1), 100);
  const [countRows, postRows, actionRows] = await Promise.all([
    sql`
      SELECT
        COUNT(*) AS total_posts,
        COUNT(*) FILTER (WHERE processing_status = 'slack_notified') AS waiting_review,
        COUNT(*) FILTER (WHERE processing_status = 'replied') AS replied_posts,
        COUNT(*) FILTER (WHERE processing_status = 'skipped') AS skipped_posts,
        (SELECT COUNT(*) FROM actions WHERE action_type = 'slack_notified') AS slack_notified,
        (SELECT COUNT(*) FROM actions) AS total_actions
      FROM posts
    `,
    sql`
      SELECT
        p.id,
        p.x_post_id,
        p.post_text,
        p.post_url,
        p.processing_status,
        p.published_at,
        p.received_at,
        p.updated_at,
        p.slack_channel_id,
        p.slack_message_ts,
        a.username,
        a.display_name
      FROM posts p
      JOIN authors a ON a.id = p.author_id
      WHERE (${filter} = 'all' OR p.processing_status = ${filter})
      ORDER BY p.received_at DESC
      LIMIT ${normalizedLimit}
    `,
    sql`
      WITH recent AS (
        SELECT id
        FROM posts
        WHERE (${filter} = 'all' OR processing_status = ${filter})
        ORDER BY received_at DESC
        LIMIT ${normalizedLimit}
      )
      SELECT
        actions.id,
        actions.post_id,
        actions.action_type,
        actions.source,
        actions.metadata,
        actions.created_at
      FROM actions
      JOIN recent ON recent.id = actions.post_id
      ORDER BY actions.created_at DESC
      LIMIT ${normalizedLimit * 6}
    `,
  ]);

  const counts = asRows<CountRow>(countRows)[0];

  return {
    status: "ready",
    filter,
    counts: {
      totalPosts: toNumber(counts.total_posts),
      waitingReview: toNumber(counts.waiting_review),
      repliedPosts: toNumber(counts.replied_posts),
      skippedPosts: toNumber(counts.skipped_posts),
      slackNotified: toNumber(counts.slack_notified),
      totalActions: toNumber(counts.total_actions),
    },
    posts: asRows<ReviewPostRow>(postRows).map((post) => ({
      id: toNumber(post.id),
      xPostId: post.x_post_id,
      text: post.post_text,
      postUrl: post.post_url,
      processingStatus: post.processing_status,
      publishedAt: toIsoString(post.published_at),
      receivedAt: toIsoString(post.received_at),
      updatedAt: toIsoString(post.updated_at),
      slackChannelId: post.slack_channel_id,
      slackMessageTs: post.slack_message_ts,
      author: {
        username: post.username,
        displayName: post.display_name ?? post.username,
      },
    })),
    actions: asRows<ReviewActionRow>(actionRows).map((action) => ({
      id: toNumber(action.id),
      postId: action.post_id === null ? null : toNumber(action.post_id),
      actionType: action.action_type,
      source: action.source,
      metadata: action.metadata,
      createdAt: toIsoString(action.created_at),
    })),
  };
}

function asRows<T>(value: unknown): T[] {
  return value as T[];
}

function toNumber(value: string | number): number {
  return typeof value === "number" ? value : Number(value);
}

function toIsoString(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}
