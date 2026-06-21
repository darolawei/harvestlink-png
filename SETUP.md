# HarvestLink PNG — Local Setup Guide (IntelliJ IDEA)

## Prerequisites

Install these before starting:

| Tool | Version | Download |
|------|---------|----------|
| **Node.js** | v24+ | https://nodejs.org |
| **pnpm** | v10+ | `npm install -g pnpm` |
| **PostgreSQL** | v15+ | https://www.postgresql.org/download |
| **IntelliJ IDEA** | Any | https://www.jetbrains.com/idea (install the **Node.js** plugin) |

---

## Step 1 — Clone and open the project

```bash
git clone <your-repo-url> harvestlink
cd harvestlink
```

Open IntelliJ IDEA → **File → Open** → select the `harvestlink` folder.

---

## Step 2 — Install dependencies

Open the **Terminal** tab inside IntelliJ (bottom toolbar) and run:

```bash
pnpm install
```

This installs all packages across the monorepo (frontend, backend, libraries).

---

## Step 3 — Create a PostgreSQL database

In your system terminal (or IntelliJ Terminal):

```bash
# On macOS/Linux
psql -U postgres -c "CREATE DATABASE harvestlink;"

# On Windows (Command Prompt as Admin)
psql -U postgres -c "CREATE DATABASE harvestlink;"
```

Note your connection string, e.g.:
```
postgresql://postgres:yourpassword@localhost:5432/harvestlink
```

---

## Step 4 — Set environment variables

Create a file at `artifacts/api-server/.env.local`:

```env
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/harvestlink
SESSION_SECRET=any-long-random-string-here-32chars
OPENAI_API_KEY=your-openai-api-key
PORT=8080
```

> **OPENAI_API_KEY** — Required for AI crop diagnosis and market advice.  
> Get one at https://platform.openai.com/api-keys

---

## Step 5 — Push the database schema

```bash
pnpm --filter @workspace/db run push
```

This creates all tables (farmers, listings, market_prices, weather_alerts, activity_log, users).

You should see:
```
[✓] Changes applied
```

---

## Step 6 — Build the shared libraries

```bash
pnpm run typecheck:libs
```

This compiles shared TypeScript libraries used by both the API server and the frontend.

---

## Step 7 — Start the services

You need **two terminal windows** running simultaneously.

**Terminal 1 — API Server:**
```bash
pnpm --filter @workspace/api-server run dev
```
The API starts on http://localhost:8080

**Terminal 2 — Frontend:**
```bash
pnpm --filter @workspace/harvestlink run dev
```
The web app starts on http://localhost:18274

---

## Step 7a (Optional) — IntelliJ Run Configurations

You can set up **Run/Debug Configurations** so you can start both services with one click.

1. Go to **Run → Edit Configurations**
2. Click **+** → **npm**
3. Set:
   - **Name:** `API Server`
   - **package.json:** `artifacts/api-server/package.json`
   - **Command:** `run`
   - **Scripts:** `dev`
4. Click **+** again → **npm**
5. Set:
   - **Name:** `Frontend`
   - **package.json:** `artifacts/harvestlink/package.json`
   - **Command:** `run`
   - **Scripts:** `dev`
6. Save and run both configurations from the **Run** toolbar.

---

## Step 8 — Open the app

Visit http://localhost:18274 in your browser.

The frontend proxies API calls to the backend on port 8080.

> **Note for local dev:** The Vite dev server is configured for `BASE_URL=/`. If you see blank pages or routing issues, ensure both services are running.

---

## Available Commands

| Command | What it does |
|---------|-------------|
| `pnpm install` | Install all dependencies |
| `pnpm run typecheck` | Full TypeScript check across all packages |
| `pnpm run typecheck:libs` | Rebuild shared libraries |
| `pnpm --filter @workspace/db run push` | Push DB schema changes |
| `pnpm --filter @workspace/api-spec run codegen` | Regenerate API hooks from OpenAPI spec |
| `pnpm --filter @workspace/api-server run dev` | Start API server (port 8080) |
| `pnpm --filter @workspace/harvestlink run dev` | Start web frontend (port 18274) |

---

## Troubleshooting

**"Cannot connect to database"**
- Verify PostgreSQL is running: `pg_ctl status` (Linux/Mac) or check Services in Windows
- Double-check `DATABASE_URL` in `.env.local`

**"OPENAI_API_KEY not set" / AI features not working**
- Ensure the key is in `artifacts/api-server/.env.local`
- Restart the API server after adding the key

**"Port already in use"**
- Kill the process: `npx kill-port 8080` or `npx kill-port 18274`

**TypeScript errors after pulling changes**
- Run `pnpm run typecheck:libs` to rebuild the shared libraries first

**Frontend shows blank page**
- Make sure the API server is running on port 8080
- Check browser console for errors

---

## Project Structure

```
harvestlink/
├── artifacts/
│   ├── api-server/          # Express 5 backend (Node.js 24)
│   │   └── src/routes/      # API route handlers
│   └── harvestlink/         # React + Vite frontend
│       └── src/pages/       # Page components
├── lib/
│   ├── db/                  # PostgreSQL schema + Drizzle ORM
│   ├── api-spec/            # OpenAPI spec (source of truth for API)
│   ├── api-client-react/    # Generated React Query hooks
│   └── api-zod/             # Generated Zod validation schemas
└── SETUP.md                 # This file
```

---

## User Roles

| Role | Access |
|------|--------|
| **Farmer** | Post crop listings, use crop diagnosis, view market prices |
| **Buyer / Trader** | Browse listings, view market prices and weather alerts |
| **Agricultural Officer** | All farmer access + add market prices and weather alerts |
