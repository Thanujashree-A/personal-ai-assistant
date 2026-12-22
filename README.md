# Personal AI Assistant — Thanujashree A.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Netlify-C85A32?style=for-the-badge&labelColor=12100E)](https://thanujashree-assistant.netlify.app)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-D9A441?style=for-the-badge&labelColor=1A1714)](https://nodejs.org/)
[![Dependencies](https://img.shields.io/badge/Dependencies-Zero-F4EFE6?style=for-the-badge&labelColor=1A1714)](./package.json)
[![AI Model](https://img.shields.io/badge/API-NVIDIA%20Build-C85A32?style=for-the-badge&labelColor=1A1714)](https://build.nvidia.com/)

A zero-dependency personal AI assistant chatbot built for **Thanujashree A.** to represent her background, QA Automation focus, internships, projects, and leadership experience to visitors and recruiters. Powered by the **NVIDIA Build API** (`nvidia/nemotron-3.5-lightning-30b-a3b`) and deployed on **Netlify** using serverless functions so API credentials stay strictly server-side.

> **Live site:** https://thanujashree-assistant.netlify.app

---

## Key Features

- **Verified Profile Knowledge Base** — Answers questions about education, QA Automation roadmap, internships (**Zoho ManageEngine Site24x7**, **E-Cell IIT Madras**, **Pinnacle Labs**), major projects (**HealTrace**, **TraceGuard AI**, **Autonomous Security 2.0**, and more), hackathons, and public links.
- **Professional & Calm Guardrails** — Politely sets boundaries on private personal-life or sensitive questions and constructively redirects conversations back to professional work and achievements.
- **Role-Fit Alignment** — Evaluates hiring inquiries by mapping verified skills, projects, and leadership strengths to the role while highlighting primary career interest in **QA Engineering, QA Automation, and Software Testing**.
- **Reliable Chat Experience** — Request timeouts with automatic retry on transient upstream failures, inline **Copy** and **Retry** controls, persistent `localStorage` chat history, markdown-lite rendering (headings, bold text, bullets, code, links), and live API health status.
- **Zero-Dependency Dual Runtime** — Runs identically with Node.js locally (`server.js`) and as serverless endpoints on Netlify (`netlify/functions/`) without third-party npm packages.
- **Responsive Editorial Cinema UI** — Warm Deep Espresso (`#12100E`), Terracotta (`#C85A32`), Burnished Gold (`#D9A441`), and Warm Ivory (`#F4EFE6`) aesthetic with subtle film grain, breathing spotlights, smooth reveal animations, and a slide-over profile drawer for mobile, tablet, and desktop.

---

## Architecture

```text
Browser (public/index.html, style.css, app.js)
        │
        ├── Local Dev  ──► server.js (Node.js built-in http)
        │                       │
        └── Production ──► Netlify Functions (netlify/functions/*)
                                │   (routed via netlify.toml)
                                ▼
                  NVIDIA Build API (/v1/chat/completions)
                  (API key stored only in server env vars)
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Semantic HTML5, CSS3, Vanilla JavaScript (ES6+) |
| **Local Backend** | Node.js `>=18` built-ins (`http`, `fs`, `path`, native `fetch`) |
| **Cloud Runtime** | Netlify Static Hosting + Netlify Functions |
| **LLM Provider** | NVIDIA Build API (`nvidia/nemotron-3.5-lightning-30b-a3b`) |

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/chat` | Sends conversation history (bounded to recent turns) with the system prompt to NVIDIA Build API and returns the cleaned reply. |
| `GET` | `/api/health` | Reports server readiness, configured model name, and whether `NVIDIA_API_KEY` is present. |
| `GET` | `/api/profile` | Returns the structured public profile summary (stats, tagline, and public links). |

---

## Project Structure

```text
personal-ai-assistant/
├── netlify/
│   └── functions/
│       ├── chat.js          # Serverless POST /api/chat handler (24s timeout + 1 retry)
│       ├── health.js        # Serverless GET /api/health handler
│       └── profile.js       # Serverless GET /api/profile handler
├── public/
│   ├── index.html           # App shell, sidebar overview, and chat interface
│   ├── style.css            # Graphite & Lime responsive design system
│   └── app.js               # Chat state, safe markdown rendering, and retry UX
├── .env.example             # Environment variable template
├── .gitignore               # Excludes .env, node_modules/, and .netlify/
├── netlify.toml             # Netlify publish directory, functions, and API redirects
├── package.json             # Project metadata and Node.js start script
├── profile.js               # Centralized profile data and assistant prompt rules
└── server.js                # Zero-dependency local HTTP server (45s timeout + 1 retry)
```

---

## Getting Started Locally

### Prerequisites

- **Node.js 18+** (uses native `fetch`)
- An **NVIDIA Build API key** from https://build.nvidia.com/

### Setup

1. **Clone the repository**

   ```bash
   git clone https://github.com/Thanujashree-A/personal-ai-assistant.git
   cd personal-ai-assistant
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env`:

   ```bash
   # Windows PowerShell
   Copy-Item .env.example .env

   # macOS / Linux
   cp .env.example .env
   ```

   Update `.env` with your credentials:

   ```env
   NVIDIA_API_KEY=nvapi-YOUR_KEY_HERE
   NVIDIA_MODEL=nvidia/nemotron-3.5-lightning-30b-a3b
   PORT=3000
   ```

3. **Start the server**

   ```bash
   npm start
   ```

   Open `http://localhost:3000` in your browser.

---

## Deployment (Netlify)

1. Push this repository to GitHub (`.gitignore` excludes `.env`, `node_modules/`, and `.netlify/`).
2. In **Netlify**, select **Add new site → Import an existing project** and connect `personal-ai-assistant`.
3. Build settings are detected automatically from `netlify.toml`:
   - **Publish directory:** `public`
   - **Functions directory:** `netlify/functions`
4. Open **Project configuration → Environment variables** and add:

   | Variable | Value |
   | --- | --- |
   | `NVIDIA_API_KEY` | Your NVIDIA Build API key |
   | `NVIDIA_MODEL` | `nvidia/nemotron-3.5-lightning-30b-a3b` |

5. Deploy the site. `/api/chat`, `/api/health`, and `/api/profile` redirect to Netlify Functions automatically.

---

## Environment Variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NVIDIA_API_KEY` | Yes | — | Authenticates server-side requests to the NVIDIA Build API. |
| `NVIDIA_MODEL` | No | `nvidia/nemotron-3.5-lightning-30b-a3b` | Model ID used for chat completions. |
| `PORT` | No | `3000` | Port used by the local `server.js` server. |

---

## Customization

To update profile details, projects, links, or assistant behavior, edit [`profile.js`](./profile.js) and redeploy. No frontend code changes are required for prompt or knowledge updates.

---

## Security & Reliability

- **No exposed API keys:** All NVIDIA API requests run strictly server-side; the frontend only calls same-origin `/api/*` routes.
- **Safe rendering:** Assistant replies are HTML-escaped before lightweight markdown formatting to prevent XSS injection.
- **Input bounds:** Request history is role-filtered, trimmed, and capped server-side before forwarding to the LLM API.
- **No social-media write access:** The assistant is strictly read-only and informational; it cannot post to or modify external accounts.

---

## Author

**Thanujashree A.** — B.E. Computer Science & Engineering · QA Automation & AI Innovation  
Chennai, Tamil Nadu, India

- **Live Assistant:** https://thanujashree-assistant.netlify.app
- **Portfolio:** https://thanukva07.netlify.app
- **GitHub:** https://github.com/Thanujashree-A
- **LinkedIn:** https://www.linkedin.com/in/thanukva
- **Email:** thanukva07@gmail.com
