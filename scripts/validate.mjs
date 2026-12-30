#!/usr/bin/env node
/**
 * HapticSurf — Repository & Extension Validation Suite
 *
 * Checks:
 *  1. JavaScript syntax across extension/ and scripts/
 *  2. Chromium-only Manifest V3 schema, files, and _locales message keys
 *  3. Waveform registry integrity (exact indices 0–14)
 *  4. English / Simplified Chinese i18n key & placeholder parity
 *  5. Privacy & local-path leak scan across all text files
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const EXT_DIR = path.join(ROOT, "extension");
const require = createRequire(import.meta.url);

const errors = [];
const passes = [];

function pass(msg) {
  passes.push(msg);
}

function fail(msg) {
  errors.push(msg);
}

function walkFiles(dir, ignoreDirs = new Set()) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (ignoreDirs.has(entry.name)) continue;
      results.push(...walkFiles(fullPath, ignoreDirs));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

// 1. JS syntax checks
function checkJavaScriptSyntax() {
  const jsFiles = [
    ...walkFiles(EXT_DIR),
    ...walkFiles(path.join(ROOT, "scripts"))
  ].filter((f) => f.endsWith(".js") || f.endsWith(".mjs"));

  let checked = 0;
  for (const file of jsFiles) {
    try {
      execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
      checked++;
    } catch (err) {
      const detail = (err.stderr || err.message || "").toString().trim();
      fail(`JS syntax error in ${path.relative(ROOT, file)}: ${detail}`);
    }
  }
  pass(`JS syntax valid (${checked} files checked)`);
}

// 2. Manifest V3 & _locales checks
function checkManifestAndLocales() {
  const manifestPath = path.join(EXT_DIR, "manifest.json");
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch (err) {
    fail(`Invalid JSON in extension/manifest.json: ${err.message}`);
    return;
  }

  if (manifest.manifest_version !== 3) {
    fail(`manifest_version must be 3, got ${manifest.manifest_version}`);
  }
  if (manifest.browser_specific_settings || manifest.applications) {
    fail("Chromium-only policy violated: browser_specific_settings/applications must not be set");
  }
  if (!/^\d+\.\d+\.\d+$/.test(manifest.version || "")) {
    fail(`manifest.version must follow semver (x.y.z), got "${manifest.version}"`);
  }
  if (manifest.default_locale !== "en") {
    fail(`manifest.default_locale should be "en", got "${manifest.default_locale}"`);
  }

  const requiredFiles = [
    manifest.background?.service_worker,
    manifest.action?.default_popup,
    ...(manifest.content_scripts || []).flatMap((cs) => cs.js || []),
    ...Object.values(manifest.icons || {}),
    ...Object.values(manifest.action?.default_icon || {})
  ].filter(Boolean);

  for (const rel of new Set(requiredFiles)) {
    const abs = path.join(EXT_DIR, rel);
    if (!fs.existsSync(abs)) {
      fail(`Manifest references missing file: extension/${rel}`);
    }
  }

  // Check _locales/en and _locales/zh_CN
  const localeDirs = ["en", "zh_CN"];
  const localeData = {};
  for (const loc of localeDirs) {
    const p = path.join(EXT_DIR, "_locales", loc, "messages.json");
    if (!fs.existsSync(p)) {
      fail(`Missing locale file: extension/_locales/${loc}/messages.json`);
      continue;
    }
    try {
      localeData[loc] = JSON.parse(fs.readFileSync(p, "utf8"));
    } catch (err) {
      fail(`Invalid JSON in extension/_locales/${loc}/messages.json: ${err.message}`);
    }
  }

  const msgMatches = [...JSON.stringify(manifest).matchAll(/__MSG_(\w+)__/g)].map((m) => m[1]);
  for (const key of new Set(msgMatches)) {
    for (const loc of localeDirs) {
      const entry = localeData[loc]?.[key];
      if (!entry || typeof entry.message !== "string" || !entry.message.trim()) {
        fail(`Missing _locales/${loc}/messages.json message for "__MSG_${key}__"`);
      }
    }
  }

  if (localeData.en && localeData.zh_CN) {
    const enKeys = Object.keys(localeData.en).sort();
    const zhKeys = Object.keys(localeData.zh_CN).sort();
    if (JSON.stringify(enKeys) !== JSON.stringify(zhKeys)) {
      fail(`_locales key mismatch between en (${enKeys.join(",")}) and zh_CN (${zhKeys.join(",")})`);
    }
  }

  pass(`Manifest V3 valid (v${manifest.version}, Chromium-only, _locales en + zh_CN complete)`);
}

// 3. Waveforms & i18n parity
function flattenObject(obj, prefix = "") {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      Object.assign(out, flattenObject(v, key));
    } else {
      out[key] = v;
    }
  }
  return out;
}

function extractPlaceholders(str) {
  return [...String(str).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

function checkWaveformsAndI18n() {
  const shared = require(path.join(EXT_DIR, "shared.js"));
  const i18n = require(path.join(EXT_DIR, "i18n.js"));

  const { WAVEFORMS, WAVEFORM_BY_NAME, DEFAULT_SETTINGS, PRESETS } = shared;
  if (!Array.isArray(WAVEFORMS) || WAVEFORMS.length !== 15) {
    fail(`Expected 15 waveforms, got ${WAVEFORMS?.length}`);
  } else {
    const indices = WAVEFORMS.map((w) => w.index).sort((a, b) => a - b);
    const expected = Array.from({ length: 15 }, (_, i) => i);
    if (JSON.stringify(indices) !== JSON.stringify(expected)) {
      fail(`Waveform indices must cover 0..14 uniquely, got [${indices.join(", ")}]`);
    }
  }

  if (!WAVEFORM_BY_NAME[DEFAULT_SETTINGS.hoverWaveform]) {
    fail(`Invalid DEFAULT_SETTINGS.hoverWaveform: ${DEFAULT_SETTINGS.hoverWaveform}`);
  }
  if (
    DEFAULT_SETTINGS.inputHoverWaveform !== "same" &&
    !WAVEFORM_BY_NAME[DEFAULT_SETTINGS.inputHoverWaveform]
  ) {
    fail(`Invalid DEFAULT_SETTINGS.inputHoverWaveform: ${DEFAULT_SETTINGS.inputHoverWaveform}`);
  }
  if (!WAVEFORM_BY_NAME[DEFAULT_SETTINGS.clickWaveform]) {
    fail(`Invalid DEFAULT_SETTINGS.clickWaveform: ${DEFAULT_SETTINGS.clickWaveform}`);
  }
  if (DEFAULT_SETTINGS.clickEnabled !== false) {
    fail("DEFAULT_SETTINGS.clickEnabled must remain false by default for Thrum Haptics compatibility");
  }

  for (const [presetName, preset] of Object.entries(PRESETS)) {
    if (!WAVEFORM_BY_NAME[preset.hoverWaveform]) {
      fail(`Preset "${presetName}" references unknown waveform "${preset.hoverWaveform}"`);
    }
  }

  const enFlat = flattenObject(i18n.I18N.en || {});
  const zhFlat = flattenObject(i18n.I18N["zh-CN"] || {});
  const enKeys = new Set(Object.keys(enFlat));
  const zhKeys = new Set(Object.keys(zhFlat));

  for (const k of enKeys) {
    if (!zhKeys.has(k)) fail(`Missing zh-CN i18n key: ${k}`);
  }
  for (const k of zhKeys) {
    if (!enKeys.has(k)) fail(`Missing en i18n key: ${k}`);
  }
  for (const k of enKeys) {
    if (!zhKeys.has(k)) continue;
    if (typeof enFlat[k] !== "string" || !enFlat[k].trim()) {
      fail(`Empty en i18n value at: ${k}`);
    }
    if (typeof zhFlat[k] !== "string" || !zhFlat[k].trim()) {
      fail(`Empty zh-CN i18n value at: ${k}`);
    }
    const enPh = extractPlaceholders(enFlat[k]);
    const zhPh = extractPlaceholders(zhFlat[k]);
    if (JSON.stringify(enPh) !== JSON.stringify(zhPh)) {
      fail(`Placeholder mismatch for i18n key "${k}": en=[${enPh}] vs zh-CN=[${zhPh}]`);
    }
  }

  for (const wf of WAVEFORMS) {
    if (!i18n.I18N.en?.waveforms?.[wf.name]) {
      fail(`Missing en waveform label for "${wf.name}"`);
    }
    if (!i18n.I18N["zh-CN"]?.waveforms?.[wf.name]) {
      fail(`Missing zh-CN waveform label for "${wf.name}"`);
    }
    if (!i18n.I18N.en?.groups?.[wf.group]) {
      fail(`Missing en group label for "${wf.group}"`);
    }
    if (!i18n.I18N["zh-CN"]?.groups?.[wf.group]) {
      fail(`Missing zh-CN group label for "${wf.group}"`);
    }
  }

  pass(`Waveforms (0–14) & bilingual i18n valid (${enKeys.size} keys matched 1:1)`);
}

// 4. Privacy & local-path leak scan
function checkPrivacyAndPaths() {
  const textExts = new Set([".js", ".mjs", ".json", ".html", ".css", ".md", ".txt", ".ps1", ".yml", ".yaml"]);
  const files = walkFiles(ROOT, new Set([".git", "dist", "node_modules"]));
  const leakPatterns = [
    { name: "Windows drive path", regex: /[A-Za-z]:\\[A-Za-z0-9_\u4e00-\u9fff]/ },
    { name: "macOS/Linux home path", regex: /(?:\/Users\/|\/home\/)[A-Za-z0-9._-]+/ },
    { name: "AppData path", regex: /AppData\\(?:Roaming|Local)/i },
    { name: "Hardcoded email", regex: /[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ }
  ];

  let scanned = 0;
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const base = path.basename(file);
    if (!textExts.has(ext) && base !== "LICENSE" && base !== ".gitignore") continue;
    // Skip this script itself because it defines regex patterns
    if (path.resolve(file) === path.resolve(__filename)) continue;

    const content = fs.readFileSync(file, "utf8");
    scanned++;
    for (const rule of leakPatterns) {
      const match = content.match(rule.regex);
      if (match) {
        fail(`Privacy/path leak (${rule.name}) in ${path.relative(ROOT, file)}: "${match[0]}"`);
      }
    }
  }

  pass(`Privacy & local-path scan clean (${scanned} text files checked)`);
}

checkJavaScriptSyntax();
checkManifestAndLocales();
checkWaveformsAndI18n();
checkPrivacyAndPaths();

console.log("=== HapticSurf Validation Summary ===");
for (const p of passes) {
  console.log(`  [PASS] ${p}`);
}
if (errors.length > 0) {
  console.error("\nValidation failed:");
  for (const e of errors) {
    console.error(`  [FAIL] ${e}`);
  }
  process.exit(1);
}
console.log("\nAll checks passed.");
