/**
 * HapticSurf — Popup Controller
 *
 * Renders bilingual UI (auto-detected from browser locale with one-click
 * override), displays local Haptic Web Plugin diagnostics, previews all 15
 * waveforms, and persists settings via chrome.storage.sync.
 */

const els = {
  appTitle: document.getElementById("appTitle"),
  appSubtitle: document.getElementById("appSubtitle"),
  langToggleBtn: document.getElementById("langToggleBtn"),
  masterSwitchLabel: document.getElementById("masterSwitchLabel"),
  enabledToggle: document.getElementById("enabledToggle"),
  statusPanel: document.getElementById("statusPanel"),
  statusBar: document.getElementById("statusBar"),
  statusText: document.getElementById("statusText"),
  statusRefresh: document.getElementById("statusRefresh"),
  troubleshootBox: document.getElementById("troubleshootBox"),
  troubleshootTitle: document.getElementById("troubleshootTitle"),
  troubleshootLogi: document.getElementById("troubleshootLogi"),
  troubleshootProxy: document.getElementById("troubleshootProxy"),
  controlsArea: document.getElementById("controlsArea"),
  presetsTitle: document.getElementById("presetsTitle"),
  presetRow: document.getElementById("presetRow"),
  hoverTitle: document.getElementById("hoverTitle"),
  hoverDesc: document.getElementById("hoverDesc"),
  hoverEnabled: document.getElementById("hoverEnabled"),
  hoverDetails: document.getElementById("hoverDetails"),
  hoverWaveformRow: document.getElementById("hoverWaveformRow"),
  hoverWaveformLabel: document.getElementById("hoverWaveformLabel"),
  hoverWaveform: document.getElementById("hoverWaveform"),
  testHoverBtn: document.getElementById("testHoverBtn"),
  inputWaveformRow: document.getElementById("inputWaveformRow"),
  inputWaveformLabel: document.getElementById("inputWaveformLabel"),
  inputHoverWaveform: document.getElementById("inputHoverWaveform"),
  testInputHoverBtn: document.getElementById("testInputHoverBtn"),
  cooldownLabel: document.getElementById("cooldownLabel"),
  cooldownRange: document.getElementById("cooldownRange"),
  cooldownVal: document.getElementById("cooldownVal"),
  hoverLinksAndButtons: document.getElementById("hoverLinksAndButtons"),
  targetLinksButtons: document.getElementById("targetLinksButtons"),
  hoverInputs: document.getElementById("hoverInputs"),
  targetInputs: document.getElementById("targetInputs"),
  muteWhileScrolling: document.getElementById("muteWhileScrolling"),
  muteScrolling: document.getElementById("muteScrolling"),
  clickTitle: document.getElementById("clickTitle"),
  clickDesc: document.getElementById("clickDesc"),
  clickEnabled: document.getElementById("clickEnabled"),
  clickDetails: document.getElementById("clickDetails"),
  clickWaveformLabel: document.getElementById("clickWaveformLabel"),
  clickWaveform: document.getElementById("clickWaveform"),
  testClickBtn: document.getElementById("testClickBtn"),
  siteTitle: document.getElementById("siteTitle"),
  currentHostText: document.getElementById("currentHostText"),
  toggleHostBtn: document.getElementById("toggleHostBtn"),
  disabledHostsList: document.getElementById("disabledHostsList"),
  footerTip: document.getElementById("footerTip"),
  resetBtn: document.getElementById("resetBtn")
};

let state = { ...DEFAULT_SETTINGS };
let activeHost = "";
let healthState = { kind: "checking", version: "", errorCode: "", httpStatus: 0 };

function getActiveLang() {
  return resolveLanguage(state.language);
}

function getDict() {
  return getMessages(getActiveLang());
}

function fillWaveformSelect(selectEl, dict, options = {}) {
  const { includeFollowOption = false } = options;
  selectEl.innerHTML = "";

  if (includeFollowOption) {
    const followOpt = document.createElement("option");
    followOpt.value = "same";
    followOpt.textContent = dict.followLinksOption;
    selectEl.appendChild(followOpt);
  }

  const groups = {};
  for (const wf of WAVEFORMS) {
    if (!groups[wf.group]) {
      const og = document.createElement("optgroup");
      og.label = dict.groups[wf.group] || wf.group;
      groups[wf.group] = og;
      selectEl.appendChild(og);
    }
    const opt = document.createElement("option");
    opt.value = wf.name;
    const label = dict.waveforms[wf.name] || wf.name;
    opt.textContent = `${label} (${wf.name})`;
    groups[wf.group].appendChild(opt);
  }
}

function renderHealth(dict) {
  els.statusPanel.classList.remove("ok", "err");
  els.statusRefresh.textContent = dict.statusRecheck;
  els.troubleshootTitle.textContent = dict.troubleshootTitle;
  els.troubleshootLogi.textContent = dict.troubleshootLogi;
  els.troubleshootProxy.textContent = dict.troubleshootProxy;

  if (healthState.kind === "checking") {
    els.statusText.textContent = dict.statusChecking;
    els.troubleshootBox.classList.add("hidden");
    return;
  }

  if (healthState.kind === "ok") {
    els.statusPanel.classList.add("ok");
    els.statusText.textContent = formatMessage(dict.statusConnected, {
      version: healthState.version || "1.0.0"
    });
    els.troubleshootBox.classList.add("hidden");
    return;
  }

  els.statusPanel.classList.add("err");
  if (healthState.errorCode === "TIMEOUT") {
    els.statusText.textContent = dict.statusErrorTimeout;
  } else if (healthState.errorCode === "HTTP_ERROR") {
    els.statusText.textContent = formatMessage(dict.statusErrorHttp, {
      status: healthState.httpStatus || "?"
    });
  } else if (healthState.errorCode === "SW_ERROR") {
    els.statusText.textContent = dict.statusErrorSw;
  } else {
    els.statusText.textContent = dict.statusErrorUnreachable;
  }
  els.troubleshootBox.classList.remove("hidden");
}

function renderLocaleTexts() {
  const lang = getActiveLang();
  const dict = getDict();

  document.documentElement.lang = lang;
  document.title = dict.pageTitle;

  els.appTitle.textContent = dict.appTitle;
  els.appSubtitle.textContent = dict.appSubtitle;
  els.langToggleBtn.textContent = dict.langToggleLabel;
  els.langToggleBtn.title = dict.langToggleTitle;
  els.masterSwitchLabel.title = dict.masterToggleTitle;
  els.statusBar.title = dict.statusBarTitle;

  els.presetsTitle.textContent = dict.presetsTitle;
  const presetLabels = {
    light: dict.presetLight,
    crisp: dict.presetCrisp,
    soft: dict.presetSoft
  };
  for (const btn of els.presetRow.querySelectorAll(".preset-btn")) {
    const label = presetLabels[btn.dataset.preset];
    if (label) btn.textContent = label;
  }

  els.hoverTitle.textContent = dict.hoverTitle;
  els.hoverDesc.textContent = dict.hoverDesc;
  els.hoverWaveformLabel.textContent = dict.hoverWaveformLabel;
  els.inputWaveformLabel.textContent = dict.inputWaveformLabel;
  els.testHoverBtn.textContent = dict.testBtn;
  els.testInputHoverBtn.textContent = dict.testBtn;
  els.cooldownLabel.textContent = dict.cooldownLabel;
  els.targetLinksButtons.textContent = dict.targetLinksButtons;
  els.targetInputs.textContent = dict.targetInputs;
  els.muteScrolling.textContent = dict.muteScrolling;

  els.clickTitle.textContent = dict.clickTitle;
  els.clickDesc.textContent = dict.clickDesc;
  els.clickWaveformLabel.textContent = dict.clickWaveformLabel;
  els.testClickBtn.textContent = dict.testBtn;

  els.siteTitle.textContent = dict.siteTitle;
  els.footerTip.textContent = dict.footerTip;
  els.resetBtn.textContent = dict.resetBtn;

  fillWaveformSelect(els.hoverWaveform, dict);
  fillWaveformSelect(els.inputHoverWaveform, dict, { includeFollowOption: true });
  fillWaveformSelect(els.clickWaveform, dict);
}

function renderUI() {
  const dict = getDict();

  els.enabledToggle.checked = Boolean(state.enabled);
  els.controlsArea.classList.toggle("disabled", !state.enabled);

  els.hoverEnabled.checked = Boolean(state.hoverEnabled);
  els.hoverDetails.classList.toggle("hidden", !state.hoverEnabled);

  els.hoverWaveform.value = normalizeWaveformName(state.hoverWaveform);
  els.hoverWaveformRow.classList.toggle("dimmed", !state.hoverLinksAndButtons);

  els.inputHoverWaveform.value = normalizeWaveformName(state.inputHoverWaveform, true);
  els.inputWaveformRow.classList.toggle("hidden", !state.hoverInputs);

  els.cooldownRange.value = String(state.cooldownMs);
  els.cooldownVal.textContent = `${state.cooldownMs}ms`;

  els.hoverLinksAndButtons.checked = Boolean(state.hoverLinksAndButtons);
  els.hoverInputs.checked = Boolean(state.hoverInputs);
  els.muteWhileScrolling.checked = Boolean(state.muteWhileScrolling);

  els.clickEnabled.checked = Boolean(state.clickEnabled);
  els.clickDetails.classList.toggle("hidden", !state.clickEnabled);
  els.clickWaveform.value = normalizeWaveformName(state.clickWaveform);

  for (const btn of els.presetRow.querySelectorAll(".preset-btn")) {
    const p = PRESETS[btn.dataset.preset];
    const matched =
      p &&
      state.hoverWaveform === p.hoverWaveform &&
      Number(state.cooldownMs) === p.cooldownMs;
    btn.classList.toggle("active", Boolean(matched));
  }

  const list = Array.isArray(state.disabledHosts) ? state.disabledHosts : [];
  if (activeHost) {
    const isPaused = list.includes(activeHost);
    els.currentHostText.textContent = activeHost;
    els.toggleHostBtn.disabled = false;
    els.toggleHostBtn.textContent = isPaused ? dict.siteResume : dict.sitePause;
    els.toggleHostBtn.classList.toggle("paused", isPaused);
  } else {
    els.currentHostText.textContent = dict.siteUnsupported;
    els.toggleHostBtn.disabled = true;
    els.toggleHostBtn.textContent = dict.sitePause;
    els.toggleHostBtn.classList.remove("paused");
  }

  els.disabledHostsList.innerHTML = "";
  for (const host of list) {
    const chip = document.createElement("span");
    chip.className = "host-chip";
    chip.textContent = host;

    const rm = document.createElement("button");
    rm.type = "button";
    rm.textContent = "×";
    rm.title = formatMessage(dict.siteRemoveTitle, { host });
    rm.addEventListener("click", () => {
      updateState({ disabledHosts: list.filter((h) => h !== host) });
    });
    chip.appendChild(rm);
    els.disabledHostsList.appendChild(chip);
  }

  renderHealth(dict);
}

async function updateState(patch, options = {}) {
  const { rerenderLocale = false } = options;
  state = { ...state, ...patch };
  if (rerenderLocale) {
    renderLocaleTexts();
  }
  renderUI();
  await chrome.storage.sync.set(patch);
}

function triggerPreview(waveform) {
  chrome.runtime.sendMessage({ type: "TRIGGER_HAPTIC", waveform }, (res) => {
    void chrome.runtime.lastError;
    if (res && !res.ok) {
      refreshHealth();
    }
  });
}

function refreshHealth() {
  healthState = { kind: "checking", version: "", errorCode: "", httpStatus: 0 };
  renderHealth(getDict());

  chrome.runtime.sendMessage({ type: "CHECK_HEALTH" }, (res) => {
    if (chrome.runtime.lastError || !res) {
      healthState = { kind: "err", version: "", errorCode: "SW_ERROR", httpStatus: 0 };
      renderHealth(getDict());
      return;
    }
    if (res.connected) {
      healthState = { kind: "ok", version: res.version || "1.0.0", errorCode: "", httpStatus: 0 };
    } else {
      healthState = {
        kind: "err",
        version: "",
        errorCode: res.errorCode || "UNREACHABLE",
        httpStatus: res.httpStatus || 0
      };
    }
    renderHealth(getDict());
  });
}

async function init() {
  const stored = await chrome.storage.sync.get(null);
  state = { ...DEFAULT_SETTINGS, ...stored };

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && /^https?:\/\//i.test(tab.url)) {
      activeHost = new URL(tab.url).hostname.toLowerCase();
    }
  } catch {
    activeHost = "";
  }

  renderLocaleTexts();
  renderUI();
  refreshHealth();

  els.langToggleBtn.addEventListener("click", () => {
    const nextLang = getActiveLang() === "zh-CN" ? "en" : "zh-CN";
    updateState({ language: nextLang }, { rerenderLocale: true });
  });

  els.statusBar.addEventListener("click", refreshHealth);

  els.enabledToggle.addEventListener("change", () => {
    updateState({ enabled: els.enabledToggle.checked });
  });

  els.presetRow.addEventListener("click", (e) => {
    const btn = e.target.closest(".preset-btn");
    if (!btn) return;
    const p = PRESETS[btn.dataset.preset];
    if (!p) return;
    updateState({
      hoverEnabled: true,
      hoverWaveform: p.hoverWaveform,
      cooldownMs: p.cooldownMs
    });
    triggerPreview(p.hoverWaveform);
  });

  els.hoverEnabled.addEventListener("change", () => {
    updateState({ hoverEnabled: els.hoverEnabled.checked });
  });

  els.hoverWaveform.addEventListener("change", () => {
    updateState({ hoverWaveform: els.hoverWaveform.value });
    triggerPreview(els.hoverWaveform.value);
  });

  els.testHoverBtn.addEventListener("click", () => {
    triggerPreview(els.hoverWaveform.value);
  });

  els.inputHoverWaveform.addEventListener("change", () => {
    const val = els.inputHoverWaveform.value;
    updateState({ inputHoverWaveform: val });
    triggerPreview(val === "same" ? state.hoverWaveform : val);
  });

  els.testInputHoverBtn.addEventListener("click", () => {
    const val = els.inputHoverWaveform.value;
    triggerPreview(val === "same" ? state.hoverWaveform : val);
  });

  els.cooldownRange.addEventListener("input", () => {
    els.cooldownVal.textContent = `${els.cooldownRange.value}ms`;
  });

  els.cooldownRange.addEventListener("change", () => {
    updateState({ cooldownMs: Number(els.cooldownRange.value) });
  });

  els.hoverLinksAndButtons.addEventListener("change", () => {
    updateState({ hoverLinksAndButtons: els.hoverLinksAndButtons.checked });
  });

  els.hoverInputs.addEventListener("change", () => {
    updateState({ hoverInputs: els.hoverInputs.checked });
  });

  els.muteWhileScrolling.addEventListener("change", () => {
    updateState({ muteWhileScrolling: els.muteWhileScrolling.checked });
  });

  els.clickEnabled.addEventListener("change", () => {
    updateState({ clickEnabled: els.clickEnabled.checked });
  });

  els.clickWaveform.addEventListener("change", () => {
    updateState({ clickWaveform: els.clickWaveform.value });
    triggerPreview(els.clickWaveform.value);
  });

  els.testClickBtn.addEventListener("click", () => {
    triggerPreview(els.clickWaveform.value);
  });

  els.toggleHostBtn.addEventListener("click", () => {
    if (!activeHost) return;
    const list = Array.isArray(state.disabledHosts) ? [...state.disabledHosts] : [];
    const idx = list.indexOf(activeHost);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push(activeHost);
    }
    updateState({ disabledHosts: list });
  });

  els.resetBtn.addEventListener("click", () => {
    // Keep the user's explicit language preference while resetting haptic settings.
    const preservedLang = state.language;
    updateState({ ...DEFAULT_SETTINGS, language: preservedLang });
    triggerPreview(DEFAULT_SETTINGS.hoverWaveform);
  });
}

init();
