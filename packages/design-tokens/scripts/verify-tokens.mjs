import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../../..");
const brand = JSON.parse(fs.readFileSync(path.join(root, "packages/design-tokens/brand.json"), "utf8"));
const light = JSON.parse(fs.readFileSync(path.join(root, "packages/design-tokens/colors.light.json"), "utf8"));
const dark = JSON.parse(fs.readFileSync(path.join(root, "packages/design-tokens/colors.dark.json"), "utf8"));

const webCss = fs.readFileSync(path.join(root, "frontend/src/index.css"), "utf8");
const dartColors = fs.readFileSync(path.join(root, "mobile/lib/design_system/tokens/app_colors.dart"), "utf8");

let failures = 0;
function checkHex(label, hex) {
  const clean = hex.toUpperCase();
  const dartLiteral = `0xff${clean.slice(1).toLowerCase()}`;
  if (!webCss.toUpperCase().includes(clean)) {
    console.error(`WEB MISSING ${label}: ${clean}`);
    failures++;
  }
  if (!dartColors.toLowerCase().includes(dartLiteral)) {
    console.error(`MOBILE MISSING ${label}: ${dartLiteral}`);
    failures++;
  }
}

for (const [k, v] of Object.entries(brand)) checkHex(`brand.${k}`, v);
for (const [k, v] of Object.entries(light)) checkHex(`light.${k}`, v);
for (const [k, v] of Object.entries(dark)) checkHex(`dark.${k}`, v);

const total = Object.keys(brand).length + Object.keys(light).length + Object.keys(dark).length;
if (failures > 0) {
  console.error(`Cross-platform token check failed: ${failures}/${total} mismatches.`);
  process.exit(1);
}
console.log(`Cross-platform token sync PASS: ${total}/${total} tokens matched across packages/design-tokens, web CSS, and Flutter Dart.`);
