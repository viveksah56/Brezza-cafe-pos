#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const cssPath = path.join(rootDir, "frontend/src/index.css");
const jsonOutPath = path.join(__dirname, "breeze-tokens.json");
const dartOutPath = path.join(__dirname, "breeze_tokens.dart");

const css = fs.readFileSync(cssPath, "utf8");

function extractBlock(selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\n\\}`, "m"));
  if (!match) {
    throw new Error(`Could not find CSS block for ${selector}`);
  }
  return match[1];
}

function parseTokens(blockText, inherited = {}) {
  const tokens = { ...inherited };
  const lines = blockText.split("\n");
  for (const line of lines) {
    const m = line.match(/^\s*(--[a-z0-9-]+)\s*:\s*(.+?)\s*(?:\/\*\s*(#[0-9A-Fa-f]{6})\s*\*\/)?\s*;/);
    if (!m) continue;
    const [, name, rawValue, hexComment] = m;
    const value = rawValue.trim();
    tokens[name] = {
      value,
      hex: hexComment ? hexComment.toUpperCase() : null,
    };
  }
  // Resolve var(--other) references
  for (const [name, entry] of Object.entries(tokens)) {
    let cur = entry;
    const seen = new Set([name]);
    while (cur && !cur.hex && cur.value.startsWith("var(")) {
      const refName = cur.value.slice(4, -1).trim();
      if (seen.has(refName) || !tokens[refName]) break;
      seen.add(refName);
      cur = tokens[refName];
    }
    if (cur?.hex) {
      entry.resolvedHex = cur.hex;
    }
  }
  return tokens;
}

function relativeLuminance(hex) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const [light, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (light + 0.05) / (dark + 0.05);
}

const lightBlock = extractBlock(":root");
const darkBlock = extractBlock(".dark");
const sharedBlock = extractBlock(":root,\n.dark");

const lightTokens = parseTokens(sharedBlock, parseTokens(lightBlock));
const darkBase = parseTokens(darkBlock, lightTokens);
const darkTokens = parseTokens(sharedBlock, darkBase);

// Note: in :root/.dark, --card/--popover/--ring/--destructive-ink inherit per-theme values
for (const [k, v] of Object.entries(parseTokens(lightBlock))) lightTokens[k] = v;
for (const [k, v] of Object.entries(parseTokens(darkBlock))) darkTokens[k] = v;

const resolveHex = (map, key) => {
  const entry = map[key];
  if (!entry) return null;
  if (entry.hex) return entry.hex;
  if (entry.resolvedHex) return entry.resolvedHex;
  if (entry.value.startsWith("var(")) {
    const ref = entry.value.slice(4, -1).trim();
    return resolveHex(map, ref);
  }
  return null;
};

const REQUIRED_PAIRS = [
  ["--foreground", "--background", 4.5],
  ["--foreground", "--card", 4.5],
  ["--foreground", "--muted", 4.5],
  ["--muted-foreground", "--background", 4.5],
  ["--muted-foreground", "--card", 4.5],
  ["--muted-foreground", "--muted", 4.5],
  ["--primary-foreground", "--primary", 4.5],
  ["--primary-foreground", "--primary-hover", 4.5],
  ["--primary-foreground", "--primary-active", 4.5],
  ["--primary-ink", "--background", 4.5],
  ["--primary-ink", "--card", 4.5],
  ["--primary-ink", "--muted", 4.5],
  ["--primary-ink", "--primary-soft", 4.5],
  ["--secondary-foreground", "--secondary", 4.5],
  ["--secondary-foreground", "--secondary-hover", 4.5],
  ["--secondary-ink", "--background", 4.5],
  ["--secondary-ink", "--card", 4.5],
  ["--secondary-ink", "--muted", 4.5],
  ["--secondary-ink", "--secondary-soft", 4.5],
  ["--tertiary-foreground", "--tertiary", 4.5],
  ["--tertiary-ink", "--background", 4.5],
  ["--tertiary-ink", "--card", 4.5],
  ["--tertiary-ink", "--muted", 4.5],
  ["--tertiary-ink", "--tertiary-soft", 4.5],
  ["--success-foreground", "--success", 4.5],
  ["--success-soft-foreground", "--background", 4.5],
  ["--success-soft-foreground", "--card", 4.5],
  ["--success-soft-foreground", "--muted", 4.5],
  ["--success-soft-foreground", "--success-soft", 4.5],
  ["--warning-foreground", "--warning", 4.5],
  ["--warning-soft-foreground", "--background", 4.5],
  ["--warning-soft-foreground", "--card", 4.5],
  ["--warning-soft-foreground", "--muted", 4.5],
  ["--warning-soft-foreground", "--warning-soft", 4.5],
  ["--destructive-foreground", "--destructive", 4.5],
  ["--destructive-foreground", "--destructive-hover", 4.5],
  ["--destructive-soft-foreground", "--background", 4.5],
  ["--destructive-soft-foreground", "--card", 4.5],
  ["--destructive-soft-foreground", "--muted", 4.5],
  ["--destructive-soft-foreground", "--destructive-soft", 4.5],
];

const results = [];
let failures = 0;

for (const [themeName, tokenMap] of [
  ["light", lightTokens],
  ["dark", darkTokens],
]) {
  for (const [fg, bg, minRatio] of REQUIRED_PAIRS) {
    const fgHex = resolveHex(tokenMap, fg);
    const bgHex = resolveHex(tokenMap, bg);
    if (!fgHex || !bgHex) {
      failures++;
      results.push({ theme: themeName, fg, bg, fgHex, bgHex, ratio: 0, pass: false });
      continue;
    }
    const ratio = Number(contrastRatio(fgHex, bgHex).toFixed(2));
    const pass = ratio >= minRatio;
    if (!pass) failures++;
    results.push({ theme: themeName, fg, bg, fgHex, bgHex, ratio, pass });
  }
}

const exportJson = {
  source: "frontend/src/index.css",
  generatedAt: new Date().toISOString(),
  light: Object.fromEntries(
    Object.entries(lightTokens).map(([k, v]) => [k, { value: v.value, hex: resolveHex(lightTokens, k) }]),
  ),
  dark: Object.fromEntries(
    Object.entries(darkTokens).map(([k, v]) => [k, { value: v.value, hex: resolveHex(darkTokens, k) }]),
  ),
  contrastSummary: {
    totalChecked: results.length,
    passed: results.filter((r) => r.pass).length,
    failed: failures,
  },
};

fs.writeFileSync(jsonOutPath, JSON.stringify(exportJson, null, 2) + "\n", "utf8");

const toCamel = (name) =>
  name
    .replace(/^--/, "")
    .replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

const toDartColor = (hex) => `Color(0xFF${hex.slice(1)})`;

const dartLines = [
  "// GENERATED FILE - DO NOT EDIT BY HAND",
  "// Source: frontend/src/index.css via tokens/breeze-tokens.mjs",
  "import 'package:flutter/material.dart';",
  "",
  "class BreezeLightColors {",
];
for (const k of Object.keys(lightTokens)) {
  const hex = resolveHex(lightTokens, k);
  if (hex) dartLines.push(`  static const ${toCamel(k)} = ${toDartColor(hex)};`);
}
dartLines.push("}", "", "class BreezeDarkColors {");
for (const k of Object.keys(darkTokens)) {
  const hex = resolveHex(darkTokens, k);
  if (hex) dartLines.push(`  static const ${toCamel(k)} = ${toDartColor(hex)};`);
}
dartLines.push("}", "");

fs.writeFileSync(dartOutPath, dartLines.join("\n"), "utf8");

console.log(`Generated ${path.relative(rootDir, jsonOutPath)} and ${path.relative(rootDir, dartOutPath)}`);
console.log(`Contrast checks: ${results.length - failures}/${results.length} passed (${failures} failed)`);

if (failures > 0) {
  console.error("Failed pairs:", results.filter((r) => !r.pass));
  process.exit(1);
}
