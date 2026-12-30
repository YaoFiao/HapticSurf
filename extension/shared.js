/**
 * HapticSurf — Shared Constants, Waveform Registry & Default Settings
 *
 * Shared by background.js (Service Worker) and popup.js.
 * Waveform indices strictly match HapticWebPlugin v1.0.0 GET /waveforms (0–14)
 * so single-byte WebSocket payloads stay aligned with REST endpoint names.
 */

const HAPTIC_API_BASE = "https://local.jmw.nz:41443";
const HAPTIC_WS_URL = "wss://local.jmw.nz:41443/ws";

const WAVEFORMS = [
  { index: 6, name: "subtle_collision", group: "fine" },
  { index: 0, name: "sharp_collision", group: "fine" },
  { index: 3, name: "damp_collision", group: "fine" },
  { index: 1, name: "sharp_state_change", group: "state" },
  { index: 9, name: "damp_state_change", group: "state" },
  { index: 2, name: "knock", group: "event" },
  { index: 7, name: "completed", group: "event" },
  { index: 14, name: "square", group: "event" },
  { index: 12, name: "wave", group: "effect" },
  { index: 11, name: "happy_alert", group: "effect" },
  { index: 8, name: "jingle", group: "effect" },
  { index: 10, name: "firework", group: "effect" },
  { index: 5, name: "ringing", group: "effect" },
  { index: 13, name: "angry_alert", group: "effect" },
  { index: 4, name: "mad", group: "effect" }
];

const WAVEFORM_BY_NAME = Object.fromEntries(WAVEFORMS.map((w) => [w.name, w]));

const DEFAULT_SETTINGS = {
  // "auto" detects from browser UI language ("zh-CN" or "en")
  language: "auto",
  enabled: true,
  hoverEnabled: true,
  hoverWaveform: "subtle_collision",
  // "same" inherits hoverWaveform; can be set to any waveform name for independent input feel
  inputHoverWaveform: "same",
  // Click haptics stay off by default to pair cleanly with Thrum Haptics without double buzz
  clickEnabled: false,
  clickWaveform: "sharp_collision",
  hoverLinksAndButtons: true,
  hoverInputs: true,
  muteWhileScrolling: true,
  cooldownMs: 55,
  disabledHosts: []
};

const PRESETS = {
  light: {
    hoverWaveform: "subtle_collision",
    cooldownMs: 55
  },
  crisp: {
    hoverWaveform: "sharp_collision",
    cooldownMs: 50
  },
  soft: {
    hoverWaveform: "damp_collision",
    cooldownMs: 65
  }
};

function resolveLanguage(pref) {
  if (pref === "en" || pref === "zh-CN") {
    return pref;
  }
  let uiLang = "";
  try {
    if (typeof chrome !== "undefined" && chrome.i18n && typeof chrome.i18n.getUILanguage === "function") {
      uiLang = chrome.i18n.getUILanguage();
    }
  } catch {
    uiLang = "";
  }
  if (!uiLang && typeof navigator !== "undefined" && navigator.language) {
    uiLang = navigator.language;
  }
  return /^zh/i.test(uiLang) ? "zh-CN" : "en";
}

function normalizeWaveformName(name, allowSame = false) {
  if (allowSame && name === "same") {
    return "same";
  }
  return WAVEFORM_BY_NAME[name] ? name : DEFAULT_SETTINGS.hoverWaveform;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    HAPTIC_API_BASE,
    HAPTIC_WS_URL,
    WAVEFORMS,
    WAVEFORM_BY_NAME,
    DEFAULT_SETTINGS,
    PRESETS,
    resolveLanguage,
    normalizeWaveformName
  };
}
