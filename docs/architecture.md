# TwitterSF Architecture

## MVP boundary

TwitterSF monitors selected authors on X and notifies a private Slack channel when a new post is received. Humans review the post and manually reply in X.

Automatic X publishing is out of scope for the MVP. OpenAI reply generation is also paused for now.

The internal `/reviews` dashboard is protected with Basic Auth in production. Reviewers can mark a post as manually replied, which closes the review loop without publishing anything to X.

## Implemented flow

```text
POST /api/webhooks/x
-> verify request when X_WEBHOOK_SECRET is configured
-> normalize post.create payload
-> upsert author in Neon
-> insert post with unique x_post_id
-> skip duplicates
-> send Slack Block Kit notification when Slack env is configured
-> record actions in Neon
-> mark skipped or manually replied from Slack or the review dashboard
```

## Development flow

```text
POST /api/mock/x-post
-> built-in fixture or supplied JSON payload
-> same persistence and Slack notification path
```

## Data model

- `authors`: monitored X accounts and subscription metadata.
- `posts`: received X posts with unique `x_post_id`.
- `reply_drafts`: reserved for future manual or AI-assisted drafts.
- `actions`: audit log for received, Slack notified, skipped, opened in X, manually replied, and future events.

## Production verification still required

Before using production X credentials or paid API access, verify official X Developer documentation for:

- current Activity API product and endpoint availability;
- webhook registration procedure;
- CRC challenge format;
- `x-twitter-webhooks-signature` signing payload and secret;
- subscription model and access tier;
- current pricing and rate limits.
