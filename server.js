const http = require("http");
const fs = require("fs");
const path = require("path");
const { PROFILE_SUMMARY, SYSTEM_PROMPT } = require("./profile");

// Simple .env loader (zero external dependencies)
function loadEnvFile() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const value = line.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, "");
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile();

const PORT = Number(process.env.PORT) || 3000;
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY || "";
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || "nvidia/nemotron-3.5-lightning-30b-a3b";
const NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        reject(new Error("Request body too large."));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

async function callNvidiaChat(messages, { temperature = 0.35, maxTokens = 1024, timeoutMs = 45000 } = {}) {
  if (!NVIDIA_API_KEY) {
    const err = new Error("NVIDIA_API_KEY is missing. Please add it to .env.");
    err.status = 500;
    throw err;
  }

  let lastError;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(NVIDIA_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${NVIDIA_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: NVIDIA_MODEL,
          messages,
          temperature,
          top_p: 0.85,
          max_tokens: maxTokens,
          chat_template_kwargs: { enable_thinking: false },
          stream: false,
        }),
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const apiMsg =
          data?.detail || data?.error?.message || data?.message || `HTTP ${response.status}`;
        const err = new Error(`NVIDIA API error: ${apiMsg}`);
        err.status = response.status;
        if (response.status >= 500 && attempt < 2) {
          lastError = err;
          continue;
        }
        throw err;
      }

      const rawReply = data?.choices?.[0]?.message?.content;
      const reply =
        typeof rawReply === "string"
          ? rawReply.replace(/<think>[\s\S]*?<\/think>/gi, "").trim()
          : "";

      if (!reply) {
        const err = new Error("No reply returned from the model. Please try again.");
        err.status = 502;
        if (attempt < 2) {
          lastError = err;
          continue;
        }
        throw err;
      }

      return reply;
    } catch (err) {
      if (err.name === "AbortError") {
        lastError = new Error("The AI took too long to respond. Please retry.");
        lastError.status = 504;
      } else {
        lastError = err;
      }
      if (attempt < 2 && (!err.status || err.status >= 500)) {
        continue;
      }
      throw lastError;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error("Failed to reach NVIDIA API.");
}

async function handleChat(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }

  const incomingMessages = Array.isArray(body.messages) ? body.messages : [];
  const safeMessages = incomingMessages
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-14)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 2000) }));

  if (safeMessages.length === 0) {
    return sendJson(res, 400, { error: "Please send a non-empty message." });
  }

  try {
    const reply = await callNvidiaChat(
      [{ role: "system", content: SYSTEM_PROMPT }, ...safeMessages],
      { temperature: 0.35, maxTokens: 1024 }
    );

    return sendJson(res, 200, { reply, model: NVIDIA_MODEL });
  } catch (err) {
    console.error("Chat request failed:", err.message);
    return sendJson(res, err.status || 502, {
      error: err.message || "Could not reach the NVIDIA API. Check your internet and API key.",
    });
  }
}

function serveStatic(req, res, pathname) {
  const safePath = pathname === "/" ? "/index.html" : pathname;
  const resolved = path.normalize(path.join(PUBLIC_DIR, safePath));

  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.readFile(resolved, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not Found");
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(content);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    return sendJson(res, 200, {
      status: "ok",
      model: NVIDIA_MODEL,
      apiKeyConfigured: Boolean(NVIDIA_API_KEY),
    });
  }

  if (req.method === "GET" && url.pathname === "/api/profile") {
    return sendJson(res, 200, PROFILE_SUMMARY);
  }

  if (req.method === "POST" && url.pathname === "/api/chat") {
    return handleChat(req, res);
  }

  if (req.method === "GET" || req.method === "HEAD") {
    return serveStatic(req, res, url.pathname);
  }

  res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Method Not Allowed");
});

server.listen(PORT, () => {
  console.log(`Thanujashree's Personal AI Assistant running at http://localhost:${PORT}`);
  console.log(`AI Model: ${NVIDIA_MODEL}`);
});
