const { SYSTEM_PROMPT } = require("../../profile");

const NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

function json(statusCode, payload) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
    body: JSON.stringify(payload),
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return json(405, { error: "Method Not Allowed" });
  }

  const apiKey = process.env.NVIDIA_API_KEY || "";
  const model = process.env.NVIDIA_MODEL || "nvidia/nemotron-3.5-lightning-30b-a3b";

  if (!apiKey) {
    return json(500, {
      error: "NVIDIA_API_KEY is not configured in Netlify environment variables.",
    });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return json(400, { error: "Invalid JSON body." });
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
    return json(400, { error: "Please send a non-empty message." });
  }

  let lastError;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 24000);

    try {
      const response = await fetch(NVIDIA_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...safeMessages],
          temperature: 0.35,
          top_p: 0.85,
          max_tokens: 1024,
          chat_template_kwargs: { enable_thinking: false },
          stream: false,
        }),
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const apiMsg =
          data?.detail || data?.error?.message || data?.message || `HTTP ${response.status}`;
        lastError = { status: response.status, message: `NVIDIA API error: ${apiMsg}` };
        if (response.status >= 500 && attempt < 2) continue;
        return json(response.status, { error: lastError.message });
      }

      const rawReply = data?.choices?.[0]?.message?.content;
      const reply =
        typeof rawReply === "string"
          ? rawReply.replace(/<think>[\s\S]*?<\/think>/gi, "").trim()
          : "";

      if (!reply) {
        lastError = { status: 502, message: "No reply returned from the model. Please try again." };
        if (attempt < 2) continue;
        return json(502, { error: lastError.message });
      }

      return json(200, { reply, model });
    } catch (err) {
      lastError =
        err.name === "AbortError"
          ? { status: 504, message: "The AI took too long to respond. Please retry." }
          : { status: 502, message: "Could not reach the NVIDIA API. Please try again." };
      if (attempt < 2) continue;
    } finally {
      clearTimeout(timer);
    }
  }

  return json(lastError?.status || 502, {
    error: lastError?.message || "Failed to reach NVIDIA API.",
  });
};
