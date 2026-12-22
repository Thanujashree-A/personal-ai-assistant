const STORAGE_CHAT_KEY = "thanu_assistant_history_v4";

const messagesEl = document.getElementById("messages");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const clearChatBtn = document.getElementById("clearChatBtn");
const suggestionsEl = document.getElementById("suggestions");
const aiStatusDot = document.getElementById("aiStatusDot");
const aiStatusText = document.getElementById("aiStatusText");
const mobileStatus = document.getElementById("mobileStatus");
const toastEl = document.getElementById("toast");

// Mobile drawer controls
const profileSidebar = document.getElementById("profileSidebar");
const drawerBackdrop = document.getElementById("drawerBackdrop");
const openDrawerBtn = document.getElementById("openDrawerBtn");
const closeDrawerBtn = document.getElementById("closeDrawerBtn");

let history = [];
let isBusy = false;
let toastTimer;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2500);
}

function setDrawer(open) {
  profileSidebar.classList.toggle("open", open);
  drawerBackdrop.classList.toggle("open", open);
  openDrawerBtn.setAttribute("aria-expanded", String(open));
  document.body.style.overflow = open ? "hidden" : "";
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInline(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(
      /(https?:\/\/[^\s<)]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
    );
}

function renderMarkdownLite(rawText) {
  const lines = String(rawText || "").split(/\r?\n/);
  let html = "";
  let inList = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      continue;
    }

    const headingMatch = line.match(/^#{1,3}\s+(.+)/);
    const bulletMatch = line.match(/^[-*•]\s+(.+)/);
    if (headingMatch) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      html += `<h4>${formatInline(headingMatch[1])}</h4>`;
    } else if (bulletMatch) {
      if (!inList) {
        html += "<ul>";
        inList = true;
      }
      html += `<li>${formatInline(bulletMatch[1])}</li>`;
    } else {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      html += `<p>${formatInline(line)}</p>`;
    }
  }

  if (inList) html += "</ul>";
  return html || `<p>${formatInline(rawText)}</p>`;
}

function saveChat() {
  try {
    localStorage.setItem(STORAGE_CHAT_KEY, JSON.stringify(history.slice(-30)));
  } catch {
    // ignore storage errors
  }
}

function loadChat() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_CHAT_KEY) || "[]");
    if (Array.isArray(saved)) history = saved;
  } catch {
    history = [];
  }
}

function renderHeroWelcome() {
  const hero = document.createElement("div");
  hero.className = "hero-welcome";
  hero.innerHTML = `
    <div class="mono-tag">WELCOME · DOSSIER ASSISTANT</div>
    <h3>Hi, I represent <em>Thanujashree A.</em></h3>
    <p>Ask about her QA Automation engineering skills, Zoho ManageEngine Site24x7 internship, E-Cell IIT Madras Letter of Recommendation, projects, hackathon wins, or how she fits your team.</p>
  `;
  messagesEl.appendChild(hero);
}

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function copyText(text) {
  if (!text) return;
  navigator.clipboard.writeText(text).then(
    () => showToast("Copied to clipboard"),
    () => showToast("Copy failed — please select manually")
  );
}

function appendMessage(role, text, { isError = false, retryText = null } = {}) {
  const wrapper = document.createElement("div");
  wrapper.className = `message ${role}${isError ? " error" : ""}`;

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  if (role === "user") {
    bubble.textContent = text;
  } else {
    bubble.innerHTML = renderMarkdownLite(text);
  }
  wrapper.appendChild(bubble);

  if (role === "assistant") {
    const actions = document.createElement("div");
    actions.className = "msg-actions";

    if (!isError) {
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "mini-action";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", () => copyText(text));
      actions.appendChild(copyBtn);
    } else if (retryText) {
      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "mini-action accent";
      retryBtn.textContent = "↻ Retry";
      retryBtn.addEventListener("click", () => {
        wrapper.remove();
        sendMessage(retryText, { skipUserBubble: true });
      });
      actions.appendChild(retryBtn);
    }

    if (actions.children.length > 0) wrapper.appendChild(actions);
  }

  messagesEl.appendChild(wrapper);
  scrollToBottom();
  return wrapper;
}

function appendTypingIndicator() {
  const wrapper = document.createElement("div");
  wrapper.className = "message assistant";
  wrapper.innerHTML =
    '<div class="bubble"><div class="typing-wrap" aria-label="Thinking"><div class="typing"><span></span><span></span><span></span></div><span class="typing-label">Composing reply…</span></div></div>';
  messagesEl.appendChild(wrapper);
  scrollToBottom();
  return wrapper;
}

function setChatBusy(busy) {
  isBusy = busy;
  sendBtn.disabled = busy;
  userInput.disabled = busy;
}

function renderAllMessages() {
  messagesEl.innerHTML = "";
  renderHeroWelcome();
  for (const item of history) {
    appendMessage(item.role, item.content);
  }
  suggestionsEl.style.display = history.length === 0 ? "flex" : "none";
}

function resetChat() {
  history = [];
  saveChat();
  renderAllMessages();
  userInput.value = "";
  userInput.style.height = "auto";
  userInput.focus();
  showToast("Conversation cleared");
}

async function sendMessage(text, { skipUserBubble = false } = {}) {
  const message = text.trim();
  if (!message || isBusy) return;

  suggestionsEl.style.display = "none";

  if (!skipUserBubble) {
    appendMessage("user", message);
    history.push({ role: "user", content: message });
    saveChat();
  }

  userInput.value = "";
  userInput.style.height = "auto";
  setChatBusy(true);

  const typingEl = appendTypingIndicator();

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 50000);

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    const data = await res.json().catch(() => ({}));
    typingEl.remove();

    if (!res.ok) {
      appendMessage("assistant", data.error || "Something went wrong. Please retry.", {
        isError: true,
        retryText: message,
      });
      return;
    }

    appendMessage("assistant", data.reply);
    history.push({ role: "assistant", content: data.reply });
    saveChat();
  } catch (err) {
    typingEl.remove();
    const msg =
      err.name === "AbortError"
        ? "Request timed out. Click Retry to try again."
        : "Unable to reach the assistant API. Please try again in a moment.";
    appendMessage("assistant", msg, { isError: true, retryText: message });
  } finally {
    setChatBusy(false);
    if (window.innerWidth > 820) {
      userInput.focus();
    }
  }
}

async function checkHealth() {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) throw new Error("Health check failed");
    const data = await res.json();

    if (data.apiKeyConfigured) {
      aiStatusDot.className = "pulse-dot";
      aiStatusText.textContent = "Assistant Online";
      mobileStatus.textContent = "Online · Tap for profile";
    } else {
      aiStatusDot.className = "pulse-dot error";
      aiStatusText.textContent = "API Key Missing";
      mobileStatus.textContent = "Key Missing";
    }
  } catch {
    aiStatusDot.className = "pulse-dot error";
    aiStatusText.textContent = "Offline";
    mobileStatus.textContent = "Offline";
  }
}

openDrawerBtn.addEventListener("click", () => setDrawer(true));
closeDrawerBtn.addEventListener("click", () => setDrawer(false));
drawerBackdrop.addEventListener("click", () => setDrawer(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && profileSidebar.classList.contains("open")) {
    setDrawer(false);
  }
});

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  sendMessage(userInput.value);
});

userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage(userInput.value);
  }
});

userInput.addEventListener("input", () => {
  userInput.style.height = "auto";
  userInput.style.height = `${Math.min(userInput.scrollHeight, 128)}px`;
});

suggestionsEl.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (chip) sendMessage(chip.dataset.prompt || chip.textContent);
});

clearChatBtn.addEventListener("click", resetChat);

loadChat();
renderAllMessages();
checkHealth();
