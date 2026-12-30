# Changelog

All notable changes to **HapticSurf** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-30

### Added
- **Full English & Simplified Chinese support**:
  - Added Chrome extension `_locales/en` and `_locales/zh_CN` for localized extension name and description.
  - Added `i18n.js` covering all popup strings, presets, 4 waveform groups, all 15 waveform labels, connection diagnostics, and toolbar OFF badge (`OFF` / `关`).
  - Automatic language detection from browser UI locale with a persistent one-click `EN / 中文` switch in the popup header.
- **Independent waveform for Inputs & forms**:
  - Added `inputHoverWaveform` (defaults to `"same"` to inherit the Links & buttons waveform, preserving v1.0.0 behavior while allowing a distinct tactile feel for text inputs and form controls).
- **Contextual connection troubleshooting hints**:
  - Structured error codes (`TIMEOUT`, `UNREACHABLE`, `HTTP_ERROR`) in the Service Worker health check.
  - When disconnected, the popup now displays compact guidance for checking **Logi Options+** / **Haptic Web Plugin** and bypassing **Clash / TUN (FakeIP)** for `local.jmw.nz`.
- **Open-source repository & tooling**:
  - Added `README.md`, `README.zh-CN.md`, MIT `LICENSE`, `.gitignore`, `scripts/validate.mjs`, and `scripts/package-release.mjs` / `scripts/package-release.ps1`.

### Changed
- Set Chromium Manifest V3 baseline (`minimum_chrome_version: "116"`) and refined popup layout (`356px` width, flex overflow guards) so English and Chinese labels render cleanly without clipping or button squeeze.
- Preserved user language preference when clicking "Reset defaults".
- Synced toolbar OFF badge on browser startup (`chrome.runtime.onStartup`) and on language changes.

## [1.0.0] - 2026-12-30

### Added
- Initial Chromium Manifest V3 release for Logitech MX Master 4 via `Fallstop/HapticWebPlugin` (`https://local.jmw.nz:41443` and `wss://local.jmw.nz:41443/ws`).
- Service Worker dual-transport sender (single-byte WebSocket with REST first-frame fallback) to bypass website CSP.
- Shadow DOM and SPA interactive element detection with same-control hover lock, 130 ms scroll mute, drag guard, adjustable debounce cooldown, and per-site pause list.
- Soft dark mist-purple popup UI with 3 feel presets, 15 live-previewable waveforms, and click haptics disabled by default for clean pairing with Thrum Haptics.
