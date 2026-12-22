# Personal AI Assistant — Thanujashree A.

A calm, reliable personal AI assistant chatbot powered by the NVIDIA Build API and styled in **Zero Black (`#050505`)**, **Deep Graphite (`#1F2329`)**, **Lime Compute (`#B6FF2E`)**, and **Ghost Green (`#D7FFE0`)**.

Works both **locally** (`node server.js`) and on **Netlify** (using built-in serverless functions in `netlify/functions/` so your API key stays safe in environment variables).

## Features

- Answers questions about Thanujashree's education, QA Automation focus, Zoho ManageEngine Site24x7 internship, E-Cell IIT Madras LOR, projects, hackathons, leadership, and contact links.
- Calmly and respectfully handles difficult, sensitive, or personal-life questions while redirecting to her professional profile.
- Never turns down job opportunities—for any hiring role, confirms she is open and matches her real experience while highlighting her primary interest in QA Engineering & QA Automation.
- Reliable chat UX: 45s timeout + auto-retry, Copy & Retry actions, persistent `localStorage` chat history, and responsive desktop/mobile design.

## Run Locally (Windows PowerShell)

```powershell
cd d:\HealTrace\personal-assistant
node server.js
```

Open: `http://localhost:3000`

## Deploy on Netlify

1. Push this folder to a GitHub repository (make sure `.env` is NOT committed — `.gitignore` already excludes it).
2. In Netlify, choose **Add new site → Import an existing project** and select your repo.
3. Build settings are pre-configured via `netlify.toml` (`publish = "public"`, `functions = "netlify/functions"`).
4. Go to **Site configuration → Environment variables** and add:
   - `NVIDIA_API_KEY` = your NVIDIA Build API key
   - `NVIDIA_MODEL` = `nvidia/nemotron-3.5-lightning-30b-a3b`
5. Trigger a deploy. Your `/api/chat`, `/api/health`, and `/api/profile` endpoints automatically route through Netlify Functions.

## Files

- `profile.js` — Verified profile details and assistant behavior rules.
- `server.js` — Zero-dependency local Node.js server.
- `netlify/functions/` — Serverless API handlers for Netlify (`chat.js`, `health.js`, `profile.js`).
- `public/` — Frontend (`index.html`, `style.css`, `app.js`).
- `netlify.toml` — Netlify build and redirect configuration.
- `.env.example` — Environment variable template (copy to `.env` locally; never commit `.env`).
