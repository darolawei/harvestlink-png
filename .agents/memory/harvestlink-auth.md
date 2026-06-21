---
name: HarvestLink auth setup
description: Session-based auth decisions and quirks for the HarvestLink PNG project
---

# HarvestLink Auth

## Decision: bcryptjs over bcrypt
Use `bcryptjs` (pure JS) instead of `bcrypt` (native). `bcrypt` requires interactive `pnpm approve-builds` for native compilation in this environment. bcryptjs has identical API.

**Why:** bcrypt's native build requires interactive approval that can't be scripted.

## Decision: credentials:"include" in custom-fetch
Added `credentials: "include"` to the `fetch()` call in `lib/api-client-react/src/custom-fetch.ts` so session cookies are automatically sent with every generated API hook call.

**Why:** express-session uses HttpOnly cookies. Without credentials:"include", cross-origin or proxied requests drop the cookie and the session is never found.

## Decision: connect-pg-simple with createTableIfMissing
Session store uses `createTableIfMissing: true` so the `user_sessions` table is created automatically on startup. No separate migration needed.

## Decision: useGetMe queryKey required
`useGetMe` requires an explicit `queryKey` in query options. Use `getGetMeQueryKey()` helper:
```typescript
useGetMe({ query: { queryKey: getGetMeQueryKey(), retry: false } })
```
Omitting `queryKey` causes a TypeScript error (TS2741).

## Image diagnosis endpoint
`POST /api/ai/diagnose-image` uses multer memory storage + OpenAI GPT-4o vision. Frontend uses raw `fetch` with `FormData` — do NOT set Content-Type manually (browser sets multipart boundary). Add `credentials: "include"`.
