/**
 * HapticSurf — Background Service Worker (Chromium Manifest V3)
 *
 * Manages a single shared WebSocket + REST connection to the local
 * Haptic Web Plugin (https://local.jmw.nz:41443), bypassing per-site CSP
 * restrictions and keeping latency minimal across all tabs.
 */

importScripts("shared.js", "i18n.js");

let ws = null;
let wsConnecting = false;
let lastConnectFailAt = 0;
let reconnectBackoffMs = 1500;
let cachedServiceStatus = {
  connected: false,
  version: "",
  lastCheckedAt: 0,
  errorCode: "",
  httpStatus: 0
};

async function syncBadgeFromStorage() {
  const stored = await chrome.storage.sync.get(["enabled", "language"]);
  const enabled = stored.enabled !== undefined ? Boolean(stored.enabled) : DEFAULT_SETTINGS.enabled;
  const lang = resolveLanguage(stored.language);
  updateBadge(enabled, lang);
}

function updateBadge(enabled, lang) {
  const dict = getMessages(lang);
  chrome.action.setBadgeText({ text: enabled ? "" : dict.badgeOff });
  if (!enabled) {
    chrome.action.setBadgeBackgroundColor({ color: "#6b7280" });
  }
}

// Preserve existing user settings on install or upgrade; only fill missing keys.
chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.sync.get(null);
  const merged = { ...DEFAULT_SETTINGS, ...existing };
  await chrome.storage.sync.set(merged);
  updateBadge(Boolean(merged.enabled), resolveLanguage(merged.language));
});

chrome.runtime.onStartup.addListener(() => {
  syncBadgeFromStorage().catch(() => {});
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "sync" && (changes.enabled || changes.language)) {
    syncBadgeFromStorage().catch(() => {});
  }
});

/**
 * Establish an on-demand WebSocket connection (no background polling loop).
 */
function ensureWebSocket() {
  if (ws && ws.readyState === WebSocket.OPEN) {
    return true;
  }
  if (wsConnecting) {
    return false;
  }
  const now = Date.now();
  if (now - lastConnectFailAt < reconnectBackoffMs) {
    return false;
  }

  wsConnecting = true;
  try {
    const socket = new WebSocket(HAPTIC_WS_URL);
    socket.binaryType = "arraybuffer";

    socket.onopen = () => {
      ws = socket;
      wsConnecting = false;
      reconnectBackoffMs = 1500;
      cachedServiceStatus.connected = true;
      cachedServiceStatus.lastCheckedAt = Date.now();
      cachedServiceStatus.errorCode = "";
      cachedServiceStatus.httpStatus = 0;
    };

    socket.onerror = () => {
      wsConnecting = false;
      lastConnectFailAt = Date.now();
      reconnectBackoffMs = Math.min(reconnectBackoffMs * 1.5, 8000);
    };

    socket.onclose = () => {
      if (ws === socket) {
        ws = null;
      }
      wsConnecting = false;
    };
  } catch {
    wsConnecting = false;
    lastConnectFailAt = Date.now();
  }
  return false;
}

/**
 * REST fallback for immediate first-frame delivery while WebSocket handshakes.
 */
async function triggerViaRest(waveformName) {
  try {
    const res = await fetch(`${HAPTIC_API_BASE}/haptic/${encodeURIComponent(waveformName)}`, {
      method: "POST",
      body: ""
    });
    if (res.ok) {
      cachedServiceStatus.connected = true;
      cachedServiceStatus.lastCheckedAt = Date.now();
      cachedServiceStatus.errorCode = "";
      cachedServiceStatus.httpStatus = 0;
      return true;
    }
    cachedServiceStatus.connected = false;
    cachedServiceStatus.errorCode = "HTTP_ERROR";
    cachedServiceStatus.httpStatus = res.status;
    return false;
  } catch {
    cachedServiceStatus.connected = false;
    cachedServiceStatus.errorCode = "UNREACHABLE";
    cachedServiceStatus.httpStatus = 0;
    return false;
  }
}

/**
 * Send a haptic trigger: prefer 1-byte WebSocket payload, fall back to REST.
 */
async function triggerHaptic(waveformName) {
  const wf = WAVEFORM_BY_NAME[waveformName] || WAVEFORM_BY_NAME.subtle_collision;
  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(new Uint8Array([wf.index]));
      return { ok: true, transport: "ws" };
    } catch {
      ws = null;
    }
  }
  ensureWebSocket();
  const ok = await triggerViaRest(wf.name);
  return { ok, transport: "rest" };
}

/**
 * Active health check for the popup indicator and diagnostics panel.
 */
async function checkServiceHealth() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch(`${HAPTIC_API_BASE}/`, {
      method: "GET",
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!res.ok) {
      cachedServiceStatus = {
        connected: false,
        version: "",
        lastCheckedAt: Date.now(),
        errorCode: "HTTP_ERROR",
        httpStatus: res.status
      };
      return cachedServiceStatus;
    }

    const data = await res.json();
    cachedServiceStatus = {
      connected: true,
      version: data.version || "1.0.0",
      lastCheckedAt: Date.now(),
      errorCode: "",
      httpStatus: 0
    };
    ensureWebSocket();
    return cachedServiceStatus;
  } catch (err) {
    clearTimeout(timer);
    const isTimeout = Boolean(err && err.name === "AbortError");
    cachedServiceStatus = {
      connected: false,
      version: "",
      lastCheckedAt: Date.now(),
      errorCode: isTimeout ? "TIMEOUT" : "UNREACHABLE",
      httpStatus: 0
    };
    return cachedServiceStatus;
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== "object") return false;

  if (msg.type === "TRIGGER_HAPTIC") {
    triggerHaptic(msg.waveform).then((result) => sendResponse(result));
    return true;
  }

  if (msg.type === "CHECK_HEALTH") {
    checkServiceHealth().then((status) => sendResponse(status));
    return true;
  }

  return false;
});
