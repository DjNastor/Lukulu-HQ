---
name: backend-development
description: Implement and maintain Lukulu HQ Express and TypeScript server features, integrations and APIs.
---
# Backend Development
Use for changes to `server.ts`, server-side TypeScript, API routes and integrations.
1. Read existing routes and `package.json` before choosing an architecture.
2. Validate request input, use appropriate status codes and handle errors without leaking stack traces or credentials.
3. Keep server-only secrets in environment variables; document required variables in `.env.example` without values.
4. For external APIs, confirm the actual SDK shape and avoid inventing endpoints or schema.
5. Consider authorization, data ownership, rate limits, and idempotency before adding write actions.
6. Check `npm run lint` and `npm run build` when practical and call out anything not tested.
Avoid changing production data or deploying unless explicitly requested.