/**
 * HapticSurf — Interactive Element Detector (Content Script)
 *
 * Detects native interactive HTML tags, ARIA roles, Shadow DOM targets, and
 * pointer-styled SPA controls with same-control lock, 130ms scroll mute,
 * drag suppression, debounce cooldown, and optional separate input waveforms.
 */

(() => {
  if (window.__HAPTIC_SURF_INSTALLED__) return;
  window.__HAPTIC_SURF_INSTALLED__ = true;

  const DEFAULT_CFG = {
    enabled: true,
    hoverEnabled: true,
    hoverWaveform: "subtle_collision",
    inputHoverWaveform: "same",
    clickEnabled: false,
    clickWaveform: "sharp_collision",
    hoverLinksAndButtons: true,
    hoverInputs: true,
    muteWhileScrolling: true,
    cooldownMs: 55,
    disabledHosts: []
  };

  let config = { ...DEFAULT_CFG };
  let isHostDisabled = false;
  let lastHoveredEl = null;
  let lastTriggerAt = 0;
  let lastScrollAt = 0;
  let lastClickAt = 0;

  const currentHost = (() => {
    try {
      return (window.location.hostname || "").toLowerCase();
    } catch {
      return "";
    }
  })();

  function applyConfig(raw) {
    config = { ...DEFAULT_CFG, ...(raw || {}) };
    const list = Array.isArray(config.disabledHosts) ? config.disabledHosts : [];
    isHostDisabled = Boolean(currentHost && list.includes(currentHost));
    if (!config.enabled || isHostDisabled) {
      lastHoveredEl = null;
    }
  }

  try {
    chrome.storage.sync.get(null, (items) => {
      if (!chrome.runtime.lastError) applyConfig(items);
    });
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "sync") return;
      const patch = {};
      for (const [k, v] of Object.entries(changes)) {
        patch[k] = v.newValue;
      }
      applyConfig({ ...config, ...patch });
    });
  } catch {
    // Ignore stale context after an extension reload.
  }

  const LINK_BUTTON_TAGS = new Set(["A", "BUTTON", "SUMMARY", "OPTION", "AREA"]);
  const INPUT_TAGS = new Set(["INPUT", "SELECT", "TEXTAREA"]);
  const INTERACTIVE_ROLES = new Set([
    "button",
    "link",
    "tab",
    "menuitem",
    "menuitemcheckbox",
    "menuitemradio",
    "option",
    "switch",
    "checkbox",
    "radio",
    "slider",
    "combobox",
    "textbox",
    "searchbox",
    "spinbutton",
    "treeitem"
  ]);
  const INPUT_ROLES = new Set(["textbox", "searchbox", "combobox", "spinbutton", "slider"]);

  function isElementDisabled(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.disabled === true) return true;
    const ariaDisabled = el.getAttribute("aria-disabled");
    if (ariaDisabled === "true") return true;
    return false;
  }

  /**
   * Classify a semantic interactive element as "button", "input", or null.
   */
  function classifySemanticElement(el) {
    if (!el || el.nodeType !== 1) return null;
    const tag = el.tagName;

    if (tag === "A") {
      return el.hasAttribute("href") || el.getAttribute("role") === "button" ? "button" : null;
    }
    if (LINK_BUTTON_TAGS.has(tag)) {
      return "button";
    }
    if (tag === "LABEL") {
      if (el.htmlFor || el.querySelector("input, select, textarea, button")) {
        return "button";
      }
      return null;
    }
    if (INPUT_TAGS.has(tag)) {
      if (tag === "INPUT" && el.type === "hidden") return null;
      if (
        tag === "INPUT" &&
        (el.type === "button" ||
          el.type === "submit" ||
          el.type === "reset" ||
          el.type === "checkbox" ||
          el.type === "radio")
      ) {
        return "button";
      }
      return "input";
    }
    if (el.isContentEditable) {
      return "input";
    }

    const role = (el.getAttribute("role") || "").toLowerCase();
    if (role && INTERACTIVE_ROLES.has(role)) {
      return INPUT_ROLES.has(role) ? "input" : "button";
    }

    if (el.hasAttribute("onclick") || el.hasAttribute("jsaction")) {
      return "button";
    }

    const tabIndex = el.getAttribute("tabindex");
    if (tabIndex !== null && tabIndex !== "" && Number(tabIndex) >= 0) {
      const rect = el.getBoundingClientRect();
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        rect.width < window.innerWidth * 0.85 &&
        rect.height < window.innerHeight * 0.85
      ) {
        return "button";
      }
    }

    return null;
  }

  /**
   * Fallback for SPA <div>/<span> buttons using cursor: pointer.
   * Merges upward to the outermost reasonable pointer container to prevent
   * double triggers when gliding between child icons and text labels.
   */
  function findPointerInteractive(startEl) {
    let curr = startEl;
    let best = null;
    let depth = 0;

    while (curr && curr.nodeType === 1 && depth < 6) {
      const tag = curr.tagName;
      if (tag === "BODY" || tag === "HTML") break;

      const style = window.getComputedStyle(curr);
      if (style.cursor !== "pointer") {
        if (best) break;
        curr = curr.parentElement;
        depth++;
        continue;
      }

      const rect = curr.getBoundingClientRect();
      const tooLarge =
        rect.width <= 0 ||
        rect.height <= 0 ||
        (rect.width > window.innerWidth * 0.82 && rect.height > window.innerHeight * 0.65);
      if (tooLarge) break;

      best = curr;
      curr = curr.parentElement;
      depth++;
    }
    return best;
  }

  /**
   * Resolve the interactive target and kind ("button" | "input") along the
   * composed event path (Shadow DOM aware).
   */
  function resolveInteractiveTarget(event) {
    const path = typeof event.composedPath === "function" ? event.composedPath() : [event.target];
    let firstElement = null;

    let checked = 0;
    for (const node of path) {
      if (!node || node.nodeType !== 1) continue;
      if (!firstElement) firstElement = node;
      const tag = node.tagName;
      if (tag === "BODY" || tag === "HTML") break;

      const kind = classifySemanticElement(node);
      if (kind) {
        if (isElementDisabled(node)) return null;
        if (kind === "button" && !config.hoverLinksAndButtons) return null;
        if (kind === "input" && !config.hoverInputs) return null;
        return { element: node, kind };
      }

      checked++;
      if (checked >= 7) break;
    }

    if (firstElement && config.hoverLinksAndButtons) {
      const ptrEl = findPointerInteractive(firstElement);
      if (ptrEl && !isElementDisabled(ptrEl)) {
        return { element: ptrEl, kind: "button" };
      }
    }

    return null;
  }

  function resolveHoverWaveform(kind) {
    if (kind === "input" && config.inputHoverWaveform && config.inputHoverWaveform !== "same") {
      return config.inputHoverWaveform;
    }
    return config.hoverWaveform;
  }

  function sendTrigger(waveform) {
    try {
      chrome.runtime.sendMessage({ type: "TRIGGER_HAPTIC", waveform }, () => {
        void chrome.runtime.lastError;
      });
    } catch {
      // Silently ignore if the extension context was invalidated.
    }
  }

  const markScrolling = () => {
    lastScrollAt = performance.now();
  };
  window.addEventListener("wheel", markScrolling, { passive: true, capture: true });
  window.addEventListener("scroll", markScrolling, { passive: true, capture: true });

  document.addEventListener("mouseleave", () => {
    lastHoveredEl = null;
  });
  window.addEventListener("blur", () => {
    lastHoveredEl = null;
  });

  document.addEventListener(
    "pointerover",
    (event) => {
      if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") {
        return;
      }
      if (!config.enabled || !config.hoverEnabled || isHostDisabled) {
        return;
      }
      if (event.buttons !== 0) {
        return;
      }

      const now = performance.now();
      if (config.muteWhileScrolling && now - lastScrollAt < 130) {
        return;
      }

      const interactive = resolveInteractiveTarget(event);
      if (!interactive) {
        lastHoveredEl = null;
        return;
      }

      if (interactive.element === lastHoveredEl) {
        return;
      }
      lastHoveredEl = interactive.element;

      const cooldown = Math.max(15, Number(config.cooldownMs) || 55);
      if (now - lastTriggerAt < cooldown) {
        return;
      }

      lastTriggerAt = now;
      sendTrigger(resolveHoverWaveform(interactive.kind));
    },
    { passive: true, capture: true }
  );

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      if (!config.enabled || !config.clickEnabled || isHostDisabled) return;

      const interactive = resolveInteractiveTarget(event);
      if (!interactive) return;

      const now = performance.now();
      if (now - lastClickAt < 40) return;
      lastClickAt = now;
      sendTrigger(config.clickWaveform);
    },
    { passive: true, capture: true }
  );
})();
