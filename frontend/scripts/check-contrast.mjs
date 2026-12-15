import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const css = readFileSync(
  new URL("../src/styles/tokens.css", import.meta.url),
  "utf8"
);

function tokens(selector) {
  const block = css
    .split(`\n${selector} {`)[1]
    ?.split("\n}")[0];

  if (!block) {
    throw new Error(`Missing ${selector}`);
  }

  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)]
      .map(([, key, value]) => [key, value])
  );
}

function luminance(hex) {
  if (!/^#[a-f0-9]{6}$/i.test(hex ?? "")) {
    throw new Error(`Invalid color: ${hex}`);
  }

  return [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) =>
      v <= 0.04045
        ? v / 12.92
        : ((v + 0.055) / 1.055) ** 2.4
    )
    .reduce(
      (a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i],
      0
    );
}

function contrast(a, b) {
  const x = luminance(a);
  const y = luminance(b);

  return (
    (Math.max(x, y) + 0.05) /
    (Math.min(x, y) + 0.05)
  );
}

const text = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],

  ...["background", "card", "popover", "muted"]
    .map((b) => ["muted-foreground", b]),

  ...["background", "card", "popover"]
    .flatMap((b) => [
      ["primary", b],
      ["accent-solid", b],
    ]),

  ...["primary", "primary-hover", "primary-active"]
    .map((b) => ["primary-foreground", b]),

  ...["secondary", "secondary-hover"]
    .map((b) => ["secondary-foreground", b]),

  ...["accent", "accent-hover"]
    .map((b) => ["accent-foreground", b]),

  ...["accent-solid", "accent-solid-hover"]
    .map((b) => ["accent-solid-foreground", b]),

  ["disabled-foreground", "disabled"],
  ["sidebar-foreground", "sidebar"],
  ["sidebar-primary-foreground", "sidebar-primary"],
  ["sidebar-accent-foreground", "sidebar-accent"],

  ...["success", "warning", "destructive", "info"]
    .flatMap((s) => [
      [s, `${s}-background`],
      [`${s}-foreground`, s],
      [`${s}-foreground`, `${s}-hover`],
    ]),
];

const nontext = [
  ...["background", "card", "popover"]
    .flatMap((b) =>
      [
        "input",
        "ring",
        "primary",
        "accent-solid",
        "destructive",
        "secondary-foreground",
      ].map((f) => [f, b])
    ),

  ["sidebar-ring", "sidebar"],
  ["sidebar-ring", "sidebar-accent"],
  ["sidebar-border", "sidebar"],

  ...["background", "card"]
    .flatMap((b) =>
      [1, 2, 3, 4, 5]
        .map((i) => [`chart-${i}`, b])
    ),
];

let failures = 0;
let aaPassed = 0;
let aaFailed = 0;
let aaaPassed = 0;
let aaaFailed = 0;
const records = [];

for (const [mode, selector] of [
  ["Light", ":root"],
  ["Dark", ".dark"],
]) {
  const t = {
    ...tokens(":root"),
    ...tokens(selector),
  };

  let passed = 0;

  console.log(`\n${mode} mode`);

  for (const [kind, pairs, aaMin, aaaMin] of [
    ["text", text, 4.5, 7],
    ["non-text", nontext, 3, 3],
  ]) {
    for (const [f, b] of pairs) {
      const ratio = contrast(t[f], t[b]);
      const passAA = ratio >= aaMin;
      const passAAA = ratio >= aaaMin;

      if (passAA) aaPassed++;
      else aaFailed++;
      if (passAAA) {
        aaaPassed++;
        passed++;
      } else {
        aaaFailed++;
        failures++;
      }

      records.push({
        theme: mode.toLowerCase(),
        category: kind,
        foregroundToken: f,
        backgroundToken: b,
        foregroundHex: t[f],
        backgroundHex: t[b],
        contrastRatio: Number(ratio.toFixed(3)),
        aaThreshold: aaMin,
        aaaThreshold: aaaMin,
        passAA,
        passAAA,
      });

      console.log(
        `${passAAA ? "PASS" : "FAIL"}  ` +
        `${f} / ${b}  ` +
        `${ratio.toFixed(3)}:1 (min ${aaaMin})`
      );
    }
  }

  console.log(
    `${mode}: ${passed}/${text.length + nontext.length} passed ` +
    `(${text.length} text + ${nontext.length} non-text cases)`
  );
}

if (process.argv.includes("--report")) {
  const outDir = new URL("../../docs/design-audit", import.meta.url);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    new URL("../../docs/design-audit/contrast-results.json", import.meta.url),
    JSON.stringify(
      {
        auditedAt: new Date().toISOString(),
        algorithm: "WCAG 2.2 relative luminance (L1 + 0.05) / (L2 + 0.05)",
        totalChecked: records.length,
        aaPassed,
        aaFailed,
        aaaPassed,
        aaaFailed,
        records,
      },
      null,
      2,
    ),
  );
}

if (failures) {
  process.exitCode = 1;
}

console.log(
  `\n${failures} failed out of ` +
  `${2 * (text.length + nontext.length)} checks.`
);
