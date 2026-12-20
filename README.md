# CollabConnect — AI-Powered Creator & Brand Marketplace

Black & Red Spider-inspired Next.js 15 + TypeScript + Tailwind CSS + Supabase marketplace with Section 13 AI assistants, security hardening, and responsible learning.

## Local Development

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`. Without Supabase or AI keys configured in `.env.local`, the app runs in local demo mode with `$0` deterministic AI matching.

## Verification Commands

```powershell
npx tsc --noEmit
npm run lint
npm test
npm run build
```

## Production Deployment (GitHub + Supabase + Vercel)

### 1. Push Code to GitHub
If Git is not installed on Windows yet:

```powershell
winget install --id Git.Git -e --source winget
```

Restart your terminal, then push to your repository:

```powershell
cd C:\Users\PRANAV-PC\.gemini\antigravity\scratch\collabconnect
git init -b main
git add .
git commit -m "Initial CollabConnect production-ready release"
git remote add origin https://github.com/iitian2526-jpg/Collab-Connect.git
git push -u origin main
```

### 2. Configure Supabase
1. Create or open your Supabase project.
2. In **SQL Editor**, run the 3 migrations in order:
   - `supabase/migrations/0001_core_marketplace.sql`
   - `supabase/migrations/0002_ai_system.sql`
   - `supabase/migrations/0003_reviews_reports_storage.sql`
3. In **Authentication → URL Configuration**, add your Vercel callback URL:
   - `https://<your-vercel-domain>/auth/callback`

### 3. Deploy on Vercel
Import `iitian2526-jpg/Collab-Connect` on Vercel and configure these **Environment Variables**:

| Variable | Value / Notes |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase `anon` public key |
| `SESSION_SECRET` | Random 32+ hex char string (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `ENABLE_DEMO_MODE` | `false` |
| `AI_PROVIDER` | `deterministic` (free), `gemini`, or `openai` |
| `GEMINI_API_KEY` | Optional — required only if `AI_PROVIDER=gemini` |
| `OPENAI_API_KEY` | Optional — required only if `AI_PROVIDER=openai` |
| `UPSTASH_REDIS_REST_URL` | Optional — recommended for distributed rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | Optional — Upstash Redis token |
