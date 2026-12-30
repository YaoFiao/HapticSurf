# 触感冲浪 HapticSurf

[English](README.md) | **简体中文**

**面向罗技MX Master 4的开源免费网页触觉反馈扩展——Chromium内核浏览器上的轻量Sensurf平替。**

触感冲浪通过Manifest V3后台Service Worker直连本机**Haptic Web Plugin**（`Fallstop/HapticWebPlugin`），以单字节WebSocket超低延迟驱动MX Master 4线性马达，在逛网页划过链接、按钮和输入框时提供细腻跟手的触觉反馈；全程纯本地通信、零遥测、无外部联网请求。

> [!IMPORTANT]
> **必须先安装前置插件**：触感冲浪不直接访问鼠标硬件，必须依赖**Logi Options+**中的开源插件**[Haptic Web Plugin](https://github.com/Fallstop/HapticWebPlugin)**才能驱动MX Master 4震动。请先按下方第1步安装并启用前置插件。

---

## 1. 前置插件与运行前提（必装）

1. **硬件与驱动**：罗技**MX Master 4**鼠标，并已安装运行**Logi Options+**。
2. **安装前置插件——Haptic Web Plugin**：
   - 打开**Logi Options+** → 进入**Logi Marketplace（插件市场）** → 搜索并安装**[Haptic Web Plugin](https://github.com/Fallstop/HapticWebPlugin)**（开源作者：`Fallstop`）。
   - 在**Logi Options+**中点击**MX Master 4** → **触觉反馈** → 开启**为应用程序插件启用触觉反馈**，确认**Haptic Web Plugin**开关已打开。
   - 启用后，该插件会在本机启动本地HTTPS/WSS桥接服务：`https://local.jmw.nz:41443`（`wss://local.jmw.nz:41443/ws`）。
3. **支持的浏览器**：仅面向Chromium内核浏览器——**Chrome、Edge、Brave、Arc**（Chromium 116+，Manifest V3）。

---

## 2. 30秒安装步骤

1. **获取扩展文件**：
   - 前往本仓库[**Releases**](../../releases)页面下载`HapticSurf-v1.1.0-chromium.zip`，解压到一个固定保留的文件夹；**或**
   - 克隆本仓库，直接使用其中的`extension/`目录。
2. 在浏览器地址栏打开扩展管理页：
   - **Chrome**：`chrome://extensions/`
   - **Edge**：`edge://extensions/`
   - **Brave**：`brave://extensions/`
   - **Arc**：`arc://extensions/`
3. 打开右上角（或左侧）的**开发人员模式**开关。
4. 点击**加载已解压的扩展程序**（Edge叫**加载解压缩的扩展**），选中解压后的目录（或仓库中的`extension/`目录）。
5. 将**触感冲浪 HapticSurf**固定到浏览器工具栏，点开图标确认顶部亮起绿灯**「已连接 Haptic Web Plugin」**，即可直接逛网页体验。
   - *提示*：安装前就已经打开的旧标签页刷新一次即可生效，之后新开的网页会自动注入。

---

## 3. 使用方法

点击浏览器工具栏上的**触感冲浪**图标即可打开控制面板，所有修改实时生效并自动保存：

- **顶部连接状态栏**：
  - **绿灯**：已连上本机Haptic Web Plugin，点击状态栏可随时**重检**。
  - **红灯**：自动展开简要排查提示（引导检查Logi Options+运行状态以及Clash/代理TUN的`local.jmw.nz`放行）。
- **总开关与中英一键切换（顶栏）**：
  - 右上角总开关可全局暂停/恢复触觉反馈（关闭时图标角标会显示`关`/`OFF`）。
  - 点击**`EN` / `中文`**按钮可在中英文界面间即时切换（默认自动跟随浏览器语言，切换后持久化保存）。
- **手感预设**：
  - 一键切换**轻盈顺滑**（`subtle_collision`、`55ms`）、**清脆跟手**（`sharp_collision`、`50ms`）、**柔和阻尼**（`damp_collision`、`65ms`），点击即会在鼠标上实时试震。
- **网页悬停震动（Hover）**：
  - **链接与按钮波形**：从全部15种原生波形（0–14）中任选，点右侧**试震**立即体验手感。
  - **输入框与表单波形**：默认**跟随链接与按钮**，也可单独指定不同波形（如`damp_collision`），让滑过输入框与按钮的手感有所区分。
  - **防抖间隔（20–180ms）**：控制快速扫过密集链接时的最小触发间隔，防止糊成连震。
  - **识别范围与防误触**：可分别开关**链接与按钮**、**输入框/表单**，以及**页面滚动时静默悬停**（130ms滚动保护，强烈建议保持开启）。
- **网页点击震动（Click）**：
  - **默认关闭**，方便与**Thrum Haptics**互补防叠震（见下方第4节）；如未安装Thrum Haptics可按需开启并自选点击波形。
- **当前网站控制**：
  - 在Figma、Excalidraw等画布类站点点击**在此暂停**即可加入黑名单，底部标签点`×`随时恢复。
- **调节全局震动强度**：
  - 鼠标线性马达的整体震动力度统一在**Logi Options+ → MX Master 4 → 触觉反馈 → 触觉强度**中调节。

---

## 4. 与Thrum Haptics搭配防叠震

如果你同时安装了**Thrum Haptics**提供系统级鼠标点击反馈：

- **触感冲浪默认已做好防叠震隔离**：
  - **网页悬停震动（Hover）**：**默认开启**（`subtle_collision`轻微碰撞、`55ms`防抖、滚动静默开启）
  - **网页点击震动（Click）**：**默认关闭**
- 划过网页链接/按钮时由**触感冲浪**给出轻盈悬停轻震，真正按下按键时由**Thrum Haptics**给出确认震动，层次清晰、互不叠震。
- 如果你**未安装**Thrum Haptics，直接在弹窗里开启**网页点击震动**并挑选喜欢的波形（如`sharp_collision`）即可。

---

## 5. 核心特性与架构亮点

- **毫秒级低延迟 + 绕开网站CSP**：后台Service Worker维护全局共享的`wss://local.jmw.nz:41443/ws`单字节通道，并在冷启动或握手期间自动以REST（`POST /haptic/{waveform}`）补发首帧，不丢第一次悬停，也不受任何网站的CSP策略拦截。
- **智能交互控件识别**：支持原生语义标签、ARIA角色、Shadow DOM以及现代SPA的`cursor: pointer`按钮/卡片识别，并自动过滤超大整页容器误触。
- **顺滑防乱震机制**：同控件锁定（在按钮内部从图标滑到文字绝不重复触发）、130ms滚动静默保护、按住拖拽/框选屏蔽，以及可调防抖冷却。
- **100%纯本地运行**：零遥测、零埋点、无任何外部联网请求。

---

## 6. 排障指南：Clash / TUN / FakeIP劫持`local.jmw.nz`

> **典型现象**：Logi Options+与Haptic Web Plugin均正常运行，本机直连`https://127.0.0.1:41443/`正常，但触感冲浪弹窗持续红灯提示**「未连接到 Haptic Web Plugin」**（浏览器访问`https://local.jmw.nz:41443/`报`ERR_CONNECTION_CLOSED`）。

### 原因说明

`HapticWebPlugin`监听本机`127.0.0.1:41443`，并借助公网A记录指向`127.0.0.1`的域名`local.jmw.nz`向浏览器提供受信任的HTTPS/WSS证书。

当**Clash / Mihomo / Clash Verge Rev**等代理客户端开启**TUN + FakeIP**模式时，其虚拟DNS会拦截`local.jmw.nz`并返回`198.18.0.x`之类的FakeIP地址，导致发往本机回环的TLS连接被中断。

### 解决步骤（三处放行）

在你的代理配置中为`local.jmw.nz`添加FakeIP白名单、本机hosts映射及直连规则：

1. **DNS配置（加入`fake-ip-filter`并开启`use-hosts`）**：
   ```yaml
   dns:
     use-hosts: true
     fake-ip-filter:
       - "local.jmw.nz"
   ```
2. **Hosts覆写**：
   ```yaml
   hosts:
     local.jmw.nz: 127.0.0.1
   ```
3. **分流规则（置于`rules`最顶部）**：
   ```yaml
   rules:
     - DOMAIN,local.jmw.nz,DIRECT
   ```

> [!WARNING]
> **Clash Verge Rev关键避坑提醒**：Clash Verge Rev启动时会将`dns_config.yaml`缓存在内存中。如果你在软件外部直接编辑磁盘配置文件后仅点击**「重启内核」**，客户端可能用内存旧值覆写磁盘导致修改不生效。请直接在软件界面**「设置 → DNS覆写」**中保存，或在改完文件后**右键托盘完全退出并重新启动Clash Verge Rev本体**。

### 验证是否修复

```bash
nslookup local.jmw.nz
```

确认解析结果为`127.0.0.1`（而非`198.18.x.x`），随后点击弹窗顶部的**「重检」**即可恢复绿灯连接。

---

## 7. 支持的15种原生波形（0–14）

弹窗支持全部15种`HapticWebPlugin`波形分组选择与即时试震：

| 分组 | 波形名称 |
| --- | --- |
| **精细手感** | `subtle_collision`（默认悬停）、`sharp_collision`、`damp_collision` |
| **状态切换** | `sharp_state_change`、`damp_state_change` |
| **事件提示** | `knock`、`completed`、`square` |
| **特效波形** | `wave`、`happy_alert`、`jingle`、`firework`、`ringing`、`angry_alert`、`mad` |

---

## 8. 隐私与最小权限说明

- `storage`：通过`chrome.storage.sync`保存你的偏好设置与暂停站点列表。
- `activeTab`：仅在你主动点开弹窗时读取当前标签页域名，用于「在此暂停」开关。
- `host_permissions`（`https://local.jmw.nz:41443/*`）：仅用于与本机Haptic Web Plugin通信。

---

## 9. 本地校验与Release打包

依赖Node.js 18+（零第三方npm依赖）：

```bash
# 运行JS语法、manifest结构、中英双语键完整性、波形索引与隐私残留自检
node scripts/validate.mjs

# 校验并构建 dist/HapticSurf-v<version>-chromium.zip 发布包
node scripts/package-release.mjs
```

Windows PowerShell：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\package-release.ps1
```

---

## 致谢与开源协议

- 感谢开源项目[Fallstop/HapticWebPlugin](https://github.com/Fallstop/HapticWebPlugin)为罗技MX Master 4提供本地Web触觉接口。
- 本项目基于[MIT License](LICENSE)开源。
