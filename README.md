# HapticSurf

**English** | [简体中文](README.zh-CN.md)

**Free, open-source web hover & interaction haptics for Logitech MX Master 4 — a lightweight Sensurf alternative for Chromium browsers.**

HapticSurf connects locally to Logitech's **Haptic Web Plugin** (`Fallstop/HapticWebPlugin`) over single-byte WebSocket frames from a Manifest V3 Service Worker, giving links, buttons, and form inputs crisp, subtle tactile feedback across the web with zero telemetry and zero external network requests.

> [!IMPORTANT]
> **Prerequisite Plugin Required**: HapticSurf does **not** talk to the MX Master 4 hardware directly. You must first install and enable **[Haptic Web Plugin](https://github.com/Fallstop/HapticWebPlugin)** inside **Logi Options+** (from Logi Marketplace), otherwise the extension cannot trigger haptics.

---

## 1. Prerequisites (Required Before Installing)

1. **Hardware & Driver**: A **Logitech MX Master 4** mouse with **Logi Options+** installed and running.
2. **Install the Prerequisite Plugin — Haptic Web Plugin**:
   - Open **Logi Options+** → go to **Logi Marketplace** (Plugins) → search for and install **[Haptic Web Plugin](https://github.com/Fallstop/HapticWebPlugin)** (by `Fallstop`).
   - Open **MX Master 4** settings in **Logi Options+** → **Haptic Feedback** → enable **Haptics for application plugins**, and make sure **Haptic Web Plugin** is toggled **ON**.
   - Once active, Haptic Web Plugin runs a local HTTPS/WSS bridge at `https://local.jmw.nz:41443` (`wss://local.jmw.nz:41443/ws`).
3. **Supported Browsers**: Chromium-based browsers only — **Chrome, Edge, Brave, Arc** (Chromium 116+, Manifest V3).

---

## 2. 30-Second Installation

1. **Download the extension**:
   - Download `HapticSurf-v1.1.0-chromium.zip` from the [**Releases**](../../releases) page and extract it to a permanent folder, **or**
   - Clone this repository and use the `extension/` folder directly.
2. Open your browser's Extensions page:
   - **Chrome**: `chrome://extensions/`
   - **Edge**: `edge://extensions/`
   - **Brave**: `brave://extensions/`
   - **Arc**: `arc://extensions/`
3. Turn on **Developer mode** (top-right or left sidebar).
4. Click **Load unpacked** and select the extracted folder (or `extension/` from this repo).
5. Pin **HapticSurf** to your toolbar, click its icon, and verify the top bar shows a green dot: **Connected · Haptic Web Plugin**.
   - *Tip*: Refresh any tabs that were already open before installing so the content script attaches immediately.

---

## 3. How to Use

Click the **HapticSurf** toolbar icon on any page to open the control panel:

- **Connection Indicator (Top Bar)**:
  - **Green**: Connected to local Haptic Web Plugin. Click the bar anytime to **Recheck**.
  - **Red**: Displays quick troubleshooting checks (Logi Options+ status and Clash/VPN TUN FakeIP bypass for `local.jmw.nz`).
- **Master Switch & Language Toggle (Header)**:
  - Toggle **HapticSurf** on/off globally (shows an `OFF` / `关` badge on the icon when disabled).
  - Click **`中文` / `EN`** to switch UI language immediately (defaults to your browser language and persists via `chrome.storage.sync`).
- **Feel Presets**:
  - One-click switch between **Light Glide** (`subtle_collision`, `55 ms`), **Crisp Click** (`sharp_collision`, `50 ms`), and **Soft Damp** (`damp_collision`, `65 ms`). Clicking a preset immediately previews the waveform on your mouse.
- **Web Hover Haptics**:
  - **Links & buttons waveform**: Pick from all 15 native waveforms (`0–14`) and click **Test** to feel it immediately.
  - **Inputs & forms waveform**: Defaults to **Follow links & buttons**, or assign an independent waveform (e.g., `damp_collision`) for text inputs, selects, and editable fields.
  - **Debounce cooldown (`20–180 ms`)**: Controls minimum spacing between triggers when sweeping across dense link lists.
  - **Target checkboxes**: Independently toggle **Links & buttons**, **Inputs & forms**, and **Mute hover while scrolling** (130 ms scroll guard — strongly recommended to stay on).
- **Web Click Haptics**:
  - **Disabled by default** to pair cleanly with **Thrum Haptics** (see below). Enable it if you also want web click feedback from HapticSurf.
- **Current Site Control**:
  - Click **Pause here** on canvas-heavy or web-app sites (such as Figma or Excalidraw) to add the domain to the pause list. Click `×` on any chip to resume.
- **Adjusting Overall Motor Strength**:
  - Master vibration intensity is controlled hardware-wide in **Logi Options+ → MX Master 4 → Haptic Feedback → Intensity**.

---

## 4. Pairing with Thrum Haptics (Anti-Double-Vibration)

If you already use **Thrum Haptics** for system-wide physical mouse clicks:

- **Default HapticSurf configuration**:
  - **Web Hover Haptics**: **ON** (`subtle_collision`, `55 ms` cooldown, scroll mute enabled)
  - **Web Click Haptics**: **OFF**
- Hovering over links/buttons triggers a gentle tick via **HapticSurf**, while pressing the button triggers the click confirmation via **Thrum Haptics** — clean two-stage feedback with zero overlapping buzz.
- If you do **not** use Thrum Haptics, simply turn on **Web Click Haptics** in the popup and choose a crisp click waveform (e.g., `sharp_collision`).

---

## 5. Key Features & Architecture

- **Ultra-Low Latency & CSP-Proof**: Sends single-byte waveform indices over a shared `wss://local.jmw.nz:41443/ws` connection in the Manifest V3 Service Worker, with automatic REST (`POST /haptic/{waveform}`) first-frame fallback so cold starts never drop your first hover and strict website CSP policies never block triggers.
- **Smart Interactive Detection**: Recognizes semantic HTML elements, ARIA roles, Shadow DOM targets, and `cursor: pointer` SPA controls while filtering out oversized container false positives.
- **Anti-Jitter Guards**: Same-control hover lock (gliding between icon and text inside the same button never double-fires), 130 ms scroll mute, drag/text-selection suppression, and adjustable debounce cooldown.
- **100% Local & Private**: Zero telemetry, zero analytics, and zero external network requests.

---

## 6. Troubleshooting: Clash / TUN / FakeIP Hijacking `local.jmw.nz`

> **Symptom**: Logi Options+ and Haptic Web Plugin are running, `https://127.0.0.1:41443/` works locally, yet HapticSurf shows a red **"Cannot reach Haptic Web Plugin"** indicator (and Chrome DevTools reports `ERR_CONNECTION_CLOSED` for `https://local.jmw.nz:41443/`).

### Why this happens

`HapticWebPlugin` listens on `127.0.0.1:41443` and uses the public domain `local.jmw.nz` (whose public DNS `A` record points to `127.0.0.1`) so browsers can connect over valid HTTPS/WSS.

When **Clash / Mihomo / Clash Verge Rev** (or similar proxy clients) runs in **TUN + FakeIP** mode, its virtual DNS intercepts `local.jmw.nz` and returns a FakeIP such as `198.18.0.x` instead of `127.0.0.1`, breaking the loopback TLS connection.

### Fix (3 steps)

Add `local.jmw.nz` to your proxy client's FakeIP bypass, hosts mapping, and `DIRECT` rules:

1. **DNS (`fake-ip-filter` + `use-hosts`)**:
   ```yaml
   dns:
     use-hosts: true
     fake-ip-filter:
       - "local.jmw.nz"
   ```
2. **Hosts override**:
   ```yaml
   hosts:
     local.jmw.nz: 127.0.0.1
   ```
3. **Routing rule (place at the top of `rules`)**:
   ```yaml
   rules:
     - DOMAIN,local.jmw.nz,DIRECT
   ```

> [!WARNING]
> **Clash Verge Rev gotcha**: Clash Verge Rev caches `dns_config.yaml` in memory on startup. Editing the file externally on disk and only clicking **"Restart Core"** may overwrite your edits from memory. Either save inside the UI (**Settings → DNS Override → Save**) or **completely quit and relaunch Clash Verge Rev** from the system tray.

### Verify the fix

```bash
nslookup local.jmw.nz
```

Confirm the resolved IP is `127.0.0.1` (not `198.18.x.x`), then click **Recheck** in the HapticSurf popup.

---

## 7. Supported Waveforms (0–14)

All 15 waveforms exposed by `HapticWebPlugin` (`GET /waveforms`) are supported with live preview:

| Group | Waveforms |
| --- | --- |
| **Fine Feel** | `subtle_collision` *(default)*, `sharp_collision`, `damp_collision` |
| **State Change** | `sharp_state_change`, `damp_state_change` |
| **Event Cues** | `knock`, `completed`, `square` |
| **Expressive Effects** | `wave`, `happy_alert`, `jingle`, `firework`, `ringing`, `angry_alert`, `mad` |

---

## 8. Permissions & Privacy

- `storage`: Saves your settings and paused-site list via `chrome.storage.sync`.
- `activeTab`: Reads the active tab's hostname only when you open the popup, powering the "Pause here" button.
- `host_permissions` (`https://local.jmw.nz:41443/*`): Communicates exclusively with your local Haptic Web Plugin server.

---

## 9. Development & Packaging

Requires Node.js 18+ (zero third-party npm dependencies):

```bash
# Run syntax, manifest, bilingual i18n, waveform, and privacy checks
node scripts/validate.mjs

# Validate and package dist/HapticSurf-v<version>-chromium.zip
node scripts/package-release.mjs
```

On Windows PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\package-release.ps1
```

---

## Acknowledgements & License

- Built on top of the open-source [Fallstop/HapticWebPlugin](https://github.com/Fallstop/HapticWebPlugin) for Logitech MX Master 4.
- Released under the [MIT License](LICENSE).
