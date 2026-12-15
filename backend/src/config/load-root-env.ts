import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

let loaded = false;

export function loadRootEnv(): void {
  if (loaded) return;
  loaded = true;
  const candidatePaths = [
    path.resolve(import.meta.dirname, "../../../.env"),
    path.resolve(import.meta.dirname, "../../../../.env"),
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../.env"),
  ];
  const rootEnvPath = candidatePaths.find((p) => fs.existsSync(p));
  if (rootEnvPath) {
    dotenv.config({ path: rootEnvPath, override: false });
  }
}

loadRootEnv();
