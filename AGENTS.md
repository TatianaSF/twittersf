<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# TwitterSF Project Rules

- User-facing reports should be written in Russian unless the user asks otherwise.
- Never commit secrets, `.env`, `.env.local`, tokens, credentials, or authorization headers.
- Use Vercel Route Handlers for public webhooks.
- Keep runtime databases in Neon PostgreSQL; do not use GitHub files as a runtime database.
- The MVP must never automatically publish replies to X.
- OpenAI reply generation is intentionally disabled until explicitly re-enabled.
- Initialize database and service clients lazily, not at module scope.
- Before production X API work, verify current official X Developer docs for endpoints, auth, CRC, signature verification, subscription availability, access level, and pricing.
