import { createHash } from "node:crypto";
import argon2 from "argon2";
import { env } from "@/config/env.js";

const ARGON2ID_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

export async function hashSecret(plain: string): Promise<string> {
  return argon2.hash(plain, ARGON2ID_OPTIONS);
}

export async function verifySecret(hash: string, plain: string): Promise<boolean> {
  return argon2.verify(hash, plain);
}

export async function hashPin(pin: string): Promise<string> {
  const material = env.PIN_PEPPER ? `${env.PIN_PEPPER}:${pin}` : pin;
  return argon2.hash(material, ARGON2ID_OPTIONS);
}

export async function verifyPin(hash: string, pin: string): Promise<boolean> {
  if (env.PIN_PEPPER) {
    const pepperedOk = await argon2.verify(hash, `${env.PIN_PEPPER}:${pin}`);
    if (pepperedOk) return true;
  }
  return argon2.verify(hash, pin);
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
