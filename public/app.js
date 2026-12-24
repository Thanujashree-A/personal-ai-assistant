const STORAGE_CHAT_KEY = "thanu_assistant_history_v5";

// DOM Elements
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

// Drawer Elements
const profileSidebar = document.getElementById("profileSidebar");
const drawerBackdrop = document.getElementById("drawerBackdrop");
const openDrawerBtn = document.getElementById("openDrawerBtn");
const closeDrawerBtn = document.getElementById("closeDrawerBtn");

// Parallax & Canvas Elements
const tiltDossierCard = document.getElementById("tiltDossierCard");
const motesCanvas = document.getElementById("motesCanvas");
const stageMotesCanvas = document.getElementById("stageMotesCanvas");

let history = [];
let isBusy = false;
let toastTimer;

// Prefers reduced motion check
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* -------------------------------------------------------------
   1. Toast & Utility Helpers
------------------------------------------------------------- */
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

/* -------------------------------------------------------------
   2. Floating Copper & Sage Motes Canvas
------------------------------------------------------------- */
function setupMoteCanvas(canvas, { fullViewport = false, densityDivisor = 25, maxParticles = 45 } = {}) {
  if (!canvas || prefersReducedMotion) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  const particles = [];

  function resize() {
    if (fullViewport) {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    } else {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = canvas.width = Math.max(1, Math.floor(rect.width));
      height = canvas.height = Math.max(1, Math.floor(rect.height));
    }
  }

  window.addEventListener("resize", resize);
  resize();

  const colors = [
    "rgba(212, 140, 106, ", // Brushed Copper
    "rgba(82, 183, 136, ",  // Sage Emerald
  ];

  const particleCount = Math.min(Math.max(16, Math.floor(width / densityDivisor)), maxParticles);

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2 + 0.9,
      colorPrefix: colors[Math.floor(Math.random() * colors.length)],
      alpha: Math.random() * 0.45 + 0.15,
      speedX: (Math.random() - 0.5) * 0.32,
      speedY: -Math.random() * 0.42 - 0.12,
      pulseSpeed: Math.random() * 0.015 + 0.004,
    });
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);
    const now = Date.now();

    for (const p of particles) {
      p.x += p.speedX;
      p.y += p.speedY;
      p.alpha += Math.sin(now * p.pulseSpeed) * 0.003;

      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;

      const currentAlpha = Math.max(0.08, Math.min(0.68, p.alpha));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.colorPrefix + currentAlpha + ")";
      ctx.shadowBlur = p.size * 3.5;
      ctx.shadowColor = p.colorPrefix + "0.55)";
      ctx.fill();
    }

    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
}

function initMotesCanvas() {
  setupMoteCanvas(motesCanvas, { fullViewport: true, densityDivisor: 25, maxParticles: 45 });
  setupMoteCanvas(stageMotesCanvas, { fullViewport: false, densityDivisor: 22, maxParticles: 36 });
}

/* -------------------------------------------------------------
   3. Animated Count-Up Numbers
------------------------------------------------------------- */
function initCountUps() {
  if (prefersReducedMotion) {
    document.querySelectorAll(".count-up").forEach((el) => {
      el.textContent = el.getAttribute("data-target");
    });
    return;
  }

  const countUpElements = document.querySelectorAll(".count-up");
  countUpElements.forEach((el) => {
    const target = parseFloat(el.getAttribute("data-target"));
    const decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    const duration = 1500;
    const start = 0;
    const startTime = performance.now();

    function update(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out expo
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = start + (target - start) * easeProgress;

      el.textContent = current.toFixed(decimals);

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        el.textContent = target.toFixed(decimals);
      }
    }

    requestAnimationFrame(update);
  });

  // Animated text for "3rd"
  const countUpText = document.querySelector(".count-up-text");
  if (countUpText) {
    let step = 0;
    const frames = ["1st", "2nd", "3rd"];
    const interval = setInterval(() => {
      countUpText.textContent = frames[step];
      step++;
      if (step >= frames.length) clearInterval(interval);
    }, 400);
  }
}

/* -------------------------------------------------------------
   4. Cursor-Reactive Parallax Tilt on Dossier Card
------------------------------------------------------------- */
function initParallaxTilt() {
  if (!tiltDossierCard || prefersReducedMotion || window.innerWidth <= 820) return;

  tiltDossierCard.addEventListener("mousemove", (e) => {
    const rect = tiltDossierCard.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    const rotateX = (-y / rect.height) * 8;
    const rotateY = (x / rect.width) * 8;

    tiltDossierCard.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(4px)`;
  });

  tiltDossierCard.addEventListener("mouseleave", () => {
    tiltDossierCard.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0)";
  });
}

/* -------------------------------------------------------------
   5. Chat History & Rendering with Token Streaming
------------------------------------------------------------- */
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
  hero.className = "hero-welcome shimmer-card";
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

function appendMessage(role, text, { isError = false, retryText = null, animateStream = false } = {}) {
  const wrapper = document.createElement("div");
  wrapper.className = `message ${role}${isError ? " error" : ""}`;

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  if (role === "user") {
    bubble.textContent = text;
    wrapper.appendChild(bubble);
  } else {
    if (animateStream && !prefersReducedMotion) {
      wrapper.appendChild(bubble);
      messagesEl.appendChild(wrapper);
      scrollToBottom();
      streamText(bubble, text, () => {
        addAssistantActions(wrapper, text, isError, retryText);
      });
      return wrapper;
    } else {
      bubble.innerHTML = renderMarkdownLite(text);
      wrapper.appendChild(bubble);
      addAssistantActions(wrapper, text, isError, retryText);
    }
  }

  messagesEl.appendChild(wrapper);
  scrollToBottom();
  return wrapper;
}

function addAssistantActions(wrapper, text, isError, retryText) {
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

/* Token-by-token streaming animation */
function streamText(bubbleEl, fullText, onComplete) {
  const renderedHtml = renderMarkdownLite(fullText);
  // Temporary container to parse tokens/words safely
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = renderedHtml;

  bubbleEl.innerHTML = "";
  let currentIndex = 0;
  const fullContent = tempDiv.innerHTML;
  
  // Stream by chunks for natural rhythm
  const chunkSize = 12;
  const interval = setInterval(() => {
    currentIndex += chunkSize;
    if (currentIndex >= fullContent.length) {
      bubbleEl.innerHTML = fullContent;
      clearInterval(interval);
      scrollToBottom();
      if (onComplete) onComplete();
    } else {
      // Find clean boundary
      let safeCut = fullContent.indexOf(" ", currentIndex);
      if (safeCut === -1 || safeCut > currentIndex + 25) safeCut = currentIndex;
      bubbleEl.innerHTML = fullContent.substring(0, safeCut);
      scrollToBottom();
    }
  }, 22);
}

function appendTypingIndicator() {
  const wrapper = document.createElement("div");
  wrapper.className = "message assistant";
  wrapper.innerHTML =
    '<div class="bubble"><div class="typing-wrap" aria-label="Thinking"><div class="typing"><span></span><span></span><span></span></div><span class="typing-label">Composing response…</span></div></div>';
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
    appendMessage(item.role, item.content, { animateStream: false });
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

    appendMessage("assistant", data.reply, { animateStream: true });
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

/* -------------------------------------------------------------
   6. Event Listeners & Initialization
------------------------------------------------------------- */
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

// Initialize everything on page load
loadChat();
renderAllMessages();
checkHealth();
initMotesCanvas();
initCountUps();
initParallaxTilt();
