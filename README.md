# PET: Plan, Execute & Track

PET is a study and productivity tracker for developers and students. It includes a dashboard, coding problems, courses, projects, roadmaps, and AI-assisted features.

## Requirements

- Node.js 20 or newer
- npm
- Supabase project credentials for authentication and database features
- Gemini API key for AI features

## Run locally

```bash
npm install
```

Copy `.env.example` to `.env` and fill in the values for your services. In PowerShell:

```powershell
Copy-Item .env.example .env
```

The app reads these variables:

| Variable                 | Purpose                    |
| ------------------------ | -------------------------- |
| `VITE_SUPABASE_URL`      | Supabase project URL       |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key   |
| `VITE_GEMINI_API_KEY`    | Gemini API access          |
| `VITE_GITHUB_TOKEN`      | Optional GitHub API access |

Run the development server:

```bash
npm run dev
```

The Supabase schema is in `schema.sql`. Apply it to your Supabase project if you are setting up a new database.

## Build

```bash
npm run build
npm run preview
```

The production build is written to `dist/`. `vercel.json` configures the SPA route rewrite for Vercel deployments.

## Environment variable security

Vite embeds variables prefixed with `VITE_` in browser-accessible code. Never put private or privileged credentials in these variables. In particular, use provider restrictions for browser-facing API keys and move any secret-token operations behind a trusted server endpoint.
