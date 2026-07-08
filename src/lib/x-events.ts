import { z } from "zod";

const authorSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String),
    username: z.string().optional(),
    screen_name: z.string().optional(),
    name: z.string().optional(),
  })
  .passthrough();

const postSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional().transform((value) => {
      return value === undefined ? undefined : String(value);
    }),
    id_str: z.string().optional(),
    text: z.string().optional(),
    full_text: z.string().optional(),
    created_at: z.string().optional(),
    url: z.string().optional(),
    author: authorSchema.optional(),
    user: authorSchema.optional(),
    author_id: z.union([z.string(), z.number()]).optional().transform((value) => {
      return value === undefined ? undefined : String(value);
    }),
  })
  .passthrough();

const xPayloadSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional().transform((value) => {
      return value === undefined ? undefined : String(value);
    }),
    event_id: z.string().optional(),
    type: z.string().optional(),
    event_type: z.string().optional(),
    post: postSchema.optional(),
    data: postSchema.optional(),
    includes: z
      .object({
        users: z.array(authorSchema).optional(),
      })
      .passthrough()
      .optional(),
    tweet_create_events: z.array(postSchema).optional(),
  })
  .passthrough();

export type NormalizedXPostEvent = {
  eventId: string;
  eventType: "post.create";
  author: {
    xUserId: string;
    username: string;
    displayName: string;
  };
  post: {
    xPostId: string;
    text: string;
    url: string;
    publishedAt: string;
  };
  rawPayload: unknown;
};

export function normalizeXPostEvent(payload: unknown): NormalizedXPostEvent {
  const parsed = xPayloadSchema.parse(payload);
  const post = parsed.post ?? parsed.data ?? parsed.tweet_create_events?.[0];

  if (!post) {
    throw new Error("Payload does not contain a post object.");
  }

  const xPostId = post.id ?? post.id_str;
  const text = post.text ?? post.full_text;

  if (!xPostId || !text) {
    throw new Error("Payload post is missing id or text.");
  }

  const author = post.author ?? post.user ?? findIncludedAuthor(parsed, post.author_id);

  if (!author?.id) {
    throw new Error("Payload post is missing author information.");
  }

  const username = author.username ?? author.screen_name ?? "unknown";
  const displayName = author.name ?? username;
  const publishedAt = normalizeDate(post.created_at);
  const url = post.url ?? buildXPostUrl(username, xPostId);
  const eventId = parsed.event_id ?? parsed.id ?? `${parsed.type ?? "post.create"}:${xPostId}`;

  return {
    eventId,
    eventType: "post.create",
    author: {
      xUserId: author.id,
      username,
      displayName,
    },
    post: {
      xPostId,
      text,
      url,
      publishedAt,
    },
    rawPayload: payload,
  };
}

function findIncludedAuthor(
  payload: z.infer<typeof xPayloadSchema>,
  authorId: string | undefined,
) {
  if (!authorId) {
    return undefined;
  }

  return payload.includes?.users?.find((user) => user.id === authorId);
}

function normalizeDate(value: string | undefined): string {
  if (!value) {
    return new Date().toISOString();
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function buildXPostUrl(username: string, xPostId: string): string {
  if (!username || username === "unknown") {
    return `https://x.com/i/web/status/${xPostId}`;
  }

  return `https://x.com/${username}/status/${xPostId}`;
}
