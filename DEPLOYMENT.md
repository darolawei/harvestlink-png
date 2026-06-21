# HarvestLink PNG Public Deployment

This app is ready to deploy as one Node web service. The Express API serves:

- React frontend at `/`
- API routes at `/api/...`

## Recommended Hosting: Render

### 1. Create A New GitHub Repository

Do not push this project to the current `origin` remote if it points to another project.

Create a new GitHub repo named something like:

```text
harvestlink-png
```

Then connect this local project to that repo:

```bash
git init
git add .
git commit -m "Prepare HarvestLink PNG for deployment"
git branch -M main
git remote remove origin
git remote add origin https://github.com/YOUR_USERNAME/harvestlink-png.git
git push -u origin main
```

If `git remote remove origin` says there is no remote, continue with `git remote add origin ...`.

### 2. Create A PostgreSQL Database

Use one of these:

- Render PostgreSQL
- Neon
- Supabase
- Railway PostgreSQL

Copy the PostgreSQL connection string. It should look similar to:

```text
postgresql://USER:PASSWORD@HOST:5432/DATABASE
```

### 3. Deploy On Render

1. Go to Render.
2. Choose **New +**.
3. Choose **Blueprint** if Render detects `render.yaml`, or choose **Web Service**.
4. Connect your GitHub repository.
5. Use these commands if creating manually:

```bash
pnpm install --frozen-lockfile && pnpm run build
```

Start command:

```bash
pnpm start
```

### 4. Add Environment Variables

Add these in Render:

```text
DATABASE_URL=your_postgres_connection_string
SESSION_SECRET=any_long_random_secret
OPENAI_API_KEY=your_openai_api_key
NODE_ENV=production
```

Render provides `PORT` automatically, so do not hardcode it.

### 5. Create Database Tables

After the first deploy, run this once from Render's shell or locally using the same `DATABASE_URL`:

```bash
pnpm --filter @workspace/db run push
```

### 6. Use Your Public URL

Render will give you a URL like:

```text
https://harvestlink-png.onrender.com
```

Use that as your hackathon **Try it out** link.
