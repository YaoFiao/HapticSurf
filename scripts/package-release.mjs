#!/usr/bin/env node
/**
 * HapticSurf — Cross-Platform Chromium Release Packager
 *
 * Runs validate.mjs, collects only clean runtime files from extension/,
 * and builds dist/HapticSurf-v<version>-chromium.zip using Node built-in zlib
 * (zero third-party dependencies, POSIX forward-slash zip entries).
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const EXT_DIR = path.join(ROOT, "extension");
const DIST_DIR = path.join(ROOT, "dist");

const ALLOWED_EXTENSIONS = new Set([".json", ".js", ".html", ".css", ".png", ".svg"]);
const EXCLUDED_NAMES = new Set([".DS_Store", "Thumbs.db", "desktop.ini"]);
const STORE_ONLY_EXTENSIONS = new Set([".png"]);

// Standard IEEE 802.3 CRC32 table
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosDateTime(date) {
  const year = Math.max(1980, date.getFullYear());
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const dosTime =
    (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  return { dosDate, dosTime };
}

function collectRuntimeFiles(dir, baseDir = dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED_NAMES.has(entry.name)) continue;
    if (entry.name.startsWith(".")) continue;

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectRuntimeFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) continue;
      const relPosix = path.relative(baseDir, fullPath).split(path.sep).join("/");
      files.push({ fullPath, relPosix, ext });
    }
  }
  return files.sort((a, b) => a.relPosix.localeCompare(b.relPosix));
}

function buildZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const raw = fs.readFileSync(entry.fullPath);
    const stat = fs.statSync(entry.fullPath);
    const nameBuf = Buffer.from(entry.relPosix, "utf8");
    const crc = crc32(raw);
    const { dosDate, dosTime } = toDosDateTime(stat.mtime);

    const shouldStore = STORE_ONLY_EXTENSIONS.has(entry.ext);
    const method = shouldStore ? 0 : 8;
    const payload = shouldStore ? raw : zlib.deflateRawSync(raw, { level: 9 });

    // Local file header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed: 2.0
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payload);

    // Central directory header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(0x0314, 4); // UNIX + 2.0
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE((0o100644 << 16) >>> 0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

// Step 1: Validate before packaging
execFileSync(process.execPath, [path.join(__dirname, "validate.mjs")], { stdio: "inherit" });

// Step 2: Read version and build zip
const manifest = JSON.parse(fs.readFileSync(path.join(EXT_DIR, "manifest.json"), "utf8"));
const version = manifest.version;
const zipName = `HapticSurf-v${version}-chromium.zip`;
const outPath = path.join(DIST_DIR, zipName);

fs.mkdirSync(DIST_DIR, { recursive: true });
const runtimeFiles = collectRuntimeFiles(EXT_DIR);
const zipBuffer = buildZipBuffer(runtimeFiles);
fs.writeFileSync(outPath, zipBuffer);

console.log(`\nBuilt release archive: dist/${zipName} (${zipBuffer.length} bytes, ${runtimeFiles.length} files)`);
for (const f of runtimeFiles) {
  console.log(`  - ${f.relPosix}`);
}
