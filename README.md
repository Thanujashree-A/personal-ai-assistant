# Personal AI Assistant — Thanujashree A.

[![Platform](https://img.shields.io/badge/Deploy-Vercel-52B788?style=for-the-badge&labelColor=080D0B)](https://vercel.com/)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-D48C6A?style=for-the-badge&labelColor=111A16)](https://nodejs.org/)
[![Dependencies](https://img.shields.io/badge/Dependencies-Zero-EDF2EF?style=for-the-badge&labelColor=111A16)](./package.json)
[![AI Model](https://img.shields.io/badge/API-NVIDIA%20Build-D48C6A?style=for-the-badge&labelColor=111A16)](https://build.nvidia.com/)

A zero-dependency personal AI assistant chatbot built for **Thanujashree A.** to represent her background, QA Automation focus, internships, projects, and leadership experience to visitors and recruiters. Powered by the **NVIDIA Build API** (`nvidia/nemotron-3.5-lightning-30b-a3b`) and configured for **Vercel** using serverless functions so API credentials stay strictly server-side.

---

## Key Features

- **Verified Profile Knowledge Base** — Answers questions about education, QA Automation roadmap, internships (**Zoho ManageEngine Site24x7**, **E-Cell IIT Madras**, **Pinnacle Labs**), major projects (**HealTrace**, **TraceGuard AI**, **Autonomous Security 2.0**, and more), hackathons, and public links.
- **Professional & Calm Guardrails** — Politely sets boundaries on private personal-life or sensitive questions and constructively redirects conversations back to professional work and achievements.
- **Role-Fit Alignment** — Evaluates hiring inquiries by mapping verified skills, projects, and leadership strengths to the role while highlighting primary career interest in **QA Engineering, QA Automation, and Software Testing**.
- **Reliable Chat Experience** — Request timeouts with automatic retry on transient upstream failures, inline **Copy** and **Retry** controls, persistent `localStorage` chat history, markdown-lite rendering (headings, bold text, bullets, code, links), and live API health status.
- **Zero-Dependency Dual Runtime** — Runs identically with Node.js locally (`server.js`) and as serverless endpoints on Vercel (`api/`) without third-party npm packages.
- **Responsive Noir Emerald & Brushed Copper UI** — Deep `#080D0B` canvas, `#111A16` glass surfaces, Brushed Copper (`#D48C6A`), and Sage Emerald (`#52B788`) with 60fps volumetric blooms, drifting architectural grid, floating dust motes, 35mm film grain, and a slide-over profile drawer for mobile, tablet, and desktop.

---

## Architecture

```text
Browser (public/index.html, style.css, app.js)
        │
        ├── Local Dev  ──► server.js (Node.js built-in http)
        │                       │
        └── Production ──► Vercel Serverless Functions (api/*)
                                │   (static public/ via vercel.json)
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
| **Cloud Runtime** | Vercel Static Hosting + Vercel Serverless Functions |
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
├── api/
│   ├── chat.js              # Vercel POST /api/chat handler (24s timeout + 1 retry)
│   ├── health.js            # Vercel GET /api/health handler
│   └── profile.js           # Vercel GET /api/profile handler
├── public/
│   ├── index.html           # App shell, sidebar overview, and chat interface
│   ├── style.css            # Noir Emerald & Brushed Copper responsive design system
│   └── app.js               # Chat state, motes canvas, streaming UX, and retry logic
├── .env.example             # Environment variable template
├── .gitignore               # Excludes .env, node_modules/, and .vercel/
├── vercel.json              # Vercel static outputDirectory configuration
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

- **Portfolio:** https://thanukva07.netlify.app
- **GitHub:** https://github.com/Thanujashree-A
- **LinkedIn:** https://www.linkedin.com/in/thanukva
- **Email:** thanukva07@gmail.com
