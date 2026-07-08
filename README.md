# TwitterSF

TwitterSF is a small compliant service that receives new X post events, stores them in Neon PostgreSQL, and sends Slack notifications for human review.

The current MVP intentionally does **not** generate reply drafts and does **not** publish replies to X automatically.

## Current workflow

```text
X Activity API or mock fixture
-> Vercel Route Handler
-> Neon PostgreSQL
-> Slack App notification
-> Human review
-> Open original post in X
-> Manual reply
-> Mark review done
```

## Stack

- Next.js App Router on Vercel
- TypeScript
- Neon PostgreSQL via `@neondatabase/serverless`
- Slack Bot API with Block Kit
- Mock X fixtures for initial development

## Local setup

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Environment variables

Use Vercel Environment Variables in production. Do not commit real `.env` files.

Required for production persistence and notifications:

- `DATABASE_URL`
- `X_API_MODE`
- `X_WEBHOOK_SECRET`
- `SLACK_BOT_TOKEN`
- `SLACK_SIGNING_SECRET`
- `SLACK_CHANNEL_ID`
- `REVIEWS_BASIC_AUTH_USERNAME`
- `REVIEWS_BASIC_AUTH_PASSWORD`

Development and future X client settings:

- `X_API_BASE_URL`
- `X_BEARER_TOKEN`
- `X_CLIENT_ID`
- `X_CLIENT_SECRET`
- `MOCK_WEBHOOK_SECRET`

OpenAI variables are intentionally omitted until reply generation is re-enabled.

## Database

Apply the initial Neon schema from:

```text
migrations/001_initial.sql
```

Or run it locally after pulling Vercel/Neon environment variables:

```powershell
npm run db:migrate -- --env-file .env.production.local
```

The `posts.x_post_id` unique constraint prevents duplicate Slack notifications for the same X post.

## Endpoints

```text
GET  /api/webhooks/x
POST /api/webhooks/x
GET  /api/mock/x-post
POST /api/mock/x-post
POST /api/slack/interactions
GET  /reviews
```

The internal `/reviews` dashboard is protected with Basic Auth in production when
`REVIEWS_BASIC_AUTH_USERNAME` and `REVIEWS_BASIC_AUTH_PASSWORD` are configured.

The mock endpoint accepts an empty `POST` body in development and uses the built-in fixture.

```powershell
Invoke-RestMethod -Method Post http://localhost:3000/api/mock/x-post
```

In production, `/api/mock/x-post` is disabled unless `MOCK_WEBHOOK_SECRET` is configured and sent as `x-mock-webhook-secret`.

## Validation

```powershell
npm run lint
npm run typecheck
npm run build
```

## Production notes

- Before live X production integration, verify the current official X Developer documentation for webhook registration, CRC validation, signature verification, subscriptions, access level, and pricing.
- Slack signing verification is required for `/api/slack/interactions`.
- `/reviews` should stay protected before live X production traffic is enabled.
- The project should deploy on Vercel as a standard Next.js app.
