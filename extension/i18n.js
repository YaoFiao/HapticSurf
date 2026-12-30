/**
 * HapticSurf — Bilingual UI Dictionary (English & Simplified Chinese)
 *
 * Shared by popup.js and background.js so UI text, waveform names, presets,
 * connection diagnostics, and toolbar badge stay synchronized on language toggle.
 */

const I18N = {
  en: {
    pageTitle: "HapticSurf",
    appTitle: "HapticSurf",
    appSubtitle: "MX Master 4 · Web Haptics",
    langToggleLabel: "中文",
    langToggleTitle: "Switch to Simplified Chinese (切换为中文)",
    masterToggleTitle: "Master switch",
    badgeOff: "OFF",
    statusBarTitle: "Click to recheck local connection",
    statusChecking: "Checking Haptic Web Plugin...",
    statusConnected: "Connected · Haptic Web Plugin v{version}",
    statusErrorUnreachable: "Cannot reach Haptic Web Plugin",
    statusErrorTimeout: "Local connection timed out (local.jmw.nz)",
    statusErrorHttp: "Local plugin returned HTTP {status}",
    statusErrorSw: "Background service did not respond",
    statusRecheck: "Recheck",
    troubleshootTitle: "Quick checks:",
    troubleshootLogi: "Ensure Logi Options+ is running and Haptic Web Plugin haptics are enabled.",
    troubleshootProxy: "Using Clash / VPN TUN (FakeIP)? Bypass local.jmw.nz to 127.0.0.1 and fully restart the proxy app.",
    presetsTitle: "Feel Presets",
    presetLight: "Light Glide",
    presetCrisp: "Crisp Click",
    presetSoft: "Soft Damp",
    hoverTitle: "Web Hover Haptics",
    hoverDesc: "Trigger on links, buttons, and interactive controls",
    hoverWaveformLabel: "Links & buttons waveform",
    inputWaveformLabel: "Inputs & forms waveform",
    followLinksOption: "Follow links & buttons",
    testBtn: "Test",
    cooldownLabel: "Debounce cooldown",
    targetLinksButtons: "Links & buttons",
    targetInputs: "Inputs & forms",
    muteScrolling: "Mute hover while scrolling (recommended)",
    clickTitle: "Web Click Haptics",
    clickDesc: "Keep off with Thrum Haptics to avoid double buzz",
    clickWaveformLabel: "Click waveform",
    siteTitle: "Current Site",
    siteUnsupported: "Per-site control unavailable on this page",
    sitePause: "Pause here",
    siteResume: "Resume",
    siteRemoveTitle: "Resume on {host}",
    footerTip: "Adjust strength in Logi Options+ Haptics",
    resetBtn: "Reset defaults",
    groups: {
      fine: "Fine Feel",
      state: "State Change",
      event: "Event Cues",
      effect: "Expressive Effects"
    },
    waveforms: {
      subtle_collision: "Subtle Collision (Recommended)",
      sharp_collision: "Sharp Collision",
      damp_collision: "Damp Collision",
      sharp_state_change: "Sharp State Change",
      damp_state_change: "Damp State Change",
      knock: "Knock",
      completed: "Completed",
      square: "Square Pulse",
      wave: "Gentle Wave",
      happy_alert: "Happy Alert",
      jingle: "Jingle",
      firework: "Firework",
      ringing: "Ringing",
      angry_alert: "Angry Alert",
      mad: "Rapid Buzz"
    }
  },
  "zh-CN": {
    pageTitle: "触感冲浪 HapticSurf",
    appTitle: "触感冲浪",
    appSubtitle: "HapticSurf · MX Master 4",
    langToggleLabel: "EN",
    langToggleTitle: "切换为英文 (Switch to English)",
    masterToggleTitle: "总开关",
    badgeOff: "关",
    statusBarTitle: "点击重新检测本地连接",
    statusChecking: "正在检测 Haptic Web Plugin...",
    statusConnected: "已连接 Haptic Web Plugin v{version}",
    statusErrorUnreachable: "未连接到 Haptic Web Plugin",
    statusErrorTimeout: "本地连接超时（local.jmw.nz）",
    statusErrorHttp: "本地服务返回异常（HTTP {status}）",
    statusErrorSw: "后台服务未响应，请重试",
    statusRecheck: "重检",
    troubleshootTitle: "排查建议：",
    troubleshootLogi: "确认 Logi Options+ 运行中，且已开启 Haptic Web Plugin 触觉反馈。",
    troubleshootProxy: "若开启 Clash/代理 TUN（FakeIP），请放行 local.jmw.nz 指向 127.0.0.1 并完全重启代理软件。",
    presetsTitle: "手感预设",
    presetLight: "轻盈顺滑",
    presetCrisp: "清脆跟手",
    presetSoft: "柔和阻尼",
    hoverTitle: "网页悬停震动（Hover）",
    hoverDesc: "光标划过链接、按钮和交互控件时触发",
    hoverWaveformLabel: "链接与按钮波形",
    inputWaveformLabel: "输入框与表单波形",
    followLinksOption: "跟随链接与按钮",
    testBtn: "试震",
    cooldownLabel: "防抖间隔",
    targetLinksButtons: "链接与按钮",
    targetInputs: "输入框/表单",
    muteScrolling: "页面滚动时静默悬停（强烈建议开启）",
    clickTitle: "网页点击震动（Click）",
    clickDesc: "已装 Thrum Haptics 建议关闭，避免叠震",
    clickWaveformLabel: "点击波形",
    siteTitle: "当前网站控制",
    siteUnsupported: "当前页面不支持按域名过滤",
    sitePause: "在此暂停",
    siteResume: "恢复启用",
    siteRemoveTitle: "恢复 {host}",
    footerTip: "总力度在 Logi Options+ 触觉强度里调",
    resetBtn: "恢复默认",
    groups: {
      fine: "精细手感",
      state: "状态切换",
      event: "事件提示",
      effect: "特效波形"
    },
    waveforms: {
      subtle_collision: "轻微碰撞（推荐悬停）",
      sharp_collision: "清脆碰撞",
      damp_collision: "柔和阻尼碰撞",
      sharp_state_change: "清脆状态切换",
      damp_state_change: "柔和状态切换",
      knock: "敲门轻叩",
      completed: "完成确认",
      square: "规整脉冲",
      wave: "柔和波浪",
      happy_alert: "愉悦提示",
      jingle: "清脆铃音",
      firework: "烟花连震",
      ringing: "来电振铃",
      angry_alert: "强烈警示",
      mad: "高频急促"
    }
  }
};

function getMessages(lang) {
  return I18N[lang] || I18N.en;
}

function formatMessage(template, vars) {
  if (!template) return "";
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    vars && Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : ""
  );
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    I18N,
    getMessages,
    formatMessage
  };
}
